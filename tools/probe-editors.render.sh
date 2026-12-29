#!/usr/bin/env bash
set -euo pipefail
[[ "$(id -un)" == tintprobe && "$PWD" == /tmp/tint-editors-*/"$1" && "$HOME" == "$PWD" ]]
[[ "$(PATH=/usr/bin:/usr/sbin:/bin:/sbin ip -o link show | awk '{print $2}')" == 'lo:' ]]
[[ -d "$XDG_RUNTIME_DIR" ]]
export DO_NOT_TRACK=1 DISABLE_TELEMETRY=1 LIBGL_ALWAYS_SOFTWARE=true
export XDG_CONFIG_HOME="$HOME/.config" XDG_DATA_HOME="$HOME/.local/share" XDG_CACHE_HOME="$HOME/.cache"
openbox >openbox.log 2>&1 &
sleep 1
case "${1%-baseline}" in
  zed)
    export ZED_ALLOW_EMULATED_GPU=1 SHELL=/bin/bash
    export VK_ICD_FILENAMES
    VK_ICD_FILENAMES=$(find /usr/share/vulkan/icd.d -name 'lvp_icd*.json' -print -quit)
    command=("$2" "$HOME/sample.ts")
    ;;
  junie|jetbrains-ai|copilot-jb)
    export IDEA_PROPERTIES="$HOME/idea.properties"
    command=("$2" "$HOME/sample.ts")
    ;;
  *)
    command=("$2" --no-sandbox --disable-gpu --disable-dev-shm-usage --disable-telemetry
      --disable-updates --user-data-dir="$HOME/profile" --extensions-dir="$HOME/extensions")
    # Antigravity prompts for workspace trust even for an isolated single file.
    if [[ "${1%-baseline}" != antigravity ]]; then command+=("$HOME/sample.ts"); fi
    ;;
esac
# Stop at any setup, license or sign-in prompt. Never submit text.
"${command[@]}" >client.log 2>&1 &
sleep 23
if [[ "${1%-baseline}" == zed ]] && xdotool getactivewindow getwindowname | grep -q 'sample.ts'; then
  # Zed 1.33.0: Stay in Restricted Mode, then ToggleFocus on its agent panel.
  xdotool key --clearmodifiers ctrl+alt+shift+s
  sleep 2
  xdotool key --clearmodifiers ctrl+shift+slash
  sleep 4
fi
windows=$(xdotool search --onlyvisible --name '.+' 2>/dev/null || true)
import -window root -depth 8 screen.png
colors=$(identify -format '%k' screen.png)
echo "$1 visible_windows=$(grep -c '[0-9]' <<<"$windows" || true) colors=$colors"
if [[ -z "$windows" || "$colors" -lt 50 ]]; then
  # Never print raw client logs.
  grep -Eio 'segmentation fault|permission denied|error while loading shared libraries[: ]+[a-z0-9._-]+|no such file or directory|sandbox|panic|vulkan|unsupported|failed to open display|illegal instruction' client.log | sort | uniq -c || true
  exit 1
fi
# The count records pixels in the real window, not proof of any plugin panel.
convert screen.png -depth 8 rgb:- | python3 -c '
import sys
img = sys.stdin.buffer.read()
for color in ["201E32", "302D46", "C2AAFF", "FFC6A5"]:
    print(color, img.count(bytes.fromhex(color)))'

