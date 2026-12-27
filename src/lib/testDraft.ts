import type { TestResult } from './startTest';

/** A test that is not finished, so that nobody has to start again after looking at another app. It is gone when the tab closes. */
export interface TestDraft {
  result: TestResult;
  at: number;
}

const key = (userId: string) => `trupi365:testi:${userId}`;

export function readTestDraft(userId: string, today: string): TestDraft | null {
  try {
    const draft: TestDraft | null = JSON.parse(sessionStorage.getItem(key(userId)) ?? 'null');
    return draft?.result.taken_on === today ? draft : null;
  } catch {
    return null;
  }
}

export function keepTestDraft(userId: string, draft: TestDraft | null) {
  try {
    if (draft) sessionStorage.setItem(key(userId), JSON.stringify(draft));
    else sessionStorage.removeItem(key(userId));
  } catch {
    // The test then lasts only while the page is open.
  }
}
