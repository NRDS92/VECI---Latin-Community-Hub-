<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# VECI Admin ownership

Protected administration and moderation workflows belong here. Write product files in this repository. Integration owns root tooling, CI and lockfiles. Route Backend and shared contract changes to their respective owners. Reuse local architecture and development docs, and preserve the framework instructions above.

Canonical source is NRDS92/VECI---Latin-Community-Hub-, under docs/engineering at the Integration-approved revision. On this host use C:/Users/acami/Desktop/VECI Landing/VECI-DEV/monorepo. For a separate host, open an accessible checkout of that revision and use the explicit paths to PRODUCT_RULES.md, CONTRACTS_POLICY.md, DESIGN_SYSTEM_POLICY.md, DEVELOPMENT_ENVIRONMENTS.md and INTEGRATION_PROTOCOL.md. Do not assume sibling checkout instructions are loaded. Shared Skills live under .agents/skills in that source and need separate discovery setup if absent locally.

Use npm ci and npm run dev with the allocated port and isolated API. Run these checks individually from the repository root before handoff.

    npx next typegen
    npx tsc --noEmit
    npm test
    npm run lint
    npm run build -- --webpack

Register work, verify branch, scope and environment, preserve local changes, and hand off test evidence and the contract version. Integration coordinates shared files and merges. No production writes or deployment during local work. AGENTS guidance is advisory.
