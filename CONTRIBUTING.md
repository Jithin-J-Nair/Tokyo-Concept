# Contributing

Thanks for looking at Small Tokyo. Issues and pull requests are welcome when they follow the rules below. Maintainers may close pull requests that ignore them.

## Before you start

Open or claim an issue before any non-trivial pull request. Non-trivial means a behavior change, a data or geometry change, a script change, a dependency, or anything larger than a wording fix.

One focused change per pull request. Do not mix a diorama fix with an explorer feature, or a refactor with an unrelated cleanup.

## Branches and commits

Branch from `main`:

```text
type/short-description
```

Use lowercase and hyphens. `type` is a Conventional Commit type: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, or `ci`.

Example: `fix/bake-resume`.

Commit subjects use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```text
type(scope): subject
```

`scope` is optional. Keep the subject imperative and specific (`fix(bake): skip tiles that already exist`).

## Local checks

This repository has no `test` script. Playwright captures bake frames; it is not a test suite.

From a clean install:

```bash
npm install
npm run lint
npm run build
```

Both commands must exit 0 before you open the pull request. Lint already prints unused-variable warnings in the diorama scripts; those warnings are not a failure. CI runs the same two commands on pull requests and on pushes to `main`.

If you change stitched diorama geometry, also run:

```bash
python3 pocket-tokyo/stitched/work/rulebook_check.py
```

The script imports `shapely`, which `npm install` does not provide. Read `pocket-tokyo/RULEBOOK.md` before editing that plot. Do not claim alignment without the check exiting 0.

`npm run dev` serves [http://127.0.0.1:3417](http://127.0.0.1:3417). Pocket Tokyo:

```bash
python3 -m http.server 3847 --bind 127.0.0.1 -d pocket-tokyo
```

## Dependencies, secrets, and generated code

- Do not add a dependency without an issue that says why the existing stack is not enough. Wait for a maintainer to agree before you add it.
- Do not commit secrets, credentials, API keys, tokens, or personal data. `.env*` is gitignored except `.env.example`. Put new variable names there with empty values.
- Do not commit bake PNGs (`tokyo-bake/tiles/`), `tokyo-bake/illustrated/`, or `tokyo-bake/bake-progress.json`.
- Do not open a pull request that is generated or bulk-dumped by an AI tool without a human review. You must be able to explain every change and why it is smaller than the surrounding code. Maintainers will close dumps they cannot review.

## Review

All pull requests need maintainer review before merge. Do not merge your own pull request.

Use the pull request template. Fill the checklist. If a box does not apply, say why.

Report vulnerabilities through GitHub Security Advisories, as described in [SECURITY.md](SECURITY.md). Do not file them as public issues.
