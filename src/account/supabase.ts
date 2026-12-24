import { createClient } from '@supabase/supabase-js';

// Both values are public by design: the database rules decide what each member can reach.
const url = import.meta.env.VITE_SUPABASE_URL ?? 'https://hqwovilllsloxhidvhkk.supabase.co';
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_N9mJxV8zNCcpkXZ1-U7UKw_MKjfvElh';

export const supabase = createClient(url, publishableKey);
