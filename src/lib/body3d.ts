import femaleUrl from '../assets/body/female.bin?url';
import maleUrl from '../assets/body/male.bin?url';
import idsUrl from '../assets/body/ids.webp?url';
import surfaceUrl from '../assets/body/surface.webp?url';
import type { Muscle, MuscleLevels, Sex } from '../data/muscles';
import { bodyParts, readBody } from './bodyFile';
import { readTheme } from './theme';

const VERTEX = `#version 300 es
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUv;
layout(location=3) in float aLight;
uniform vec4 uTurn;   // cos, sin of the angle, middle of the body, distance of the eye
uniform vec2 uZoom;
out vec3 vPosition; out vec3 vNormal; out vec2 vUv; out float vLight;
vec3 turn(vec3 p) { return vec3(uTurn.x * p.x + uTurn.y * p.z, p.y, uTurn.x * p.z - uTurn.y * p.x); }
void main() {
  vec3 p = turn(aPosition - vec3(0, uTurn.z, 0));
  vPosition = p; vNormal = turn(aNormal); vUv = aUv; vLight = aLight;
  float depth = uTurn.w - p.z;
  gl_Position = vec4(p.xy * uZoom, (depth - uTurn.w) / 60.0 * depth, depth);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vPosition; in vec3 vNormal; in vec2 vUv; in float vLight;
uniform sampler2D uSurface;   // slope of the fibres in two directions, distance to the edge of the muscle
uniform sampler2D uIds;
uniform vec4 uColors[19];     // colour, and how much it glows
uniform vec3 uRim;
uniform float uEye;
uniform int uPicked;
uniform bool uFinding;
uniform float uSoft;          // how much lighter the lines between the muscles are
out vec4 color;
void main() {
  int part = int(texture(uIds, vUv).r * 255.0 + 0.5);
  if (uFinding) { color = vec4(float(part) / 255.0, 0, 0, 1); return; }
  vec3 surface = texture(uSurface, vUv).rgb;
  vec3 n = normalize(vNormal);
  vec3 px = dFdx(vPosition), py = dFdy(vPosition);
  vec2 ux = dFdx(vUv), uy = dFdy(vUv);
  float area = ux.x * uy.y - uy.x * ux.y;
  vec3 along = (px * uy.y - py * ux.y) * sign(area);
  along -= n * dot(n, along);
  if (dot(along, along) > 1e-12) {
    along = normalize(along);
    vec2 slope = (surface.rg * 255.0 - 128.0) / 127.0 * 1.1;
    n = normalize(n - along * slope.x - cross(n, along) * slope.y);
  }
  float edge = surface.b * 1.6 - 0.4;
  float soft = max(fwidth(edge), 0.02);
  vec4 paint = uColors[part];
  float inside = part == 0 ? 0.0 : smoothstep(0.0, soft * 1.5, edge);
  vec3 base = mix(uColors[0].rgb, paint.rgb, inside);
  float glow = paint.a * inside;
  float groove = part == 18 ? 1.0 : smoothstep(0.05, 0.2 + soft, abs(edge));
  vec3 eye = normalize(vec3(0, 0, uEye) - vPosition);
  vec3 key = normalize(vec3(-0.55, 0.75, 0.75));
  float lit = max(dot(n, key), 0.0) * 1.35 + max(dot(n, vec3(0.75, 0.1, 0.55)), 0.0) * 0.32 + 0.20 + 0.10 * n.y;
  float shade = mix(0.35, 1.0, vLight);
  float shine = pow(max(dot(n, normalize(key + eye)), 0.0), 34.0) * (part == 18 ? 0.10 : 0.20);
  float rim = pow(1.0 - max(dot(n, eye), 0.0), 3.0);
  vec3 c = base * lit * shade;
  c = mix(c, base * (0.22 + 0.85 * lit), glow * 0.8);
  c += shine * shade * mix(vec3(1), base, 0.4) + uRim * rim * 0.55 * shade;
  c *= mix(mix(0.22, 1.0, uSoft), 1.0, groove);
  if (uPicked == part && part > 0) c = mix(c, vec3(1), 0.16 + 0.75 * (1.0 - smoothstep(0.10, 0.12 + soft * 2.0, edge)));
  color = vec4(pow(c, vec3(1.0 / 2.2)), 1);
}`;

/** oklch as light, the way the shader needs it. */
function light(l: number, chroma: number, hue: number): [number, number, number] {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    Math.max(0, 4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z),
    Math.max(0, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z),
    Math.max(0, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z),
  ];
}

async function get(url: string): Promise<Response> {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
  return answer;
}

