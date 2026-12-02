import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import type { CliAdapter } from '../adapters/in/cli/cli-adapter.js';
import { buildCli, describeAdapters } from './composition-root.js';
import { loadConfig } from './config.js';

const OPTIONS = {
  name: { type: 'string' },
  capacity: { type: 'string' },
  room: { type: 'string' },
  email: { type: 'string' },
  date: { type: 'string' },
  start: { type: 'string' },
  duration: { type: 'string' },
  id: { type: 'string' },
} as const;

/** Joins "--option -10" as "--option=-10" so negative numbers reach the business rules. */
function joinNegativeValues(argv: string[]): string[] {
  const args: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] as string;
    const next = argv[i + 1];
    if (arg.startsWith('--') && !arg.includes('=') && next !== undefined && /^-\d/.test(next)) {
      args.push(`${arg}=${next}`);
      i++;
    } else {
      args.push(arg);
    }
  }
  return args;
}

function run(cli: CliAdapter, argv: string[]): number {
  const { values, positionals } = parseArgs({
    args: joinNegativeValues(argv),
    allowPositionals: true,
    options: OPTIONS,
  });
  const result = cli.handle(positionals[0], values);
  console.log(result.output);
  return result.exitCode;
}

/** Splits a line typed in the interactive mode, respecting "quoted text". */
function tokenize(line: string): string[] {
  return [...line.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2] ?? '');
}

async function shell(cli: CliAdapter): Promise<void> {
  console.log('Modo interactivo. Escriba un comando (help para ayuda, exit para salir).');
  const rl = createInterface({ input: process.stdin });
  for await (const line of rl) {
    const args = tokenize(line.trim());
    if (args.length === 0) continue;
    console.log(`> ${line.trim()}`);
    if (args[0] === 'exit') break;
    try {
      run(cli, args);
    } catch (error) {
      console.log(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  rl.close();
}

async function main(argv: string[]): Promise<number> {
  const config = loadConfig();
  const cli = buildCli(config);
  if (argv[0] === 'adapters') {
    console.log(describeAdapters(config));
    return 0;
  }
  if (argv[0] === 'shell') {
    console.log(describeAdapters(config));
    await shell(cli);
    return 0;
  }
  return run(cli, argv);
}

main(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error: unknown) => {
    console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 2;
  });
