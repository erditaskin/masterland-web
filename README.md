# Masterland website

Static Turkish and English landing, privacy, support and account deletion pages.

Public directory: `public`. The deployed site serves static files without a framework or runtime environment variables. The current host is the Erdapi VPS at `104.248.238.193`, served through Nginx and Cloudflare. Netlify is the previous host; its configuration is retained only as a rollback reference.

Preview locally: `python3 -m http.server 8765 --directory public`.

The public site allows crawling. Keep `public/sitemap.xml` aligned with the public HTML routes and referenced from `public/robots.txt`. Keep retired URLs and non-page resources, including `app-ads.txt`, out of the sitemap. No application credentials belong in this repository.

## World atlas

`/atlas/` hosts the self-contained Turkish and English city, production-chain and mastery design atlas. New content is marked as a proposal in the interface.

`deploy/masterland-web-deploy` activates versioned `/var/www/masterland/releases/RELEASE/public` releases through an atomic `current` symlink, checks the public legal and support routes, and restores the previous release on failure. `rollback` restores the retained prior version. Deployment notifications use only the optional server-side Masterland Slack webhook at `/opt/erdapi/secrets/masterland-web-slack.env`. The production web virtual host and TLS deployment documentation are in [erdapi-site](https://github.com/erditaskin/erdapi-site). Preserve all legal/support/app-ads.txt routes.

English uses the existing routes. Turkish uses the corresponding routes under
`/tr/`. Edit the bilingual source HTML on the existing routes, then run
`python3 scripts/build-navigation.py` to regenerate navigation, localized
metadata, Turkish pages and the sitemap. Run
`python3 scripts/build-navigation.py --check` before deploying.

The public Atlas shows city guides and the interactive map. The old content and
artwork tree is archived in `reference/atlas-tree.html`, outside the deployed
`public/` directory.

The root landing page uses an explicit language choice first, then the
Cloudflare country signal, with browser language as a fallback. The localized
URLs and canonical metadata are served as static HTML.

The random verification file at the public root is the public IndexNow proof
of domain control. Keep it available while submitting URLs through IndexNow.

The bilingual patch notes live at `/patch-notes/` and `/tr/patch-notes/`.
The latest entry links to the town guides in the public Atlas. The Atlas uses
the runtime mobile catalog for the names, product sequence, producer art, and
specialties of Yelepınar, Yıldızkapı, Yeraltı, and Saklıkoy. With the sibling
mobile checkout present and FFmpeg installed, run
`python3 scripts/sync-atlas-towns.py` to refresh those guides.
