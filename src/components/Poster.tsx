import type { CSSProperties, ReactNode } from 'react';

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
  children?: ReactNode;
}

/** The top of a page: its color, its object, its name and one line. */
export function Poster({ title, image, hero, size = [240, 420], out = [40, 0], className = '', children }: Props) {
  const place = { '--size': `${size[0]}px`, '--size-wide': `${size[1]}px`, '--out': `${out[0]}px`, '--out-wide': `${-out[1]}px` } as CSSProperties;
  return (
    <header className={`poster poster--page ${className}`.trim()} style={place}>
      <img src={image} alt="" fetchPriority="high" />
      <h1>{title}</h1>
      {hero !== undefined && <div className="poster__hero">{hero}</div>}
      {children}
    </header>
  );
}
