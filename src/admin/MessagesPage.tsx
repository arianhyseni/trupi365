import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { messagesSeen } from '../account/chat';
import { labelOf, sports } from '../account/options';
import { useSubmit } from '../account/useSubmit';
import { Chat } from '../components/Chat';
import { ConfirmBox } from '../components/ConfirmBox';
import { FormError } from '../components/FormParts';
import { Rich } from '../components/Rich';
import { toast } from '../lib/toast';
import { t } from '../i18n';
import { AdminIcon } from './AdminIcon';
import { AdminPage } from './AdminPages';
import { answer, loadConversation, loadConversations, loadMember, stopMessages, type ConversationPage } from './data';
import { formatShort } from './format';
import { PAGE, pageOf, Pager, useAddress } from './Pager';
import { BackToList, Initial, lastDone, Nothing, Split, SportPicture, State, trainingOf } from './Parts';
import { useLoad } from './useLoad';

/** Everyone who wrote, the newest first, and beside it the conversation that is open. */
export function MessagesPage() {
  const { id } = useParams();
  const { params } = useAddress();
  const { data, error, reload } = useLoad(() => loadConversations((pageOf(params) - 1) * PAGE, PAGE), params.toString());
  const list = data && (
    <div className="adm-panel adm-panel--list">
      {data.total === 0 && <p className="muted">{t('Ende nuk ka shkruar askush.')}</p>}
      <ul className="adm-rows adm-talks">{data.conversations.map((c) => <Conversation key={c.member_id} conversation={c} open={c.member_id === id} />)}</ul>
      <Pager total={data.total} />
    </div>
  );
  return (
    <AdminPage title={t('Mesazhet')} more={data && t('{n} {n:bisedë|biseda}', { n: data.total })} error={error} loading={!data}>
      <Split kind="messages" open={id !== undefined} list={list}>
        {/* Opening a conversation marks it as read, so none opens by itself. */}
        {id ? <Talk key={id} id={id} onChange={reload} /> : <Nothing icon="chat">{t('Zgjidh një bisedë.')}</Nothing>}
      </Split>
    </AdminPage>
  );
}

function Conversation({ conversation: c, open }: { conversation: ConversationPage['conversations'][number]; open: boolean }) {
  const { search } = useLocation();
  return (
    <li>
      <Link to={{ pathname: `/admin/mesazhet/${c.member_id}`, search }} aria-current={open || undefined} data-new={c.is_new}>
        <Initial name={c.first_name} email={c.email} />
        <span>
          <span><b>{c.first_name ?? t('Pa emër')}</b><small>{formatShort(c.created_at)}</small></span>
          <span className="adm-cut">{c.from_team && `${t('Ti')}: `}{c.body}</span>
          {c.stopped && <State tone="bad">{t('Mesazhet të ndaluara')}</State>}
          {c.is_new ? <State tone="new">{t('I ri')}</State> : !c.from_team && !c.stopped && <State tone="wait">{t('Pa përgjigje')}</State>}
        </span>
      </Link>
    </li>
  );
}

function Talk({ id, onChange }: { id: string; onChange: () => Promise<void> }) {
  const { search } = useLocation();
  const { data, error, reload } = useLoad(async () => {
    const conversation = await loadConversation(id);
    messagesSeen();
    void onChange();
    return conversation;
  });
  const back = <BackToList to={`/admin/mesazhet${search}`} />;
  if (data === undefined) return <>{back}<p className="page-status" role="status">{error ?? t('Po hapet…')}</p></>;
  if (data === null) return <>{back}<p><Rich text="Kjo llogari nuk ekziston më. <a>Kthehu te mesazhet</a>" tags={{ a: <Link to="/admin/mesazhet" /> }} /></p></>;
  const name = data.first_name ?? t('Pa emër');
  return (
    <>
      {back}
      <header className="adm-who">
        <Initial name={data.first_name} email={data.email} />
        <span><h2>{name}</h2><small>{data.email}</small></span>
        <About id={id} />
        <Link className="button button--quiet button--small" to={`/admin/anetaret/${id}`}><AdminIcon name="person" />{t('Hap anëtarin')}</Link>
      </header>
      <Chat team messages={data.messages} other={name} label={t('Përgjigja jote')} send={(messageId, message) => answer(id, messageId, message)} reload={reload} />
      <p className="adm-note"><AdminIcon name="info" />{t('Anëtari sheh "Trupi365", jo emrin ose email-in tënd.')}</p>
      <Stop key={String(data.stopped)} id={id} name={name} stopped={data.stopped} onChange={async () => { await Promise.all([reload(), onChange()]); }} />
    </>
  );
}

/** Stops only the messages of this member, or allows them again. Blocking the whole account is on the member's page. */
function Stop({ id, name, stopped, onChange }: { id: string; name: string; stopped: boolean; onChange: () => Promise<void> }) {
  const [asked, setAsked] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    await stopMessages(id, !stopped);
    await onChange();
    toast({ look: 'saved', title: stopped ? t('Mesazhet u lejuan') : t('Mesazhet u ndalën'), text: name });
  });
  const label = stopped ? t('Lejo mesazhet') : t('Ndal mesazhet');
  return (
    <section className="adm-stop" aria-label={label}>
      {stopped && <p role="status"><AdminIcon name="chatOff" /><span><b>{t('{name} nuk mund të dërgojë më mesazhe.', { name })}</b> {t('Ti mund t\'i shkruash ende.')}</span></p>}
      {stopped ? (
        <button type="button" className="button button--quiet button--small" disabled={busy} onClick={() => submit()}><AdminIcon name="chat" />{busy ? t('Prit pak…') : label}</button>
      ) : asked ? (
        <ConfirmBox label={label} no={t('Jo')} yes={busy ? t('Prit pak…') : t('Po, ndali')} danger busy={busy} onNo={() => setAsked(false)} onYes={() => submit()}>
          <b>{t('T\'i ndalim mesazhet e këtij anëtari?')}</b> {t('Nuk mund të na shkruajë më, por stërvitet dhe e përdor faqen si më parë. Mund t\'i lejosh përsëri kur të duash.')}
        </ConfirmBox>
      ) : <button type="button" className="button button--quiet button--small" onClick={() => setAsked(true)}><AdminIcon name="chatOff" />{label}</button>}
      <FormError message={error} />
    </section>
  );
}

/** Who this is, without opening the member's page. */
function About({ id }: { id: string }) {
  const { data: member } = useLoad(() => loadMember(id));
  if (!member) return null;
  const last = { last_workout: member.workouts[0]?.performed_on ?? null, created_at: member.created_at };
  const sport = member.profile?.sport ?? null;
  return <span className="adm-who__about">{sport && <span><SportPicture sport={sport} />{labelOf(sports, sport)}</span>}<State tone={trainingOf(last).tone}>{lastDone(last)}</State></span>;
}
