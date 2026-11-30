# 09 · Custom domain: networthoncology.net

Julie bought `networthoncology.net` (the address), plus `networthoncology.org` and `networthoncology.com` (both forward to `.net`), on 30 November 2026. The site stays on GitHub Pages; the domain only changes the address. Nothing here costs money beyond the yearly domain renewal paid to the registrar.

The site stays hidden from search engines (`noindex`) until launch in Milestone 8.

## What the website code already does

- `astro.config.mjs` sets the site to `https://networthoncology.net` (no `/NETworth` prefix).
- `public/CNAME` names the domain (kept for reference; with the GitHub Actions deploy, the setting that counts is the one in Settings → Pages).
- Every page has a canonical link to its `networthoncology.net` address.
- GoatCounter counts pages without the `/NETworth` prefix from the switch onwards.

## Steps (about 30 minutes of clicks, then up to a few hours of waiting for DNS)

Do them in this order. Steps 1–3 are at the registrar, steps 4–7 on github.com.

### 1. Verify the domain for the torontonets organization (stops anyone else claiming it)

1. On github.com, click your profile photo → **Your organizations** → **torontonets** → **Settings**.
2. Left menu: **Pages** (under "Code, planning, and automation") → **Add a domain** → type `networthoncology.net` → **Add domain**.
3. GitHub shows a TXT record: a **name** starting `_github-pages-challenge-torontonets` and a **value** (a string of letters and numbers). Keep this page open.
4. At the registrar, add that TXT record (step 2 below shows where). Come back and click **Verify**. If it fails, wait 15 minutes and try again.

### 2. Point networthoncology.net at GitHub Pages (registrar DNS)

At the registrar, open the DNS records for `networthoncology.net`. Delete any existing `A`, `AAAA` or `CNAME` records for the bare domain (`@`) and `www` (often a "parked" page). Then add:

| Type | Name / Host | Value / Points to |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| AAAA | `@` | `2606:50c0:8000::153` |
| AAAA | `@` | `2606:50c0:8001::153` |
| AAAA | `@` | `2606:50c0:8002::153` |
| AAAA | `@` | `2606:50c0:8003::153` |
| CNAME | `www` | `torontonets.github.io` |
| TXT | the `_github-pages-challenge-torontonets` name from step 1 | the value from step 1 |

On Cloudflare, set every one of these records to **DNS only** (grey cloud), not Proxied.

### 3. Forward networthoncology.org and .com to .net

Use the registrar's **URL forwarding / redirect** for each domain: forward `networthoncology.org` and `networthoncology.com` (and their `www`) to `https://networthoncology.net`, as a **permanent (301)** redirect, keeping the path if offered. Registrar-specific clicks are in the thread where this guide was handed over.

### 4. Set the custom domain on the repository

1. github.com → **torontonets/NETworth** → **Settings** → **Pages**.
2. **Custom domain**: type `networthoncology.net` → **Save**. GitHub checks DNS; a green "DNS check successful" can take from minutes to a few hours.

### 5. Merge the domain pull request

Merge it right after step 4. Between steps 4 and 5 the site looks broken for a few minutes; that is expected.

### 6. Turn on HTTPS

Back in Settings → Pages, tick **Enforce HTTPS** once GitHub allows it (the certificate can take up to an hour after the DNS check succeeds).

### 7. Check

- `https://networthoncology.net/` shows the homepage, with the padlock.
- `https://www.networthoncology.net/` lands on the same page.
- `https://torontonets.github.io/NETworth/about/` redirects to `https://networthoncology.net/about/`.
- `networthoncology.org` and `networthoncology.com` land on `networthoncology.net`.
- Home-screen icon and share links show the new address.

## If something goes wrong

- **"DNS check unsuccessful"**: usually just waiting. Check the records match the table exactly, with no extra `A` records left over.
- **"Domain does not resolve to the GitHub Pages server"** on Cloudflare: a record is still Proxied (orange cloud). Switch it to DNS only.
- **Undo**: in Settings → Pages, remove the custom domain, and revert the domain pull request. The site returns to `torontonets.github.io/NETworth`.
