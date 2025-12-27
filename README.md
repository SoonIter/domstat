# domstat

> Turn a running browser into a low‑entropy, queryable state machine.

`domstat` is a tiny CLI that lets **AI agents and developers** query the _actual runtime state_ of a front‑end page (DOM, console, network) without screenshots, DevTools dumps, or high token overhead.

It is designed for **fast feedback loops** during local development, especially when an AI is writing front‑end code and needs to self‑verify.

---

## Why domstat exists

Modern AI coding workflows break down on the front end because feedback is:

- Slow (human inspection)
- Noisy (screenshots, full DOM, DevTools protocol)
- Expensive (large context → high token cost)

`domstat` solves this by exposing **only stable, low‑entropy facts**:

- Does an element exist?
- Is it visible?
- What text does it render?
- Are there runtime errors?

No UI interpretation. No automation flows. Just facts.

---

## Core idea

> **The browser is not a UI. It is a state database.**

Humans look at pixels.
AI should assert state.

`domstat` turns a live browser session into something you can query and assert against — cheaply and repeatedly.

---

## What domstat is (and is not)

### It **is**:

- A read‑only browser state inspector
- Optimized for AI self‑testing
- Deterministic and scriptable
- Extremely low token overhead

### It is **not**:

- A test runner
- A Playwright / Puppeteer replacement
- A DevTools wrapper
- A UI automation tool

---

## Example usage

Query DOM state (jQuery‑like):

```bash
domstat query ".nav-bar > span"
```

```json
{
  "exists": true,
  "count": 1,
  "text": "Dashboard",
  "visible": true
}
```

Check console health:

```bash
domstat console status
```

```json
{
  "errors": 0,
  "warnings": 2,
  "lastError": null
}
```

These outputs are intentionally short, stable, and machine‑friendly.

---

## Typical workflow

```text
AI writes code
↓
devServer hot reloads
↓
domstat queries runtime state
↓
AI fixes code based on facts
```

This loop is fast enough to run multiple times per minute.
