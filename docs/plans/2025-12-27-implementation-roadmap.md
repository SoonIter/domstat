# domstat Implementation Roadmap

> Design document for implementing domstat MVP

## Overview

**Goal**: Build a CLI tool that queries browser runtime state via CDP (Chrome DevTools Protocol)

**Tech Stack**:
- Node.js + TypeScript
- rslib (build) + rstest (test)
- chrome-remote-interface (CDP client)

**MVP Scope**: `query` command only

**Distribution**: npm global install (`npm install -g domstat`)

---

## Phase 1: CDP Exploration

**Goal**: Validate CDP connection and DOM query feasibility

### Steps

1. Install CDP client
   - Use `chrome-remote-interface` package

2. Create exploration script `scripts/cdp-explore.ts`
   - Connect to `localhost:9222`
   - Execute `document.querySelector(selector)` via `Runtime.evaluate`
   - Return element existence and text content

3. Manual test flow
   ```bash
   # Terminal 1: Start Chrome with debugging
   /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
     --remote-debugging-port=9222

   # Terminal 2: Run exploration script
   npx tsx scripts/cdp-explore.ts ".some-selector"
   ```

### Acceptance Criteria

- [x] Successfully connect to Chrome
- [x] Query DOM and return results

**Status: ✅ Phase 1 Complete** (2025-12-27)

---

## Phase 2: Core Query Implementation

**Goal**: Implement `domstat query <selector>` command

### Project Structure

```
src/
├── index.ts          # CLI entry (bin)
├── cdp/
│   └── client.ts     # CDP connection management
├── commands/
│   └── query.ts      # query command implementation
└── types.ts          # Type definitions
```

### Core Components

1. **CDP Client** (`src/cdp/client.ts`)
   - `connect(port?: number)` — Connect to Chrome
   - `disconnect()` — Disconnect
   - `evaluate<T>(expression: string): Promise<T>` — Execute JS expression

2. **Query Command** (`src/commands/query.ts`)
   - Input: CSS selector
   - Output:
     ```typescript
     interface QueryResult {
       exists: boolean;
       count: number;
       text: string | null;      // textContent of first match
       visible: boolean | null;  // visibility based on offsetParent etc.
     }
     ```

3. **CLI Entry** (`src/index.ts`)
   - Parse `domstat query <selector>` arguments
   - Call query command, output JSON

### Dependencies

- `chrome-remote-interface` — CDP communication
- No CLI framework for now, use native `process.argv`

### Acceptance Criteria

- [x] `src/types.ts` with QueryResult and CDPOptions
- [x] `src/cdp/client.ts` with CDPClient class
- [x] `src/commands/query.ts` with query function
- [x] `src/index.ts` CLI entry point
- [x] Unit tests passing
- [x] `pnpm build` succeeds
- [x] `node dist/index.js query "body"` works with Chrome running
- [x] Error handling for connection failures

**Status: ✅ Phase 2 Complete** (2025-12-28)

---

## Phase 3: CLI Packaging

**Goal**: Package domstat as globally installable CLI tool

### package.json Changes

```json
{
  "name": "domstat",
  "bin": {
    "domstat": "./dist/index.js"
  },
  "type": "module"
}
```

### rslib.config.ts Changes

```typescript
export default defineConfig({
  lib: [
    {
      format: 'esm',
      syntax: ['node 18'],
      dts: true,
      bundle: true,
      output: {
        target: 'node',
      },
    },
  ],
});
```

### CLI Entry Enhancements

1. Add shebang: `#!/usr/bin/env node`

2. Argument parsing (keep it simple):
   ```
   domstat query <selector> [--port 9222] [--host localhost]
   domstat --help
   domstat --version
   ```

3. Error handling:
   - Connection failed → Prompt user to start Chrome debugging
   - Invalid selector → Return friendly error message
   - Use exit codes (0 success, 1 failure)

4. Output format:
   - Default JSON (machine-readable)
   - Optional `--pretty` for formatted output (non-MVP)

---

## Phase 4: Publishing

**Goal**: Publish to npm for `npm install -g domstat`

### Pre-publish Checklist

1. Update package.json
   ```json
   {
     "name": "domstat",
     "version": "0.1.0",
     "description": "Query browser runtime state for AI agents",
     "keywords": ["cli", "browser", "cdp", "devtools", "ai"],
     "license": "MIT",
     "repository": "github:xxx/domstat",
     "engines": { "node": ">=18" }
   }
   ```

2. Remove `"private": true`

3. Update README
   - Installation: `npm install -g domstat`
   - Quick start: How to start Chrome + usage examples
   - API docs: query command input/output

4. Local verification
   ```bash
   pnpm build
   npm link              # Local global install
   domstat query "body"  # Test
   npm unlink
   ```

5. Publish
   ```bash
   npm publish
   ```

### Version Strategy

- `0.1.0` — MVP, query command only
- `0.2.0` — Add console command
- `0.3.0` — Add network command
- `1.0.0` — Stable API

---

## Summary

| Phase | Goal | Key Output |
|-------|------|------------|
| 1 | CDP Exploration | Working script proving CDP feasibility |
| 2 | Core Query | `domstat query` command implementation |
| 3 | CLI Packaging | Globally installable CLI |
| 4 | Publishing | Published npm package |
