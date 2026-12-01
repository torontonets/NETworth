# 10 · WhatsApp Channel: announcing new studies

Each time a **new** study goes live on NET Worth, the editorial script emails you a ready-to-post message for the NET Worth WhatsApp Channel: a poll, then the post with the study link. You paste them into the Channel yourself. It takes about a minute per study.

Updates and withdrawals of a study are not announced.

**Channel:** https://whatsapp.com/channel/0029VbDzOboGE56eP95nLH2e (created by Julie, 1 Dec 2026). The website links to it from the footer ("Follow on WhatsApp") and the About page ("Follow new studies"). The address is set in `src/data/site.ts` (`WHATSAPP_CHANNEL_URL`).

## Why it is not fully automatic

WhatsApp has no official way for software to post to a Channel. Meta's WhatsApp Business Platform covers business messaging, not Channels. Services that do post to Channels automatically work by impersonating a logged-in phone. That is against WhatsApp's terms, can get the number banned, and costs a monthly fee, so NET Worth does not use them (decision, 1 Dec 2026). If Meta adds official Channel posting later, the script can send the same post directly.

## What gets posted

Format agreed with Julie on 1 Dec 2026.

**1. Poll, posted first.** A "guess the result" question built from the study's own data. The answer is on the study page, which gives followers a reason to click. Example for nw-0026:

> After pancreatoduodenectomy, how does the risk of grade B/C pancreatic fistula for pancreatic NETs compare with adenocarcinoma?
> About the same · 2x lower · 2x higher · 4x higher

**2. The post, right after the poll:**

```
*New on NET Worth*

*Pancreatic NETs have higher risk of complication after pancreatectomy*
_HPB (Oxford)_, 2025

To know more, check out the summary on NET Worth:
https://torontonets.github.io/NETworth/studies/nw-0026/?ref=whatsapp
```

In WhatsApp, `*text*` shows as **bold** and `_text_` as *italic*. WhatsApp shows a preview card under the link with the topic, the paper title and source, and the NET Worth logo. The preview does not give away the "So what?", so readers have to open the page for it. `?ref=whatsapp` makes the visit show up as "whatsapp" under Referrers in GoatCounter.

## Where the poll comes from

The queue Sheet has a private column, **`whatsapp_poll`**. Write the poll there before you approve the study, as one line, with the parts separated by `|`:

```
After pancreatoduodenectomy, how does the risk of grade B/C fistula for pancreatic NETs compare with adenocarcinoma? | About the same | 2x lower | 2x higher | 4x higher
```

- The poll is never published and never sent to GitHub. Editing it does not send a study back for approval.
- WhatsApp polls take 2 to 12 options. The email warns you if the poll has fewer or more.
- If the column is empty, the email says so and you can write the poll in WhatsApp or skip it.
- Claude drafts a poll with each study card in the card-drafting thread, from the study's verified numbers. Edit it, then paste it into the column.

## One-time setup

### A. Create the Channel (on your phone)

1. Open WhatsApp → **Updates** tab → **+** → **New channel** → **Get started**.
2. Name: **NET Worth**. Description, for example: *Evidence worth knowing in neuroendocrine oncology. New studies, curated by NET clinicians.* Icon: the NET Worth logo (Claude can send you a square version).
3. **Create channel**.
4. Channel info → **Channel settings**:
   - Keep the reactions setting as you prefer. Followers cannot reply or post; they can react and vote in polls.
   - **Admins** → **Invite admins** to add Thor (he must be one of your WhatsApp contacts).
5. Channel info → **Share** → copy the Channel link. Send it to Claude so it can be added to the website (About page and footer), if you want followers to find it there.

Followers cannot see your phone number. Admins (you and Thor) can see how many people follow and how polls were answered, but not who voted.

### B. Update the script (once, in the LIVE Sheet)

1. In the LIVE Sheet: **Extensions → Apps Script** → paste the latest `Code.gs` (https://raw.githubusercontent.com/torontonets/NETworth/main/editorial/apps-script/Code.gs) over the old one and save.
2. Run **setUpNetWorth** once. It adds the `whatsapp_poll` column at the end of the Queue tab and a new menu item. No new permissions are needed; the script already sends email.
3. Optional, in **Project Settings → Script properties**:
   - `ANNOUNCE_EMAILS`: who gets the ready-to-post email. If it is not set, the `NOTIFY_EMAILS` addresses get it.
   - `SITE_URL`: only when the custom domain goes live, for example `https://networthoncology.net`.
4. Reload the Sheet. Test it: select the row of a published study (for example nw-0026) → **NET Worth → Email WhatsApp post for selected studies**. Check the email arrives and the post looks right. This menu item also sends posts for studies published before this feature existed.

## Each time a study goes live

1. About 5–10 minutes after you approve a new study, an email arrives: **"NET Worth: ready to post on WhatsApp – …"**. If you approved several at once, they come in one email.
2. Wait until the study page opens on the website (the email link works once it is live).
3. In the Channel: tap **+** (or the paperclip) → **Poll**. Type or paste the question and options from the email. Turn off **Allow multiple answers**. Send.
4. Then the post: tap **Open in WhatsApp** in the email and choose the Channel. If the Channel is not offered, copy the post text from the email and paste it into the Channel instead. Wait for the link preview to appear, then send.

## Roadmap for reader notifications

1. **Now:** WhatsApp Channel (this guide) and an RSS feed of new studies at `/rss.xml`. Feed readers can follow it, and it is the source for step 2.
2. **Around Milestone 8:** an email digest of new studies via a mailing service that reads the RSS feed (Buttondown, Mailchimp or MailerLite; consent rules under Canada's anti-spam law, CASL; prices to be checked before choosing).
3. **Later, optional:** an AI-drafted poll at publish time. That needs a paid AI account and key, a few cents a month at NET Worth's volume. Not set up; drafting the poll with the card is enough for now.
