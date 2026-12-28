import { useEffect, useState, type ReactNode } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import { useAuth } from '../account/AuthProvider';
import { useNewMessages } from '../account/chat';
import { supabase } from '../account/supabase';
import { useAdminRole } from '../account/useAdminRole';
import { Brand } from '../components/Brand';
import { FormError } from '../components/FormParts';
import { GatePage } from '../components/GatePage';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { ThemeSwitch } from '../components/ThemeSwitch';
import { ConnectPhone } from '../components/SecondStep';
import { Sheet } from '../components/Sheet';
import { library } from '../data/library';
import { t } from '../i18n';
import { todayIso } from '../lib/date';
import { NotFoundPage } from '../pages/NotFoundPage';
import './admin.css';
import { AdminIcon } from './AdminIcon';
import { AdminsPage } from './AdminsPage';
import { AnnouncementPage } from './AnnouncementPage';
import { loadAnnouncement, loadOverview, type AdminRole } from './data';
import { ExercisesPage } from './ExercisesPage';
import { FactsContext, useFacts } from './facts';
import { isShown } from './format';
import { KnowledgePage } from './KnowledgePage';
import { LogPage } from './LogPage';
import { MembersPage } from './MembersPage';
import { MessagesPage } from './MessagesPage';
import { OverviewPage } from './OverviewPage';
import { Initial, State, Tile } from './Parts';
import { groups, sectionOf, sections, type SectionName } from './sections';
import { TextsPage } from './TextsPage';
import { useLoad } from './useLoad';
import { WorkoutsPage } from './WorkoutsPage';

/** The admin panel. For everyone else the address does not exist. The database checks the role again on every call. */
export function AdminPages() {
  const role = useAdminRole();
  if (role === undefined) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (role === null) return <NotFoundPage />;
  return <Unlocked><Panel role={role} /></Unlocked>;
}

/** For admins the second step is not a choice: without it the database answers no admin function. With a phone connected, the sign-in has asked for the code already. */
function Unlocked({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    // Without an answer the phone is asked for, which shows what went wrong.
    supabase.auth.mfa.getAuthenticatorAssuranceLevel().then(({ data }) => setOpen(data?.currentLevel === 'aal2'), () => setOpen(false));
  }, []);
  if (open === null) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (!open) return <GatePage title={t('Hyrja e administratorit')}><ConnectPhone onDone={() => setOpen(true)}><p className="lead">{t('Paneli mbrohet me një hap të dytë: një kod nga telefoni yt. Kështu, askush nuk hyn vetëm me fjalëkalimin tënd.')}</p></ConnectPhone></GatePage>;
  return children;
}

const loadFacts = async () => {
  const [overview, announcement] = await Promise.all([loadOverview(), loadAnnouncement()]);
  return { overview, announcement };
};

