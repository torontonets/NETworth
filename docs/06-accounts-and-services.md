# 06 · Accounts and services

Only these accounts are needed. Do not create Vercel, Supabase or Cloudflare accounts (see [ADR 0006](adr/0006-no-vercel-supabase-nextjs-in-phase-1.md)).

| Service | Needed for | When | Cost | Status |
|---|---|---|---|---|
| GitHub (`torontonets` organization) | Code, docs, hosting (Pages), automation | Now | $0 | Done |
| Google account (Julie's personal) | Owns the editor Form, queue Sheets and Apps Script | Milestone 2 | $0 | Done: Drive folder `NET Worth/` with TEST and LIVE queues |
| GoatCounter (Julie's existing account) | Website analytics | Milestone 7 | $0 (non-commercial) | Account exists; site added in Milestone 7 |
| Domain registrar | Custom domain | Before wide public sharing | ≈ US$10–20/year | Later (Q3) |

## Creating a dedicated NET Worth Google account (not used for now; for a future handover)

Why a separate account: the Form, Sheet and scripts belong to NET Worth rather than to one person's inbox, and can be handed over by sharing one login with a successor.

1. In a private/incognito browser window, go to <https://accounts.google.com/signup>.
2. Choose **For my personal use** (free). Name: "NET Worth". Pick an address such as `networth.editorial@gmail.com` (or the closest available).
3. Add your own phone number and your personal email as the recovery email.
4. Turn on 2-Step Verification: <https://myaccount.google.com/signinoptions/twosv> → **Get started**.
5. Store the password in a password manager. Never put it in GitHub, in a document, or in a chat.
6. Later, Thor is added as an editor on the Sheet (not given the password).

## Creating the GoatCounter account (Milestone 7)

1. Go to <https://www.goatcounter.com/signup>.
2. Code: `networth` (this becomes `networth.goatcounter.com`). Use the NET Worth Google email.
3. Claude adds the one-line counter to the site; there is no secret to store.

## Where secrets live

| Secret | Stored in | Never in |
|---|---|---|
| Google and GitHub passwords, 2-step codes | Each person's password manager | GitHub, documents, chat |
| GitHub token used by Apps Script to publish (Milestone 6) | Apps Script → Project Settings → Script properties | GitHub, the Sheet |
