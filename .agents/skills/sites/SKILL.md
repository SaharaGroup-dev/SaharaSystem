---
name: sites
description: "Sites Portable: local website and frontend creation, source handoff, preview, responsive browser QA and build packaging in Codex VS Code. A portable workflow inspired by ChatGPT Sites, not the native hosted service."
---

# Sites Portable — Codex VS Code

This is a local workflow, not the ChatGPT Sites connector, cloud hosting service, runtime, or authenticated API. Never claim a native Site was created, synced, opened or published unless a supported integration actually returns success. Do not invent credentials, project IDs, tool calls, or hosting manifests. A user-provided Site source export can be used as a reference.

## 1. Inspect
- Read AGENTS.md, current PRD/ERD, repository conventions, approved UI references and latest progress relevant to scope.
- Identify the existing frontend stack, routes, reusable assets, design tokens, state model, commands, package manager and existing preview setup. Do not create a second unrelated frontend.
- Ask about material unresolved choices only. Existing approved product requirements and design references take precedence over provisional ideas.
- Coordinate with engineering-workflows. Use design-taste-frontend for visual direction and ui-ux-pro-max for accessibility, interactions and design-system checks.

## 2. Build
- For an existing application use its stack; for a new throwaway prototype choose a minimal implementation suitable to the task.
- When the brief is frontend-only, use typed fixtures/mock state and explicit demo interactions; do not silently add production backends or pretend integrations work.
- Build complete routes and interactions within the agreed scope. Preserve approved assets, use accessible semantic HTML, meaningful labels, consistent typography and restrained motion. Build mobile and desktop compositions instead of squeezing a desktop canvas into a phone.
- For SaharaSystem, adhere to current PRD/ERD, including new business rules if changed; never use historical examples as business requirements. Preserve approved simple navigation, full-page feature transitions, mobile/desktop views, and non-technical user friendliness.
- Use existing assets or authorized original/licensed assets. Never copy unrelated proprietary interfaces.

## 3. Local preview and verification
- Run the repository's own dev/build scripts using its package manager and installed dependencies. If a dependency is absent, inspect the declared lockfile and ask before consequential environment changes.
- Preview locally using an available browser. Verify representative desktop and mobile widths, navigation, keyboard/focus, form validation, loading/empty/error/success states, reduced motion, and absence of overflow.
- Compare approved reference screenshots with actual render when source references exist; record deviations rather than claiming pixel-perfect parity untested.
- Run type checks, tests and build commands available in the repository. Record concrete results. Do not fabricate screenshots or browser checks.

## 4. Package and handoff
- A static deployable output must include its entry HTML and all linked local assets; framework builds should follow the repository's actual documented output.
- Provide a route map, run commands, build output paths and unresolved limitations when useful. Keep reference HTML and production artifacts distinct.
- Publish only when authorized and via an actually available, authenticated deployment provider. If the user needs a ChatGPT Site itself, use the native Sites capability in ChatGPT or ask for a source export; this portable skill cannot replace the native service.
- Never store tokens, credentials, private deployment state, or private URLs in skill files or version control.

## Done means
The requested source exists, scoped functionality is present, build and preview checks are evidenced as available, and unresolved items are explicitly disclosed.
