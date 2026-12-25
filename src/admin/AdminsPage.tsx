import { Link } from 'react-router';
import { AdminPage } from './AdminPages';
import { loadAdmins } from './data';
import { formatDay } from './format';
import { useLoad } from './useLoad';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

export function AdminsPage({ isSuper }: { isSuper: boolean }) {
  const { data, error } = useLoad(loadAdmins);
  return (
    <AdminPage title={t('Administratorët')} error={error} loading={!data}>
      <p className="lead">
        {isSuper
          ? <><Rich text={'Për të shtuar një admin, hape te <a>anëtarët</a> dhe zgjidh "Bëje admin". Duhet të ketë llogari me email të konfirmuar.'} tags={{ a: <Link to="/admin/anetaret" /> }} /></>
          : t('Vetëm super admini mund të shtojë ose të heqë administratorë.')}
      </p>
      <ul className="admin__list">
        {data?.map((a) => (
          <li key={a.id}>
            <Link to={`/admin/anetaret/${a.id}`}>
              <span><b>{a.first_name ?? t('Pa emër')}</b><small>{a.email}</small></span>
              <span className="admin__end"><span className="tag">{a.role === 'super' ? 'Super admin' : 'Admin'}</span><small>{t('Nga {created_at}', { created_at: formatDay(a.created_at) })}</small></span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="admin__columns">
        <section className="card"><h2>Admin</h2><p>{t('Sheh përmbledhjen dhe anëtarët, bllokon dhe zhbllokon, dërgon email për fjalëkalim, ndryshon ushtrimet dhe njoftimin.')}</p></section>
        <section className="card"><h2>Super admin</h2><p>{t('Bën gjithçka që bën admini. Përveç kësaj, fshin llogari dhe zgjedh administratorët.')}</p></section>
      </div>
    </AdminPage>
  );
}
