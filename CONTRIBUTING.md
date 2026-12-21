# Contributing

Use Conventional Commits: `feat(scope): ...`, `fix(scope): ...`,
`docs(scope): ...`, `test(scope): ...`, `refactor(scope): ...` or
`chore(scope): ...`. Keep changes focused; use separate commits for independent
features and fixes.

Versioning follows semantic versioning:

- Major: breaking changes or substantial changes in application architecture/direction.
- Minor: backwards-compatible functionality and small features.
- Patch: backwards-compatible fixes only.
- Pre-release: `-beta.N` or `-rc.N` until validation is complete.
- Update package and desktop version metadata, UI/build titles, shell-cache
  revision (when relevant), and CHANGELOG. Do not change the IPC or connector
  protocol version solely because the application version changes.

Run relevant tests before submitting. Do not commit personal manga libraries,
credentials, build caches, executables, copyrighted manga pages or site cookies.
Keep third-party licenses and notices intact. Test native changes on Windows
and disclose platform limitations.
