# Phase 4: Publishing Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Publish domstat to npm as `@soonit/domstat` for global installation.

**Architecture:** Update package metadata, add license, update README with installation instructions, then publish.

**Tech Stack:** npm, pnpm

---

## Task 1: Update package.json Metadata

**Files:**
- Modify: `package.json`

**Step 1: Update package.json with publishing metadata**

Update `package.json` to include:

```json
{
  "name": "@soonit/domstat",
  "version": "0.1.0",
  "description": "Query browser runtime state for AI agents via Chrome DevTools Protocol",
  "keywords": ["cli", "browser", "cdp", "devtools", "ai", "dom", "query"],
  "license": "MIT",
  "author": "SoonIter",
  "repository": {
    "type": "git",
    "url": "https://github.com/anthropics/domstat"
  },
  "engines": {
    "node": ">=18"
  }
}
```

Also remove `"private": true` if present.

**Step 2: Commit**

```bash
git add package.json
git commit -m "chore: update package metadata for publishing"
```

---

## Task 2: Create LICENSE File

**Files:**
- Create: `LICENSE`

**Step 1: Create MIT license file**

Create `LICENSE`:

```
MIT License

Copyright (c) 2024 SoonIter

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

**Step 2: Commit**

```bash
git add LICENSE
git commit -m "chore: add MIT license"
```

---

## Task 3: Update README

**Files:**
- Modify: `README.md`

**Step 1: Update README with installation and usage**

Update `README.md` to include:
- Installation instructions with new package name
- Quick start guide
- CLI usage examples
- Chrome debugging setup

**Step 2: Commit**

```bash
git add README.md
git commit -m "docs: update README for npm publishing"
```

---

## Task 4: Local Verification

**Files:** None (testing only)

**Step 1: Build the project**

```bash
pnpm build
```

**Step 2: Test local global install**

```bash
npm link
domstat --help
domstat --version
```

**Step 3: Test with Chrome running**

```bash
# In another terminal, start Chrome with debugging
domstat query "body"
```

**Step 4: Unlink**

```bash
npm unlink -g @soonit/domstat
```

---

## Task 5: Publish to npm

**Files:** None

**Step 1: Login to npm (if not already)**

```bash
npm login
```

**Step 2: Publish with public access (required for scoped packages)**

```bash
npm publish --access public
```

**Step 3: Verify publication**

```bash
npm view @soonit/domstat
```

---

## Acceptance Criteria

- [ ] package.json updated with correct metadata
- [ ] `"private": true` removed
- [ ] LICENSE file created
- [ ] README updated with installation instructions
- [ ] Local `npm link` test passes
- [ ] Package published to npm
- [ ] `npm install -g @soonit/domstat` works
