import { useEffect, useState } from 'react';
import { useAuth } from '../account/AuthProvider';
import { supabase } from '../account/supabase';
import { lang } from '../i18n';

/** The message from the admin panel, above a member's week. The database gives it out only while it runs. In English, there is one only when an admin wrote it. */
export function Announcement() {
  const userId = useAuth().user?.id;
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    supabase.rpc(lang === 'en' ? 'current_announcement_english' : 'current_announcement').then(({ data }) => setText(data as string | null));
  }, [userId]);

  if (!text) return null;
  return <div className="gutter"><p className="announcement container">{text}</p></div>;
}
