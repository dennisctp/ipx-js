#!/bin/bash
# Step 3: put everything in one package for Sileo, Zebra or dpkg. Result: build/ipx-js_<version>_iphoneos-arm64.deb
set -eo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; N="$HERE/../build/node"; . "$HERE/../src/env.sh"
for f in "$N/node" "$N/icu/icudt77l.dat" "$BUILD/node-src/LICENSE"; do [ -f "$f" ] || { echo "missing $f: run src/setup.sh and src/make.sh first"; exit 1; }; done
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT; chmod 755 "$T"      # on a Linux disk: Windows folders do not keep permissions
L="$T/var/jb/usr/lib/ipx-js"; D="$T/var/jb/usr/share/doc/ipx-js"
install -d "$T/DEBIAN" "$L/icu" "$D" "$T/var/jb/usr/bin"
install -m 755 "$N/node" "$L/node"; install -m 644 "$N/icu/icudt77l.dat" "$L/icu/"; install -m 644 "$HERE/ios.cjs" "$L/"
clang-18 -target "arm64-apple-ios$IOS_MIN" -isysroot "$SDK" -Os -Wall "$HERE/node.c" -o "$T/var/jb/usr/bin/node22" -fuse-ld="$LLVM/ld64.lld" -Wl,-platform_version,ios,"$IOS_MIN","$SDK_VER" -Wl,-arch,arm64 -Wl,-syslibroot,"$SDK"
"${LDID:-ldid}" -S"$HERE/../src/entitlements.plist" "$T/var/jb/usr/bin/node22"; chmod 755 "$T/var/jb/usr/bin/node22"
install -m 644 "$BUILD/node-src/LICENSE" "$D/LICENSE.nodejs"; install -m 644 "$HERE/../LICENSE" "$D/LICENSE"; install -m 644 "$HERE/../licenses/node-ios-LICENSE.txt" "$D/LICENSE.node-ios"
install -m 755 "$HERE/postinst" "$HERE/prerm" "$T/DEBIAN/"
{ cat "$HERE/control"; echo "Installed-Size: $(du -sk "$T/var" | cut -f1)"; } > "$T/DEBIAN/control"
V="$(sed -n 's/^Version: //p' "$HERE/control")"; O="$HERE/../build/ipx-js_${V}_iphoneos-arm64.deb"
dpkg-deb -Zxz --root-owner-group -b "$T" "$O" > /dev/null; ls -l "$O"; sha256sum "$O" | cut -d' ' -f1
