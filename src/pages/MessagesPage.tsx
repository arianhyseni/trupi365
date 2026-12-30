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
import { t } from '../i18n';
import { Rich } from '../components/Rich';

/** Where a member writes to Trupi365 and reads the answers. */
export function MessagesPage() {
  const userId = useUserId();
  const { data: messages, error, reload } = useLoad(openMyChat, userId);
  const [asked, setAsked] = useState(false);
  const remove = useSubmit(async () => {
    await deleteMyChat(userId);
    setAsked(false);
    await reload();
  });
  useRoom('account');
  if (!messages) return error ? <LoadProblem title={t('Na shkruaj')} message={error} /> : <p className="page-status" role="status">{t('Po hapet…')}</p>;
  return (
    <FormPage title={t('Na shkruaj')}>
      {messages.length === 0 && <p className="lead">{t('Ke një pyetje ose diçka nuk punon? Përgjigjen e gjen po këtu.')}</p>}
      <Chat messages={messages} other="Trupi365" label={t('Mesazhi yt')} send={sendMessage} reload={reload} />
      <FormError message={error ?? remove.error} />
      {messages.length > 0 && (asked ? (
        <ConfirmBox label={t('Fshi bisedën')} no={t('Jo, mbaje')} yes={remove.busy ? t('Po fshihet…') : t('Po, fshije')} danger busy={remove.busy} onNo={() => setAsked(false)} onYes={() => remove.submit()}>
          <Rich text="<b>Ta fshijmë krejt bisedën?</b> Fshihet edhe te ne dhe nuk kthehet mbrapa." />
        </ConfirmBox>
      ) : <button type="button" className="button button--quiet chat__delete" onClick={() => setAsked(true)}>{t('Fshi bisedën')}</button>)}
    </FormPage>
  );
}
