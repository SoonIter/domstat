import CDP from 'chrome-remote-interface';
import { type CDPOptions, DEFAULT_CDP_OPTIONS } from '../types';

export class CDPClient {
  public readonly host: string;
  public readonly port: number;
  private client: CDP.Client | null = null;

  constructor(options: CDPOptions = {}) {
    this.host = options.host ?? DEFAULT_CDP_OPTIONS.host ?? 'localhost';
    this.port = options.port ?? DEFAULT_CDP_OPTIONS.port ?? 9222;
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
