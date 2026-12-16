import { ChevronLeft, ChevronRight } from 'lucide-react';

function getPages(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  if (current > 3) pages.push('left-ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (current < total - 2) pages.push('right-ellipsis');
  pages.push(total);
  return pages;
}

export default function Paginator({ page, pageCount, onChange, total, perPage = 8, label = 'éléments' }) {
  if (!total) return null;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);

  return (
    <div className="table-foot">
      <span className="pagination-info">
        <strong>{from}–{to}</strong> sur <strong>{total}</strong> {label}
      </span>
      {pageCount > 1 && (
        <nav className="pagination" aria-label="Pagination">
          <button
            type="button"
            className="page-btn"
            onClick={() => onChange(page - 1)}
            disabled={page <= 1}
            aria-label="Page précédente"
          >
            <ChevronLeft size={16} />
          </button>
          {getPages(page, pageCount).map((item) =>
            typeof item === 'number' ? (
              <button
                key={item}
                type="button"
                className={`page-btn ${item === page ? 'active' : ''}`}
                onClick={() => onChange(item)}
                aria-current={item === page ? 'page' : undefined}
              >
                {item}
              </button>
            ) : (
              <span key={item} className="page-ellipsis">
                …
              </span>
            )
          )}
          <button
            type="button"
            className="page-btn"
            onClick={() => onChange(page + 1)}
            disabled={page >= pageCount}
            aria-label="Page suivante"
          >
            <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </div>
  );
}
