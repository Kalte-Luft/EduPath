# Supabase setup and reset

Project reference `kyankpfoparmuufgdabl`. The project-scoped MCP applied the EduPath migrations through `edupath_lesson_resources`. The Auth Admin API provisioned the four tagged demo accounts and the project-scoped SQL tool applied `supabase/seed.sql`. Supabase enforces trusted profile roles and chat membership. The demo Auth trigger blocks public creation of accounts.

## Local credentials

The two sign-ins for presentation are `hoc@edu.test` for the learner and `day@edu.test` for the instructor. Their passwords and the two auxiliary logins are in `~/.config/edupath/demo.env`. The app uses only the public URL and publishable key from `.env`. Keep the admin key in `~/.config/edupath/admin.env`.

## Reprovision or recreate the project data

1. In the EduPath development project, apply the SQL files in `supabase/migrations` in filename order if the schema has not yet been installed.
2. Make sure `~/.config/edupath/admin.env` contains `EDUPATH_SUPABASE_ADMIN_KEY` for that project. From the repository root, run:

   ```bash
   node --env-file="$HOME/.config/edupath/admin.env" scripts/provision-demo.mjs
   ```

   The script creates or updates only the tagged demo accounts. When the local credentials file already exists, it keeps its passwords. When absent, it generates passwords and stores them locally.
3. In the SQL Editor for the same project, run the entire `supabase/seed.sql` file. Its inserts preserve existing demo edits. Apply reset first to restore the initial scenario.

## Reset the presentation scenario

1. Sign out of the presentation session.
2. In the SQL Editor for EduPath, run `supabase/reset_demo.sql`.
3. In the same SQL Editor, run `supabase/seed.sql` and sign in again.

The reset refuses to run if a non-demo profile exists or the demo Auth accounts do not match the expected tags. It clears EduPath data linked to those demo profiles, including courses created during the demo, messages, progress and transactions. Auth IDs, passwords, static categories and the project schema are preserved. This reset was prepared for manual use.
