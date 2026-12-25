# Problems and solutions

What stood in the way of Node.js 22 on an iPhone X (A11, iOS 16.7.16, palera1n rootless). The fixes are in this repository; this explains them.

## Running on the phone

### `Bus error`, exit code 138

iOS never allows memory that is writable and executable at the same time. V8, the JavaScript engine in Node, expects exactly that. The patch keeps a list of V8's code memory and switches all of it between *writable* and *executable* with `mprotect`. This works, with three conditions:

1. **Start Node with `--predictable --single-threaded`.** The switch is for the whole process. A second thread writing code would make the code the main thread is running non-executable.
2. **V8's background jobs must stay off the worker threads.** Even with `--single-threaded`, V8 keeps one background worker for WebAssembly, because its limit is `max(1, setting)`. The crash is random, which makes it hard to find. In the patch, `src/node_platform.cc` gives jobs no worker threads on iOS, so they run only on the thread that waits for them.
3. **Freed code memory must leave the list.** Otherwise the address is reused for normal data, the next switch makes that data read-only, and a write fails somewhere unrelated (here: `NewLargeObjectSpace::Flip` during garbage collection). See `UnregisterJitRange`.

Before fixes 2 and 3, `test/wasm-race.mjs` crashed in 4 of 5 runs; after them, 12 of 12 passed.

A side effect: some WebAssembly stays at V8's first, slower optimisation level.

Programs that use Node's `worker_threads` are a remaining risk: each worker runs its own JavaScript, and the switch affects all of them.

To read a crash, look in `/var/mobile/Library/Logs/CrashReporter` for `node-*.ips`. `KERN_PROTECTION_FAILURE` with *Instruction Abort* means cause 1 or 2. *Data Abort* on a write means cause 3.

### WebAssembly reports "out of memory", and `fetch` fails

For speed, V8 reserves a very large address range for each WebAssembly memory, and iOS limits how much a process may reserve. `--disable-wasm-trap-handler` makes V8 use normal sizes. Node's `fetch` uses WebAssembly, so without this no network request works.

### Segmentation fault in `Intl.Segmenter`

Node is built with a small language data set (`small-icu`) that has no text segmentation data, and using it crashes instead of raising an error. Solution: the full data file, `--icu-data-dir=<folder with icudt77l.dat>`. The file comes with Node's source.

### `spawn /bin/sh ENOENT`

A rootless jailbreak cannot add `/bin/sh`; it is at `/var/jb/bin/sh`. The `node` command loads `package/ios.cjs` first, which gives `child_process` the right default.

### A program starts Node again and that one crashes

Many programs start `process.execPath`. That would be the bare Node without the options above, so `package/ios.cjs` points it at the `node22` command, and hides the options from `process.execArgv` so they are not passed twice.

### `Math.random()` gives the same numbers every time

`--predictable` also fixes the starting point of V8's random numbers. The `node` command adds `--random-seed` with a new number at each start. `crypto` was never affected.

### A script that starts with `#!/var/jb/usr/bin/node22` gives `ENOEXEC`

iOS starts only real programs from a `#!` line, not another script. That is why the command is a small program (`package/node.c`).

### `ReferenceError: WebAssembly is not defined`

`--jitless` turns WebAssembly off, and parts of Node load it on their own.

### An npm package with compiled parts does not load

Ready-made ones are for macOS, Linux or Windows. They have to be compiled for iOS and signed with `ldid -S`. Not tried here.

## Building Node for iOS on Linux

| What you see | Why | Solution |
|---|---|---|
| C++20 *concepts* errors in simdjson | the SDK's libc++ is too old (14.5 SDK) | iPhoneOS16.5.sdk |
| `mach/mach.h` not found while building host tools | Node picks source files by *target* system for the tools that run on your computer too | host tools use the Linux files (`uv.gyp`, `v8.gyp`) |
| `-f may not be used without -shared` when linking `node_js2c` | Apple's `-framework` options reach the Linux linker | only for the target (`common.gypi`) |
| `archive has no index` | GNU `ar` cannot index iOS object files | `AR=llvm-ar-18`, `RANLIB=llvm-ranlib-18` |
| hundreds of thousands of undefined references when linking `mksnapshot` | GNU `ld` depends on the order of libraries, and the grouping options are removed for iOS | link host tools with `ld.lld` |
| three undefined trap-handler symbols | V8's rule for "x64 computer, arm64 target" does not list iOS | `ios` added in `v8.gyp` |
| `SecTrustSettings...` errors | macOS-only functions behind `#ifdef __APPLE__` | `TARGET_OS_OSX` (`crypto_context.cc`) |
| `sys/random.h` not found in c-ares | not in the iOS SDK | turned off in `ares_config.h` |

Build in a Linux folder. In WSL, a build under `/mnt/c` is very slow.
