const light = import.meta.glob<string>('../assets/figures/*-still.avif', { eager: true, query: '?url&no-inline', import: 'default' });
const older = import.meta.glob<string>('../assets/figures/*-still.webp', { eager: true, query: '?url&no-inline', import: 'default' });

/** The WebP copy of each AVIF picture, by address. */
export const olderPictures = new Map(Object.entries(light).map(([path, url]) => [url, older[path.replace(/avif$/, 'webp')]]));
