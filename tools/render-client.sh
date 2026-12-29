#!/usr/bin/env bash
# Launched exclusively from clients.yml, without access to a user's desktop.
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted && "$RUNNER_OS" == Linux ]] || exit 2
cd "$RUNNER_TEMP"
export HOME="$RUNNER_TEMP/clean-home"
export XDG_CONFIG_HOME="$HOME/config" XDG_DATA_HOME="$HOME/data" XDG_CACHE_HOME="$HOME/cache" XDG_RUNTIME_DIR="$HOME/run"
mkdir -p "$HOME" "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_CACHE_HOME" "$XDG_RUNTIME_DIR" "$RUNNER_TEMP/demo"
chmod 700 "$XDG_RUNTIME_DIR"
export PATH="$RUNNER_TEMP:$RUNNER_TEMP/sample/node_modules/.bin:$PATH"
openbox > openbox.log 2>&1 &
sleep 1
trap 'xdotool search --onlyvisible --name ".*" getwindowname %@ | head -30 || true; import -window root proof/diagnostic.png || true' ERR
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
  for frame in pi pi-second; do
    convert "proof/$frame.png" -gravity NorthEast -crop '17%x32%+0+40' +repage "$frame-corner.png"
  done
  diffPixels=$(compare -metric AE pi-corner.png pi-second-corner.png null: 2>&1 || true)
  echo "Pixels changed in the GIF region: $diffPixels"
  test "$diffPixels" -gt 100
  convert proof/pi.png -depth 8 -format %c histogram:info:- >colors.txt
  grep -i '#C2AAFF' colors.txt
  grep -i '#F5F2FF' colors.txt
  ! grep -Eqi 'error converting|configuration error|failed to load configuration' wez.log
fi
