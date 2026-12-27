import { shortWeekdays, weekdays } from '../data/plans';

interface Props {
  label: string;
  /** The weekdays that are chosen. 0 is Monday. */
  days: readonly number[];
  onPress: (day: number) => void;
}

/** Chooses the days to train, on the same columns as "Java ime": a press makes a day tall for training, or low for rest. */
export function DayChoice({ label, days, onPress }: Props) {
  return (
    <div className="day-columns day-columns--choice" role="group" aria-label={label}>
      {weekdays.map((name, day) => {
        const training = days.includes(day);
        return (
          <button key={name} type="button" aria-label={name} aria-pressed={training} data-training={training} onClick={() => onPress(day)}>
            <b>{shortWeekdays[day]}</b>
            <svg viewBox="0 0 32 32" data-state={training ? 'planned' : 'rest'} aria-hidden="true">
              <path d={training ? 'M11.5 16h9M7 8.5h4.5v15H7ZM25 8.5h-4.5v15H25ZM3 13v6M29 13v6' : 'M25 18.6A9.6 9.6 0 0 1 12.8 6.4 9.6 9.6 0 1 0 25 18.6Z'} />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
