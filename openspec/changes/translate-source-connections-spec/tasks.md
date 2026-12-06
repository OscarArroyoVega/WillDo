# Tasks

## 1. Owner review

- [ ] 1.1 The owner reads `specs/source-connections/spec.md` in this change against `specs/connections.md`, paying attention to the eight statements listed in design.md under "Statements that go slightly beyond the prose". Done when the owner has accepted or corrected each one and `openspec validate translate-source-connections-spec --strict` passes.

## 2. Setup guide

- [ ] 2.1 Create `docs/guides/source-connections-setup.md` with the owner instructions from `specs/connections.md`: the `WILLDO_CONNECTORS_FILE` variable, the example catalog JSON, the S3 role advice, the database login advice, and the laptop and hosted setups. Done when each of those five items from the prose file is present in the guide.
- [ ] 2.2 Add to the same guide the note that the YouTube caption fetch is unofficial, what that means, and that the code is kept on its own in `gateway/lib/youtubeCaptions.js`. Done when the guide holds every sentence of that paragraph's meaning.

## 3. Publish the spec and remove the prose

- [ ] 3.1 Copy the change's spec into the main specs with the sync-specs workflow, so `openspec/specs/source-connections/spec.md` exists. Done when `openspec validate --all` passes and `openspec list --specs` shows `source-connections`.
- [ ] 3.2 Delete `specs/connections.md` with `git rm`. Before deleting, confirm that the guide from group 2 and the spec from 3.1 both exist. Done when the file is gone and both replacements are in place.

## 4. Repoint references

- [ ] 4.1 Update the links in `README.md` and `gateway/README.md`: "Source setup" and "connector configuration" point to the guide. Done when both links open the guide.
- [ ] 4.2 Update `gateway/CLAUDE.md` (the YouTube trap), `gateway/.env.example` (the `WILLDO_CONNECTORS_FILE` comment) and the `.gitignore` comment to name the guide. Done when none of the three names `specs/connections.md`.
- [ ] 4.3 Update `.claude/agents/reviewer.md` to check source imports against `openspec/specs/source-connections/spec.md`. Done when the line no longer names the prose file.
- [ ] 4.4 Update the root `CLAUDE.md` map, `openspec/config.yaml` and `docs/adr/0001-repo-structure.md` to say that `specs/` now holds only `workspace.md`. Done when all three say so and the root `CLAUDE.md` is still under 200 lines.
- [ ] 4.5 Search the repository for `specs/connections.md`. Done when the only matches are inside this change's folder.

## 5. Final check

- [ ] 5.1 Run `npm test` in `gateway/` and `npm run build` in `frontend/`. Done when the results match the current baseline: 22 of 23 tests pass on Windows with the known symlink failure, and the build passes.

## Workflow follow-up

- Archive the change once the tasks are done and reviewed.
- The next translation is `specs/workspace.md`, as its own change. When it is done, the top-level `specs/` folder is removed and exception 1 comes out of the decision record.
