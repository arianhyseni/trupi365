# Accounts, database and admin

## Database

Supabase holds the accounts. `supabase/migrations` has the tables and access rules, and `supabase/tests` checks that members can only reach their own rows. Run new migrations in the SQL Editor of the trupi365 project before pushing code that needs them.

### Two-step sign-in

Every member can turn it on under "Profili im": a code from an app on their phone after the password or Google (`src/components/SecondStep.tsx`). The sign-in then has the status `code` in `AuthProvider` until the code is right. The database holds it too: `second_step_done()` refuses a session without the code, in a restrictive policy on every table with rows of members and in the functions that pass by the policies. A new table needs that policy, and a test fails without it.

A member who lost the phone writes to us from their own address, and the super admin presses "Hiq hapin e dytë" beside the member. When the super admin loses the phone, run this in the SQL Editor: `delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'THE ADDRESS')`.

### Admin panel

Everyone in the `admins` table sees "Admin" in the menu. Every admin function in the database checks the role itself and writes changes to `admin_log`. Health answers are never shown there. The super admin can also delete members and choose other admins.

The first super admin needs an account with a confirmed email. Add them once in the SQL Editor, and don't save the address in this repository:

```sql
insert into public.admins (user_id, role)
select id, 'super' from auth.users where email = 'THE ADDRESS' and email_confirmed_at is not null
on conflict (user_id) do update set role = 'super';
```

Admins must turn on the second step at sign-in (see below). `my_admin_role()` is null until the session has it (`aal2`), so every admin function, the files of "Njohuritë" and the Edge Functions stay closed. `my_admin_account()` gives the role before the code, only so the page can ask them to connect a phone.

Every table that members write to has a limit of rows for each member (`limit_own_rows`). Give a new table one too.

English exercise names, steps and visibility changed in the panel are in `exercise_edits`, Albanian names with the other texts in `text_edits`. They replace the texts in the code. Doses and program rules are only in the code.

Every member has a `member_number` from the database. It picks among equally good exercises (`equals` in `src/data/fitnessProgram.ts`), so members with the same answers get different programs. More exercises in `equals` mean more different programs.

### Pictures of members

Members choose one of 40 drawn people on "Profili im". `profiles.avatar` keeps which one, such as `f-25-3`: woman, 25 to 34, the third one. The pictures are in `src/assets/avatars` (320 px, made with Gemini), and `src/data/avatars.ts` finds them.

### Messages

Members write to the team at `/mesazhet`, and any admin answers at `/admin/mesazhet`. Each member has one conversation, in the table `messages`. Members read and delete only their own, and never see which admin answered; new messages only come in through `send_message` (at most 5 in 24 hours for each member) and `admin_answer`. Under a conversation, any admin can stop the messages of that member (`admin_stop_messages`, table `message_stops`): the member then reads the conversation but can't write, and everything else in the account works as before. Opening a conversation marks it as read, and `new_messages` counts what waits for the dots in the menu and on "Java ime". An email says that a message or an answer waits, never what it says: after saving, the page calls the Edge Function `supabase/functions/message-email`, which asks `message_email` in the database who gets it (one email for each side until they open the conversation) and sends it with Resend. It needs the secret `RESEND_API_KEY` and is deployed by hand like `read-sources`. Without them the messages work as before, only without emails.

### Knowledge

On "Njohuritë" (`/admin/njohurite`) admins add files, links and notes. There are two ways to read them, and both end in the `proposals` table:

- By itself: the Edge Function `supabase/functions/read-sources` sends the source to Claude as a message batch, paid with the trainer's own API key in the function secret `ANTHROPIC_API_KEY`. It starts when the super admin adds a source. The page asks every minute whether it is done, and also when it is opened later. `reading_limit()` in the database is the most it may cost in a calendar month. Books are cut into parts of 150 pages in the browser. The function is not part of the build: after a change, paste the file into the function `read-sources` in the Supabase dashboard and deploy it, with "Verify JWT" on.
- By hand, when that secret is missing or the money has run out: Claude reads the new sources when the trainer asks in the project, adds its proposals in the SQL Editor, and sets `read_at` of the source.

The super admin approves, changes or declines each one, and can take it back. The number on the page is the `id` of the proposal. Fill in `advice` (`yes` or `no`) and `advice_why` too: the page shows them, and the super admin can accept all advice at once.

An accepted option has to be built. The super admin presses "Ndërtoje" beside it: the Edge Function `supabase/functions/build-idea` starts a scheduled task of the project on claude.ai, which opens a new conversation there and builds the idea. The function needs the secrets `BUILD_FIRE_URL` and `BUILD_FIRE_TOKEN`, from the API trigger of that task, and is deployed by hand like `read-sources`. Without them the page says to ask in the project. The page follows the work on GitHub (`src/admin/building.ts`): put `<!-- trupi365-idea: 28 -->`, with the number of the idea, in the description of the pull request that finishes it. Once that is merged, the page sets `built_at`. For an idea that was not started with the button, set `built_at` by hand.

- `kind = 'rule'`, `change = {"rule": "rest.strength", "value": 180}`: a number from `src/data/programRules.ts`, or two for repetitions. Numbers outside its limits are ignored.
- `kind = 'exercise'`, `change = {"exercise": "weightedPlank", "beside": ["plank"], "load": "hold", "needs": ["gym"], "avoid": ["back"]}`: an exercise from `src/data/moreExercises.ts` that some members get instead of the ones in `beside`. Always fill in `avoid`, the painful areas that rule it out.
- `kind = 'option'`, no `change`: something new for the site, which still has to be built.

`src/lib/programChanges.ts` puts the approved changes on top of the rules in the code. Rules for pain, pregnancy, the weeks after a birth and ages from 65 are only changed in the code. Write titles and reasons in Albanian and in own words, with the page of the source in `origin`, and never copy text from books.

"Shkarko njohuritë" on the same page saves the rules in the code and the approved proposals in one file (`src/admin/knowledgeFile.ts`): a page to read, or JSON for another site. The rules in words are in `src/data/knowledge`, one file for each language, with the numbers read from the code. When a rule changes, change its words there too. In the JSON, ids stay the same. Raise `VERSION` when a site that reads it has to change.
