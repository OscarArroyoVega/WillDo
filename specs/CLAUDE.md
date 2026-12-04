# WillDo

WillDo turns approved project sources into cited answers and user-chosen outputs.

- Call it a **project** in the UI. Keep existing `jobs` API paths, database IDs, and saved history compatible.
- Require explicit approval in Sources before reading a connection for that project. Use the signed-in user's token for project data access.
- Ground answers and outputs in the project's approved evidence. Keep citations traceable to the exact passage or row. Save an output only when the user chooses a format.
- The deployment owner selects OpenRouter models. Keep model selection and connector credentials on the server.

## Checks from the repository root

- Server changes: `npm --prefix server test`
- Client changes: `npm --prefix client run build`

For feature details, open the relevant [product](prd.md), [workspace](workspace.md), [connection](connections.md), or [design](design.md) spec.
