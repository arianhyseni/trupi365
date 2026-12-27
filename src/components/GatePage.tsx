import type { ReactNode } from 'react';
import logo from '../assets/objects/logo.webp';

/** The way into the site: a form inside the open logo. */
export function GatePage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="poster gate">
      <title>{`${title}, Trupi365`}</title>
      <img src={logo} alt="" />
      <div className="gate__door">
        <h1>{title}</h1>
        {children}
      </div>
    </section>
  );
}
