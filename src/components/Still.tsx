import { figures } from '../data/figures';

/** A small picture of an exercise. Exercises without one leave the square empty. */
export const Still = ({ id }: { id: string }) => (figures[id] ? <img src={figures[id].still} alt="" width="440" height="550" loading="lazy" /> : null);
