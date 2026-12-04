# WillDo

A private project workspace for asking questions of approved sources and turning cited answers into documents. Sources, Chat and Outputs sit side by side. The output studio offers executive summaries, PowerPoint slide decks, summaries, email drafts, and custom formats created from a brief.

[Product requirements](specs/prd.md) · [Workspace and API](specs/workspace.md) · [Source setup](specs/connections.md) · [Design](specs/design.md) · [Claude instructions](specs/CLAUDE.md)

## Run locally

Use Node.js 24 and a Supabase project with email sign-in enabled.

```sh
cd server
npm ci
cp .env.example .env
```

In `server/.env`, set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and the migration connection `DATABASE_URL`. Set `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` to your own key and chosen model slug. Optionally select separate models using `OPENROUTER_CHAT_MODEL`, `OPENROUTER_OUTPUT_MODEL` and `OPENROUTER_CREATOR_MODEL`. Register remote or database sources using the [connection guide](specs/connections.md). Paste, upload and local folders work without a catalog.

```sh
npm run migrate
npm start
```

In a second terminal at the repository root:

```sh
cd client
npm ci
cp .env.example .env
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the public Supabase settings, then run `npm run dev` and open [WillDo](http://localhost:5174). The API defaults to port 3101. When hosting separately, set the client's `VITE_API_URL` (including /api) and the server's `CLIENT_ORIGIN`.

## Upgrade an existing Jobbook installation

Keep its Supabase project and existing environment values. Add the server-side OpenRouter settings, install the new dependencies in both directories and run `npm run migrate` in server. Existing jobs appear as projects, with the same IDs and saved history. The seed command is optional and intended for a dedicated demo database.

## Check the build

- In `server`, run `npm test` for offline regression tests.
- In `client`, run `npm run build` for the production bundle.
- For the live API suite, use a dedicated Supabase test project and a configured OpenRouter model. Set `SUPABASE_SECRET_KEY` for seeding and QA user setup, run `npm run seed`, start the server, then run `node tests/integration.test.js`. The suite sends model requests.

The app grew from the Sprint Zero Jobbook MVP. The historical baseline is available on the `jobbook-mvp` branch. [MIT license](LICENSE).
