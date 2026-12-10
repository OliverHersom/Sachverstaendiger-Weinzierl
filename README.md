# sachverstaendiger-weinzierl.de

Website for Ernst Weinzierl. It was built in Webflow and is kept here as a static export.
It is hosted as a **Cloudflare Worker with static assets**. The domain is registered at Hetzner, and its DNS runs through Cloudflare.

## Layout

```
public/                   the website (Webflow export: HTML, CSS, JS, images, fonts)
public/css/custom.css     styles added after the export (e.g. the contact cards)
wrangler.jsonc            Cloudflare Worker configuration (static assets only, no script)
package.json     scripts for local preview and deploy
```

## Working on the site

```powershell
npm install          # once
npm run dev          # local preview at http://localhost:8787
npm run deploy       # publish
```

Before the first deploy, run `npx wrangler login` once.

URLs work without the `.html` extension: `/impressum` serves `impressum.html`. Unknown paths serve `404.html`.

## Moving the domain to Cloudflare (done on 2026-12-10)

The domain is live on this Worker. Both `sachverstaendiger-weinzierl.de` and `www` are custom domains in
`wrangler.jsonc`. The `workers.dev` address is disabled. These steps are kept for reference:

1. In the Cloudflare dashboard, use **Add a domain** → `sachverstaendiger-weinzierl.de` on the Free plan.
2. Check that Cloudflare imported the existing records. **Keep the email records**, or the client stops
   receiving mail. Set all of them to **DNS only** (grey cloud):

   | Type  | Name                 | Content                               |
   |-------|----------------------|---------------------------------------|
   | MX    | `@`                  | `www4.your-server.de` (priority 10)   |
   | TXT   | `@`                  | `v=spf1 +a +mx ?all`                  |
   | CNAME | `autoconfig`         | `mail.your-server.de`                 |
   | SRV   | `_autodiscover._tcp` | 0 100 443 `mail.your-server.de`       |
   | SRV   | `_imaps._tcp`        | 0 100 993 `mail.your-server.de`       |
   | SRV   | `_submission._tcp`   | 0 100 587 `mail.your-server.de`       |

   **Delete** the old `A`/`AAAA` records for `@` and `www` (`88.198.219.246`, `2a01:4f8:d0a:27bd::2`).
   After that, the Worker serves the website.
3. In Hetzner **konsoleH**, change the domain's nameservers to the two that Cloudflare shows.
   Wait until Cloudflare reports the zone as **Active** (usually under an hour, at most 24 h).
4. In `wrangler.jsonc`, uncomment the `routes` block and run `npm run deploy`.
   Cloudflare then creates the DNS records and SSL certificate for both hostnames.

## Contact section

There is no contact form. The "Kontakt" section on the home page shows two clickable cards,
phone (`tel:+4987416387`) and email (`mailto:ernst.weinzierl@t-online.de`). Their styles are in
`public/css/custom.css`. The same contact details also appear in the footer of every page and in the
structured data (`application/ld+json`) at the top of `index.html`.

## Privacy: no third parties

The site loads nothing from other servers and sets no cookies: fonts, jQuery
(`public/js/jquery-3.5.1.min.js`, same file and hash as Webflow's CDN copy) and images are all local.
That's why there is no cookie banner, and why the privacy policy (`datenschutz.html`) only names
Cloudflare as the host. Worker logging (`observability`) is off, because the policy says we keep no access logs.

**If you add anything external** (Google Maps, YouTube, analytics, web fonts from a CDN, a form service),
update `datenschutz.html` and check whether a consent banner becomes necessary.
