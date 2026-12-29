#!/usr/bin/env bash
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted &&
   "${GITHUB_REF:-}" == refs/heads/proof-editors && "${RUNNER_OS:-}" == Linux ]] || exit 2
case "$PROBE_EDITOR" in
  cursor|trae|kiro|windsurf|antigravity|zed) targets=("$PROBE_EDITOR") ;;
  cursor-3) targets=(cursor) ;;
  jetbrains) targets=(jetbrains-ai junie copilot-jb) ;;
  *) exit 2 ;;
esac

base=$(mktemp -d /tmp/tint-editors-XXXXXXXX)
proof="$RUNNER_TEMP/proof"
mkdir -p "$base/editor" "$proof"
exec > >(tee "$proof/versions.txt")
for target in "${targets[@]}"; do
  node tools/probe-editors.cjs "$base" "$target"
done
if [[ "$PROBE_EDITOR" != jetbrains ]]; then
  # Compare identical launches isolated from each other, with and without the palette.
  node tools/probe-editors.cjs "$base" "${targets[0]}" baseline
  targets+=("${targets[0]}-baseline")
fi
install -m 0755 tools/probe-editors.render.sh "$base/render.sh"
cd "$base"
# Data-only downloads over HTTPS. No package post-install scripts run.
download() {
  curl --proto '=https' --proto-redir '=https' -fsSL --retry 2 --connect-timeout 15 --max-time 240 -o "$2" "$1"
  sha256sum "$2"
}
case "$PROBE_EDITOR" in
  cursor) download 'https://downloads.cursor.com/production/f95ea8356c851019b59cc1c68184dccdb45b10a9/linux/x64/deb/amd64/deb/cursor_3.36.19_amd64.deb' editor.deb ;;
  cursor-3) download 'https://downloads.cursor.com/production/475871d112608994deb2e3065dfb7c6b0baa0c54/linux/x64/deb/amd64/deb/cursor_3.0.16_amd64.deb' editor.deb ;;
  trae) download 'https://lf-cdn.trae.com.cn/obj/trae-com-cn/pkg/app/releases/stable/2.3.17110/linux/Trae%20CN-linux-x64.deb' editor.deb ;;
  kiro) download 'https://prod.download.desktop.kiro.dev/releases/stable/linux-x64/signed/1.7.54/deb/kiro-ide-1.7.54-stable-linux-x64.deb' editor.deb ;;
  antigravity)
    download 'https://us-central1-apt.pkg.dev/projects/antigravity-auto-updater-dev/pool/antigravity-debian/antigravity_1.23.2-1776332190_amd64_d29aa2e214aa69c5a7199fce43624422.deb' editor.deb
    echo 'bdd5f32d26791c36640bd2f713f5ebd6e78fe429c3cc27a72668fda6ad6317a4  editor.deb' | sha256sum -c -
    ;;
  windsurf)
    # The current 'windsurf' apt package is a transition to Devin Desktop.
    download 'https://windsurf-stable.codeiumdata.com/linux-x64/stable/d33d40f6cd3a4d7e451b22e94359230a4aa8c161/Windsurf-linux-x64-1.0.5.tar.gz' editor.tar.gz
    ;;
  zed)
    echo 'Zed 1.33.0'
    download 'https://github.com/zed-industries/zed/releases/download/v1.33.0/zed-linux-x86_64.tar.gz' editor.tar.gz
    echo '6faf1458d6b77315b9db8d1e5d2ce8d38bf0b0ed31b70d546abc040760da3eba  editor.tar.gz' | sha256sum -c -
    ;;
  jetbrains)
    # IntelliJ IDEA build IU-263.9005.84 and matching Marketplace updates.
    source_url='https://download.jetbrains.com/idea/idea-2026.3.2.tar.gz'
    download "$source_url" editor.tar.gz
    download "$source_url.sha256" checksum
    printf '%s  editor.tar.gz\n' "$(awk 'NR==1{print $1}' checksum)" | sha256sum -c -
    declare -A updates=(
      [jetbrains-ai]='22282/1238511/ml-llm-263.9005.84.zip'
      [junie]='26104/1223531/ej-263.2144.30.zip'
      [copilot-jb]='17718/1240566/github-copilot-intellij-1.23.1-261-linux-x64.zip'
    )
    for target in "${targets[@]}"; do
      echo "Marketplace $target ${updates[$target]}"
      download "https://downloads.marketplace.jetbrains.com/files/${updates[$target]}" "$target.zip"
      unzip -q "$target.zip" -d "$target/plugins"
    done
    ;;
esac
if [[ -f editor.deb ]]; then
  dpkg-deb -f editor.deb Package Version
  dpkg-deb -x editor.deb editor
else
  tar --no-same-owner -xzf editor.tar.gz -C editor
fi
case "$PROBE_EDITOR" in
  zed)
    executable=$(find "$base/editor" -type f -path '*/libexec/zed-editor' -print -quit)
    ;;
  jetbrains)
    executable=$(find "$base/editor" -type f -path '*/bin/idea.sh' -print -quit)
    jq '{name,version,buildNumber}' "$(dirname "$(dirname "$executable")")/product-info.json"
    ;;
  *)
    app=$(find "$base/editor" -type f -path '*/resources/app/product.json' -print -quit)
    dir=$(dirname "$app")
    jq '{nameLong,applicationName}' "$app"
    jq '{version}' "$dir/package.json"
    bin=$(jq -r '.applicationName' "$app")
    executable=$(realpath -m "$dir/../../$bin")
    if [[ ! -x "$executable" ]]; then
      executable=$(find "$dir/../.." -maxdepth 1 -type f -executable -size +70M ! -name '*.so*' -print -quit)
    fi
    ;;
esac
[[ "$executable" == "$base"/editor/* && -f "$executable" && -x "$executable" ]] || { echo 'No editor launcher'; exit 1; }
echo "launcher ${executable#"$base/"}"
# The scratch UID has no groups, sudo, inherited tokens or original home.
# Reap all child processes when each namespace exits, including Chromium helpers.
sudo useradd --no-create-home --user-group --shell /usr/sbin/nologin tintprobe
chmod 755 "$base"
status=0
for target in "${targets[@]}"; do
  echo "Rendering $target on a private X server with loopback only"
  mkdir -m 700 "$base/$target/run"
  sudo chown -R tintprobe:tintprobe "$base/$target"
  sudo timeout 85s unshare --net --pid --fork --kill-child --mount-proc -- bash -euc '
    ip link set lo up
    cd "$1"
    exec runuser -u tintprobe -- env -i HOME="$1" USER=tintprobe LOGNAME=tintprobe \
      PATH=/usr/bin:/bin LANG=C.UTF-8 XDG_RUNTIME_DIR="$1/run" \
      xvfb-run -a -s "-screen 0 1360x860x24 +extension GLX +render -noreset" \
      dbus-run-session -- bash "$2/render.sh" "$3" "$4"
  ' isolated "$base/$target" "$base" "$target" "$executable" || status=1
  if [[ -f "$target/screen.png" && ! -L "$target/screen.png" ]]; then
    cp "$target/screen.png" "$proof/$target.png"
  else
    status=1
  fi
done
exit "$status"
