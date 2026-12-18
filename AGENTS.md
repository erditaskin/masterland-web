# Masterland web

This is the existing static public website, migrated with its Git history. Preserve its design and Turkish/English legal, support, deletion and app-ads.txt routes. Do not introduce a framework or a login form for an infrastructure migration.

Deploy to the user-owned Erdapi VPS at `104.248.238.193`, using host Nginx, versioned releases under `/var/www/masterland/releases/` and TLS. The live virtual host is maintained in `erdapi-site/deploy/nginx/masterland.conf`. Do not deploy to Netlify or create another hosted Site. Secrets never belong in `public/` or Git. The API is a separate service at `api.masterland.app`.

Validate internal links, public routes, HTTP headers and actual browser layout after changes. Static screenshots do not verify provider acceptance.
