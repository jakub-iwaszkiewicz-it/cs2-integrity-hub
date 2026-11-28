'use client';

import React from 'react';

interface RadarDataPoint {
  label: string;
  value: number; // 0 - 100
  secondaryValue?: number; // for comparison (0 - 100)
}

interface RadarChartProps {
  data: RadarDataPoint[];
  size?: number;
  primaryLabel?: string;
  secondaryLabel?: string;
}

export const RadarChart: React.FC<RadarChartProps> = ({
  data,
  size = 320,
  primaryLabel = 'Current Player',
  secondaryLabel,
}) => {
  const center = size / 2;
  const radius = (size / 2) - 65;
  const total = data.length;

  if (total < 3) return null;

  const angleStep = (Math.PI * 2) / total;

  // Grid levels (25%, 50%, 75%, 100%)
  const levels = [0.25, 0.5, 0.75, 1.0];

  const getCoordinates = (value: number, index: number, maxRadius = radius) => {
    const angle = index * angleStep - Math.PI / 2;
    const r = (value / 100) * maxRadius;
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);
    return { x, y };
  };

  const primaryPoints = data.map((d, i) => getCoordinates(d.value, i));
  const primaryPath = primaryPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';

  let secondaryPath = '';
  if (secondaryLabel && data.every((d) => d.secondaryValue !== undefined)) {
    const secondaryPoints = data.map((d, i) => getCoordinates(d.secondaryValue!, i));
    secondaryPath = secondaryPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
  }

  return (
    <div className="flex flex-col items-center w-full min-w-0">
      <svg viewBox={`-35 -15 ${size+70} ${size+30}`} width={size} height={size} className="max-w-full h-auto" role="img" aria-label={`Radar chart: ${primaryLabel}. ${data.map(d=>`${d.label}: ${d.value}${d.secondaryValue !== undefined ? `, ${secondaryLabel}: ${d.secondaryValue}` : ""}`).join("; ")}`}>
        {/* Background webs */}
        {levels.map((lvl) => {
          const gridPoints = data.map((_, i) => getCoordinates(100 * lvl, i));
          return (
            <polygon
              key={`grid-${lvl}`}
              points={gridPoints.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="currentColor"
              className="text-neutral-800"
              strokeWidth="1"
            />
          );
        })}

        {/* Axes lines */}
        {data.map((_, i) => {
          const endPoint = getCoordinates(100, i);
          return (
            <line
              key={`axis-${i}`}
              x1={center}
              y1={center}
              x2={endPoint.x}
              y2={endPoint.y}
              stroke="currentColor"
              className="text-neutral-800"
              strokeWidth="1"
            />
          );
        })}

        {/* Secondary Player Polygon (if comparing) */}
        {secondaryPath && (
          <path
            d={secondaryPath}
            fill="rgba(245, 158, 11, 0.15)"
            stroke="#f59e0b"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />
        )}

        {/* Primary Player Polygon */}
        <path
          d={primaryPath}
          fill="rgba(56, 189, 248, 0.18)"
          stroke="#38bdf8"
          strokeWidth="2"
        />

        {/* Data points */}
        {primaryPoints.map((p, i) => (
          <circle
            key={`dot-${i}`}
            cx={p.x}
            cy={p.y}
            r="3.5"
            className="fill-sky-400 stroke-neutral-950"
            strokeWidth="1.5"
          />
        ))}

        {/* Axis Labels */}
        {data.map((d, i) => {
          const labelPoint = getCoordinates(120, i);
          const isLeft = labelPoint.x < center - 10;
          const isRight = labelPoint.x > center + 10;
          const textAnchor = isLeft ? 'end' : isRight ? 'start' : 'middle';

          return (
            <text
              key={`label-${i}`}
              x={labelPoint.x}
              y={labelPoint.y + 4}
              textAnchor={textAnchor}
              className="text-[11px] font-mono fill-neutral-400 select-none"
            >
              {d.label} ({d.value})
            </text>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap justify-center items-center gap-4 mt-3 text-xs font-mono text-neutral-400">
        <div className="flex items-center gap-2">
          <span className="w-3 h-0.5 bg-sky-400" />
          <span>{primaryLabel}</span>
        </div>
        {secondaryLabel && (
          <div className="flex items-center gap-2">
            <span className="w-3 h-0.5 bg-amber-500 border-t border-dashed" />
            <span>{secondaryLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
};
