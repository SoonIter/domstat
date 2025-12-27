# Phase 2: Core Query Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement `domstat query <selector>` command that queries DOM state via CDP.

**Architecture:** Modular structure with CDP client abstraction, query command logic, and CLI entry point. The CDP client from Phase 1 exploration will be refactored into a reusable module.

**Tech Stack:** Node.js, TypeScript, chrome-remote-interface, rslib, rstest

---

## Task 1: Create Types Module

**Files:**
- Create: `src/types.ts`

**Step 1: Create types file**

Create `src/types.ts`:

```typescript
export interface QueryResult {
  exists: boolean;
  count: number;
  text: string | null;
  visible: boolean | null;
}

export interface CDPOptions {
  host?: string;
  port?: number;
}

export const DEFAULT_CDP_OPTIONS: CDPOptions = {
  host: 'localhost',
  port: 9222,
};
```

**Step 2: Commit**

```bash
git add src/types.ts
git commit -m "feat: add type definitions"
```

---

## Task 2: Create CDP Client Module

**Files:**
- Create: `src/cdp/client.ts`
- Test: `tests/cdp/client.test.ts`

**Step 1: Write the test file**

Create `tests/cdp/client.test.ts`:

```typescript
import { describe, it, expect } from '@rstest/core';
import { CDPClient } from '../src/cdp/client';

describe('CDPClient', () => {
  it('should be instantiable with default options', () => {
    const client = new CDPClient();
    expect(client).toBeDefined();
    expect(client.port).toBe(9222);
    expect(client.host).toBe('localhost');
  });

  it('should accept custom options', () => {
    const client = new CDPClient({ port: 9333, host: '127.0.0.1' });
    expect(client.port).toBe(9333);
    expect(client.host).toBe('127.0.0.1');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx rstest tests/cdp/client.test.ts`
Expected: FAIL - Cannot find module

**Step 3: Create CDP client implementation**

Create `src/cdp/client.ts`:

```typescript
import CDP from 'chrome-remote-interface';
import { CDPOptions, DEFAULT_CDP_OPTIONS } from '../types';

export class CDPClient {
  public readonly host: string;
  public readonly port: number;
  private client: CDP.Client | null = null;

  constructor(options: CDPOptions = {}) {
    this.host = options.host ?? DEFAULT_CDP_OPTIONS.host!;
    this.port = options.port ?? DEFAULT_CDP_OPTIONS.port!;
  }

  async connect(): Promise<void> {
    if (this.client) {
      return;
    }
    this.client = await CDP({
      host: this.host,
      port: this.port,
    });
    await this.client.Runtime.enable();
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
    }
  }

  async evaluate<T>(expression: string): Promise<T> {
    if (!this.client) {
      throw new Error('CDP client not connected. Call connect() first.');
    }

    const result = await this.client.Runtime.evaluate({
      expression,
      returnByValue: true,
    });

    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.text ||
          result.exceptionDetails.exception?.description ||
          'Evaluation failed',
      );
    }

    return result.result.value as T;
  }

  get isConnected(): boolean {
    return this.client !== null;
  }
}
```

**Step 4: Run test to verify it passes**

Run: `npx rstest tests/cdp/client.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/cdp/client.ts tests/cdp/client.test.ts
git commit -m "feat: add CDP client module"
```

---

## Task 3: Create Query Command

**Files:**
- Create: `src/commands/query.ts`
- Test: `tests/commands/query.test.ts`

**Step 1: Write the test file**

Create `tests/commands/query.test.ts`:

```typescript
import { describe, it, expect } from '@rstest/core';
import { buildQueryExpression } from '../src/commands/query';

describe('buildQueryExpression', () => {
  it('should build valid JS expression for selector', () => {
    const expr = buildQueryExpression('div.test');
    expect(expr).toContain('document.querySelectorAll');
    expect(expr).toContain('"div.test"');
  });

  it('should escape special characters in selector', () => {
    const expr = buildQueryExpression('div[data-id="123"]');
    expect(expr).toContain('div[data-id=\\"123\\"]');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npx rstest tests/commands/query.test.ts`
Expected: FAIL - Cannot find module

**Step 3: Create query command implementation**

Create `src/commands/query.ts`:

```typescript
import { CDPClient } from '../cdp/client';
import { QueryResult, CDPOptions } from '../types';

export function buildQueryExpression(selector: string): string {
  const escapedSelector = JSON.stringify(selector);

  return `
    (() => {
      const elements = document.querySelectorAll(${escapedSelector});
      if (elements.length === 0) {
        return { exists: false, count: 0, text: null, visible: null };
      }
      const first = elements[0];
      const text = first.textContent?.trim() || null;

      const style = window.getComputedStyle(first);
      const isVisible = !!(
        first.offsetParent !== null ||
        first.offsetWidth > 0 ||
        first.offsetHeight > 0
      ) && style.visibility !== 'hidden' && style.display !== 'none';

      return {
        exists: true,
        count: elements.length,
        text: text,
        visible: isVisible
      };
    })()
  `;
}

export async function query(
  selector: string,
  options: CDPOptions = {},
): Promise<QueryResult> {
  const client = new CDPClient(options);

  try {
    await client.connect();
    const expression = buildQueryExpression(selector);
    return await client.evaluate<QueryResult>(expression);
  } finally {
    await client.disconnect();
  }
}
```

**Step 4: Run test to verify it passes**

Run: `npx rstest tests/commands/query.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/commands/query.ts tests/commands/query.test.ts
git commit -m "feat: add query command"
```

---

## Task 4: Create CLI Entry Point

**Files:**
- Modify: `src/index.ts`
- Test: Manual test via CLI

