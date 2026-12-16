export default function DonutChart({
  segments = [],
  total = 0,
  centerValue,
  centerLabel,
  size = 178,
  stroke = 16,
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const visible = segments.filter((segment) => segment.value > 0);
  let accumulated = 0;

  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label="Répartition des statuts de présence du jour"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#EDF3F1"
          strokeWidth={stroke}
        />
        {total > 0 &&
          visible.map((segment) => {
            const length = (segment.value / total) * circumference;
            const gap = visible.length > 1 ? Math.min(3, length * 0.18) : 0;
            const dash = Math.max(length - gap, 0.5);
            const offset = accumulated;
            accumulated += length;
            return (
              <circle
                key={segment.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
          })}
      </svg>
      <div className="donut-center">
        <strong>{centerValue}</strong>
        <span>{centerLabel}</span>
      </div>
    </div>
  );
}
