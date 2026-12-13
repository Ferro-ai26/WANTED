# Enabling the WANTED leaderboards

The public 3.3 release works on GitHub Pages without a server. Keep it published until the shared service passes the checks below. The release file contains only the game, a public project reference and a publishable key. Supabase handles anonymous sign-in and stores the results.

## Connect the restored WANTED project

The original [WANTED project](https://supabase.com/dashboard/project/sqwehxefqziwzuynknne) is already configured in this branch with its publishable key. The migration leaves legacy scores untouched.

1. In [Sign In / Providers](https://supabase.com/dashboard/project/sqwehxefqziwzuynknne/auth/providers), enable **Allow anonymous sign-ins** and save. Allow new users and keep the Data API enabled for the public schema. Leave `wanted_private` out of the exposed schemas. [Anonymous users](https://supabase.com/docs/guides/auth/auth-anonymous) have the authenticated role, so check existing permissions first if the project hosts anything else.
2. Copy [the complete setup SQL](migrations/202612130001_wanted.sql) into a new query in the [SQL Editor](https://supabase.com/dashboard/project/sqwehxefqziwzuynknne/sql/new) and select **Run**. It installs the private tables and two public functions in a transaction. It can be applied again safely. Keep the schema and functions owned by the administrator that ran the migration.

If the key changes or the game moves to a different project, copy the project reference from the project URL and the [publishable key](https://supabase.com/docs/guides/api/api-keys) into [src/leaderboard.json](../src/leaderboard.json). For a URL of the form `https://<ref>.supabase.co`, use only `<ref>` for `project`. The `publishableKey` starts with `sb_publishable_`. Everything in this file will be public. Keep management tokens, service keys, secret keys, database passwords and player sessions out of the repository.

## Check and release

Run the following in the repository root on the leaderboard branch, with Node.js 22 or newer.

```sh
npm ci
npx playwright install --only-shell chromium
npm run build
npm test
npm run test:browser
node src/public-test.cjs
npm run check:live
```

The database tests exercise the actual SQL on a temporary database. The browser test uses two isolated profiles against that database, with simulated Auth and HTTP responses. It intercepts every request. The live check reads the configured project's guest settings and both public boards without creating an account or submitting a score.

Commit the public configuration and regenerated root `index.html` together after the checks pass. Merge to `main` to publish via GitHub Pages. After deployment, run `node src/public-test.cjs https://ferro-ai26.github.io/WANTED/` and check Global from the main menu in a fresh profile. Play a real run from level 1, share a nickname and check the entry from a second profile. Confirm a later weaker run preserves the better result. Use only genuine scores on the public project.

To turn off sharing, clear both values in `src/leaderboard.json`, rebuild and publish. The tagged [3.3 source](https://github.com/Ferro-ai26/WANTED/tree/v3.3.0) is available for rollback. Neither step removes global data or revokes access to the database functions. If immediate service suspension is needed, revoke execution of the submission function in Supabase as well.

## What a shared run stores

- Reading the public boards requires no account. Choosing to share creates a guest session on the first submission. Its session is kept in browser storage. Supabase supplies the user ID to PostgreSQL. The nickname is a display name, so two profiles can use the same one.
- Each profile has at most one best per board. The public response contains rank, nickname, points, completed levels, time in simulation ticks, takedowns and a flag identifying the current player's row. The caller can also see their own rank outside the Top 20. Internal IDs stay private.
- Each submission has a unique receipt tied to the profile. Retries reuse it. The database checks the rules version, nickname, score increments, level bonuses, pickup and takedown bounds and elapsed time. It accepts at most six new run attempts per profile in any 60 seconds. Direct player access to both tables is revoked and row-level security is enabled.
- These checks suit casual competition. The server does not replay the game or verify a person's identity. A browser reset creates a separate identity. Monitor guest creation, receipts and [Supabase's anonymous sign-in limits](https://supabase.com/docs/guides/auth/auth-anonymous#abuse-prevention-and-rate-limits) if traffic grows. Adding CAPTCHA requires a corresponding client change. Deleting a guest account removes that profile's records and receipts.
