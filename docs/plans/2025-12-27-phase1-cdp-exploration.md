# Phase 1: CDP Exploration Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Validate CDP connection and DOM query feasibility with a working exploration script.

**Architecture:** A simple TypeScript script that connects to Chrome via CDP, executes a DOM query, and returns structured results. No CLI framework, just raw Node.js.

**Tech Stack:** Node.js, TypeScript, chrome-remote-interface, tsx (for running TS directly)

---

## Task 1: Install Dependencies

**Files:**
- Modify: `package.json`

**Step 1: Install chrome-remote-interface and tsx**

Run:
```bash
pnpm add chrome-remote-interface
pnpm add -D @anthropic-ai/sdk tsx @types/chrome-remote-interface
```

Note: `@anthropic-ai/sdk` is not needed, that was a typo. Just:
```bash
pnpm add chrome-remote-interface
pnpm add -D tsx @types/chrome-remote-interface
```

**Step 2: Verify installation**

Run: `pnpm list chrome-remote-interface tsx`
Expected: Both packages listed with versions

**Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: add chrome-remote-interface and tsx"
```

---

## Task 2: Create CDP Exploration Script

**Files:**
- Create: `scripts/cdp-explore.ts`

**Step 1: Create scripts directory**

Run: `mkdir -p scripts`

**Step 2: Write the exploration script**

Create `scripts/cdp-explore.ts`:

```typescript
#!/usr/bin/env npx tsx

import CDP from 'chrome-remote-interface';

interface QueryResult {
  exists: boolean;
  count: number;
  text: string | null;
  visible: boolean | null;
}

async function querySelector(selector: string): Promise<QueryResult> {
  let client: CDP.Client | null = null;

  try {
    // Connect to Chrome DevTools Protocol
    client = await CDP({ port: 9222 });

    const { Runtime } = client;

    // Enable Runtime domain
    await Runtime.enable();

    // Execute DOM query in browser context
    const expression = `
      (() => {
        const elements = document.querySelectorAll(${JSON.stringify(selector)});
        if (elements.length === 0) {
          return { exists: false, count: 0, text: null, visible: null };
        }
        const first = elements[0];
        const text = first.textContent?.trim() || null;

        // Check visibility using multiple methods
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

    const result = await Runtime.evaluate({
      expression,
      returnByValue: true,
    });

    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.text);
    }

    return result.result.value as QueryResult;
  } finally {
    if (client) {
      await client.close();
    }
  }
}

// Main entry
async function main() {
  const selector = process.argv[2];

  if (!selector) {
    console.error('Usage: npx tsx scripts/cdp-explore.ts <selector>');
    console.error('Example: npx tsx scripts/cdp-explore.ts "body"');
    process.exit(1);
  }

  try {
    const result = await querySelector(selector);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    if (error instanceof Error && error.message.includes('ECONNREFUSED')) {
      console.error('Error: Cannot connect to Chrome.');
      console.error('');
      console.error('Start Chrome with remote debugging enabled:');
      console.error('');
      console.error('  /Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \\');
      console.error('    --remote-debugging-port=9222');
      process.exit(1);
    }
    throw error;
  }
}

main();
```

**Step 3: Commit**

```bash
git add scripts/cdp-explore.ts
git commit -m "feat: add CDP exploration script"
```

---

## Task 3: Manual Testing

**Prerequisites:** Chrome must be running with remote debugging enabled.

**Step 1: Start Chrome with debugging (in a separate terminal)**

Run:
```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222
```

Or if Chrome is already running, close it first, then run the command.

**Step 2: Open a test page in Chrome**

Navigate to any website (e.g., https://example.com)

**Step 3: Test the exploration script**

Run:
```bash
npx tsx scripts/cdp-explore.ts "h1"
```

Expected output (for example.com):
```json
{
  "exists": true,
  "count": 1,
  "text": "Example Domain",
  "visible": true
}
```

**Step 4: Test with non-existent selector**

Run:
```bash
npx tsx scripts/cdp-explore.ts ".does-not-exist"
```

Expected output:
```json
{
  "exists": false,
  "count": 0,
  "text": null,
  "visible": null
}
```

**Step 5: Test error handling (without Chrome running)**

Close Chrome, then run:
```bash
npx tsx scripts/cdp-explore.ts "body"
```

Expected: Error message with instructions to start Chrome

---

## Task 4: Document Findings

**Files:**
- Modify: `docs/plans/2025-12-27-implementation-roadmap.md`

**Step 1: Update Phase 1 acceptance criteria**

Mark acceptance criteria as complete in the roadmap document.

**Step 2: Commit**

```bash
git add docs/plans/2025-12-27-implementation-roadmap.md
git commit -m "docs: mark phase 1 as complete"
```

---

## Acceptance Criteria

- [ ] `chrome-remote-interface` and `tsx` installed
- [ ] `scripts/cdp-explore.ts` created and working
- [ ] Successfully connects to Chrome
- [ ] Returns correct `QueryResult` for existing elements
- [ ] Returns `{ exists: false, ... }` for non-existent elements
- [ ] Shows helpful error when Chrome not running
