// Serverless sharing: the whole project is compressed into the URL fragment.
// Fragments are never sent to a server, so shared portfolios stay private to whoever has the link.

const toB64Url = (bytes) => {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromB64Url = (str) => {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

async function pipe(bytes, Stream) {
  const stream = new Blob([bytes]).stream().pipeThrough(Stream);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export const canCompress = () => typeof CompressionStream !== 'undefined';

export async function encodeProject(project) {
  const json = new TextEncoder().encode(JSON.stringify({ v: 2, project }));
  if (!canCompress()) return 'j' + toB64Url(json);
  return 'z' + toB64Url(await pipe(json, new CompressionStream('deflate-raw')));
}

export async function decodeProject(payload) {
  if (!payload) throw new Error('This link is empty.');
  const kind = payload[0];
  let bytes = fromB64Url(payload.slice(1));
  if (kind === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  else if (kind !== 'j') throw new Error('This share link is not valid.');
  const data = JSON.parse(new TextDecoder().decode(bytes));
  if (!data?.project?.sections) throw new Error('This share link is damaged or incomplete.');
  return data.project;
}

export async function buildShareLink(project) {
  const payload = await encodeProject(project);
  return { url: `${window.location.origin}/view#${payload}`, length: payload.length, hasUploads: JSON.stringify(project).includes('data:image') };
}
