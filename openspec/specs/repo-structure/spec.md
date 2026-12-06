# Repo Structure Specification

## Purpose

Defines where code, contracts, specs, instructions and the Claude Code harness live in this repository, so that every session places and finds things the same way.

This spec is the source of truth for layout. Its final home is `openspec/specs/repo-structure/spec.md`. Any exception to it needs an ADR in `docs/adr/`.

Two things here are called "agents" and are kept apart:

- `.claude/agents/` holds subagents that help develop this repository in Claude Code.
- `services/<service>/src/<service>/agentic/` holds the product's own agents, which ship to users.

Deferred until a second person works on the repository: `CODEOWNERS` and a CI check on protected paths.

## Requirements

### Requirement: Top-level layout
The repository SHALL use the top-level layout below and SHALL NOT contain other top-level directories unless an ADR records the exception.

```text
.
├── CLAUDE.md                    # repo-wide instructions (short)
├── README.md
├── Makefile                     # single interface: dev, test, lint, gen
├── docker-compose.yml
├── .claude/
│   ├── settings.json            # permissions and hook registration (committed)
│   ├── agents/<name>.md         # subagents
│   ├── hooks/<name>.sh          # hook scripts
│   └── skills/<skill>/SKILL.md  # reusable workflows
├── openspec/
│   ├── specs/<capability>/spec.md   # living specs: what is true now
│   └── changes/<change>/            # proposals in progress
├── contracts/                   # OpenAPI and event schemas
├── frontend/                    # web UI (JavaScript or TypeScript)
├── gateway/                     # Node.js + Express API layer
├── services/<service>/          # backend services
├── packages/                    # shared libraries: ts/ and py/
├── docs/
│   └── adr/                     # decision records
├── infra/
├── scripts/
└── tests/                       # cross-service end-to-end tests only
```

Workspace and package-manager files stay at the root in whatever form the project already uses.

#### Scenario: New top-level directory
- **WHEN** a change adds a top-level directory that is not in the layout
- **THEN** the same change adds an ADR explaining it and updates this spec

### Requirement: No speculative directories
A directory SHALL exist only when it holds real content. Placeholder directories for future work, such as `client/`, SHALL NOT be created. This applies inside `.claude/` too: `rules/`, `agent-memory/` and a root `.mcp.json` MAY be added when they are needed and not before.

#### Scenario: Planned but undefined component
- **WHEN** a component is planned but has no code or contract yet
- **THEN** no directory is created for it

### Requirement: Service shape
Every directory under `services/` SHALL have the same internal shape, whether it runs a workflow, a single agent or a multi-agent system.

```text
services/<service>/
├── CLAUDE.md
├── README.md
├── Dockerfile
├── pyproject.toml
├── .env.example
├── src/<service>/
│   ├── api/          # thin HTTP or event handlers
│   ├── domain/       # business logic, no model calls
│   └── agentic/      # workflow, agent or multi-agent system
│       ├── main.py   # the single entry point into agentic code
│       ├── agents/   # only when there is more than one agent
│       ├── tools/
│       └── prompts/  # prompts as files, never inline strings
├── evals/            # datasets and graders for this service
└── tests/            # unit and integration tests for this service
```

#### Scenario: Service grows from workflow to multi-agent
- **WHEN** a service replaces a workflow with several agents
- **THEN** the new agents are added under `agentic/agents/` and callers still enter through `agentic/main.py`

#### Scenario: Service runs alone
- **WHEN** a developer starts one service from its own directory using its README
- **THEN** it starts without requiring code from another service's directory

### Requirement: Layers and dependencies
`frontend/` and `gateway/` SHALL be JavaScript or TypeScript. Services SHALL be Python unless an ADR says otherwise. Dependencies SHALL point one way: `frontend` → `gateway` → `services` → `packages`. A service SHALL NOT import code from another service. The gateway SHALL handle authentication, routing, rate limiting and streaming only, and SHALL NOT contain business logic or call a model.

#### Scenario: Two services need the same helper
- **WHEN** a second service needs code that exists inside another service
- **THEN** the code is moved to `packages/` and both import it from there

#### Scenario: Endpoint needs a model call
- **WHEN** a new endpoint needs a model response
- **THEN** the gateway forwards the request to a service, and the model call happens in that service's `agentic/`

### Requirement: Contracts and generated types
API and event contracts SHALL live in `contracts/`. Types for both languages SHALL be generated from them into `packages/` by `make gen` and SHALL NOT be edited by hand.

#### Scenario: API field changes
- **WHEN** a request or response field changes
- **THEN** the contract file is changed first and the generated types are regenerated in the same change

### Requirement: Instruction files
`CLAUDE.md` SHALL be the project instruction file. There SHALL be one at the repository root and one in `frontend/`, in `gateway/` and in each service. The root file SHALL contain only the repository map, the install command, repo-wide rules and pointers. A component file SHALL contain that component's build, test and lint commands, runnable from its own directory, plus its conventions and known traps. Files SHALL NOT repeat each other, and each SHALL stay under 200 lines. Personal instructions SHALL go in `CLAUDE.local.md`, which git ignores.

#### Scenario: New service
- **WHEN** a service is added
- **THEN** it has its own `CLAUDE.md`

