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
      console.error('Error evaluating expression:', result.exceptionDetails);

      throw new Error(result.exceptionDetails.text || 'Unknown error');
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
      console.error(
        '  /Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \\',
      );
      console.error('    --remote-debugging-port=9222');
      process.exit(1);
    }
    throw error;
  }
}

main();
