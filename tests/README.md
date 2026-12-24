# Scarlet Point audience report

The public pages run audience.js only on the production hostnames. The report at /insights/ has no third-party scripts. Only the Supabase Edge Function can read and write the private activity table. Visitor requests are untrusted client signals. They are useful for audience estimates and can be blocked or spoofed.

Each browser uses a random 180-day ID and shares one visit across page loads until 30 minutes of inactivity. Each actual film start gets an independent ID. A replay after ending or closing gets a fresh ID. Checkpoints update the same row and cannot reduce coverage even if delivered out of order. Timing uses tenths of seconds. If the 92-second film changes length, update the client, validation and SQL thresholds together. Direct links to the MP4 bypass the HTML player.

## Maintenance

- Run `node --test tests/audience.test.cjs`, `deno check supabase/functions/scarlet-audience/index.ts`, and `sh tests/postgres.sh` on a Mac with PostgreSQL 17. The last command starts and stops a separate local socket-only cluster.
- Apply migrations to the Scarlet Point Website project and deploy the scarlet-audience function before publishing the site. The runtime supplies all Supabase credentials. The private schema has RLS enabled with no client policies. Only the service role has access to the two invoker functions.
- The owner keeps a private shortcut outside the site. Only the SHA-256 digest of the random 32-byte key belongs in the function. To rotate, generate a fresh 64-character lowercase hexadecimal key with a secure generator, save it privately, replace the digest of its UTF-8 text in the function, and redeploy. Never put the raw key in a URL query, server logs, site code or version control. The dashboard consumes the local shortcut fragment, immediately clears it from the address bar and keeps the key only in memory.
- Verify anonymous requests cannot fetch summaries, check the daily range and the report lock, and confirm tests do not add production visits. Use isolated browser IDs for any end-to-end production checks, then remove only those rows.

## Search preview

- Use Node 22, run `npm ci`, then `npm run build && npm test`. The build copies a public allowlist to dist/ and compiles CSS locally. Keep the homepage editor’s fields in index.html. Site page templates live in site/. The legacy PDF in the repository is the original source, and the public PDF adds a disclosure and links.
- The essays function reads the existing anonymous CMS feed at request time and generates the blog, article pages, permanent redirects and sitemap. It caches successful pages at the edge for three minutes with a one-minute revalidation window. The reading notes belong to the website. The CMS text stays intact.
- Preview builds block indexing, reference the intended production canonicals and skip statistics. Check the preview with JavaScript disabled, try both old slug URL forms, verify missing slugs return 404, and test chapter links, rotation, full screen, sharing and the keyboard. Review the redirects and the sitemap on the deployed preview.
- Before a separately approved production rollout, apply the referrals migration and deploy the updated scarlet-audience function, in that order. The original visit RPC remains compatible with old clients. Run `sh tests/postgres.sh` for local checks. Only allowlisted visit categories are stored. The private report at /insights/ includes starting page and referral groups. No per-person referral details appear in results.
- After release verify the production robots file, sitemap, legacy redirects and indexing preferences. Use the verified owner’s Google and Bing accounts for submission, URL inspection, rich result and video checks. Compare 28-day periods, separating brand searches from topical searches and AI citations from click-through visits.
