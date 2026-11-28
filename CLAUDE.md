# Project rules for Claude Code

- Read `docs/assumptions.md` before any change. Its decisions (A-xx) are binding. If a change conflicts with one, stop and ask rather than override it.
- Never add a `Co-Authored-By:` trailer naming Claude or any AI to commit messages.
- Never add "Generated with Claude Code" or similar footers to pull request titles or bodies.
- Never add AI attribution to code comments, docs or file headers.
- Commit messages use plain Conventional Commit style: `type(scope): summary`.
- Track 2 scope: fictional data only, no real patient data, no names or phone numbers in logs.
- Phone numbers in seed data stay in the unallocated `+254 000` block.
