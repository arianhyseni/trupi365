import { useEffect, useRef, type ReactNode } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router';
import { useNewMessages } from '../account/chat';
import { useAdminRole } from '../account/useAdminRole';
import { FormError } from '../components/FormParts';
import { NotFoundPage } from '../pages/NotFoundPage';
import { AdminsPage } from './AdminsPage';
import { AnnouncementPage } from './AnnouncementPage';
import { ExerciseEditPage, ExerciseListPage } from './ExercisePages';
import { KnowledgePage } from './KnowledgePage';
import { LogPage } from './LogPage';
import { MemberPage } from './MemberPage';
import { MembersPage } from './MembersPage';
import { ConversationPage, ConversationsPage } from './MessagesPages';
import { OverviewPage } from './OverviewPage';
import { TextsPage } from './TextsPage';
import { WorkoutsPage } from './WorkoutsPage';
import { t } from '../i18n';

const tabs = [
  { to: '/admin', label: t('Përmbledhja') },
  { to: '/admin/mesazhet', label: t('Mesazhet') },
  { to: '/admin/njohurite', label: t('Njohuritë') },
  { to: '/admin/anetaret', label: t('Anëtarët') },
  { to: '/admin/stervitjet', label: t('Stërvitjet') },
  { to: '/admin/ushtrimet', label: t('Ushtrimet') },
  { to: '/admin/fjalet', label: t('Fjalët') },
  { to: '/admin/njoftimi', label: t('Njoftimi') },
  { to: '/admin/administratoret', label: t('Administratorët') },
  { to: '/admin/ditari', label: t('Ditari') },
];

/** The admin panel. For everyone else the address does not exist. The database checks the role again on every call. */
export function AdminPages() {
  const role = useAdminRole();
  const { members } = useNewMessages();
  const { pathname } = useLocation();
  const tabsRef = useRef<HTMLElement>(null);
  // On a phone the tabs slide sideways, so the open one is brought into view.
  useEffect(() => {
    const row = tabsRef.current;
    const open = row?.querySelector<HTMLElement>('[aria-current]');
    if (row && open) row.scrollLeft = open.offsetLeft - (row.clientWidth - open.offsetWidth) / 2;
  }, [pathname, role]);
  if (role === undefined) return <p className="page-status" role="status">{t('Po hapet…')}</p>;
  if (role === null) return <NotFoundPage />;
  const isSuper = role === 'super';
  return (
    <div className="admin gutter">
      <div className="container">
        <nav ref={tabsRef} className="admin__tabs" aria-label={t('Paneli i administrimit')}>
          {tabs.map((tab) => <NavLink key={tab.to} to={tab.to} end={tab.to === '/admin'}>{tab.label}{tab.to === '/admin/mesazhet' && members > 0 && <b className="admin__new">{members}</b>}</NavLink>)}
        </nav>
        <Routes>
          <Route index element={<OverviewPage />} />
          <Route path="mesazhet" element={<ConversationsPage />} />
          <Route path="mesazhet/:id" element={<ConversationPage />} />
          <Route path="njohurite" element={<KnowledgePage isSuper={isSuper} />} />
          <Route path="anetaret" element={<MembersPage />} />
          <Route path="anetaret/:id" element={<MemberPage isSuper={isSuper} />} />
          <Route path="stervitjet" element={<WorkoutsPage />} />
          <Route path="ushtrimet" element={<ExerciseListPage />} />
          <Route path="ushtrimet/:id" element={<ExerciseEditPage />} />
          <Route path="fjalet" element={<TextsPage />} />
          <Route path="njoftimi" element={<AnnouncementPage />} />
          <Route path="administratoret" element={<AdminsPage isSuper={isSuper} />} />
          <Route path="ditari" element={<LogPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
    </div>
  );
}

/** The heading of an admin page, and its content once it has loaded. */
export function AdminPage({ title, error, loading, children }: { title: string; error?: string | null; loading?: boolean; children?: ReactNode }) {
  return (
    <>
      <title>{`${title}, Admin, Trupi365`}</title>
      <h1 className="title">{title}</h1>
      <FormError message={error ?? null} />
      {loading ? !error && <p className="page-status" role="status">{t('Po hapet…')}</p> : children}
    </>
  );
}