#### Scenario: Command changes
- **WHEN** a component's test or build command changes
- **THEN** its `CLAUDE.md` is updated in the same change

### Requirement: Right mechanism for each kind of rule
Each piece of guidance SHALL use the mechanism that fits it:

| Kind of content | Mechanism | Location |
|---|---|---|
| A fact or convention Claude should know | Instruction file | `CLAUDE.md` (root or component) |
| A procedure with several steps | Skill | `.claude/skills/<skill>/SKILL.md` |
| A self-contained task with noisy output or restricted tools | Subagent | `.claude/agents/<name>.md` |
| Something that must never happen | Permission rule | `.claude/settings.json` |
| Something that must always happen | Hook | `.claude/hooks/` and `.claude/settings.json` |

#### Scenario: Multi-step procedure
- **WHEN** an instruction is a procedure with several steps
- **THEN** it is written as a skill, not added to a `CLAUDE.md`

#### Scenario: Rule that must never be broken
- **WHEN** a rule must hold regardless of what Claude decides
- **THEN** it is enforced by a permission rule or a hook, and the instruction file only explains it

### Requirement: Harness lives at the repository root
`.claude/settings.json`, `.claude/hooks/` and `.claude/agents/` SHALL exist only at the repository root. Sessions SHALL be started from the repository root, because project settings and the hooks registered in them are read from the directory the session starts in. `.claude/settings.local.json` SHALL be ignored by git. No settings file SHALL contain a secret.

#### Scenario: Work on one service
- **WHEN** a developer works on a single service
- **THEN** the session is still started from the repository root so the permissions and hooks apply

### Requirement: Protected paths
Paths that Claude must not change, and files it must not read, SHALL be listed as `permissions.deny` rules in `.claude/settings.json`. The list SHALL include `.env` files.

#### Scenario: Claude edits a protected file
- **WHEN** Claude tries to edit a file covered by a deny rule
- **THEN** the edit is refused

#### Scenario: Protected path added
- **WHEN** a path needs protection
- **THEN** a deny rule is added to `.claude/settings.json` and the root `CLAUDE.md` mentions it in one line

### Requirement: Subagents
Subagents SHALL live in `.claude/agents/<name>.md` with `name` and `description` frontmatter and an explicit `tools` list limited to what the subagent needs. A subagent SHALL be created only for self-contained work that returns a summary, such as a review or an eval run. Work that needs the main conversation's context SHALL be a skill instead.

#### Scenario: Read-only reviewer
- **WHEN** a subagent only reviews code
- **THEN** its `tools` list contains no tool that edits files

#### Scenario: Product agent
- **WHEN** code implements an agent that ships to users
- **THEN** it lives under a service's `agentic/` directory and never under `.claude/agents/`

### Requirement: Hooks
Hook scripts SHALL live in `.claude/hooks/`, SHALL be executable, and SHALL be registered in `.claude/settings.json` using `$CLAUDE_PROJECT_DIR` to reference them. Each script SHALL start with a comment stating the event it handles and what it does. A hook that slows every tool call noticeably SHALL NOT be added.

#### Scenario: New hook
- **WHEN** a hook is added
- **THEN** its script is in `.claude/hooks/`, it is registered in `.claude/settings.json`, and the root `CLAUDE.md` mentions it in one line

### Requirement: Skills
Hand-written skills SHALL live in `.claude/skills/<skill>/SKILL.md` with `name` and `description` frontmatter. New hand-written commands SHALL be skills. Files generated by a tool such as OpenSpec SHALL stay where the tool puts them.

#### Scenario: Repeated procedure
- **WHEN** the same multi-step procedure is explained to Claude a second time
- **THEN** it is written as a skill

### Requirement: Spec-driven changes
Non-trivial work SHALL start as a change under `openspec/changes/`. Living specs SHALL describe behaviour, not implementation, with one capability per service plus cross-cutting capabilities such as this one. A change that alters behaviour SHALL update the affected spec in the same commit or pull request. Hotfixes and small changes MAY skip the spec workflow.

#### Scenario: New feature
- **WHEN** a feature changes what a service does
- **THEN** a change folder with a proposal, tasks and spec deltas exists before implementation starts

#### Scenario: Small fix
- **WHEN** a fix does not change specified behaviour
- **THEN** no change folder is required

### Requirement: Evals beside the service
Every service that calls a model SHALL have an `evals/` directory. A change to a prompt, model or tool definition SHALL be accompanied by a run of that service's evals.

#### Scenario: Prompt edit
- **WHEN** a file under `agentic/prompts/` changes
- **THEN** that service's evals are run and the result is reported with the change

### Requirement: Tests and decisions
Unit and integration tests SHALL live inside the component they test; the top-level `tests/` directory SHALL contain only tests that cross service boundaries. Architecture decisions and every exception to this spec SHALL be recorded as numbered ADRs in `docs/adr/`.

#### Scenario: Single-service test
- **WHEN** a test exercises one service only
- **THEN** it lives in that service's `tests/`

#### Scenario: Structural exception
- **WHEN** a change deviates from this spec
- **THEN** it adds an ADR stating the deviation and the reason
