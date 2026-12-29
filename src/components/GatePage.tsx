import type { ReactNode } from 'react';
import logo from '../assets/objects/logo.webp';

/** The way into the site: a form inside the open logo. */
export function GatePage({ title, head, children }: { title: string; /** For the pages that search engines may show. */ head?: ReactNode; children: ReactNode }) {
  return (
    <section className="poster gate">
      {head ?? <title>{`${title}, Trupi365`}</title>}
      <img src={logo} alt="" />
      <div className="gate__door">
        <h1>{title}</h1>
        {children}
      </div>
    </section>
  );
}
