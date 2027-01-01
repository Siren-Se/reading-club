# Season 002 — Marsiyas

The world is served from the existing Reading Club Supabase project, never from public or bundled story assets. The public folder contains only the presentation and runtime. The database stores per-progress HTML, hotspot configurations and gated images. Club login, membership, stage progress, journal, votes and discussions use the existing club account and season-keyed tables. The sealed letter and final keepsake use dedicated RLS tables.

Staging: the migration creates season `marsiyas` with `published=false`, `registration_open=false`. Private seed (not in the public repository): 12 stages, 12 after-reading materials, 859 page variants, 13 progress configurations, 76 illustrations. Do not publish until the load and permission audits pass.

Preview after frontend deployment: grant only existing club administrators explicit season_preview_access; set registration_open=true while published remains false. Verify the guest and other accounts cannot see the season. Preview progress is real and isolated. No winter migration, data replacement or resets. Public launch is a later operation.

Rollback: keep published=false and registration_open=false; withdraw only the new season's preview grants if necessary. Reverting the frontend commit restores the previous club navigation; do not delete participant records.