function Panel({ role }: { role: AdminRole }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  // Read again in every section, so the numbers follow what was just done.
  const { data, reload } = useLoad(loadFacts, sectionOf(pathname)?.to);
  /** The address on which the other sections were opened. On another page they are closed again. */
  const [moreAt, setMoreAt] = useState<string | null>(null);
  const isSuper = role === 'super';
  const name: string | null = user?.user_metadata.first_name ?? null;
  const dock: SectionName[] = ['overview', 'messages', 'members', 'exercises'];

  return (
    <FactsContext value={{ overview: data?.overview ?? null, announcement: data?.announcement ?? null, refresh: reload }}>
      <div className="admin">
        <aside className="adm-side">
          <div>
            <Link className="adm-brand" to="/admin"><Brand /><b>Admin</b></Link>
            <nav aria-label={t('Paneli i administrimit')}>
              {groups.map((group) => (
                <div key={group.name}>
                  {group.name && <h2>{group.name}</h2>}
                  {group.list.map((s) => <SectionLink key={s} name={s} />)}
                </div>
              ))}
            </nav>
            <div className="adm-side__foot">
              <Link className="adm-link" to="/java-ime"><AdminIcon name="home" />{t('Kthehu te Java ime')}</Link>
              <p><Initial name={name} email={user?.email ?? null} /><span><b>{name ?? 'Admin'}</b><small>{isSuper ? 'Super admin' : 'Admin'}</small></span><ThemeSwitch short /><LanguageSwitch short /></p>
            </div>
          </div>
        </aside>
        <div className="adm-main">
          <header className="adm-top">
            <Link className="adm-brand" to="/admin"><Brand /><b>Admin</b></Link>
            <Link className="button button--quiet button--small" to="/java-ime"><AdminIcon name="home" />{t('Java ime')}</Link>
          </header>
          <Routes>
            <Route index element={<OverviewPage />} />
            <Route path="mesazhet/:id?" element={<MessagesPage />} />
            <Route path="njohurite" element={<KnowledgePage isSuper={isSuper} />} />
            <Route path="anetaret/:id?" element={<MembersPage isSuper={isSuper} />} />
            <Route path="stervitjet" element={<WorkoutsPage />} />
            <Route path="ushtrimet/:id?" element={<ExercisesPage />} />
            <Route path="fjalet" element={<TextsPage />} />
            <Route path="njoftimi" element={<AnnouncementPage />} />
            <Route path="administratoret" element={<AdminsPage isSuper={isSuper} />} />
            <Route path="ditari" element={<LogPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>
        <nav className="adm-dock" aria-label={t('Menyja')}>
          {dock.map((s) => <SectionLink key={s} name={s} short />)}
          <button type="button" aria-haspopup="dialog" data-current={!dock.some((s) => sections[s] === sectionOf(pathname))} onClick={() => setMoreAt(pathname)}><AdminIcon name="more" /><span>{t('Më shumë')}</span></button>
        </nav>
        {moreAt === pathname && (
          <Sheet title={t('Më shumë')} onClose={() => setMoreAt(null)}>
            <div className="adm-more">
              {groups.flatMap((g) => g.list).filter((s) => !dock.includes(s)).map((s) => <SectionLink key={s} name={s} />)}
              <ThemeSwitch />
              <LanguageSwitch />
            </div>
          </Sheet>
        )}
      </div>
    </FactsContext>
  );
}

function SectionLink({ name: key, short }: { name: SectionName; short?: boolean }) {
  const { to, name, icon, color } = sections[key];
  const { pathname } = useLocation();
  const current = sectionOf(pathname)?.to === to;
  return <Link className="adm-link" to={to} aria-current={current ? (pathname === to ? 'page' : 'true') : undefined}><Tile icon={icon} color={color} /><span>{short && key === 'overview' ? t('Fillimi') : name}</span><Count of={key} /></Link>;
}

/** The number or the state beside the name of a section. */
function Count({ of }: { of: SectionName }) {
  const { overview, announcement } = useFacts();
  const { members } = useNewMessages();
  if (of === 'messages') return members > 0 ? <b className="adm-new">{members}<span className="visually-hidden"> {t('të reja')}</span></b> : null;
  if (of === 'announcement') return isShown(announcement, todayIso()) ? <em><State tone="good">{t('ndezur')}</State></em> : null;
  const count = { members: overview?.members, workouts: overview?.workouts, exercises: library.length }[of as string];
  return count === undefined ? null : <em>{count}</em>;
}

interface PageProps {
  title: string;
  /** One fact or button at the end of the title's line. */
  more?: ReactNode;
  error?: string | null;
  loading?: boolean;
  children?: ReactNode;
}

/** The heading of an admin page, and its content once it has loaded. */
export function AdminPage({ title, more, error, loading, children }: PageProps) {
  const section = sectionOf(useLocation().pathname);
  return (
    <>
      <title>{`${title}, Admin, Trupi365`}</title>
      <header className="adm-head">
        {section && <Tile icon={section.icon} color={section.color} />}
        <h1>{title}</h1>
        {more && <div className="adm-head__more">{more}</div>}
      </header>
      <FormError message={error ?? null} />
      {loading ? !error && <p className="page-status" role="status">{t('Po hapet…')}</p> : children}
    </>
  );
}
