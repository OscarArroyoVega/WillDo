# frontend

The WillDo web app. React 19 with Vite and Tailwind CSS, written in JavaScript (`.jsx`). Sign-in happens in the browser through Supabase. Everything else goes through the API in `../gateway/`.

It is JavaScript, not TypeScript. That is a recorded exception to the layout spec (see `../docs/adr/0001-repo-structure.md`).

## Commands

Run these from `frontend/`.

| Command | What it does |
| --- | --- |
| `npm ci` | Installs dependencies from the lock file. |
| `npm run build` | Production bundle into `dist/`. This is the only automated check. |
| `npm run dev` | Dev server on port 5174. Needs `frontend/.env`. |

There are no tests, no linter and no formatter.

## Where things are

- `src/App.jsx`: the route table. Public pages are `/`, `/login`, `/signup`, `/logout`. Signed-in pages live under `/app/jobs`.
- `src/api/client.js`: every call to the API. Nothing else calls `fetch` on the backend.
- `src/auth/`: session provider, the protected route wrapper and the sign-in pages.
- `src/pages/`: the projects list and the project workspace.
- `src/components/`: the Sources, Chat and Outputs panels and their parts. `slides.js` turns a saved output into slides and `presentation.js` builds the PowerPoint download.
- `src/marketing/`: the public cover page.
- `src/supabase.js`: the Supabase browser client.

## Conventions

- Add or change an API call in `src/api/client.js` only. Paths and bodies must match `../specs/workspace.md`.
- The look follows `../specs/design.md`. The mockup `../specs/WillDo-M07-reference.html` decides sizes and colours.
- The app holds no model names and no connector credentials. It shows what the API lists.

## Known traps

- `vite.config.js` sets `strictPort`. If port 5174 is taken, the dev server stops with an error.
- `src/supabase.js` throws at startup when `VITE_SUPABASE_URL` or `VITE_SUPABASE_PUBLISHABLE_KEY` is missing from `frontend/.env`.
- The API address defaults to `http://localhost:3101/api`. Set `VITE_API_URL` (including `/api`) to change it.
- Requests have no timeout on purpose: an answer can take up to two minutes.
- The build warns that a chunk is larger than 500 kB. This is known and is not a failure.
- The package is still named `willdo-client` in `package.json`.
