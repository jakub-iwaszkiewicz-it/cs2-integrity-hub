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
  const center = 220;
  const radius = 126;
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
      <svg viewBox="0 0 440 440" width={size} height={size} className="w-full h-auto max-w-[440px]" role="img" aria-label={`Radar chart: ${primaryLabel}. ${data.map(d=>`${d.label}: ${d.value}${d.secondaryValue !== undefined ? `, ${secondaryLabel}: ${d.secondaryValue}` : ""}`).join("; ")}`}>
        {/* Background webs */}
        {levels.map((lvl) => {
          const gridPoints = data.map((_, i) => getCoordinates(100 * lvl, i));
          return (
            <polygon
              key={`grid-${lvl}`}
              points={gridPoints.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="currentColor"
              className="text-neutral-700"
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
              className="text-neutral-700"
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
          const labelPoint = getCoordinates(121, i);
          // Centered two-line labels leave room inside the fixed viewBox.
          const x = Math.max(55, Math.min(385, labelPoint.x));

          return (
            <text
              key={`label-${i}`}
              x={x}
              y={labelPoint.y - 5}
              textAnchor="middle"
              className="text-[13px] font-mono fill-neutral-300 select-none"
            >
              <tspan x={x}>{d.label}</tspan>
              <tspan x={x} dy="16" className="fill-neutral-200">{d.value}{d.secondaryValue !== undefined ? ` / ${d.secondaryValue}` : ''}</tspan>
            </text>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap justify-center items-center gap-4 mt-1 text-sm font-mono text-neutral-400">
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
