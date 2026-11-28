<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Birthday Experience — Agent Guidelines

## Project Identity

A reusable static 3D birthday website template.

First implementation:

**LEVEL 17 — A NEW CHAPTER**

Read these documents before implementation:

- `docs/architecture.md`
- `docs/development-guidelines.md`

## Operating Principles

- Default to read-only inspection.
- Understand existing files before proposing changes.
- Do not modify files outside the assigned task.
- Do not overwrite or delete user assets without approval.
- Do not install, remove, or upgrade dependencies without approval.
- Explain significant architectural changes before implementation.
- Do not introduce unnecessary abstractions or dependencies.

## Technical Requirements

- Preserve Next.js static export compatibility.
- Use TypeScript.
- Keep recipient data separate from reusable components.
- Separate experience orchestration from 3D rendering.
- Keep Client Component boundaries as small as practical.
- Optimize media, 3D models, textures, and rendering performance.
- Respect mobile devices and reduced-motion preferences.
- Use the locally installed Next.js documentation before implementing framework APIs.

## Git Safety

- Read-only Git inspection is allowed.
- Never commit or push without explicit user approval.
- Never reset, rebase, merge, or force-push without explicit approval.
- Do not stage unrelated files.
- Inspect the staged diff before a proposed commit.

## Reporting

After each assigned task, report:

- Files inspected.
- Files created or modified.
- Dependencies changed.
- Tests actually executed.
- Remaining issues.
- Git status when relevant.

The user controls implementation scope and repository operations.
