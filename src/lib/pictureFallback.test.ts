import { expect, it } from 'vitest';
import { figures } from '../data/figures';
import { olderPictures } from './olderPictures';

it('has an AVIF and a WebP file for every picture of a figure', () => {
  for (const [id, figure] of Object.entries(figures)) {
    for (const picture of [figure!.sheet, figure!.still]) {
      expect(picture, id).toMatch(/\.avif/);
      expect(olderPictures.get(picture), id).toMatch(/\.webp/);
    }
  }
});
