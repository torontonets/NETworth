# 09 · Custom domain: networthoncology.net

**Status: parked (Julie, 30 Nov 2026).** The first attempt did not complete; the site stays on `torontonets.github.io/NETworth`. When resuming, the website change is: in `astro.config.mjs` set `site` to `https://networthoncology.net` and remove `base`; add a canonical link in `src/layouts/Base.astro`; update README, guide 08 test URL and the GoatCounter path note. Make that change in a fresh pull request and merge it straight after step 4.

Julie bought `networthoncology.net` (the address), from Cloudflare, plus `networthoncology.org` and `networthoncology.com` (both forward to `.net`), on 30 November 2026. The site stays on GitHub Pages; the domain only changes the address. Nothing here costs money beyond the yearly domain renewal paid to the registrar.

The site stays hidden from search engines (`noindex`) until launch in Milestone 8.

## What the website change does (when resumed)

- `astro.config.mjs` sets the site to `https://networthoncology.net` (no `/NETworth` prefix).
- `public/CNAME` names the domain (kept for reference; with the GitHub Actions deploy, the setting that counts is the one in Settings → Pages).
- Every page has a canonical link to its `networthoncology.net` address.
- GoatCounter counts pages without the `/NETworth` prefix from the switch onwards.

## Steps (about 30 minutes of clicks, then up to a few hours of waiting for DNS)

Do them in this order. Step 1 is on github.com, with one record added at Cloudflare; steps 2–3 at Cloudflare; steps 4–7 on github.com.

### 1. Verify the domain for the torontonets organization (stops anyone else claiming it)

1. On github.com, click your profile photo → **Your organizations** → **torontonets** → **Settings**.
2. Left menu: **Pages** (under "Code, planning, and automation") → **Add a domain** → type `networthoncology.net` → **Add domain**.
3. GitHub shows a TXT record: a **name** starting `_github-pages-challenge-torontonets` and a **value** (a string of letters and numbers). Keep this page open.
4. At Cloudflare, add that TXT record (step 2 below, last row of the table). Come back and click **Verify**. If it fails, wait 15 minutes and try again.

### 2. Point networthoncology.net at GitHub Pages (Cloudflare DNS)

The domains were bought from Cloudflare (Cloudflare Registrar). Cloudflare only holds the DNS records here; GitHub Pages still serves the site. Every record for `.net` is **DNS only** (grey cloud), never Proxied.

1. Sign in at <https://dash.cloudflare.com> → click **networthoncology.net** → left menu **DNS → Records**.
2. If any `A`, `AAAA` or `CNAME` records already exist with Name `networthoncology.net` (`@`) or `www`, delete them (**Edit → Delete**). Leave `MX` and other `TXT` records alone.
3. For each row below: **Add record** → choose **Type** → type **Name** and **IPv4 / IPv6 address / Target / Content** → click the orange cloud so it turns **grey (DNS only)** → TTL **Auto** → **Save**.

| Type | Name | IPv4 / IPv6 / Target / Content | Proxy status |
|---|---|---|---|
| A | `@` | `185.199.108.153` | DNS only |
| A | `@` | `185.199.109.153` | DNS only |
| A | `@` | `185.199.110.153` | DNS only |
| A | `@` | `185.199.111.153` | DNS only |
| AAAA | `@` | `2606:50c0:8000::153` | DNS only |
| AAAA | `@` | `2606:50c0:8001::153` | DNS only |
| AAAA | `@` | `2606:50c0:8002::153` | DNS only |
| AAAA | `@` | `2606:50c0:8003::153` | DNS only |
| CNAME | `www` | `torontonets.github.io` | DNS only |
| TXT | `_github-pages-challenge-torontonets` (Cloudflare adds the domain itself) | the value GitHub showed in step 1 | (no cloud) |

### 3. Forward networthoncology.org and .com to .net (Cloudflare Redirect Rules)

Do this once for `networthoncology.org`, then again for `networthoncology.com`. These two domains do need the orange cloud (Proxied): that is how Cloudflare catches the visit and sends it on. They host nothing.

1. Dashboard → click **networthoncology.org** → **DNS → Records**. Delete any existing `A`, `AAAA` or `CNAME` records for `@` and `www`. Then add:
   - **Type** A, **Name** `@`, **IPv4** `192.0.2.1`, **Proxied** (orange cloud), **Save**.
   - **Type** A, **Name** `www`, **IPv4** `192.0.2.1`, **Proxied** (orange cloud), **Save**.

   (`192.0.2.1` is a standard placeholder address; no visitor ever reaches it, because the rule below redirects first.)
2. Left menu **Rules → Overview** → **Create rule** → **Redirect Rule**.
   - **Rule name**: `Forward to networthoncology.net`
   - **If incoming requests match…**: **All incoming requests**
   - **Then… URL redirect**: **Type** `Dynamic`; **Expression** `concat("https://networthoncology.net", http.request.uri.path)`; **Status code** `301`; tick **Preserve query string**.
   - **Deploy**.
3. Repeat 1–2 for **networthoncology.com**.

Check: opening `networthoncology.org/about/` lands on `networthoncology.net/about/` (once the main domain is live).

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
- **"Domain does not resolve to the GitHub Pages server"**: a `.net` record is still Proxied (orange cloud). Switch it to DNS only.
- **.org or .com shows a Cloudflare error page**: the `@` or `www` record is grey; switch it to Proxied (orange).
- **Undo**: in Settings → Pages, remove the custom domain, and revert the domain pull request. The site returns to `torontonets.github.io/NETworth`.
