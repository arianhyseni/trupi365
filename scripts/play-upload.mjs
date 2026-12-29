// Sends a signed app file to the closed test on Google Play. Runs only in .github/workflows/google-play.yml.
// No packages on purpose: this runs beside the signing key.
import { readFile } from 'node:fs/promises';

const APP = 'com.trupi365.app';
const TRACK = 'alpha'; // the closed test
const PROVIDER = 'projects/845516021801/locations/global/workloadIdentityPools/github/providers/trupi365';
const ROBOT = 'google-play@trupi365.iam.gserviceaccount.com';
const API = 'https://androidpublisher.googleapis.com';

async function call(what, url, options = {}) {
  const answer = await fetch(url, options);
  const text = await answer.text();
  if (!answer.ok) throw new Error(`${what} failed (${answer.status}): ${text.slice(0, 1500)}`);
  return text ? JSON.parse(text) : {};
}
const json = (body, headers = {}) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

/** GitHub says who we are, Google checks it and lends the robot account's access for ten minutes. */
async function signIn() {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: token } = process.env;
  const audience = encodeURIComponent(`https://iam.googleapis.com/${PROVIDER}`);
  const { value } = await call('Asking GitHub for a token', `${url}&audience=${audience}`, { headers: { authorization: `Bearer ${token}` } });
  const lent = await call('Signing in to Google', 'https://sts.googleapis.com/v1/token', json({
    grantType: 'urn:ietf:params:oauth:grant-type:token-exchange',
    requestedTokenType: 'urn:ietf:params:oauth:token-type:access_token',
    subjectTokenType: 'urn:ietf:params:oauth:token-type:jwt',
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    audience: `//iam.googleapis.com/${PROVIDER}`,
    subjectToken: value,
  }));
  const robot = await call('Using the robot account', `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${ROBOT}:generateAccessToken`,
    json({ scope: ['https://www.googleapis.com/auth/androidpublisher'], lifetime: '600s' }, { authorization: `Bearer ${lent.access_token}` }));
  return { authorization: `Bearer ${robot.accessToken}` };
}

const { SEND, VERSION_NAME, VERSION_CODE } = process.env;
const file = await readFile(process.argv[2]);
const notes = (await readFile('android/release-notes.txt', 'utf8')).trim();
if (!notes || notes.length > 500) throw new Error('android/release-notes.txt must have 1 to 500 characters.');

const auth = await signIn();
const edits = `${API}/androidpublisher/v3/applications/${APP}/edits`;
const { id } = await call('Opening a change on Google Play', edits, json({}, auth));

if (SEND !== 'true') {
  const { releases = [] } = await call('Reading the closed test', `${edits}/${id}/tracks/${TRACK}`, { headers: auth });
  await call('Closing the change', `${edits}/${id}`, { method: 'DELETE', headers: auth });
  console.log(`The connection works. In the closed test now: ${releases.map(({ name, status }) => `${name} (${status})`).join(', ') || 'nothing'}. Nothing was sent.`);
} else {
  const { versionCode } = await call('Uploading the app', `${API}/upload/androidpublisher/v3/applications/${APP}/edits/${id}/bundles?uploadType=media`,
    { method: 'POST', headers: { ...auth, 'content-type': 'application/octet-stream' }, body: file });
  if (String(versionCode) !== VERSION_CODE) throw new Error(`Google Play read version ${versionCode}, but ${VERSION_CODE} was built.`);
  await call('Adding the version to the closed test', `${edits}/${id}/tracks/${TRACK}`, {
    ...json({ track: TRACK, releases: [{ name: VERSION_NAME, versionCodes: [VERSION_CODE], status: 'completed', releaseNotes: [{ language: 'sq', text: notes }] }] }, auth),
    method: 'PUT',
  });
  // A version that Google is still reviewing is never thrown out: then this stops with an error.
  await call('Sending the version', `${edits}/${id}:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW`, { method: 'POST', headers: auth });
  console.log(`Version ${VERSION_NAME} is sent to the closed test. Google reviews it first.`);
}
