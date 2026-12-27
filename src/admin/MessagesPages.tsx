import { Link, useParams } from 'react-router';
import { messagesSeen } from '../account/chat';
import { Chat } from '../components/Chat';
import { AdminPage } from './AdminPages';
import { answer, loadConversation, loadConversations } from './data';
import { formatMoment } from './format';
import { PAGE, pageOf, Pager, useAddress } from './Pager';
import { useLoad } from './useLoad';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

/** Everyone who wrote, the newest first. */
export function ConversationsPage() {
  const { params } = useAddress();
  const { data, error } = useLoad(() => loadConversations((pageOf(params) - 1) * PAGE, PAGE), params.toString());
  return (
    <AdminPage title={t('Mesazhet')} error={error} loading={!data}>
      {data?.total === 0 && <p className="lead">{t('Ende nuk ka shkruar askush.')}</p>}
      <ul className="admin__list">
        {data?.conversations.map((c) => (
          <li key={c.member_id}>
            <Link to={`/admin/mesazhet/${c.member_id}`}>
              <span><b>{c.first_name ?? t('Pa emër')}</b><small>{c.email}</small></span>
              <span className="admin__line">{c.from_team && `${t('Ti')}: `}{c.body}</span>
              <span className="admin__end">
                {c.is_new ? <span className="tag tag--warn">{t('I ri')}</span> : !c.from_team && <span className="tag">{t('Pa përgjigje')}</span>}
                <small>{formatMoment(c.created_at)}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Pager total={data?.total ?? 0} />
    </AdminPage>
  );
}

export function ConversationPage() {
  const { id = '' } = useParams();
  const { data, error, reload } = useLoad(async () => {
    const conversation = await loadConversation(id);
    messagesSeen();
    return conversation;
  }, id);
  if (data === undefined) return <AdminPage title={t('Mesazhet')} error={error} loading />;
  if (data === null) return <AdminPage title={t('Mesazhet')}><p className="lead"><Rich text="Kjo llogari nuk ekziston më. <a>Kthehu te mesazhet</a>" tags={{ a: <Link to="/admin/mesazhet" /> }} /></p></AdminPage>;
  const name = data.first_name ?? t('Pa emër');
  return (
    <AdminPage title={name} error={error}>
      <p className="muted"><Link to={`/admin/anetaret/${id}`}>{data.email ?? t('Anëtari')}</Link></p>
      <Chat key={id} team messages={data.messages} other={name} label={t('Përgjigja jote')} send={(messageId, message) => answer(id, messageId, message)} reload={reload} />
      <p className="muted">{t('Anëtari sheh "Trupi365", jo emrin ose email-in tënd.')}</p>
    </AdminPage>
  );
}
