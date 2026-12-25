// Checks the installed node command: node test/command.mjs
import assert from 'node:assert'; import cp from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import {fileURLToPath} from 'node:url';
const self = fileURLToPath(import.meta.url), run = (...a) => cp.execFileSync(process.execPath, a, {encoding: 'utf8'}).trim();
if (process.argv[2] === 'child') { process.send({wasm: typeof WebAssembly, path: process.execPath, args: process.execArgv}); process.disconnect(); }
else {
  const tests = {
    'version': () => assert.equal(process.version, 'v22.19.0'),
    'execPath is the command': () => assert.equal(process.execPath, '/var/jb/usr/bin/node22'),
    'our options are hidden from programs': () => assert.deepEqual(process.execArgv, []),
    'starting node again works, with fetch': () => assert.equal(run('-e', 'fetch("data:text/plain,ok").then(r => r.text()).then(console.log)'), 'ok'),
    'fork': () => new Promise((ok, no) => { const c = cp.fork(self, ['child']); c.on('message', m => { try { assert.deepEqual(m, {wasm: 'object', path: process.execPath, args: []}); ok(); } catch (e) { no(e); } }); c.on('error', no); c.on('exit', x => x && no(new Error('exit ' + x))); }),
    'exec uses a shell': () => assert.equal(cp.execSync('echo $((40+2))', {encoding: 'utf8'}).trim(), '42'),
    'arguments with spaces': () => assert.equal(run('-e', 'console.log(process.argv[1])', 'a b  c'), 'a b  c'),
    'exit code': () => assert.equal(cp.spawnSync(process.execPath, ['-e', 'process.exit(7)']).status, 7),
    'all languages': () => { assert.equal([...new Intl.Segmenter('ja', {granularity: 'word'}).segment('今日は晴れ')].length > 1, true); assert.match(new Date(0).toLocaleDateString('ms', {month: 'long', timeZone: 'UTC'}), /Januari/); },
    // --predictable is meant for testing V8, so make sure that random numbers are still random
    'random numbers differ between runs': () => { const r = [1, 2, 3].map(() => run('-e', 'console.log(Math.random(), crypto.randomUUID())').split(' ')); assert.equal(new Set(r.map(x => x[0])).size, 3, 'Math.random repeats: ' + r); assert.equal(new Set(r.map(x => x[1])).size, 3); },
    'https': async () => assert.equal((await fetch('https://nodejs.org/dist/index.json', {method: 'HEAD'})).ok, true),
    'script with a node first line': () => { const f = path.join(os.tmpdir(), `njx-${crypto.randomUUID()}`); fs.writeFileSync(f, '#!/var/jb/usr/bin/node22\nconsole.log("hi")\n', {mode: 0o755}); try { assert.equal(cp.execFileSync(f, {encoding: 'utf8'}).trim(), 'hi'); } finally { fs.unlinkSync(f); } },
  };
  let bad = 0; for (const [n, t] of Object.entries(tests)) try { await t(); console.log('PASS', n); } catch (e) { bad++; console.log('FAIL', n, '-', e.message.split('\n').slice(0, 4).join(' ')); }
  process.exitCode = bad ? 1 : 0;
}
