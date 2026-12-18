# Project permissions

Standing grants for agents in this repository. The owner approved them on 2026-12-18.

- **Local commit:** commit the verified task change on the task branch after `npm test` and `npm run check` pass and the independent review passes.
- **Push after merge:** when the user asks to merge the task into `main`, push `main` to `origin` after the merge, once `npm test` and `npm run check` pass on the merged result. This does not cover force push, tags, releases or `npm publish`.
