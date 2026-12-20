export default function Pagination({ page, pages, total, onChange }) {
  if (!total) return null;
  return (
    <div className="pagination">
      <span>{total} result{total === 1 ? '' : 's'}</span>
      <div>
        <button className="btn small" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
        <span className="page-num">Page {page} of {pages}</span>
        <button className="btn small" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
      </div>
    </div>
  );
}
