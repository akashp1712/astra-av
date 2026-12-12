import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { runRepro } from '../src/repro-cli.js';
import { runVoice } from '../src/voice-cli.js';
import { HELP, main } from '../src/cli.js';
import { fakeClient, tmp } from './helpers.js';

export function captureIo(cwd, extra = {}) {
  const io = { cmd: 'test', cwd, env: {}, stdout: '', stderr: '', ...extra };
  io.out = (s) => { io.stdout += s; };
  io.err = (s) => { io.stderr += s; };
  return io;
}

test('voice --demo prints a markdown report without an API key', async () => {
  const io = captureIo(await tmp());
  assert.equal(await runVoice(['--demo'], io), 0);
  assert.match(io.stdout, /Demo output from a bundled sample report/);
  assert.match(io.stdout, /6 of 7 issues would be invisible to a transcript-only eval/);

});

test('voice --demo --format json --out writes valid JSON; --fail-on exits 2', async () => {
  const dir = await tmp();
  const io = captureIo(dir);
  assert.equal(await runVoice(['--dry-run', '-f', 'json', '-o', 'eval.json', '--fail-on', 'needs_work'], io), 2);
  const saved = JSON.parse(await readFile(join(dir, 'eval.json'), 'utf8'));
  assert.equal(saved.verdict, 'needs_work');
  assert.equal(await runVoice(['--demo', '--fail-on', 'fail'], captureIo(dir)), 0);
});

test('voice without a key explains how to set OPENAI_API_KEY', async () => {
  const dir = await tmp();
  await writeFile(join(dir, 'call.wav'), 'RIFF');
  await assert.rejects(runVoice(['call.wav'], captureIo(dir)), /OPENAI_API_KEY is not set/);
  await assert.rejects(runVoice(['--demo', '--format', 'xml'], captureIo(dir)), /--format must be md or json/);
});

test('voice runs end to end with an injected client', async () => {
  const dir = await tmp();
  await writeFile(join(dir, 'call.wav'), 'RIFF');
  const demo = JSON.parse(await readFile(new URL('../fixtures/demo-voice-report.json', import.meta.url), 'utf8'));
  const client = fakeClient(demo);
  const io = captureIo(dir, { client });
  assert.equal(await runVoice(['call.wav', '--context', 'dental bot'], io), 0);
  assert.match(io.stdout, /# Voice call eval: call.wav/);
  assert.equal(client.calls.create[0].model, 'gpt-6.3-astra');
});

test('repro --demo prints BUG_REPRO markdown and writes nothing by default', async () => {
  const dir = await tmp();
  const io = captureIo(dir);
  assert.equal(await runRepro(['--demo'], io), 0);
  assert.match(io.stdout, /# Bug repro: Applying a coupon resets the cart quantity to 1/);
  assert.deepEqual(await readdir(dir), []);
});

test('repro --demo --out --onecue writes BUG_REPRO.md and a OneCue memory', async () => {
  const dir = await tmp();
  const io = captureIo(dir);
  assert.equal(await runRepro(['--demo', '--out', 'BUG_REPRO.md', '--onecue', '-q'], io), 0);
  assert.equal(io.stdout, '');
  assert.match(await readFile(join(dir, 'BUG_REPRO.md'), 'utf8'), /## Repro steps/);
  const mem = await readdir(join(dir, '.onecue', 'memories'));
  assert.equal(mem.length, 1);
  assert.match(mem[0], /open_loop-applying-a-coupon/);
});

test('repro runs end to end with an injected client and defaults to BUG_REPRO.md', async () => {
  const dir = await tmp();
  await writeFile(join(dir, 'bug.mov'), 'moov');
  const demo = JSON.parse(await readFile(new URL('../fixtures/demo-repro-report.json', import.meta.url), 'utf8'));
  const client = fakeClient(demo);
  const io = captureIo(dir, { client });
  assert.equal(await runRepro(['bug.mov', '-f', 'json'], io), 0);
  assert.equal(JSON.parse(io.stdout).failing_timestamp, '00:14');
  assert.match(await readFile(join(dir, 'BUG_REPRO.md'), 'utf8'), /Generated from `bug.mov` by gpt-6.3-astra/);
  assert.deepEqual(client.calls.create[0].tools, [{ type: 'video_read', execution: 'server' }]);
  await assert.rejects(runRepro(['--format', 'md'], captureIo(dir)), /Missing video file/);
});

test('main routes voice, repro, demo, help and version', async () => {
  const dir = await tmp();
  let io = captureIo(dir);
  assert.equal(await main([], io), 0);
  assert.equal(io.stdout, HELP + '\n');
  io = captureIo(dir);
  await main(['--version'], io);
  assert.equal(io.stdout, '0.1.0\n');
  io = captureIo(dir);
  assert.equal(await main(['demo'], io), 0);
  assert.match(io.stdout, /# Voice call eval/);
  assert.match(io.stdout, /# Bug repro/);
  io = captureIo(dir);
  await main(['voice', '--help'], io);
  assert.match(io.stdout, /Usage: astra-av voice/);
  await assert.rejects(main(['nope'], captureIo(dir)), /Unknown command "nope"/);
});

test('the bin runs demo with exit code 0', async () => {
  const bin = fileURLToPath(new URL('../bin/astra-av.js', import.meta.url));
  const { stdout } = await promisify(execFile)(process.execPath, [bin, ...["demo"]], { env: { PATH: process.env.PATH } });
  assert.match(stdout, /transcript-only eval[\s\S]*Bug repro/);
});

test('voice --min-dimension exits 2 and names the weak dimension', async () => {
  const io = captureIo(await tmp());
  assert.equal(await runVoice(['--demo', '--min-dimension', 'turn_taking=70'], io), 2);
  assert.match(io.stderr, /turn_taking scored 38 \(min 70\)/);
  assert.match(io.stdout, /## Dimension scorecard/);
  assert.equal(await runVoice(['--demo', '--min-dimension', 'task_resolution=80'], captureIo(await tmp())), 0);
  await assert.rejects(runVoice(['--demo', '--min-dimension', 'vibes=1'], captureIo(await tmp())), /Unknown dimension "vibes"/);
});

test('repro --min-dimension exits 2; JSON includes all 6 UI dimensions', async () => {
  const io = captureIo(await tmp());
  assert.equal(await runRepro(['--demo', '-f', 'json', '--min-dimension', 'state_consistency=80'], io), 2);
  assert.deepEqual(JSON.parse(io.stdout).dimensions.map((d) => d.id), ['visual_stability', 'interaction_responsiveness', 'state_consistency', 'error_handling', 'flow_completion', 'ai_slop']);
  assert.match(io.stderr, /state_consistency scored 18 \(min 80\)/);
  assert.equal(await runRepro(['--demo', '-q', '--min-dimension', 'visual_stability=90'], captureIo(await tmp())), 0);
});

test('repro on a clean recording skips the OneCue memory', async () => {
  const dir = await tmp();
  await writeFile(join(dir, 'ok.mp4'), 'moov');
  const demo = JSON.parse(await readFile(new URL('../fixtures/demo-repro-report.json', import.meta.url), 'utf8'));
  const clean = { ...demo, severity: 'none', failing_timestamp: 'none', title: 'No bug observed' };
  const io = captureIo(dir, { client: fakeClient(clean) });
  assert.equal(await runRepro(['ok.mp4', '--onecue', '-q'], io), 0);
  assert.match(io.stderr, /No bug observed, so no OneCue memory was written/);
  assert.deepEqual((await readdir(dir)).sort(), ['BUG_REPRO.md', 'ok.mp4']);
});
