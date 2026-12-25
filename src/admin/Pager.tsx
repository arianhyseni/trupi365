import { useSearchParams } from 'react-router';

export const PAGE = 25;

/** The page number in the address, from 1. */
export const pageOf = (params: URLSearchParams) => Math.max(1, Math.floor(Number(params.get('faqja'))) || 1);

/** Changes one value in the address. Any change but the page starts again on the first page. */
export function useAddress() {
  const [params, setParams] = useSearchParams();
  const change = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (name !== 'faqja') next.delete('faqja');
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  };
  return { params, change };
}

export function Pager({ total }: { total: number }) {
  const { params, change } = useAddress();
  const page = pageOf(params);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  if (pages === 1) return null;
  return (
    <nav className="admin__pages" aria-label="Faqet">
      <button type="button" className="button button--quiet" disabled={page <= 1} onClick={() => change('faqja', String(page - 1))}>Mbrapa</button>
      <span>Faqja {page} nga {pages}</span>
      <button type="button" className="button button--quiet" disabled={page >= pages} onClick={() => change('faqja', String(page + 1))}>Tjetra</button>
    </nav>
  );
}

/** Filters that come from the overview. Pressing one removes it. */
export function ChosenFilters({ filters }: { filters: { name: string; label: string }[] }) {
  const { change } = useAddress();
  if (filters.length === 0) return null;
  return (
    <div className="admin__chosen">
      {filters.map((f) => (
        <button key={f.name} type="button" className="button button--quiet" aria-label={`Hiqe filtrin ${f.label}`} onClick={() => change(f.name, '')}>
          {f.label}<span aria-hidden="true">×</span>
        </button>
      ))}
    </div>
  );
}
