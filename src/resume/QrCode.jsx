import { useMemo } from 'react';
import qrcode from 'qrcode-generator';

/** Crisp vector QR code (prints sharply at any size). Includes the required quiet zone. */
export default function QrCode({ value, size = '4.6em', color = '#16181d', label }) {
  const qr = useMemo(() => {
    if (!value) return null;
    try {
      const q = qrcode(0, 'M');
      q.addData(value);
      q.make();
      const n = q.getModuleCount();
      let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
      return { d, n: n + 4 };
    } catch {
      return null;
    }
  }, [value]);
  if (!qr) return null;
  return (
    <svg viewBox={`0 0 ${qr.n} ${qr.n}`} width={size} height={size} role="img" aria-label={label || `QR code linking to ${value}`} shapeRendering="crispEdges" style={{ display: 'block', background: '#fff' }}>
      <path d={qr.d} fill={color} />
    </svg>
  );
}
