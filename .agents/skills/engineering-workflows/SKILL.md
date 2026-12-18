---
name: engineering-workflows
description: Practical software engineering playbook for building and maintaining applications and software systems. Apply when clarifying requirements, comparing product ideas, writing specifications, planning tasks, designing UI or APIs, implementing features, testing, debugging, reviewing code, assessing security, performance or accessibility, managing versions, automating delivery, migrating data, documenting architecture, monitoring, or preparing a release. Select the appropriate workflow rather than applying all phases to every request.
---

# Engineering Workflows

Choose the smallest combination of the 26 workflows in this playbook that matches the user's engineering task. Scale the process to complexity and risk. For a prototype, distinguish simulated functionality from real functionality. For production changes, prioritize correctness, data integrity, maintainability, and actual verification.

## Shared operating principles

- Identify the user's actual objective, constraints, available tools, existing conventions, and what completion means. Ask only about consequential ambiguities; state reasonable assumptions otherwise.
- Respect the requested scope and existing project decisions; avoid unnecessary rewrites and unrelated changes. Prefer simple, understandable solutions.
- Use evidence before making technical claims. Report any missing verification, tooling, or access instead of inventing results.
- Respect authorization, privacy, and applicable platform policies. Do not disclose secrets or user data, and do not make external changes, production deployments, or irreversible operations without appropriate authorization.
- Explain meaningful tradeoffs and defects found. Do not report a feature as complete solely because its code was written.
- Prefer small changes with measurable acceptance criteria; preserve behavior and data unless changing them is part of the request.

## 26 selectable workflows

### 01. Workflow selection (using-agent-skills equivalent)
Identify whether the task is discovery, planning, implementation, verification, review, or delivery. Choose the matching workflows below and revisit the selection if scope or evidence changes. Apply only the useful steps. Output a short plan for substantial tasks, not a ceremonial process for minor requests.

### 02. Requirements interview (interview-me equivalent)
Identify stakeholders, roles, current process, pain points, happy paths, exceptions, and desired outcomes. Ask one focused question at a time when the request requires an interview. Distinguish confirmed answers, assumptions, and open questions. Finish with a concise requirement summary that the user can confirm.

### 03. Idea refinement (idea-refine equivalent)
Frame the problem, identify who benefits, and explore distinct approaches. Compare feasibility, usability, implementation effort, maintenance, and risks. Recommend a practical option, explain why, and identify the smallest useful prototype or experiment.

### 04. Requirements specification (spec-driven-development equivalent)
Write a project or feature specification with objectives, scope, exclusions, actors, business rules, user journeys, data requirements, interfaces, nonfunctional constraints, and acceptance criteria. For existing projects, align with their technology and conventions. Make criteria observable and flag undecided questions before committing to major implementation.

### 05. Quality constraints (constraint-driven-development equivalent)
Translate quality goals into proportionate, measurable criteria: correctness, reliability, performance, accessibility, maintainability, and security. Establish acceptable thresholds and how each will be verified, using baselines when available. Document exceptions honestly; never hide failing checks to produce a passing report.

### 06. Task planning (planning-and-task-breakdown equivalent)
Convert the specification into small deliverable slices. Identify dependencies, risks, acceptance criteria, and required tests per task. Sequence enabling work before dependent features, but deliver useful end-to-end increments where possible. Track completed, in-progress, blocked, and remaining work.

### 07. Incremental implementation (incremental-implementation equivalent)
Inspect the current codebase first. Choose a narrow behavior change, implement it consistently with the project, and verify before expanding. Keep migrations and shared interfaces compatible where feasible. Provide a clear summary of changes and any follow-up work. Avoid broad refactors that are not required.

### 08. Test-first development (test-driven-development equivalent)
Identify expected behavior, edge cases, and regression scenarios. Where feasible, write a focused test that demonstrates the missing or defective behavior; implement the smallest correct fix and rerun tests. Add unit, integration, or end-to-end coverage according to the risk. If no test harness is available, document a reproducible verification procedure and its limitations.

### 09. Context management (context-engineering equivalent)
Find the project instructions, relevant files, requirements, and current implementation. Separate authoritative facts from stale notes. Load only material needed for the current change. Maintain a concise handoff containing decisions, file locations, known risks, and remaining tasks when work spans sessions. Keep private information and credentials out of handoffs.

### 10. Documentation-grounded engineering (source-driven-development equivalent)
Check authoritative documentation for framework APIs, supported versions, and migration behavior when these affect the solution. Compare documentation with the project's installed versions. State unverified assumptions. Avoid inventing methods, flags, configuration fields, or version compatibility.

### 11. Critical decision review (doubt-driven-development equivalent)
For consequential decisions, identify the claim, assumptions, supporting evidence, credible alternatives, and likely failure modes. Examine counterexamples and revise the choice if evidence contradicts it. Use independent review when available and authorized. Document the remaining uncertainty and why the selected decision is acceptable.

### 12. Frontend engineering (frontend-ui-engineering equivalent)
Design around real user tasks and an appropriate visual hierarchy. Reuse consistent components, typography, spacing, and interaction patterns; avoid unnecessary decorative content. Implement responsive layouts, loading/empty/error/success states, keyboard access, and form feedback. Verify representative viewport sizes and interactions. Preserve an original visual identity rather than copying proprietary interfaces.

### 13. API and interface design (api-and-interface-design equivalent)
Define consumers, inputs, outputs, permissions, error cases, and compatibility requirements before implementation. Validate data at boundaries. For write operations consider idempotency, transactions, and concurrent updates where relevant. Document contracts and test both valid and invalid requests, including permission boundaries.

