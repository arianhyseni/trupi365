import { createClient } from '@supabase/supabase-js';
import { databaseUrl, publishableKey } from './database';

export const supabase = createClient(databaseUrl, publishableKey);
