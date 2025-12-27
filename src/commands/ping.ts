import { CDPClient } from '../cdp/client';
import type { CDPOptions } from '../types';

export interface PingResult {
  connected: boolean;
  url?: string;
  title?: string;
  error?: string;
}

export async function ping(options: CDPOptions = {}): Promise<PingResult> {
  const client = new CDPClient(options);

  try {
    await client.connect();

    // Get current page info
    const pageInfo = await client.evaluate<{ url: string; title: string }>(`
      ({ url: window.location.href, title: document.title })
    `);

    await client.disconnect();

    return {
      connected: true,
      url: pageInfo.url,
      title: pageInfo.title,
    };
  } catch {
    const port = options.port ?? 9222;
    const host = options.host ?? 'localhost';

    return {
      connected: false,
      error: `Cannot connect to Chrome on ${host}:${port}`,
    };
  }
}
