/**
 * Read an uploaded image, downscale it and re-encode so portfolios stay small
 * enough to store, export and share. Keeps PNG for images with transparency
 * (logos), JPEG/WebP otherwise.
 */
export async function processImage(file, { maxSize = 1800, quality = 0.84 } = {}) {
  if (!file || !file.type.startsWith('image/')) throw new Error('That file is not an image.');
  if (file.size > 25 * 1024 * 1024) throw new Error('Image is larger than 25 MB.');

  // SVGs are vector — keep as-is.
  if (file.type === 'image/svg+xml') return readAsDataURL(file);

  const dataUrl = await readAsDataURL(file);
  const img = await loadImage(dataUrl);
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  const keepAlpha = file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/gif';
  if (keepAlpha && hasTransparency(ctx, w, h)) {
    const png = canvas.toDataURL('image/png');
    // Large transparent images: try webp which keeps alpha but compresses better
    if (png.length > 600_000) {
      const webp = canvas.toDataURL('image/webp', quality);
      if (webp.startsWith('data:image/webp')) return webp;
    }
    return png;
  }
  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp') && webp.length < dataUrl.length * 1.2) return webp;
  return canvas.toDataURL('image/jpeg', quality);
}

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('Could not read the file.'));
    r.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The image could not be decoded.'));
    img.src = src;
  });
}

function hasTransparency(ctx, w, h) {
  try {
    const step = Math.max(1, Math.floor((w * h) / 40000));
    const data = ctx.getImageData(0, 0, w, h).data;
    for (let i = 3; i < data.length; i += 4 * step) if (data[i] < 250) return true;
  } catch {
    /* tainted */
  }
  return false;
}

/** Turn a YouTube / Vimeo / Loom / direct video URL into an embeddable source. */
export function parseVideo(url = '') {
  const u = url.trim();
  if (!u) return null;
  let m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  if (m) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${m[1]}`, provider: 'YouTube' };
  m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (m) return { kind: 'iframe', src: `https://player.vimeo.com/video/${m[1]}`, provider: 'Vimeo' };
  m = u.match(/loom\.com\/(?:share|embed)\/([\w]+)/i);
  if (m) return { kind: 'iframe', src: `https://www.loom.com/embed/${m[1]}`, provider: 'Loom' };
  if (/\.(mp4|webm|ogg)(\?|$)/i.test(u)) return { kind: 'video', src: u, provider: 'Video file' };
  return { kind: 'unknown', src: u };
}

export function mapEmbed(address = '', zoom = 13) {
  if (!address.trim()) return '';
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=${zoom}&output=embed`;
}
