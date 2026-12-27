#!/bin/sh
# Puts the game into the app: site/, told where the match server is.
# Xcode runs this on every build. To try the app's version in a browser: ios/copy-web.sh work/app
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
src="${WEB_SOURCE:-$here/../site}"
dst="${1:-${TARGET_BUILD_DIR:-}/${UNLOCALIZED_RESOURCES_FOLDER_PATH:-}/web}"
[ "$dst" != "//web" ] || { echo "usage: copy-web.sh <folder>" >&2; exit 1; }
test -f "$src/index.html"
if [ -e "$dst" ]; then
  [ -f "$dst/court.js" ] || [ -z "$(ls -A "$dst")" ] || { echo "$dst holds something other than the game" >&2; exit 1; }
  rm -rf "$dst"
fi
mkdir -p "$dst"
cp -R "$src/." "$dst/"
chmod -R u+w "$dst"
find "$dst" -name '.*' -type f -delete
# The address of your own copy of the match server. Without one the app hides online matches.
# Stops the build if the page no longer loads online.js the way this expects.
tag='<script src="online.js"></script>'
grep -qF "$tag" "$dst/index.html" || { echo "index.html does not load online.js" >&2; exit 1; }
sed "s|$tag|<script>AP_SERVER=\"${PONG_SERVER:-}\"</script>$tag|" "$dst/index.html" > "$dst/index.new" && mv "$dst/index.new" "$dst/index.html"
echo "copied $(find "$dst" -type f | wc -l) files from $src"
