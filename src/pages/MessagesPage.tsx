import { useState } from 'react';
import { useLoad } from '../admin/useLoad';
import { deleteMyChat, openMyChat, sendMessage } from '../account/chat';
import { useSubmit } from '../account/useSubmit';
import { useUserId } from '../account/useUserId';
import { Chat } from '../components/Chat';
import { ConfirmBox } from '../components/ConfirmBox';
import { FormError, FormPage } from '../components/FormParts';
import { LoadProblem } from '../components/LoadProblem';
import { useRoom } from '../lib/useRoom';
import { toast } from '../lib/toast';
import { t } from '../i18n';
import { Rich } from '../components/Rich';

/** Where a member writes to Trupi365 and reads the answers. */
export function MessagesPage() {
  const userId = useUserId();
  const { data, error, reload } = useLoad(openMyChat, userId);
  const [asked, setAsked] = useState(false);
  const remove = useSubmit(async () => {
    await deleteMyChat(userId);
    setAsked(false);
    await reload();
    toast({ look: 'saved', title: t('Mesazhet u fshinë') });
  });
  useRoom('account');
  if (!data) return error ? <LoadProblem title={t('Na shkruaj')} message={error} /> : <p className="page-status" role="status">{t('Po hapet…')}</p>;
  const { messages, stopped } = data;
  return (
    <FormPage title={t('Na shkruaj')}>
      {messages.length === 0 && !stopped && <p className="lead">{t('Ke një pyetje ose diçka nuk punon? Përgjigjen e gjen po këtu.')}</p>}
      <Chat messages={messages} other="Trupi365" label={t('Mesazhi yt')} closed={stopped ? <p className="chat__closed" role="status"><Rich text="<b>Nuk mund të na dërgosh më mesazhe këtu.</b> Stërvitjet dhe gjithçka tjetër në llogarinë tënde punojnë si më parë." /></p> : undefined} send={sendMessage} reload={reload} />
      <FormError message={error ?? remove.error} />
      {messages.length > 0 && (asked ? (
        <ConfirmBox label={t('Fshi bisedën')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setAsked(false)} onYes={() => remove.submit()}>
          <Rich text="<b>Ta fshijmë krejt bisedën?</b> Fshihet edhe te ne dhe nuk kthehet mbrapa." />
        </ConfirmBox>
      ) : <button type="button" className="button button--quiet chat__delete" onClick={() => setAsked(true)}>{t('Fshi bisedën')}</button>)}
    </FormPage>
  );
}
