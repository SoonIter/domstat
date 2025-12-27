#!/usr/bin/env node

import { launch } from './commands/launch';
import { ping } from './commands/ping';
import { query } from './commands/query';
import { version } from '../package.json'
import type { CDPOptions } from './types';

function printUsage(): void {
  console.log(`
Usage: domstat <command> [options]

Commands:
  launch              Launch Chrome with remote debugging enabled
  ping                Check if Chrome CDP is reachable
  query <selector>    Query DOM elements matching the selector

Options:
  --port <number>     Chrome debugging port (default: 9222)
  --host <string>     Chrome debugging host (default: localhost)
  --help              Show this help message
  --version           Show version

Examples:
  domstat launch
  domstat launch --port 9333
  domstat ping
  domstat query "body"
  domstat query ".nav-bar > span" --port 9222
`);
}

function printVersion(): void {
  console.log(`domstat v${version}`);
}

function parseArgs(args: string[]): {
  command: string | null;
  selector: string | null;
  options: CDPOptions;
  help: boolean;
  version: boolean;
} {
  const result = {
    command: null as string | null,
    selector: null as string | null,
    options: {} as CDPOptions,
    help: false,
    version: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help' || arg === '-h') {
      result.help = true;
    } else if (arg === '--version' || arg === '-v') {
      result.version = true;
    } else if (arg === '--port') {
      const portStr = args[++i];
      if (portStr === undefined) {
        console.error('Error: --port requires a value');
        process.exit(1);
      }
      const port = Number.parseInt(portStr, 10);
      if (Number.isNaN(port) || port < 1 || port > 65535) {
        console.error('Error: --port must be a valid port number (1-65535)');
        process.exit(1);
      }
      result.options.port = port;
    } else if (arg === '--host') {
      const host = args[++i];
      if (host === undefined) {
        console.error('Error: --host requires a value');
        process.exit(1);
      }
      result.options.host = host;
    } else if (!result.command) {
      result.command = arg;
    } else if (!result.selector) {
      result.selector = arg;
    }
  }

  return result;
}

async function handleLaunch(options: CDPOptions): Promise<void> {
  const result = await launch({ port: options.port });
  console.log(result.message);
  process.exit(result.launched || result.alreadyRunning ? 0 : 1);
}

async function handlePing(options: CDPOptions): Promise<void> {
  const result = await ping(options);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.connected ? 0 : 1);
}

async function handleQuery(
  selector: string,
  options: CDPOptions,
): Promise<void> {
  try {
    const result = await query(selector, options);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('ECONNREFUSED')) {
        console.error('Error: Cannot connect to Chrome.');
        console.error('');
        console.error(
          'Run "domstat launch" to start Chrome, or start manually:',
        );
        console.error('');
        console.error(
          '  /Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \\',
        );
        console.error('    --remote-debugging-port=9222');
        process.exit(1);
      }
      console.error(`Error: ${error.message}`);
    } else {
      console.error('An unknown error occurred');
    }
    process.exit(1);
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const parsed = parseArgs(args);

  if (parsed.help || args.length === 0) {
    printUsage();
    process.exit(0);
  }

  if (parsed.version) {
    printVersion();
    process.exit(0);
  }

  switch (parsed.command) {
    case 'launch':
      await handleLaunch(parsed.options);
      break;

    case 'ping':
      await handlePing(parsed.options);
      break;

    case 'query':
      if (!parsed.selector) {
        console.error('Error: selector is required');
        console.error('Usage: domstat query <selector>');
        process.exit(1);
      }
      await handleQuery(parsed.selector, parsed.options);
      break;

    default:
      console.error(`Unknown command: ${parsed.command}`);
      console.error('Run "domstat --help" for usage.');
      process.exit(1);
  }
}

main();
