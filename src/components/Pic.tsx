import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router';
import type { PageName } from '../data/pages';

interface Look {
  /** Which page's color it has. */
  colors: PageName;
  image: string;
  /** How wide the picture is, in pixels. */
  size?: number;
  /** A small line above the title. */
  label?: ReactNode;
  title: ReactNode;
  /** Something waits here for the member. */
  waiting?: boolean;
}

const Face = ({ image, size = 200, label, title, waiting }: Omit<Look, 'colors'>) => (
  <>
    <img src={image} alt="" loading="lazy" style={{ width: size }} />
    {label && <small>{waiting && <i className="pic__dot" />}{label}</small>}
    <b>{title}</b>
  </>
);

/** A large square with a picture, in the color of the page it belongs to. Several of them go in a "pics" block. */
export const Pic = ({ colors, image, size, label, title, waiting, ...button }: Look & Omit<ComponentProps<'button'>, 'children' | 'title'>) => <button type="button" className="pic" data-colors={colors} {...button}><Face {...{ image, size, label, title, waiting }} /></button>;
export const PicLink = ({ colors, image, size, label, title, waiting, ...link }: Look & Omit<ComponentProps<typeof Link>, 'children' | 'title'>) => <Link className="pic" data-colors={colors} {...link}><Face {...{ image, size, label, title, waiting }} /></Link>;
