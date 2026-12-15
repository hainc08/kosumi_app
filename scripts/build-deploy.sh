#!/usr/bin/env bash
# Bản bash của build-deploy.ps1: build FE + BE và làm mới thư mục deploy/.
# Dùng trong GitHub Actions (và máy Linux/macOS): ./scripts/build-deploy.sh
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
deploy="$root/deploy"

echo "==> [1/4] Build frontend (production)"
(cd "$root/frontend" && npm run build)
echo "==> [2/4] Build backend"
(cd "$root/backend" && npm run build)

echo "==> [3/4] Làm mới deploy/dist + deploy/client"
rm -rf "$deploy/dist" "$deploy/client"
mkdir -p "$deploy/dist" "$deploy/client"
cp -R "$root/backend/dist/." "$deploy/dist/"
cp -R "$root/frontend/dist/." "$deploy/client/"

echo "==> [4/4] Cập nhật package.json + lock"
node -e '
const fs = require("fs");
const [src, dst] = process.argv.slice(1);
const pkg = JSON.parse(fs.readFileSync(src, "utf8"));
pkg.scripts.build = "echo \x27Skipping build for Hostinger\x27";
// CRLF giống bản do build-deploy.ps1 tạo trên Windows, tránh diff thừa.
fs.writeFileSync(dst, JSON.stringify(pkg, null, 2).replace(/\n/g, "\r\n") + "\r\n");
' "$root/backend/package.json" "$deploy/package.json"
cp "$root/backend/package-lock.json" "$deploy/package-lock.json"
echo "XONG."
