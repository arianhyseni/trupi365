/** Browsers from before AVIF, such as an iPhone with iOS 15, get the WebP copy of a figure. The app has no copies, because Android updates its browser. */
export async function olderPicture(url: string): Promise<string | undefined> {
  if (import.meta.env.MODE === 'app') return undefined;
  return (await import('./olderPictures')).olderPictures.get(url);
}

/** Changes the pictures on the page that could not be shown. */
export function replaceFailedPictures() {
  const replace = async (image: HTMLImageElement) => {
    const failed = image.getAttribute('src');
    if (!failed?.endsWith('.avif')) return;
    const older = await olderPicture(failed).catch(() => undefined);
    if (older && image.getAttribute('src') === failed) image.src = older;
  };
  // This event does not bubble, so it is caught on the way down.
  document.addEventListener('error', ({ target }) => { if (target instanceof HTMLImageElement) void replace(target); }, true);
  // The pictures of a page that the build wrote may have failed before the app started.
  for (const image of document.images) if (image.complete && image.naturalWidth === 0) void replace(image);
}
