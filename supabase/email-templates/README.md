# Sign-up emails

Supabase sends these, in Albanian. A change here does nothing by itself: paste the file into the trupi365 project under Authentication > Emails > Templates.

| Template in Supabase | Subject | File |
| --- | --- | --- |
| Confirm sign up | Konfirmo llogarinë në Trupi365 | `confirm-sign-up.html` |
| Reset password | Ndrysho fjalëkalimin në Trupi365 | `reset-password.html` |

The buttons open `/konfirmo` on our site, where the member presses once more. Don't use `{{ .ConfirmationURL }}`: that link works once, and Microsoft 365 opens the links in an email before the member does, which uses it up.
