import { createClient } from '@supabase/supabase-js';

// Both values are public by design: the database rules decide what each member can reach.
const url = import.meta.env.VITE_SUPABASE_URL ?? 'https://hqwovilllsloxhidvhkk.supabase.co';
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'PUBLISHABLE_KEY';

export const supabase = createClient(url, publishableKey);
