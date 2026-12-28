import { useLayoutEffect } from 'react';

/** The topics with a look of their own. Their colors are in styles.css, under "Rooms". */
export type Room = 'account' | 'you' | 'body' | 'goal' | 'experience' | 'place' | 'week' | 'health' | 'training' | 'calendar' | 'progress' | 'sleep' | 'food' | 'program';

/** Gives the whole page the background of a topic while this is on screen. The color of the sport still marks what is chosen. */
export function useRoom(room: Room) {
  useLayoutEffect(() => {
    document.documentElement.dataset.room = room;
    return () => { delete document.documentElement.dataset.room; };
  }, [room]);
}
