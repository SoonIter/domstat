import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface LaunchOptions {
  port?: number;
}

const DEFAULT_PORT = 9222;

function isPortInUse(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ port, host: 'localhost' });

    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });

    socket.on('error', () => {
      resolve(false);
    });
  });
}

function getChromePath(): string {
  switch (process.platform) {
    case 'darwin':
      return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    case 'win32':
      return 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    default:
      return 'google-chrome';
  }
}

export async function launch(options: LaunchOptions = {}): Promise<{
  launched: boolean;
  alreadyRunning: boolean;
  port: number;
  message: string;
}> {
  const port = options.port ?? DEFAULT_PORT;

  // Check if port is already in use
  const inUse = await isPortInUse(port);
  if (inUse) {
    return {
      launched: false,
      alreadyRunning: true,
      port,
      message: `Chrome already running with remote-debugging-port ${port}`,
    };
  }

  // Launch Chrome with remote debugging
  const chromePath = getChromePath();
  const userDataDir = mkdtempSync(join(tmpdir(), 'domstat-chrome-'));
  const args = [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
  ];

  const child = spawn(chromePath, args, {
    detached: true,
    stdio: 'ignore',
  });

  // Detach the child process
  child.unref();

  // Wait a bit for Chrome to start
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Verify Chrome started
  const started = await isPortInUse(port);

  if (started) {
    return {
      launched: true,
      alreadyRunning: false,
      port,
      message: `Chrome launched with remote-debugging-port ${port}`,
    };
  }

  return {
    launched: false,
    alreadyRunning: false,
    port,
    message: `Failed to launch Chrome. Make sure Chrome is installed at: ${chromePath}`,
  };
}
