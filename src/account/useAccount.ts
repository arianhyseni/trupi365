import { loadAccount } from './data';
import { useMine } from './useMine';

/** Loads the signed-in member's saved answers. */
export function useAccount({ remembered = false } = {}) {
  const { value: account, error, reload } = useMine('account', loadAccount, remembered);
  return { account, error, reload };
}
