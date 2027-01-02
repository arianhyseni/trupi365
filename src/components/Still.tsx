import { figures } from '../data/figures';
import { bodyAreas } from '../data/bodyAreas';
import swimming from '../assets/sports/swimming-small.webp';
import { memberExercise } from '../data/memberExercises';

/** A small picture of an exercise. One that a member added shows the part of the body it trains. Others without a picture leave the square empty. */
export function Still({ id }: { id: string }) {
  if (figures[id]) return <img src={figures[id].still} alt="" width="440" height="550" loading="lazy" />;
  // Swimming has no figure, but its program is saved to the calendar.
  if (id === 'free') return <img className="still__area" src={swimming} alt="" width="360" height="360" loading="lazy" />;
  const own = memberExercise(id);
  const area = own && bodyAreas.find((a) => a.muscles.includes(own.main[0]));
  return area ? <img className="still__area" src={area.image} alt="" width="360" height="360" loading="lazy" /> : null;
}
