# Scarlet Point audience report

The public pages run audience.js only on the production hostnames. The report at /insights/ has no third-party scripts. Only the Supabase Edge Function can read and write the private activity table. Visitor requests are untrusted client signals. They are useful for audience estimates and can be blocked or spoofed.

Each browser uses a random 180-day ID and shares one visit across page loads until 30 minutes of inactivity. Each actual film start gets an independent ID. A replay after ending or closing gets a fresh ID. Checkpoints update the same row and cannot reduce coverage even if delivered out of order. Timing uses tenths of seconds. If the 92-second film changes length, update the client, validation and SQL thresholds together. Direct links to the MP4 bypass the HTML player.

## Maintenance

- Run `node --test tests/audience.test.cjs`, `deno check supabase/functions/scarlet-audience/index.ts`, and `sh tests/postgres.sh` on a Mac with PostgreSQL 17. The last command starts and stops a separate local socket-only cluster.
- Apply migrations to the Scarlet Point Website project and deploy the scarlet-audience function before publishing the site. The runtime supplies all Supabase credentials. The private schema has RLS enabled with no client policies. Only the service role has access to the two invoker functions.
- The owner keeps a private shortcut outside the site. Only the SHA-256 digest of the random 32-byte key belongs in the function. To rotate, generate a fresh 64-character lowercase hexadecimal key with a secure generator, save it privately, replace the digest of its UTF-8 text in the function, and redeploy. Never put the raw key in a URL query, server logs, site code or version control. The dashboard consumes the local shortcut fragment, immediately clears it from the address bar and keeps the key only in memory.
- Verify anonymous requests cannot fetch summaries, check the daily range and the report lock, and confirm tests do not add production visits. Use isolated browser IDs for any end-to-end production checks, then remove only those rows.
