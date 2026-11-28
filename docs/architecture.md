# Birthday Experience — Architecture

## 1. Project Overview

Birthday Experience is a reusable static 3D birthday website template.

The first implementation is branded:

**LEVEL 17 — A NEW CHAPTER**

Future birthday experiences should be configurable without rewriting the core components.

## 2. Creative Direction

### Visual Identity

- Soft sky-blue dominant palette.
- White and complementary blue accents.
- Gentle lighting and restrained visual effects.
- Minimal, elegant, playful 3D composition.
- Floating Dreamscape combined with Abstract 3D Gallery.
- Avoid excessive futuristic HUD and gaming-interface decoration.

### Experience Flow

1. Fake Loading — mysterious horror-inspired introduction.
2. Jumpscare — user-provided horror video with audio.
3. System Reboot — short transition.
4. Birthday Experience — sky-blue environment and birthday greeting.
5. Player Identity — interactive 3D Player ID Card.
6. Birthday Celebration — 3D trophy, confetti, and NEXT LEVEL: 18.

The introductory horror experience must be configurable and optional.

### Interaction Principles

- Start through explicit user interaction.
- Provide audio controls and a skip option.
- Start the birthday soundtrack during the reveal.
- Support pointer-based card tilt on desktop.
- Provide touch-friendly interaction on mobile.
- Respect reduced-motion preferences.
- Never block access to the birthday message.

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 |
| UI | React 19 |
| Language | TypeScript |
| Styling | CSS |
| 3D Engine | Three.js |
| React 3D Renderer | React Three Fiber |
| 3D Helpers | Drei |
| UI Animation | Motion |
| Custom Shaders | GLSL |
| Build Output | Static Export |
| Hosting | GitHub Pages |

Optional technologies such as Theatre.js, Lenis, and React Postprocessing require a justified implementation need.

## 4. Application Architecture

### App Layer

`src/app/` contains the root layout, metadata, page entry point, and global styles.

Keep the root page a Server Component unless an actual requirement justifies otherwise.

### Experience Layer

`src/components/experience/` controls the user journey.

Responsibilities:

- Scene transitions.
- Experience state.
- Loading sequence.
- Birthday reveal.
- Final celebration.

Experience states should have explicit and predictable transitions.

### Three.js Layer

`src/components/three/` contains rendering-related components.

Responsibilities:

- Canvas configuration.
- 3D objects.
- Environments.
- Lighting.
- Camera behavior.
- Visual effects.

Keep experience state management separate from rendering implementation.

### UI Layer

`src/components/ui/` contains reusable interface components such as buttons, audio controls, loading indicators, and dialogs.

### Configuration Layer

`src/config/` contains recipient information and theme configuration.

Birthday-specific information must not be hardcoded inside reusable components.

### Hooks and Utilities

- `src/hooks/`: reusable React hooks.
- `src/lib/`: shared utilities.
- `src/types/`: shared TypeScript types.
- `src/styles/`: reusable styling resources.

## 5. Reusable Birthday Configuration

The data model should support:

- Recipient name.
- Age.
- Greeting.
- Birthday message.
- Portrait image.
- YouTube subscriber snapshot.
- Theme selection.
- Jumpscare enable/disable setting.
- Video and audio asset paths.
- Celebration configuration.

Keep personal content separate from presentation.

The Player ID Card is a fictional birthday-themed parody, not an official Indonesian identity document.

Do not include NIK, residential addresses, or unnecessary sensitive information.

## 6. Scene and Rendering Strategy

- Prefer one shared Canvas when practical.
- Lazy-load expensive 3D content.
- Keep introductory UI independent from the 3D renderer.
- Use simple geometry and optimized assets.
- Avoid unnecessary post-processing.
- Provide a fallback when WebGL is unavailable.
- Ensure mobile devices receive an appropriate rendering experience.

## 7. Static Export Constraints

The application must preserve:

`output: "export"`

All required pages must be prerenderable during `next build`.

Avoid dependencies on:

- Request-time server execution.
- Server Actions.
- Dynamic cookies.
- Runtime API routes requiring request data.
- Node.js backend functionality.
- Default Next.js image optimization.

Use static configuration and bundled assets.

Any future dynamic routes must be compatible with static generation.

## 8. Server and Client Boundaries

Use Server Components for static application structure and content.

Use Client Components where needed for:

- React state.
- Event handlers.
- Motion interactions.
- Audio playback.
- Pointer tracking.
- Three.js rendering.
- Browser APIs.

Place client boundaries as close as practical to interactive components.

Never access browser-only APIs during server rendering.

Props crossing Server and Client Component boundaries must be serializable.

## 9. Asset Organization

`public/images/` — photographs and image assets.

`public/videos/` — introductory and transition videos.

`public/audio/` — background music and sound effects.

`public/models/` — optimized 3D models and related resources.

Use descriptive filenames and appropriately compressed assets.

Only include media approved for publication.

## 10. Deployment

The application targets GitHub Pages.

The deployment configuration must account for the repository subpath:

`/birthday-experience`

Do not assume root-domain asset paths work without the appropriate base-path configuration.

The source repository is public. Never commit API keys, credentials, or other secrets. Published GitHub Pages content is publicly accessible.

## 11. Quality Requirements

Meaningful implementation stages should pass:

- ESLint.
- TypeScript validation through production build.
- Static export validation.
- Browser testing.
- Responsive testing.
- Basic interaction and accessibility testing.

Performance and user experience take priority over unnecessary visual complexity.
