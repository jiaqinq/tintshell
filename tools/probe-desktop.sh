#!/usr/bin/env bash
# GitHub-hosted temporary Linux session only. No account or external network.
set -euo pipefail
[[ "$GITHUB_ACTIONS" = true && "$RUNNER_ENVIRONMENT" = github-hosted && "$RUNNER_OS" = Linux && "$(id -u)" != 0 ]] || exit 2
[[ "$HOME" = "$RUNNER_TEMP/desktop-test/home" ]] || exit 2
[[ "$(ip -o link show | awk -F': ' '{print $2}')" = lo ]] || exit 2
root="$RUNNER_TEMP/desktop-test"
cd "$root/workspace"
export XDG_CONFIG_HOME="$HOME/config" XDG_CACHE_HOME="$HOME/cache" XDG_RUNTIME_DIR="$HOME/run" XDG_DATA_HOME="$HOME/data"
mkdir -m700 -p "$XDG_CONFIG_HOME" "$XDG_CACHE_HOME" "$XDG_RUNTIME_DIR" "$XDG_DATA_HOME"
export LIBGL_ALWAYS_SOFTWARE=1 NO_AT_BRIDGE=1
openbox >"$root/wm.log" 2>&1 &
sleep 1
app=$(find "$root/pkg" -type f -iname 'chatgpt' -executable -printf '%s %p\n' | sort -nr | head -1 | cut -d' ' -f2-)
echo "Desktop executable: $app"
find "$root/pkg" -type f -executable -size +70M -printf '%s %p\n' | head -8
test -n "$app"
# Use the runner's trusted Chromium helper with its existing permissions if supplied.
if [[ -x /opt/google/chrome/chrome-sandbox ]];then export CHROME_DEVEL_SANDBOX=/opt/google/chrome/chrome-sandbox;fi
"$app" --user-data-dir="$HOME/blank" --disable-background-networking --disable-gpu --disable-dev-shm-usage --no-first-run --window-size=1360,840 >"$root/app.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
window=''
for i in {1..35};do
  sleep 1
  window=$(xdotool search --onlyvisible --name 'ChatGPT|Codex|OpenAI' 2>/dev/null | tail -1 || true)
  [[ -n "$window" ]] && break
  kill -0 "$pid" 2>/dev/null || break
done
if [[ -z "$window" ]];then
  grep -iE 'error|failed|fatal|not found|sandbox|cannot|missing|no such file' "$root/app.log" | cut -c1-170 | head -12 || true
  xdotool search --onlyvisible --name '.' getwindowname %@ | head -10 || true
  exit 1
fi
sleep 8
xdotool getwindowgeometry "$window"
import -window "$window" "$root/proof/window.png"
n=$(identify -format '%k' "$root/proof/window.png")
echo "Rendered colors: $n"
test "$n" -gt 8
# A visible start screen is evidence only for that state, not a signed-in session.
echo 'Linux / clean HOME / loopback only / no account / no input' >>"$root/proof/version.txt"
