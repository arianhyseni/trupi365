import { Suspense } from 'react';
import { lazyPart } from '../lib/lazyPart';

// The list of all pictures loads after the page itself.
const Still = lazyPart(() => import('./Still').then((part) => part.Still));

export const ExerciseStill = ({ id }: { id: string }) => <span className="still"><Suspense><Still id={id} /></Suspense></span>;
