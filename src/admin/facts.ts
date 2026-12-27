import { createContext, useContext } from 'react';
import type { Announcement, Overview } from './data';

/** What the side menu shows beside the names. Null until it has loaded. */
export interface Facts {
  overview: Overview | null;
  announcement: Announcement | null;
  refresh: () => Promise<void>;
}

export const FactsContext = createContext<Facts>({ overview: null, announcement: null, refresh: async () => {} });
export const useFacts = () => useContext(FactsContext);
