import { useId, useState } from 'react';
import { formatRate } from '../utils/format.js';

const W = 720;
const H = 252;
const PAD = { left: 40, right: 18, top: 18, bottom: 36 };
const TICKS = [0, 25, 50, 75, 100];

function smoothPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export default function TrendChart({ data = [] }) {
  const [hover, setHover] = useState(null);
  const gradientId = `trend-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const points = data.map((item, index) => {
    const rate = Math.max(0, Math.min(100, Number(item.rate) || 0));
    return {
      ...item,
      x: data.length === 1 ? PAD.left + innerW / 2 : PAD.left + (innerW * index) / (data.length - 1),
      y: PAD.top + innerH * (1 - rate / 100),
    };
  });

  const line = smoothPath(points);
  const area = points.length
    ? `${line} L ${points[points.length - 1].x} ${PAD.top + innerH} L ${points[0].x} ${PAD.top + innerH} Z`
    : '';

  const active = hover !== null ? points[hover] : null;

  return (
    <div className="trend-chart">
      <svg
        className="chart-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Évolution du taux de présence sur les 7 derniers jours ouvrés"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
          </linearGradient>
        </defs>

        {TICKS.map((tick) => {
          const y = PAD.top + innerH * (1 - tick / 100);
          return (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y}
                y2={y}
                stroke="#E5EEEC"
                strokeWidth="1"
                strokeDasharray={tick === 0 ? undefined : '4 5'}
              />
              <text x={PAD.left - 10} y={y + 4} textAnchor="end" className="chart-axis">
                {tick}%
              </text>
            </g>
          );
        })}

        {area && <path d={area} fill={`url(#${gradientId})`} />}
        {line && (
          <path d={line} fill="none" stroke="#0E8075" strokeWidth="2.8" strokeLinecap="round" />
        )}

        {points.map((point, index) => {
          const isActive = hover === index;
          return (
            <g key={point.date}>
              {isActive && (
                <line
                  x1={point.x}
                  x2={point.x}
                  y1={PAD.top}
                  y2={PAD.top + innerH}
                  stroke="#9FCFC7"
                  strokeWidth="1.2"
                  strokeDasharray="3 4"
                />
              )}
              <circle
                cx={point.x}
                cy={point.y}
                r={isActive ? 6 : 4.4}
                fill="#FFFFFF"
                stroke="#0E8075"
                strokeWidth={isActive ? 3.4 : 2.6}
              />
              <text x={point.x} y={H - 11} textAnchor="middle" className="chart-axis chart-x">
                {point.label}
              </text>
              <rect
                x={point.x - Math.min(48, innerW / Math.max(points.length, 1) / 2)}
                y={PAD.top}
                width={Math.min(96, innerW / Math.max(points.length, 1))}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHover(index)}
                style={{ cursor: 'pointer' }}
              />
            </g>
          );
        })}
      </svg>

      {active && (
        <div
          className="chart-tooltip"
          style={{
            left: `${(active.x / W) * 100}%`,
            top: `${(active.y / H) * 100}%`,
          }}
        >
          <strong>{active.fullLabel}</strong>
          <span>
            <b>{formatRate(active.rate)}</b> de présence
          </span>
          <small>
            {active.present + active.late} présents sur {active.marked} pointés
          </small>
        </div>
      )}
    </div>
  );
}
