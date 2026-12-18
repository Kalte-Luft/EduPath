# Supabase setup and reset

Project reference `kyankpfoparmuufgdabl`. The project-scoped MCP applied the EduPath migrations through `edupath_action_actor` and loaded `supabase/seed.sql`. Auth holds 11 tagged demo accounts. Supabase enforces the approved demo addresses, trusted profile roles, enrollments, and chat membership.

## Local credentials

Use `hoc@edu.test` for the learner and `day@edu.test` for the instructor presentation. Their passwords and the auxiliary learner logins are in `~/.config/edupath/demo.env`. The app uses the public URL and publishable key from `.env`. Keep the project admin key in `~/.config/edupath/admin.env`.

## Provision or update the demo

1. Apply pending files from `supabase/migrations` in filename order to the EduPath development project.
2. Make sure `~/.config/edupath/admin.env` contains `EDUPATH_SUPABASE_ADMIN_KEY` for that project. From the repository root, run:

   ```bash
   node --env-file="$HOME/.config/edupath/admin.env" scripts/provision-demo.mjs
   ```

   The script creates missing tagged accounts and saves generated credentials locally. Existing Auth IDs and passwords are preserved.
3. In the SQL Editor or project-scoped MCP for the same project, run all of `supabase/seed.sql` in a single transaction. The seed uses stable fixture labels and skips conflicts, so running it again adds missing fixtures while preserving existing rows and edits. Dates are relative to the time each fixture is first inserted. Use the reset below only when restoring the full presentation scenario.

New references should reuse the fixture course labels and Auth tags in `supabase/seed.sql`. See [Data contract and demo seed](DATA_REQUIREMENTS.md) for the target counts and storylines.

## Lesson media

The seed links to the publishers’ original YouTube videos and the app uses its existing video player. The lesson prose and slides are original demo content. The app also uses the existing bundled English audio, Figma assets, and links to official Python and pandas documentation. [freeCodeCamp Python](https://www.youtube.com/watch?v=rfscVS0vtbw) · [Keith Galli pandas](https://www.youtube.com/watch?v=vmEHCJofslg) · [BBC Learning English café conversation](https://www.youtube.com/watch?v=bVRIpmjTSxM)

## Reset the presentation scenario

1. Sign out of the presentation session.
2. In the SQL Editor for EduPath, run `supabase/reset_demo.sql`.
3. Run `supabase/seed.sql` in the same project and sign in again.

The reset requires all 11 approved Auth accounts and refuses a database with non-demo profiles or mismatched demo profiles. It clears data linked to those demo profiles, including courses created during the demo, messages, progress and transactions. Auth IDs, passwords, static categories and the schema are preserved.