async function getMesh(sex: Sex) {
  const file = await get(sex === 'm' ? maleUrl : femaleUrl);
  return readBody(await new Response(file.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

/** The colours are numbers here, so the browser must not adjust them. */
const getImage = async (url: string) =>
  createImageBitmap(await (await get(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });

const EYE = 620;
/** A finger is wide, so the nearest muscle this many pixels around it counts too. */
const REACH = 18;

export interface Body3d {
  /** Angle in degrees: 0 from the front, 180 from the back. */
  draw: (angle: number) => void;
  paint: (levels: MuscleLevels, picked: Muscle | null) => void;
  /** The muscle at this place on the canvas, in CSS pixels. */
  muscleAt: (x: number, y: number) => Muscle | null;
  close: () => void;
}

/** Loads the body and draws it on the canvas. Fails where WebGL 2 is missing. */
export async function openBody3d(canvas: HTMLCanvasElement, sex: Sex): Promise<Body3d> {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) throw new Error('WebGL 2 is missing');
  const [mesh, surface, ids] = await Promise.all([getMesh(sex), getImage(surfaceUrl), getImage(idsUrl)]);

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'The body cannot be drawn');
  gl.useProgram(program);
  const place = (name: string) => gl.getUniformLocation(program, name);
  const turnAt = place('uTurn'), zoomAt = place('uZoom'), colorsAt = place('uColors'), rimAt = place('uRim'), pickedAt = place('uPicked'), findingAt = place('uFinding');
  gl.uniform1i(place('uIds'), 1);
  gl.uniform1f(place('uEye'), EYE);
  gl.uniform1f(place('uSoft'), sex === 'f' ? 0.32 : 0);

  [mesh.positions, mesh.normals, mesh.uvs, mesh.light].forEach((values, i) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, [3, 3, 2, 1][i], gl.FLOAT, false, 0, 0);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.triangles, gl.STATIC_DRAW);

  [surface, ids].forEach((image, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    image.close();
    // Mixing two muscle numbers would give a third muscle.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, i ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR);
    if (!i) gl.generateMipmap(gl.TEXTURE_2D);
  });
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);

  // A second, unseen picture holds the number of the muscle at every place.
  const finder = gl.createFramebuffer();
  const numbers = gl.createRenderbuffer();
  const depths = gl.createRenderbuffer();

  let angle = 0;
  const render = (width: number, height: number) => {
    const { clientWidth: w, clientHeight: h } = canvas;
    const turn = (angle * Math.PI) / 180;
    const half = mesh.height / 2;
    // Whole body with a little air, also when the arms point to the reader.
    const zoom = Math.min(EYE * 0.945 / half, (EYE * 0.93 / 36) * (w / h));
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(turnAt, Math.cos(turn), Math.sin(turn), half, EYE);
    gl.uniform2f(zoomAt, (zoom * h) / w, zoom);
    gl.drawElements(gl.TRIANGLES, mesh.triangles.length, gl.UNSIGNED_SHORT, 0);
  };

  return {
    draw(next) {
      angle = next;
      const dots = Math.min(devicePixelRatio, 2);
      const width = Math.round(canvas.clientWidth * dots);
      const height = Math.round(canvas.clientHeight * dots);
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      render(width, height);
    },
    paint(levels, picked) {
      const hue = Number(getComputedStyle(canvas).getPropertyValue('--h'));
      // On a light page, what is not trained is light too.
      const pale = readTheme() === 'light' ? 0.2 : 0;
      const colors = new Float32Array(19 * 4);
      colors.set(light(0.4 + pale, 0.03, hue), 0);
      bodyParts.forEach((muscle, i) => {
        const level = Math.min(1, levels[muscle] ?? 0);
        const mix = (from: number, to: number) => from + (to - from) * level;
        colors.set(level > 0 ? [...light(mix(0.48, 0.7), mix(0.11, 0.16), hue), mix(0.45, 1)] : [...light(0.56 + pale, 0.05, hue), 0], (i + 1) * 4);
      });
      colors.set(light(0.3, 0.03, hue), 18 * 4);
      gl.uniform4fv(colorsAt, colors);
      gl.uniform3fv(rimAt, light(0.75, 0.13, hue));
      gl.uniform1i(pickedAt, picked ? bodyParts.indexOf(picked) + 1 : -1);
    },
    muscleAt(x, y) {
      const { clientWidth: width, clientHeight: height } = canvas;
      gl.bindFramebuffer(gl.FRAMEBUFFER, finder);
      gl.bindRenderbuffer(gl.RENDERBUFFER, numbers);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, numbers);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depths);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depths);
      gl.uniform1i(findingAt, 1);
      render(width, height);
      const side = REACH * 2 + 1;
      const found = new Uint8Array(side * side * 4);
      gl.readPixels(Math.round(x) - REACH, height - 1 - Math.round(y) - REACH, side, side, gl.RGBA, gl.UNSIGNED_BYTE, found);
      gl.uniform1i(findingAt, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      let nearest: Muscle | null = null;
      let best = REACH * REACH + 1;
      for (let i = 0; i < side * side; i++) {
        const muscle = bodyParts[found[i * 4] - 1];
        const distance = ((i % side) - REACH) ** 2 + (Math.floor(i / side) - REACH) ** 2;
        if (muscle && distance < best) [nearest, best] = [muscle, distance];
      }
      return nearest;
    },
    close: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
