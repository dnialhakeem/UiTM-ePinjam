import React from 'react';

interface QrCodeSvgProps {
  value: string;
  className?: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, className = 'w-44 h-44 text-on-surface' }) => {
  // Deterministic pseudo-random matrix seeded from booking reference / pickup code
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinderArea = (r: number, c: number) => {
    const topLeft = r < 7 && c < 7;
    const topRight = r < 7 && c >= size - 7;
    const bottomLeft = r >= size - 7 && c < 7;
    return topLeft || topRight || bottomLeft;
  };

  const modules: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinderArea(r, c)) continue;
      // Timing patterns
      if (r === 6 || c === 6) {
        if ((r + c) % 2 === 0) modules.push({ r, c });
        continue;
      }
      const cellHash = Math.imul(hash ^ (r * 31 + c * 17), 2654435761) >>> 0;
      if (cellHash % 100 < 48) {
        modules.push({ r, c });
      }
    }
  }

  const cell = 4;
  const offset = 6;

  return (
    <svg
      aria-label={`Kod QR ${value}`}
      className={className}
      fill="currentColor"
      viewBox="0 0 96 96"
    >
      {/* Top-Left Finder */}
      <path d="M6,6 h28 v28 h-28 z M10,10 v20 h20 v-20 z M14,14 h12 v12 h-12 z" />
      {/* Top-Right Finder */}
      <path d="M62,6 h28 v28 h-28 z M66,10 v20 h20 v-20 z M70,14 h12 v12 h-12 z" />
      {/* Bottom-Left Finder */}
      <path d="M6,62 h28 v28 h-28 z M10,66 v20 h20 v-20 z M14,70 h12 v12 h-12 z" />
      {modules.map((m) => (
        <rect
          key={`${m.r}-${m.c}`}
          x={offset + m.c * cell}
          y={offset + m.r * cell}
          width={cell}
          height={cell}
          rx={0.4}
        />
      ))}
    </svg>
  );
};
