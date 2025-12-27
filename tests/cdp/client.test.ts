import { describe, expect, it } from '@rstest/core';
import { CDPClient } from '../../src/cdp/client';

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
