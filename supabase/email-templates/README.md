# Sign-up emails

Supabase sends these, in English to members who use the site in English and in Albanian to everyone else. The site keeps the member's language on the account, as `lang`. A change here does nothing by itself: paste the file into the trupi365 project under Authentication > Emails > Templates.

| Template in Supabase | Subject | File |
| --- | --- | --- |
| Confirm sign up | `{{ if eq (printf "%v" .Data.lang) "en" }}Confirm your Trupi365 account{{ else }}Konfirmo llogarinë në Trupi365{{ end }}` | `confirm-sign-up.html` |
| Reset password | `{{ if eq (printf "%v" .Data.lang) "en" }}Change your Trupi365 password{{ else }}Ndrysho fjalëkalimin në Trupi365{{ end }}` | `reset-password.html` |

The buttons open `/konfirmo` (`/en/confirm` in English) on our site, where the member presses once more. Don't use `{{ .ConfirmationURL }}`: that link works once, and Microsoft 365 opens the links in an email before the member does, which uses it up.
