#!/usr/bin/env bash
# Minimal Linux boxes: make Remotion's Chrome start (libnss3 / libnspr4 missing).
#   source scripts/setup-linux-libs.sh        # exports LD_LIBRARY_PATH for THIS shell (must be sourced, not piped)
# Preferred on a box with root:  sudo apt-get install -y libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2
# v4 fixes: no `set -e` (it killed the caller's shell on any failure), no `cd` (it moved you into /tmp/libs),
#           the .deb files are looked up in the package index of THIS machine's release (Debian/Ubuntu codename), so they match the
#           local glibc.  The v3 URLs were hard-coded to one point release (404 later); "newest in pool" is wrong too: it needs a newer glibc.
_toon_libs() {
  local D="${NSS_DIR:-/tmp/libs}"; mkdir -p "$D/ex" || return 1
  python3 - "$D" <<'PY' || return 1
import sys, os, re, lzma, urllib.request, subprocess
D = sys.argv[1]
os_rel = dict(l.strip().split('=', 1) for l in open('/etc/os-release') if '=' in l)
ident, code = os_rel.get('ID', '').strip('"'), os_rel.get('VERSION_CODENAME', '').strip('"')
base = {'debian': 'http://deb.debian.org/debian', 'ubuntu': 'http://archive.ubuntu.com/ubuntu'}.get(ident)
if not base or not code: sys.exit(f'unsupported distro {ident}/{code}: install libnss3 libnspr4 with your package manager')
want = {'libnspr4', 'libnss3'}; found = {}
for comp in ('main', 'universe'):
    try: raw = lzma.decompress(urllib.request.urlopen(f'{base}/dists/{code}/{comp}/binary-amd64/Packages.xz', timeout=60).read()).decode()
    except Exception: continue
    for blk in raw.split('\n\n'):
        m = re.search(r'^Package: (\S+)', blk, re.M)
        if m and m[1] in want and m[1] not in found:
            found[m[1]] = re.search(r'^Filename: (\S+)', blk, re.M)[1]
if set(found) != want: sys.exit('could not find libnss3/libnspr4 in the package index')
for name, fn in found.items():
    deb = os.path.join(D, os.path.basename(fn)); urllib.request.urlretrieve(f'{base}/{fn}', deb)
    subprocess.check_call(['dpkg', '-x', deb, os.path.join(D, 'ex')])
PY
}
if _toon_libs; then
  export LD_LIBRARY_PATH="${NSS_DIR:-/tmp/libs}/ex/usr/lib/x86_64-linux-gnu:${LD_LIBRARY_PATH:-}"
  echo "LD_LIBRARY_PATH=$LD_LIBRARY_PATH"
else
  echo "setup-linux-libs: failed (install the libs with apt instead)" >&2
fi
unset -f _toon_libs