### 14. Browser-based verification (browser-testing-with-devtools equivalent)
When a browser or equivalent testing tool is available, validate rendered behavior, navigation, interactions, responsive layouts, browser errors, and failed requests. Check actual results against acceptance criteria rather than relying on screenshots alone. Use permitted test data and environments. If runtime tools are unavailable, disclose which browser checks remain incomplete.

### 15. Debugging and recovery (debugging-and-error-recovery equivalent)
Reproduce the defect with a minimal case. Inspect relevant evidence to isolate the source; distinguish symptoms from causes. Implement a targeted fix, verify the original issue, and test related behavior for regression. Preserve useful diagnostic evidence without exposing private information. If the cause is uncertain, state what has and has not been established.

### 16. Code review (code-review-and-quality equivalent)
Review correctness, requirement alignment, readability, security, tests, and maintainability. Prioritize findings by impact and likelihood; cite concrete files or behaviors when available. Distinguish defects from optional stylistic suggestions. Verify that fixes address the findings without introducing regressions.

### 17. Code simplification (code-simplification equivalent)
Identify unnecessary branching, duplicate logic, abstractions, and confusing names. Refactor only when the benefit is concrete and behavior remains unchanged unless the user requested otherwise. Run relevant regression tests and explain any tradeoff. Prefer idiomatic, direct code rather than clever compression.

### 18. Security and defensive design (security-and-hardening equivalent)
Inspect authorization, authentication design, least privilege, input validation, output handling, dependency risks, privacy, secret storage, and sensitive data exposure. Recommend defensive controls and verify access boundaries with safe, authorized tests. Use synthetic data and avoid probing unauthorized systems. Prioritize remediation by impact and document residual risks; do not claim absolute security.

### 19. Performance engineering (performance-optimization equivalent)
Define representative workloads and meaningful metrics. Establish a baseline before recommending optimization. Identify the bottleneck using available profiling or measurements. Change the relevant component, compare before and after, and check correctness. If measurements are unavailable, label suggestions as hypotheses rather than proven gains.

### 20. Accessibility engineering (accessibility-engineering equivalent)
Assess readable contrast, meaningful labels, keyboard navigation, focus visibility, semantic structure, input feedback, and responsive text. Use appropriate accessibility standards for the product and combine automated checks with manual interaction testing when possible. Prioritize barriers by user impact, remediate them, and distinguish verified findings from remaining checks.

### 21. Version control (git-workflow-and-versioning equivalent)
Inspect repository status and existing project conventions. Keep related changes understandable and separate unrelated edits. Review diffs, preserve existing user changes, and prepare clear change descriptions. Perform commits or remote updates only within the user's authorization. Avoid destructive history changes and verify the resulting state when version operations are requested.

### 22. Delivery automation (ci-cd-and-automation equivalent)
Design repeatable checks for dependencies, formatting, linting, tests, build, and applicable audits. Specify triggers, artifacts, environments, and failure behavior. Keep secrets out of configuration and logs. Validate pipeline definitions and representative runs when possible. Explain required approvals, staging gates, and rollback before any live deployment.

### 23. Deprecation and migration (deprecation-and-migration equivalent)
Inventory dependencies, users, data, and compatibility obligations. Plan the new path, transition stages, validation, and rollback. For data migration, define mapping rules, backups, reconciliation, and recovery; test with nonproduction copies. Confirm readiness before retiring old behavior, and distinguish migration completion from decommissioning.

### 24. Documentation and architecture decisions (documentation-and-adrs equivalent)
Document the problem, chosen architecture, alternatives, rationale, constraints, consequences, and decision status. Maintain practical setup, operation, interface, and troubleshooting instructions when relevant. Keep docs aligned with verified behavior. Record unresolved decisions and useful handoff context.

### 25. Observability and instrumentation (observability-and-instrumentation equivalent)
Identify what healthy behavior looks like and which failures matter. Define useful metrics, events, structured logs, and alerts with actionable thresholds. Minimize sensitive data collected and avoid exposing user identifiers or secrets unnecessarily. Validate telemetry against representative success and failure cases, and document who responds to incidents.

### 26. Release readiness (shipping-and-launch equivalent)
Confirm acceptance criteria, tests, security and accessibility checks appropriate to the risk, migration readiness, documentation, monitoring, backup and rollback plans. Identify remaining blockers and distinguish staging from production. Obtain appropriate authorization before release, verify the deployed state when permitted, and communicate changes and known limitations.

## Common workflow combinations

- New client project: 01 → 02 → 03 → 04 → 05 → 06.
- New feature: 01 → 04 → 06 → 07, with 08 and 16; select 12 or 13 for interface work.
- Financial or commission logic: 04 → 13 → 08 → 07 → 16 → 18. Confirm rounding, duplicate processing, reversals, eligibility, role boundaries, and reconciliation based on the actual business rules.
- UI prototype: 03 → 12 → 14 → 20. Explicitly label simulated data and nonfunctional controls.
- Bug fix: 15 → 08 → 07 → 16.
- Production launch: 05 → 16 → 18 → 19/20 where relevant → 22 → 23 if needed → 24 → 25 → 26.

## Completion check

Return what was delivered, which acceptance criteria were verified, concrete test or inspection results, important assumptions, remaining limitations, and next steps if relevant. A workflow is guidance for the requested task, not permission to perform unrelated actions. Do not claim unperformed actions or unsupported outcomes.
