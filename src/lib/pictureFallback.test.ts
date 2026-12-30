import { expect, it } from 'vitest';
import { figures } from '../data/figures';
import { olderPictures } from './olderPictures';

it('has a moving picture, and a still one in both kinds, for every figure', () => {
  for (const [id, figure] of Object.entries(figures)) {
    expect(figure!.sheet, id).toMatch(/\.webp/);
    expect(figure!.still, id).toMatch(/\.avif/);
    expect(olderPictures.get(figure!.still), id).toMatch(/\.webp/);
  }
});
