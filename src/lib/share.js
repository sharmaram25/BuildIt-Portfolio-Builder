// Serverless sharing: the whole project is compressed into the URL fragment.
// Fragments are never sent to a server, so shared portfolios stay private to whoever has the link.

const toB64Url = (bytes) => {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromB64Url = (str) => {
  const clean = str.replace(/[^A-Za-z0-9_-]/g, ''); // tolerate line breaks / spaces added by chat apps
  const b64 = clean.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((clean.length + 3) % 4);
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
  let bytes;
  try {
    bytes = fromB64Url(payload.slice(1));
    if (kind === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    else if (kind !== 'j') throw new Error('bad kind');
  } catch {
    throw new Error('This share link is incomplete or damaged.');
  }
  let data;
  try {
    data = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error('This share link is incomplete or damaged.');
  }
  if (!data?.project?.sections) throw new Error('This share link is damaged or incomplete.');
  return data.project;
}

/** True when the app is running on this computer, so links to it won't open anywhere else. */
export function isPrivateOrigin(hostname = window.location.hostname) {
  return /^(localhost|127\.\d+\.\d+\.\d+|\[?::1\]?|0\.0\.0\.0|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|.*\.local)$/i.test(hostname) || window.location.protocol === 'file:';
}

/** Root-relative link that works on any static host (see main.jsx). */
export const appLink = (path) => `${window.location.origin}/?go=${encodeURI(path)}`;

// ---------------------------------------------------------------- image slimming
const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** Re-encode an uploaded image small enough to travel inside a link. */
async function slimImage(dataUrl, maxSize) {
  try {
    const img = await loadImage(dataUrl);
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    // Keep transparency (logos) when the image has any
    let alpha = false;
    if (/^data:image\/(png|webp|gif|svg)/.test(dataUrl)) {
      const px = ctx.getImageData(0, 0, w, h).data;
      for (let i = 3; i < px.length; i += 16) if (px[i] < 250) { alpha = true; break; }
    }
    let out = alpha ? canvas.toDataURL('image/webp', 0.7) : canvas.toDataURL('image/jpeg', 0.66);
    if (alpha && !out.startsWith('data:image/webp')) out = canvas.toDataURL('image/png');
    return out.length < dataUrl.length ? out : dataUrl;
  } catch {
    return dataUrl;
  }
}

/** Copy of the project with every uploaded image shrunk for sharing. */
export async function slimProject(project, maxSize = 720) {
  const cache = new Map();
  const walk = async (v) => {
    if (typeof v === 'string') {
      if (!v.startsWith('data:image/') || v.length < 24_000) return v;
      if (!cache.has(v)) cache.set(v, slimImage(v, maxSize));
      return cache.get(v);
    }
    if (Array.isArray(v)) return Promise.all(v.map(walk));
    if (v && typeof v === 'object') {
      const out = {};
      for (const [k, x] of Object.entries(v)) out[k] = await walk(x);
      return out;
    }
    return v;
  };
  return walk(project);
}

export async function buildShareLink(project, { slim = true } = {}) {
  const src = slim ? await slimProject(project) : project;
  const payload = await encodeProject(src);
  return {
    url: `${window.location.origin}/?view#${payload}`,
    length: payload.length,
    hasUploads: JSON.stringify(project).includes('data:image'),
    privateOrigin: isPrivateOrigin(),
  };
}
