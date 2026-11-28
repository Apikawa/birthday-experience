# Development Guidelines

## 1. Development Workflow

- Develop locally using VS Code and PowerShell.
- Use npm as the package manager.
- Use GitHub as the remote source repository.
- Do not edit the remote repository directly during normal local development.
- Preserve the existing Git repository and branch configuration.

## 2. Documentation First

Before implementing or changing Next.js functionality:

1. Inspect the installed Next.js version.
2. Read relevant documentation under `node_modules/next/dist/docs/`.
3. Confirm the API and configuration match the installed version.
4. Review dependency documentation when using unfamiliar APIs.

Do not rely solely on remembered APIs from older framework versions.

## 3. Change Management

- Start with repository and working-tree inspection.
- Default to read-only investigation.
- Explain intended file changes before implementation when scope is unclear.
- Modify only files relevant to the assigned task.
- Do not overwrite unrelated user changes.
- Do not delete assets without explicit approval.
- Avoid unnecessary refactoring.

## 4. Dependencies

- Do not install, uninstall, or upgrade dependencies without approval.
- Verify React and Next.js compatibility.
- Avoid unnecessary dependency duplication.
- Do not use npm overrides merely to silence warnings.
- Prefer existing installed libraries when appropriate.

## 5. Code Quality

- Use TypeScript.
- Prefer small components with clear responsibilities.
- Separate configuration from presentation.
- Avoid unnecessary global state.
- Avoid unnecessary Client Component boundaries.
- Keep browser-only APIs out of server-rendered execution.
- Avoid hydration mismatches.
- Handle loading and error states.
- Respect accessibility and reduced-motion preferences.

## 6. 3D Development

- Use React Three Fiber for React-integrated Three.js scenes.
- Use Drei when its helpers provide a clear advantage.
- Separate 3D rendering logic from DOM-based UI.
- Avoid excessive Canvas instances.
- Optimize geometry, textures, model complexity, and rendering resolution.
- Use custom GLSL shaders only when standard materials are insufficient.
- Do not introduce post-processing without a measurable visual benefit.

## 7. Static Export Compatibility

- Preserve `output: "export"`.
- Do not introduce server-dependent functionality.
- Test static production builds after architectural changes.
- Account for GitHub Pages base paths and static asset paths.
- Do not assume development behavior guarantees export compatibility.

## 8. Assets and Privacy

- Use assets authorized for the project.
- Avoid embedding private personal information.
- Never include official identity-document numbers or residential addresses.
- Ensure photographs and audio are approved for publication.
- Treat deployed media as publicly accessible.

## 9. Validation

Run appropriate checks after implementation:

- `npm run lint`
- `npm run build`

Also test the affected feature in the browser.

Report actual validation results. Never claim an unexecuted test passed.

## 10. Git Safety

- Read-only Git inspection is allowed.
- Never commit or push without explicit approval.
- Do not reset, rebase, merge, or force-push without explicit approval.
- Do not stage unrelated files.
- Inspect the staged diff before a proposed commit.
- Explain expected Git changes before requesting approval.

## 11. Reporting

After each assigned task, report:

- Files inspected.
- Files created or modified.
- Dependencies changed.
- Tests actually executed.
- Remaining issues.
- Git status when relevant.
