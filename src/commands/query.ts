import { CDPClient } from '../cdp/client';
import type { CDPOptions, QueryResult } from '../types';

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
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to query selector "${selector}": ${message}`);
  } finally {
    await client.disconnect();
  }
}