**Step 1: Update src/index.ts**

Replace `src/index.ts` with:

```typescript
#!/usr/bin/env node

import { query } from './commands/query';
import { CDPOptions } from './types';

function printUsage(): void {
  console.log(`
Usage: domstat <command> [options]

Commands:
  query <selector>    Query DOM elements matching the selector

Options:
  --port <number>     Chrome debugging port (default: 9222)
  --host <string>     Chrome debugging host (default: localhost)
  --help              Show this help message
  --version           Show version

Examples:
  domstat query "body"
  domstat query ".nav-bar > span" --port 9222
`);
}

function printVersion(): void {
  console.log('domstat v0.1.0');
}

function parseArgs(args: string[]): {
  command: string | null;
  selector: string | null;
  options: CDPOptions;
  help: boolean;
  version: boolean;
} {
  const result = {
    command: null as string | null,
    selector: null as string | null,
    options: {} as CDPOptions,
    help: false,
    version: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help' || arg === '-h') {
      result.help = true;
    } else if (arg === '--version' || arg === '-v') {
      result.version = true;
    } else if (arg === '--port') {
      result.options.port = Number.parseInt(args[++i], 10);
    } else if (arg === '--host') {
      result.options.host = args[++i];
    } else if (!result.command) {
      result.command = arg;
    } else if (!result.selector) {
      result.selector = arg;
    }
  }

  return result;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const parsed = parseArgs(args);

  if (parsed.help || args.length === 0) {
    printUsage();
    process.exit(0);
  }

  if (parsed.version) {
    printVersion();
    process.exit(0);
  }

  if (parsed.command !== 'query') {
    console.error(`Unknown command: ${parsed.command}`);
    console.error('Run "domstat --help" for usage.');
    process.exit(1);
  }

  if (!parsed.selector) {
    console.error('Error: selector is required');
    console.error('Usage: domstat query <selector>');
    process.exit(1);
  }

  try {
    const result = await query(parsed.selector, parsed.options);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('ECONNREFUSED')) {
        console.error('Error: Cannot connect to Chrome.');
        console.error('');
        console.error('Start Chrome with remote debugging enabled:');
        console.error('');
        console.error(
          '  /Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \\',
        );
        console.error('    --remote-debugging-port=9222');
        process.exit(1);
      }
      console.error(`Error: ${error.message}`);
    } else {
      console.error('An unknown error occurred');
    }
    process.exit(1);
  }
}

main();
```

**Step 2: Commit**

```bash
git add src/index.ts
git commit -m "feat: add CLI entry point"
```

---

## Task 5: Add Module Exports

**Files:**
- Create: `src/cdp/index.ts`
- Create: `src/commands/index.ts`

**Step 1: Create barrel exports**

Create `src/cdp/index.ts`:

```typescript
export { CDPClient } from './client';
```

Create `src/commands/index.ts`:

```typescript
export { query, buildQueryExpression } from './query';
```

**Step 2: Commit**

```bash
git add src/cdp/index.ts src/commands/index.ts
git commit -m "feat: add barrel exports"
```

---

## Task 6: Update Build Configuration

**Files:**
- Modify: `rslib.config.ts`
- Modify: `package.json`

**Step 1: Update rslib.config.ts for CLI build**

```typescript
import { defineConfig } from '@rslib/core';

export default defineConfig({
  source: {
    entry: {
      index: './src/index.ts',
    },
  },
  lib: [
    {
      format: 'esm',
      syntax: ['node 18'],
      dts: true,
      bundle: true,
      output: {
        distPath: {
          root: './dist',
        },
      },
    },
  ],
});
```

**Step 2: Update package.json**

Add bin field and update name:

```json
{
  "name": "domstat",
  "bin": {
    "domstat": "./dist/index.js"
  }
}
```

**Step 3: Build and verify**

Run: `pnpm build`
Expected: Build succeeds, `dist/index.js` created

**Step 4: Commit**

```bash
git add rslib.config.ts package.json
git commit -m "feat: configure CLI build"
```

---

## Task 7: Integration Test

**Files:** None (manual testing)

**Step 1: Build the project**

Run: `pnpm build`

**Step 2: Test CLI locally**

Ensure Chrome is running with `--remote-debugging-port=9222`, then:

```bash
node dist/index.js query "body"
```

Expected output:
```json
{
  "exists": true,
  "count": 1,
  "text": "...",
  "visible": true
}
```

**Step 3: Test help**

```bash
node dist/index.js --help
```

Expected: Usage information printed

**Step 4: Test error handling**

Close Chrome, then:

```bash
node dist/index.js query "body"
```

Expected: Error message with instructions to start Chrome

---

## Task 8: Clean Up Phase 1 Exploration Script

**Files:**
- Delete: `scripts/cdp-explore.ts` (optional, can keep for reference)

**Step 1: Decide whether to keep or remove**

The exploration script can be kept for reference or removed since its functionality is now in the main codebase.

**Step 2: Update roadmap**

Mark Phase 2 as complete in `docs/plans/2025-12-27-implementation-roadmap.md`.

**Step 3: Commit**

```bash
git add docs/plans/2025-12-27-implementation-roadmap.md
git commit -m "docs: mark phase 2 as complete"
```

---

## Acceptance Criteria

- [ ] `src/types.ts` with QueryResult and CDPOptions
- [ ] `src/cdp/client.ts` with CDPClient class
- [ ] `src/commands/query.ts` with query function
- [ ] `src/index.ts` CLI entry point
- [ ] Unit tests passing
- [ ] `pnpm build` succeeds
- [ ] `node dist/index.js query "body"` works with Chrome running
- [ ] Error handling for connection failures
