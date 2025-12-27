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
