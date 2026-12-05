import type { PageInfo } from '../lib/types.ts';

export default function CurrentPage({ page }: { page: PageInfo | null }) {
  return (
    <section className="section page-section" aria-label="Current page">
      <div className="section-label">Current page</div>
      {page === null ? (
        <div className="muted">读取当前页面…</div>
      ) : (
        <>
          <div className="page-title" title={page.title}>{page.title}</div>
          <div className="page-meta">
            <span className="mono">{page.supported ? page.hostname : '不支持的页面'}</span>
            <span className="muted">尚未捕获</span>
          </div>
        </>
      )}
    </section>
  );
}
