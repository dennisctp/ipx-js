// Loaded before every program by the node command.
// 1. Programs that start Node again must get the command with its options, not the bare program behind it.
const OURS = [/^--predictable$/, /^--random-seed=\d+$/, /^--single-threaded$/, /^--disable-wasm-trap-handler$/, /^--icu-data-dir=.*ipx-js/];
const SELF = /\/ipx-js\/ios\.cjs$/;      // /var/jb is a link, so __filename is another path
process.execPath = '/var/jb/usr/bin/node22';
process.execArgv = process.execArgv.filter((a, i, all) => !OURS.some(r => r.test(a)) && !SELF.test(a) && !(a === '--require' && SELF.test(all[i + 1])));

// 2. Rootless iOS has no /bin/sh. Point Node's default shell at the jailbreak's one.
const cp = require('child_process'), SH = '/var/jb/bin/sh';
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
for (const n of ['spawn', 'spawnSync', 'execFile', 'execFileSync']) {
  const f = cp[n];
  const w = function (...a) {
    const i = a.findIndex(isObj);
    if (i > 0 && (a[i].shell === true || a[i].shell === '/bin/sh')) a[i] = { ...a[i], shell: SH };
    return f.apply(this, a);
  };
  cp[n] = Object.defineProperties(w, Object.getOwnPropertyDescriptors(f));
}
for (const n of ['exec', 'execSync']) {
  const f = cp[n];
  const w = function (cmd, o, ...r) {
    if (typeof o === 'function') { r.unshift(o); o = {}; }
    return f.call(this, cmd, { ...o, shell: typeof o?.shell === 'string' && o.shell !== '/bin/sh' ? o.shell : SH }, ...r);
  };
  cp[n] = Object.defineProperties(w, Object.getOwnPropertyDescriptors(f));
}
require('module').syncBuiltinESMExports();
