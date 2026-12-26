import type { ReactNode } from 'react';

/** A line that opens to show more. Several of them go in a "folds" block. */
export const More = ({ title, children }: { title: string; children: ReactNode }) => <details><summary>{title}</summary><div>{children}</div></details>;
