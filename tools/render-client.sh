#!/usr/bin/env bash
# Launched exclusively from clients.yml, without access to a user's desktop.
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted && "$RUNNER_OS" == Linux ]] || exit 2
[[ "$1" == vscode || "$1" == pi ]] || exit 2
[[ "$RUNNER_TEMP" == /* && "$EUID" -ne 0 && "$(ip -o link show | wc -l)" -eq 1 ]] || exit 2
ip link show lo >/dev/null
cd "$RUNNER_TEMP"
export HOME="$RUNNER_TEMP/clean-home"
export XDG_CONFIG_HOME="$HOME/config" XDG_DATA_HOME="$HOME/data" XDG_CACHE_HOME="$HOME/cache" XDG_RUNTIME_DIR="$HOME/run"
mkdir -p "$HOME" "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_CACHE_HOME" "$XDG_RUNTIME_DIR" "$RUNNER_TEMP/demo"
chmod 700 "$XDG_RUNTIME_DIR"
export PATH="$RUNNER_TEMP:$RUNNER_TEMP/sample/node_modules/.bin:$PATH"
openbox > openbox.log 2>&1 &
sleep 1
trap 'xdotool search --onlyvisible --name ".*" getwindowname %@ | head -30 || true; import -window root proof/diagnostic.png || true' ERR

# compare reports exit code 1 for a difference. An unreadable frame or any
# other error must fail the check rather than being counted as motion.
verify_motion() {
  local label="$1" file="$2" gravity="$3" crop="$4" minimum="$5" side changed
  shift 5
  for side in "$file" "$file-second"; do
    convert "proof/$side.png" -gravity "$gravity" -crop "$crop" +repage "$@" "$label-$side.png"
  done
  changed=$(compare -fuzz 1% -metric AE "$label-$file.png" "$label-$file-second.png" null: 2>&1) || [[ $? -eq 1 ]]
  [[ "$changed" =~ ^[0-9]+$ ]]
  echo "$label changed pixels: $changed" | tee -a proof/motion.txt
  test "$changed" -gt "$minimum"
}

if [[ "$1" == vscode ]]; then
  code=("/usr/bin/code" --user-data-dir "$RUNNER_TEMP/profile" --extensions-dir "$RUNNER_TEMP/extensions")
  "${code[@]}" --version | tee proof/version.txt
  "${code[@]}" --install-extension "$RUNNER_TEMP/theme.vsix"
  "${code[@]}" --list-extensions | grep -i tintshell
  "${code[@]}" --disable-gpu --skip-welcome --skip-release-notes --new-window "$RUNNER_TEMP/sample.ts" >vscode-out.log 2>&1 &
  sleep 10
  head -c 2400 vscode-out.log
  target=$(xdotool search --onlyvisible --name 'sample.ts' | head -1)
  xdotool windowactivate "$target" key alt+F10
  sleep 2
  import -window "$target" proof/vscode.png
  convert proof/vscode.png -depth 8 -format %c histogram:info:- >colors.txt
  grep -i '#201E32' colors.txt
  grep -i '#FFC6A5' colors.txt
  grep -i '#84E2BA' colors.txt

  # Verify the optional executable extension separately from the color-only
  # VSIX. Use an empty window and a direct command binding, never chat input.
  xdotool windowactivate --sync "$target" key --clearmodifiers alt+F4
  live=("/usr/bin/code" --user-data-dir "$RUNNER_TEMP/live-profile" --extensions-dir "$RUNNER_TEMP/live-extensions")
  "${live[@]}" --install-extension "$RUNNER_TEMP/live.vsix"
  "${live[@]}" --list-extensions | grep -ix 'tintshell-local\.live-chat'
  "${live[@]}" --disable-gpu --skip-welcome --skip-release-notes --new-window >live-out.log 2>&1 &
  sleep 10
  head -c 2400 live-out.log
  target=$(xdotool search --onlyvisible --name 'TintShell-Live-Proof' | head -1)
  xdotool windowactivate --sync "$target" key --clearmodifiers alt+F10
  sleep 2
  xdotool key --clearmodifiers ctrl+shift+F8
  # Wait for the real webview, using the fixture accent and composer colors.
  # Do not count the workbench's initial layout changes as animation.
  for attempt in {1..12}; do
    sleep 1
    import -window "$target" live-ready.png
    convert live-ready.png -depth 8 -format %c histogram:info:- >live-colors.txt
    if grep -qi '#6DF1D4' live-colors.txt && grep -qi '#112C48' live-colors.txt; then break; fi
  done
  grep -i '#6DF1D4' live-colors.txt
  grep -i '#112C48' live-colors.txt
  sleep 2
  import -window "$target" proof/vscode-live.png
  sleep .63
  import -window "$target" proof/vscode-live-second.png
  # The upper wallpaper strip excludes the composer and any blinking caret.
  verify_motion live-wall vscode-live NorthWest '62%x20%+96+48' 200
else
  export PI_CODING_AGENT_DIR="$RUNNER_TEMP/pi-profile" PI_OFFLINE=1 PI_SKIP_VERSION_CHECK=1
  export LIBGL_ALWAYS_SOFTWARE=true WEZTERM_LOG=warn
  wez=("$RUNNER_TEMP/squashfs-root/AppRun" --config-file "$RUNNER_TEMP/skin/wezterm.lua")
  "${wez[@]}" --version | tee proof/version.txt
  pi --version | tee -a proof/version.txt
  cd demo
  "${wez[@]}" --config 'front_end="Software"' --config 'initial_cols=115' --config 'initial_rows=34' start --always-new-process --no-auto-connect -- pi --offline --no-tools --no-extensions --no-session >"$RUNNER_TEMP/wez.log" 2>&1 &
  sleep 9
  cd "$RUNNER_TEMP"
  head -c 3000 wez.log
  target=$(xdotool search --onlyvisible --class 'wezterm' | tail -1)
  xdotool windowfocus "$target"
  sleep 1
  xdotool type --delay 50 '/settings'
  sleep 1
  xdotool key Return
  sleep .7
  xdotool type --delay 120 'theme'
  sleep 2
  import -window "$target" proof/pi.png
  sleep .57
  import -window "$target" proof/pi-second.png
  # Prove independent motion. Mask out the dim wallpaper under the bright
  # rotating star, then measure the aurora far away from the star and caret.
  verify_motion pi-star pi NorthEast '17%x23%+0+50' 100 -channel R -separate +channel -threshold 75%
  verify_motion pi-wall pi NorthWest '66%x24%+50+45' 300
  convert proof/pi.png -depth 8 -format %c histogram:info:- >colors.txt
  grep -i '#C2AAFF' colors.txt
  grep -i '#F5F2FF' colors.txt
  ! grep -Eqi 'error converting|configuration error|failed to load configuration' wez.log
fi
