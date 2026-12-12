import { defaultIo } from './io.js';
import { runRepro } from './repro-cli.js';
import { runVoice } from './voice-cli.js';

export const VERSION = '0.1.0';

export const HELP = [
  'astra-av: let your agents hear calls and watch bugs, with gpt-6.3-astra.',
  '',
  'Usage:',
  '  astra-av voice <call.wav|mp3|m4a> [options]   Audio-native voice-agent call eval',
  '  astra-av repro <bug.mp4|mov|webm> [options]   Screen recording -> BUG_REPRO.md',
  '  astra-av demo                                  Sample output for both, no API key needed',
  '',
  'Run astra-av voice --help or astra-av repro --help for options.',
  'Needs OPENAI_API_KEY in the environment (except demo / --demo).',
].join('\n');

export async function main(argv, io = defaultIo('astra-av')) {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') { io.out(HELP + '\n'); return 0; }
  if (cmd === '--version' || cmd === '-v') { io.out(VERSION + '\n'); return 0; }
  if (cmd === 'voice') return runVoice(rest, { ...io, cmd: 'astra-av voice' });
  if (cmd === 'repro') return runRepro(rest, { ...io, cmd: 'astra-av repro' });
  if (cmd === 'demo' || cmd === '--demo') {
    await runVoice(['--demo', ...rest], { ...io, cmd: 'astra-av voice' });
    io.out('\n---\n\n');
    return runRepro(['--demo', ...rest], { ...io, cmd: 'astra-av repro' });
  }
  throw new Error('Unknown command "' + cmd + '". Run astra-av --help.');
}
