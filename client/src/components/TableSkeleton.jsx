export default function TableSkeleton({ rows = 6, columns = 5 }) {
  return (
    <div className="table-skeleton" style={{ '--cols': columns }} aria-hidden="true">
      {Array.from({ length: rows }).map((_, row) => (
        <div className="table-skeleton-row" key={row}>
          {Array.from({ length: columns }).map((__, col) => (
            <div
              key={col}
              className="skeleton"
              style={{
                height: 14,
                width: col === 0 ? '68%' : col === columns - 1 ? '60%' : '48%',
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
