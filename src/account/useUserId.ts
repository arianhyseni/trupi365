import { useAuth } from './AuthProvider';

/** The signed-in member. Only for what is behind MembersOnly. */
export function useUserId(): string {
  const { user } = useAuth();
  if (!user) throw new Error('Not signed in');
  return user.id;
}
