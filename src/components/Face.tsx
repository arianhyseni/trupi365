import { avatarPicture } from '../data/avatars';

/** The chosen picture, or the first letter of the name. */
export function Face({ avatar, name }: { avatar: string | null; name: string }) {
  const picture = avatarPicture(avatar);
  return <span className="face" aria-hidden="true">{picture ? <img src={picture} alt="" width="320" height="320" /> : Array.from(name.trim())[0]?.toUpperCase()}</span>;
}
