import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import type { PageLink } from '../data/pages';
import { Icon } from './Icon';

interface Props {
  title: string;
  /** The object of the page, cut out. */
  image: string;
  /** One large number or word. */
  hero?: ReactNode;
  /** How wide the object is on a phone and on a computer, and how far it stands over the edge, in pixels. */
  size?: [phone: number, wide: number];
  out?: [phone: number, wide: number];
  className?: string;
  /** The page above this one, for pages that are not in the menu. */
  back?: PageLink;
  children?: ReactNode;
}

/** The way to the page above this one. */
export const BackTo = ({ page }: { page: PageLink }) => <Link className="button button--quiet button--small poster__back" to={page.to}><Icon name="back" />{page.name}</Link>;

/** The top of a page: its color, its object, its name and one line. */
export function Poster({ title, image, hero, size = [240, 420], out = [40, 0], className = '', back, children }: Props) {
  const place = { '--size': `${size[0]}px`, '--size-wide': `${size[1]}px`, '--out': `${out[0]}px`, '--out-wide': `${-out[1]}px` } as CSSProperties;
  return (
    <header className={`poster poster--page ${className}`.trim()} style={place}>
      <img src={image} alt="" fetchPriority="high" />
      <h1>{title}</h1>
      {hero !== undefined && <div className="poster__hero">{hero}</div>}
      {children}
      {back && <BackTo page={back} />}
    </header>
  );
}
