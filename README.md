# ipx-js

**A JavaScript runtime for the iPhone X and its A11 chip, compatible with Node.js 22.** Full-speed JavaScript (JIT) and WebAssembly on a jailbroken phone from 2017. It is built from the Node.js source code with a patch for iOS, and tested on a real iPhone X. A ready-made package, and everything to build it yourself on Linux or WSL (no Mac needed).

> Unofficial. Node.js is a trademark of the OpenJS Foundation. This project is not made, endorsed or supported by the Node.js project or the OpenJS Foundation.

## Why this one

Other projects bring Node.js to jailbroken iPhones, and on a newer phone they may suit you better: [nodejs-for-ios](https://github.com/realAndi/nodejs-for-ios) has a newer Node.js with npm (its page lists an iPhone 15 Pro, and an A12X iPad as experimental), and [node-ios](https://github.com/j0shua-SYSON/node-ios), which this one started from, was made for an iPhone 6s Plus (A9).

We found none that lists the iPhone X or the A11 as tested. This one was made and tested on exactly that. The iPhone 8 and 8 Plus have the same chip, so they are the most likely others to work, but nobody has tried them yet.

## What works

Tested on one phone: **iPhone X (iPhone10,6, A11), iOS 16.7.16, palera1n rootless**, with Node.js **22.19.0**.

| | |
|---|---|
| JavaScript at full speed (JIT), WebAssembly | works |
| `fetch`, HTTPS, servers | works |
| Built-in SQLite, all languages (`Intl`) | works |
| Starting other programs | works |
| A large real program: Claude Code, three at once | works |
| The installed command (`node22`) | works |
| npm | not included, not tested |
| npm packages with compiled parts | not tested; ready-made ones will not load |
| `worker_threads` | may crash, see [Limits](#limits) |
| Running for days | not tested |
| Other phones and iOS versions | not tested |

## Install

You need a **rootless** jailbreak (files under `/var/jb`). Download the `.deb` from [Releases](https://github.com/dennisctp/ipx-js/releases), copy it to the phone and open it in Sileo, or:

```bash
sudo dpkg -i ipx-js_22.19.0-1_iphoneos-arm64.deb
node --version
```

It adds two commands: `node22`, and `node` if no other package has `/var/jb/usr/bin/node`. An older Node 18 package puts its `node` in `/var/jb/usr/local/bin`, which usually comes first; use `node22` then. Remove it with `sudo dpkg -r ipx-js`.

## Limits

- The command starts Node with options it needs on iOS (`--predictable --single-threaded --disable-wasm-trap-handler`). Most work runs on one thread, so heavy jobs are slower than on a computer.
- iOS does not allow memory that is writable and executable at once. The patch switches V8's code memory between the two **for the whole process**. A `worker_threads` worker runs JavaScript at the same time, which can crash Node.
- The phone has 3 GB of memory and little swap. One runaway script can make iOS close everything, including the home screen. `node --max-old-space-size=512` limits a script's JavaScript memory.
- Built without the inspector, so no debugger, and without npm.
- The program is signed with `platform-application` and `dynamic-codesigning`, outside the app sandbox. That is what makes JIT possible, and it means scripts can read what your user can read. Only run code you trust.

## Build it yourself

On Ubuntu 24.04, or WSL with Ubuntu 24.04:

```bash
sudo apt install git python3 make ccache curl bzip2 clang-18 lld-18 llvm-18 gcc g++ dpkg
```

Also [Theos](https://theos.dev/docs/installation-linux) for `ldid`, and **iPhoneOS16.5.sdk** in `/opt/theos/sdks`. If `ldid` is not on your `PATH`: `export LDID=/opt/theos/toolchain/linux/iphone/bin/ldid`

```bash
src/setup.sh          # 1. download Node 22.19.0, apply the patch, configure
src/make.sh           # 2. compile and sign (JOBS=4 for more cores; over two hours with 2 here)
package/build.sh      # 3. make the package
```

## Test it

After installing, with this repository's `test` folder on the phone:

```bash
node test/smoke.mjs
node test/jit-test.mjs
node test/command.mjs
for i in 1 2 3 4 5 6 7 8 9 10; do node test/wasm-race.mjs || echo "failed: $?"; done
```

`wasm-race.mjs` is the important one on an untested phone: an exit code of 138 is the crash described in [docs/PROBLEMS.md](docs/PROBLEMS.md).

## Credits and license

- [node-ios](https://github.com/j0shua-SYSON/node-ios) by j0shua-SYSON (MIT): the starting point for Node 22 on iOS and for the write/execute switching that makes JIT possible.
- [Node.js](https://nodejs.org), [Theos](https://theos.dev), [Procursus](https://github.com/ProcursusTeam/Procursus), [palera1n](https://palera.in).

The scripts are MIT, see [LICENSE](LICENSE). Node.js and the libraries in it keep their own licenses; the package includes them in `/var/jb/usr/share/doc/ipx-js`.
