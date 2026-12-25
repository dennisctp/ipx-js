// The node command. Node needs these options on iOS; docs/PROBLEMS.md explains each one.
// A program and not a script: iOS does not start a file whose first line ("#!") names another script.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <errno.h>
#define L "/var/jb/usr/lib/ipx-js"

int main(int argc, char **argv) {
    char seed[32]; snprintf(seed, sizeof seed, "--random-seed=%u", arc4random_uniform(2147483646) + 1);    // --predictable alone gives the same Math.random() every time
    char *ours[] = {argv[0], "--predictable", seed, "--single-threaded", "--disable-wasm-trap-handler", "--icu-data-dir=" L "/icu", "--require", L "/ios.cjs"};
    size_t n = sizeof ours / sizeof *ours; char **a = calloc(n + argc + 1, sizeof *a);
    if (!a) return 1;
    memcpy(a, ours, sizeof ours);
    for (int i = 1; i < argc; i++) a[n + i - 1] = argv[i];
    execv(L "/node", a);
    fprintf(stderr, "node: cannot start " L "/node: %s\n", strerror(errno)); return 127;
}
