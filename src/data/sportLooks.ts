import type { Sport } from '../account/options';
import aerobics from '../assets/sports/aerobics.webp';
import crossfit from '../assets/sports/crossfit.webp';
import fitness from '../assets/sports/fitness.webp';
import hiit from '../assets/sports/hiit.webp';
import other from '../assets/sports/other.webp';
import swimming from '../assets/sports/swimming.webp';

export interface SportLook {
  /** Color of the page while this sport is chosen, as an OKLCH hue. */
  hue: number;
  image: string;
  alt: string;
  /** Finishes "Vazhdo me ...". */
  withName: string;
  /** For the narrow row of names on the first page, when the full name is too long. */
  shortName?: string;
  text: string;
  muscles: string;
  /** Size and place of the figure. The place of the label is for wide screens, on phones it stands in the corner.
   *  `widest` caps the height by the width of the phone, for figures that reach far to the sides. */
  place: { height: string; wideHeight: string; top: string; widest?: string; label: { left?: string; right?: string; top: string } };
  /** The figure lies or floats, so its lower edge does not fade out. */
  whole?: boolean;
}

// Draft texts. The muscles still need the trainer's approval.
export const sportLooks: Record<Sport, SportLook> = {
  fitness: {
    hue: 240, image: fitness, alt: 'Figurë që shtyn dy pesha dore mbi kokë', withName: 'fitnes',
    text: 'Forcë dhe formë, me pesha ose me trupin tënd.', muscles: 'Supet, krahët',
    place: { widest: '126vw', height: '122%', wideHeight: '116%', top: '1%', label: { left: '14px', top: '52%' } },
  },
  aerobics: {
    hue: 352, image: aerobics, alt: 'Figurë që ngre gjurin me ritëm', withName: 'aerobi',
    text: 'Lëvizje me ritëm, për zemrën dhe frymëmarrjen.', muscles: 'Kofshët, barku',
    place: { widest: '112vw', height: '106%', wideHeight: '104%', top: '3%', label: { right: '18px', top: '80%' } },
  },
  hiit: {
    hue: 288, image: hiit, alt: 'Figurë që vrapon shpejt', withName: 'HIIT',
    text: 'Punë e shkurtër dhe e fortë, me pushime të matura.', muscles: 'Kofshët, vithet', whole: true,
    place: { widest: '102vw', height: '94%', wideHeight: '104%', top: '3%', label: { right: '18px', top: '78%' } },
  },
  crossfit: {
    hue: 262, image: crossfit, alt: 'Figurë që shtyn shtangën mbi kokë', withName: 'stërvitje funksionale', shortName: 'Funksionale',
    text: 'Forcë dhe kondicion bashkë, në raunde.', muscles: 'Supet, kofshët',
    place: { widest: '104vw', height: '92%', wideHeight: '100%', top: '4%', label: { left: '14px', top: '50%' } },
  },
  swimming: {
    hue: 208, image: swimming, alt: 'Figurë që noton', withName: 'not',
    text: 'Teknikë dhe qëndrueshmëri, metër pas metri.', muscles: 'Shpina, supet', whole: true,
    place: { widest: '122vw', height: '98%', wideHeight: '94%', top: '1%', label: { right: '18px', top: '68%' } },
  },
  other: {
    hue: 182, image: other, alt: 'Figurë që shtrihet anash', withName: 'një sport tjetër',
    text: 'Lëvizshmëri, zgjatje ose një sport që nuk e sheh këtu.', muscles: 'Anët e trupit',
    place: { height: '120%', wideHeight: '114%', top: '2%', label: { right: '18px', top: '62%' } },
  },
};
