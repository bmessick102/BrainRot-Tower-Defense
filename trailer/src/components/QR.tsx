// A QR code drawn as SVG squares (the `qrcode` package builds the matrix). The trailer's end card uses it for the
// live game's address; scripts/check-qr.mjs decodes a rendered still to prove it scans.
import React from 'react';
import QRCode from 'qrcode';

export const PLAY_URL = 'https://bmessick102.github.io/BrainRot-Tower-Defense/';

export const QR: React.FC<{ text?: string; size: number; dark?: string; light?: string }> = ({ text = PLAY_URL, size, dark = '#1b1712', light = '#ffffff' }) => {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = qr.modules.size;
  const quiet = 4;
  const total = n + quiet * 2;
  const rects: React.ReactNode[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.modules.get(r, c)) rects.push(<rect key={`${r}-${c}`} x={c + quiet} y={r + quiet} width={1.02} height={1.02} />);
    }
  }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${total} ${total}`} shapeRendering="crispEdges" style={{ display: 'block' }}>
      <rect x={0} y={0} width={total} height={total} fill={light} />
      <g fill={dark}>{rects}</g>
    </svg>
  );
};
