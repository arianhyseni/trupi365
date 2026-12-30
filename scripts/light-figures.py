"""Makes the AVIF copy of every still figure in src/assets/figures that has none yet. Moving ones would flicker.

Needs Pillow and avifenc (on Ubuntu: apt install libavif-bin). Delete an .avif file to make it again.
"""
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

FIGURES = Path(__file__).parent.parent / 'src/assets/figures'


def lighten(picture: Path):
    with tempfile.TemporaryDirectory() as folder:
        png, avif = Path(folder, 'a.png'), Path(folder, 'a.avif')
        Image.open(picture).convert('RGBA').save(png, compress_level=1)
        # The opacity needs a little more quality than the color: less shows as blocks on the light version of the site.
        subprocess.run(['avifenc', '-s', '7', '-j', '1', '-y', '420', '-q', '35', '--qalpha', '38', png, avif], check=True, stdout=subprocess.DEVNULL)
        picture.with_suffix('.avif').write_bytes(avif.read_bytes())
    print(picture.stem, flush=True)


missing = [p for p in sorted(FIGURES.glob('*-still.webp')) if not p.with_suffix('.avif').exists()]
with ThreadPoolExecutor(4) as pool:
    list(pool.map(lighten, missing))
print(f'{len(missing)} pictures made.')
