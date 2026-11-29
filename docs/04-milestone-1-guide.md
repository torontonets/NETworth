# 04 · Milestone 1 guide: repository and local development environment

Goal: by the end, you can run NET Worth on your own computer, change something, and propose that change through GitHub. Nothing is public and nothing costs money.

You will need about 45 minutes. Do the steps in order. If a screen looks different from what is described, stop and tell Claude what you see.

---

## Part A · Secure your GitHub account (5 min)

1. Go to <https://github.com/settings/security>.
2. Under **Two-factor authentication**, check it says **Enabled**. If not, click **Enable two-factor authentication** and follow the prompts (an authenticator app such as Microsoft Authenticator or Google Authenticator is best). Save the recovery codes in a safe place, not in GitHub or email.
3. Go to <https://github.com/torontonets/NETworth> and confirm the label next to the name says **Public**.

## Part B · Install three free tools (20 min)

| Tool | What it does | Download |
|---|---|---|
| **GitHub Desktop** | Copies the project to your computer and sends your changes back to GitHub, with buttons instead of commands | <https://desktop.github.com> |
| **Visual Studio Code** | A text editor for opening and reading the project files | <https://code.visualstudio.com> |
| **Node.js (LTS version)** | Runs the website on your computer while you work | <https://nodejs.org> → click the button marked **LTS** |

Install each one with the default options.

For Node.js, check it worked:

- **Mac:** open **Terminal** (press ⌘ + Space, type "Terminal", press Return).
- **Windows:** open **PowerShell** (Start menu, type "PowerShell", press Enter).

Type `node --version` and press Return. You should see a version number such as `v24.x.x`. It must be `v22.23` or higher; if it is lower, or you see an error, reinstall the LTS version from nodejs.org.

## Part C · Copy the project to your computer (5 min)

1. Open **GitHub Desktop** and sign in with your GitHub account (**File → Options/Settings → Accounts**).
2. Click **File → Clone repository**.
3. In the **GitHub.com** tab, select **torontonets/NETworth**.
4. For **Local path**, choose a folder you will remember, for example `Documents/GitHub/NETworth`. Click **Clone**.
5. Click **Repository → Open in Visual Studio Code**. You should see the folders `docs` and `design` on the left.

## Part D · Run the site locally (after the starter site is added)

The starter site was added on 29 Nov 2026.

1. In GitHub Desktop, click **Fetch origin** (top bar), then **Pull origin** if it appears.
2. In Visual Studio Code, open **Terminal → New Terminal** (menu at the top).
3. Type `npm install` and press Return. Wait until it finishes (1–2 minutes, first time only).
4. Type `npm run dev` and press Return.
5. Open <http://localhost:4321/NETworth/> in your browser (the terminal also shows this link). You should see the NET Worth logo on a warm off-white page. Only you can see this address; it is your computer.
6. To stop the site, click in the terminal and press **Ctrl + C**.

## Part E · Propose a small change (10 min)

1. In GitHub Desktop, click **Current branch → New branch**, name it `julie/test-change`, click **Create branch**.
2. In Visual Studio Code, open `README.md`, change one word, and save (⌘ + S / Ctrl + S).
3. In GitHub Desktop, type a short summary (e.g. "Test change") and click **Commit to julie/test-change**.
4. Click **Publish branch**, then **Create Pull Request**. Your browser opens GitHub; click **Create pull request**.
5. Tell Claude it is there. We will close it without merging; it is only a test.

## Milestone 1 is complete when

- [ ] 2-step verification is on and the repo is private
- [ ] GitHub Desktop, VS Code and Node.js are installed
- [ ] The repo is cloned on your computer
- [ ] The starter site runs at `http://localhost:4321/NETworth/` and shows the logo
- [ ] You opened a test pull request
- [ ] You approve the architecture in `docs/02-architecture.md` (or ask for changes)
