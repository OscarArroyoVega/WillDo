# WillDo

A private project workspace for asking questions of approved sources and turning cited answers into documents. Sources, Chat and Outputs sit side by side. The output studio offers PowerPoint slide decks, summaries, email drafts, and custom formats created from a brief.

[Product requirements](docs/specs/prd.md) · [Workspace and API](docs/specs/workspace.md) · [Source setup](docs/specs/connections.md) · [Design](docs/specs/design.md) · [Claude instructions](CLAUDE.md)

## Run locally

Use Node.js 24 and a Supabase project with email sign-in enabled.

```sh
cd gateway
npm ci
cp .env.example .env
```

In `gateway/.env`, set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and the migration connection `DATABASE_URL`. Set `ANTHROPIC_API_KEY` to your own Anthropic key. Every AI call goes to Anthropic's Claude. The model defaults to `claude-opus-5-5`; set `ANTHROPIC_MODEL` to choose another, or select separate models using `ANTHROPIC_CHAT_MODEL`, `ANTHROPIC_OUTPUT_MODEL` and `ANTHROPIC_CREATOR_MODEL`. Register remote or database sources using the [connection guide](docs/specs/connections.md). Paste, upload and local folders work without a catalog.

```sh
npm run migrate
npm start
```

In a second terminal at the repository root:

```sh
cd frontend
npm ci
cp .env.example .env
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the public Supabase settings, then run `npm run dev` and open [WillDo](http://localhost:5174). The API defaults to port 3101. When hosting separately, set the client's `VITE_API_URL` (including /api) and the server's `CLIENT_ORIGIN`.

## Upgrade an existing Jobbook installation

Keep its Supabase project and existing environment values. Add the server-side `ANTHROPIC_API_KEY`, install the new dependencies in both directories and run `npm run migrate` in `gateway`. Existing jobs appear as projects, with the same IDs and saved history. The seed command is optional and intended for a dedicated demo database.

## Check the build

- In `gateway`, run `npm test` for offline regression tests.
- In `frontend`, run `npm run build` for the production bundle.
- For the live API suite, use a dedicated Supabase test project and an Anthropic API key. Set `SUPABASE_SECRET_KEY` for seeding and QA user setup, run `npm run seed`, start the server, then run `node tests/integration.test.js`. The suite sends model requests.

The app grew from the Sprint Zero Jobbook MVP. The historical baseline is available on the `jobbook-mvp` branch. [MIT license](LICENSE).
