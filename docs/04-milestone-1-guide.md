# 04 · Milestone 1 guide: repository and online workflow

Goal: by the end, the NET Worth placeholder is live at <https://torontonets.github.io/NETworth/>, and you know how to review and approve a change entirely in your web browser. Nothing to install. Nothing costs money.

Decision (29 Nov 2026): Julie works online only, as for the carcinoid crisis site. No local tools are required. A developer can still run the site on their own computer (see README).

---

## Part A · Secure your GitHub account (5 min)

1. Go to <https://github.com/settings/security>.
2. Under **Two-factor authentication**, check it says **Enabled**. If not, click **Enable two-factor authentication** and follow the prompts (an authenticator app such as Microsoft Authenticator or Google Authenticator is best). Save the recovery codes in a safe place, not in GitHub or email.
3. Go to <https://github.com/torontonets/NETworth> and confirm the label next to the name says **Public**.

## Part B · Turn on GitHub Pages (2 min, once only)

1. Go to <https://github.com/torontonets/NETworth/settings/pages>.
2. Under **Build and deployment**, find **Source**.
3. Open the dropdown and choose **GitHub Actions**. (Not "Deploy from a branch".) It saves automatically; there is no Save button.

## Part C · Approve a change and see it live (10 min)

Every change Claude makes arrives as a **pull request** (a proposed change you can read before accepting).

1. Open the pull request link Claude sends you.
2. Near the bottom, wait for the check **Build and publish site** to show a green tick ✓. A red ✗ means the change broke something; tell Claude and do not merge.
3. Click **Files changed** to read what changed, if you want to.
4. Click **Merge pull request**, then **Confirm merge**.
5. Go to <https://github.com/torontonets/NETworth/actions>. The top run (named after the change) turns green in about 1–2 minutes.
6. Open <https://torontonets.github.io/NETworth/>. You should see the NET Worth logo and "Under construction". If you still see an older version, refresh the page (⌘ + Shift + R on Mac, Ctrl + F5 on Windows).

## Part D · Make a small change yourself, online (5 min)

1. Go to <https://github.com/torontonets/NETworth/blob/main/README.md>.
2. Click the **pencil icon** (Edit this file), top right of the file.
3. Change one word.
4. Click **Commit changes…**. Choose **Create a new branch for this commit and start a pull request**, then **Propose changes**, then **Create pull request**.
5. Tell Claude it is there. We will close it without merging; it is only a test.

## Milestone 1 is complete when

- [ ] 2-step verification is on and the repo is public
- [ ] Pages source is set to GitHub Actions
- [ ] <https://torontonets.github.io/NETworth/> shows the logo
- [ ] You opened a test pull request from the browser
