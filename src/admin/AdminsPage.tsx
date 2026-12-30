import { Link } from 'react-router';
import shield from '../assets/objects/shield.webp';
import { t } from '../i18n';
import { AdminIcon, type AdminIconName } from './AdminIcon';
import { AdminPage } from './AdminPages';
import { loadAdmins } from './data';
import { formatDay } from './format';
import { Initial, Role } from './Parts';
import { useLoad } from './useLoad';

const rights: { icon: AdminIconName; text: string; onlySuper?: boolean }[] = [
  { icon: 'progress', text: t('Sheh përmbledhjen dhe anëtarët') },
  { icon: 'chat', text: t('U përgjigjet mesazheve dhe i ndal ato') },
  { icon: 'lock', text: t('Bllokon dhe zhbllokon llogari') },
  { icon: 'key', text: t('Dërgon email për fjalëkalim të ri') },
  { icon: 'week', text: t('Ndryshon dhe miraton ushtrimet') },
  { icon: 'word', text: t('Ndryshon fjalët e faqes') },
  { icon: 'bell', text: t('Ndryshon njoftimin') },
  { icon: 'clock', text: t('Sheh ditarin') },
  { icon: 'idea', text: t('Vendos për propozimet te Njohuritë'), onlySuper: true },
  { icon: 'bin', text: t('Fshin llogari'), onlySuper: true },
  { icon: 'personAdd', text: t('Shton dhe heq administratorë'), onlySuper: true },
];

export function AdminsPage({ isSuper }: { isSuper: boolean }) {
  const { data, error } = useLoad(loadAdmins);
  return (
    <AdminPage title={t('Administratorët')} more={data && t('{n} llogari', { n: data.length })} error={error} loading={!data}>
      <div className="adm-split adm-split--admins">
        <div>
          <section className="adm-panel adm-panel--list">
            <ul className="adm-rows">
              {data?.map((a) => (
                <li key={a.id}>
                  <Link to={`/admin/anetaret/${a.id}`}><Initial name={a.first_name} email={a.email} /><span><b>{a.first_name ?? t('Pa emër')}</b><small className="adm-cut">{a.email}</small></span><span className="adm-end"><Role role={a.role} /><small>{t('Nga {created_at}', { created_at: formatDay(a.created_at) })}</small></span></Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="adm-panel adm-add">
            <img src={shield} alt="" width="560" height="560" />
            <div>
              <h2>{t('Shto një admin')}</h2>
              {isSuper ? (
                <>
                  <ol>
                    <li><AdminIcon name="people" />{t('Hape te Anëtarët')}</li>
                    <li><AdminIcon name="mail" />{t('Email-i duhet të jetë i konfirmuar')}</li>
                    <li><AdminIcon name="admin" />{t('Zgjidh "Bëje admin"')}</li>
                  </ol>
                  <Link className="button button--accent" to="/admin/anetaret"><AdminIcon name="personAdd" />{t('Zgjidh anëtarin')}</Link>
                </>
              ) : <p>{t('Vetëm super admini mund të shtojë ose të heqë administratorë.')}</p>}
            </div>
          </section>
        </div>
        <section className="adm-panel">
          <table className="adm-rights">
            <thead><tr><th><h2>{t('Çfarë mund të bëjë')}</h2></th><th><Role role="admin" /></th><th><Role role="super" /></th></tr></thead>
            <tbody>
              {rights.map(({ icon, text, onlySuper }) => <tr key={text}><th scope="row"><span><AdminIcon name={icon} />{text}</span></th><td><Mark yes={!onlySuper} /></td><td><Mark yes /></td></tr>)}
            </tbody>
          </table>
        </section>
      </div>
    </AdminPage>
  );
}

const Mark = ({ yes }: { yes: boolean }) => <span className="adm-mark" data-good={yes}><AdminIcon name={yes ? 'tick' : 'close'} /><span className="visually-hidden">{yes ? t('Po') : t('Jo')}</span></span>;
