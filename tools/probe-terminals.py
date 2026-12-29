"""GitHub-hosted only. The PTY byte stream stays inside a disposable display."""
import os
import sys

if (os.getenv("GITHUB_ACTIONS"), os.getenv("RUNNER_ENVIRONMENT"),
        os.getenv("RUNNER_OS")) != ("true", "github-hosted", "Linux"):
    sys.exit("GitHub hosted Ubuntu runner required")

import fcntl
import json
from pathlib import Path
import pty
import re
import select
import shutil
import signal
import struct
import subprocess
import tempfile
import termios
import time
import tty

import pyte
from PIL import Image, ImageDraw, ImageFont

CLIENT = os.environ["CLIENT"]
if CLIENT != "qwen":
    sys.exit("Qwen-only observation")
NPM = {
    "terminal": "@openai/codex@0.180.0-linux-x64",
    "claude": "@anthropic-ai/claude-code-linux-x64@2.1.358",
    "opencode": "@opencode/cli-linux-x64@2.7.0",
    "opencode-v1": "opencode-linux-x64@1.19.6",
    "droid": "@factory/cli-linux-x64@1.42.0",
    "amp": "@ampcode/cli-linux-x64@0.0.1798560054-gadc556",
    "copilot-cli": "@github/copilot-linux-x64@1.0.129",
    "gemini": "@google/gemini-cli@0.74.1",
    "kimi": "@moonshot-ai/kimi-code@2.11.1",
    "qwen": "@qwen-code/qwen-code@0.34.0",
    "openclaw": "openclaw@2026.12.23",
    "pi": "@earendil-works/pi-coding-agent@1.12.0",
}
JS = {"gemini": "bundle/gemini.js", "kimi": "dist/main.mjs", "qwen": "cli-entry.js"}
PYPI = {"aider": "aider-chat==0.86.2", "hermes": "hermes-agent==0.19.0"}
TAR = {
    "goose": "https://github.com/aaif-goose/goose/releases/download/v1.64.0/goose-x86_64-unknown-linux-gnu.tar.gz",
    "crush": "https://github.com/charmbracelet/crush/releases/download/v1.2.1/crush_1.2.1_Linux_x86_64.tar.gz",
    "cursor-cli": "https://downloads.cursor.com/lab/2026.12.23-045d656/linux/x64/agent-cli-package.tar.gz",
}
SOURCE = (NPM | PYPI | TAR)[CLIENT]
PROOF = Path(os.environ["RUNNER_TEMP"]) / "proof"
PROOF.mkdir()
KIT = Path(tempfile.mkdtemp(dir="/tmp"))
os.chdir(KIT)
info = {"client": CLIENT, "source": SOURCE, "scope": "Offline startup only, no keystrokes"}


def received():
    return sum(int(p.read_text()) for p in Path("/sys/class/net").glob("*/statistics/rx_bytes"))


initial = received()
deadline = time.monotonic() + 130


def stage(*cmd):
    # Packages are fetched without lifecycle scripts. Python dependencies are wheel-only.
    with tempfile.TemporaryFile() as log:
        p = subprocess.Popen(cmd, stdout=log, stderr=log, start_new_session=True)
        while p.poll() is None:
            if time.monotonic() > deadline or received() - initial > 450_000_000:
                os.killpg(p.pid, signal.SIGKILL)
                p.wait()
                raise RuntimeError("download budget")
            time.sleep(.2)
        if p.returncode:
            log.seek(0)
            msg = log.read().decode(errors="ignore")
            cause = re.search(r"No matching distribution found for [\w.-]+|HTTP \d{3}|error: \d{3}|ETARGET|E404|ENOSPC", msg)
            raise RuntimeError(cause[0] if cause else f"{cmd[0]} status {p.returncode}")


def prepare():
    if CLIENT in PYPI:
        stage("python3", "-m", "pip", "install", "--disable-pip-version-check", "--only-binary=:all:",
              "--target", str(KIT), SOURCE)
        return ["python3", "/kit/bin/" + CLIENT]
    if CLIENT in JS or CLIENT in ("openclaw", "pi"):
        shutil.copy2(shutil.which("node"), KIT / "node")
    if CLIENT in ("openclaw", "pi"):
        stage("npm", "install", "--prefix", str(KIT), "--ignore-scripts", "--no-audit",
              "--no-fund", SOURCE)
        if CLIENT == "pi":
            return ["/kit/node", "/kit/node_modules/.bin/pi"]
        # OpenClaw's launcher completes package lifecycle at first boot. Only
        # its disposable copy in the networkless, unprivileged tmpfs may change.
        return ["/kit/node", "/tmp/packages/node_modules/openclaw/openclaw.mjs"]
    if CLIENT in TAR:
        stage("curl", "-fsSL", "--proto", "=https", "--max-time", "90",
              "--max-filesize", "400000000", SOURCE, "-o", "release.tgz")
    else:
        stage("npm", "pack", "--ignore-scripts", "--silent", SOURCE)
    archive = next(KIT.glob("*.tgz"))
    stage("tar", "-xzf", str(archive), "--no-same-owner")
    archive.unlink()
    if CLIENT in JS:
        return ["/kit/node", "/kit/package/" + JS[CLIENT]]
    if CLIENT == "cursor-cli":
        binary = next(KIT.rglob("cursor-agent"))
    else:
        binary = max((p for p in KIT.rglob("*") if p.is_file() and not p.is_symlink()),
                     key=lambda p: p.stat().st_size)
    binary.chmod(0o755)
    return ["/kit/" + str(binary.relative_to(KIT))]


class Viewport(pyte.Screen):
    # Ignore private terminal queries unsupported by Ubuntu's pyte; never
    # respond to device or clipboard requests with data from the runner.
    def select_graphic_rendition(self, *args, private=False):
        if not private:
            super().select_graphic_rendition(*args)

    def report_device_status(self, *args, **kwargs):
        pass

    def report_device_attributes(self, *args, **kwargs):
        pass


# No X socket is mounted in the client sandbox. The outer xterm consumes
# the same bytes observed by pyte. Gate screenshots on both visible text and
# OCR; deny anything resembling credentials, code challenges or personal data.
def unsafe(text):
    # A QR finder requires many rows. Gemini and Crush have short headings
    # with solid horizontal rules made out of half blocks.
    if sum(bool(re.search(r"[\u2580-\u259f\u2801-\u28ff]", row)) for row in text.splitlines()) >= 8:
        return "block matrix"
    for reason, pattern in (
        ("challenge", r"\b[A-Z0-9]{4}[- ][A-Z0-9]{4}\b|\b\d{6,}\b|(?:enter|use|copy|visit)\s+(?:this |the )?(?:code|link|url)\b"),
        ("link", r"https?://\S*[?#=%]|https?://(?:\S*/)?(?:login|device|oauth|authorize|activate|auth)\b|[?&]\w+="),
        ("credential", r"[\w.%-]+@[\w.-]+\.[a-zA-Z]{2,}|(?:sk-|gh[opsu]_|bearer\s+)\S+|[a-z0-9_-]{32,}|(?:token|password|secret|api[_ -]?key)\s*[:=]\s*\S{3,}"),
        ("path", r"/(?:home|root|Users|var|opt|run|github|mnt)/|/tmp/|/fixture/(?!demo\b)|~/\."),
        ("qr", r"qr[\s-]*code|(?:▀▄|▄▀){3,}|[\u2801-\u28ff]{20,}"),
    ):
        if re.search(pattern, text, 0 if reason == "challenge" else re.I):
            return reason
    for url in re.findall(r"https?://[^\s)]+", text):
        if not re.fullmatch(r"https?://(?:[\w-]+\.)*(?:anthropic\.com|claude\.com|openai\.com|"
                            r"geminicli\.com|aider\.chat|github\.com|opencode\.ai|openclaw\.ai|"
                            r"factory\.ai|qwen\.ai|ampcode\.com|cursor\.com|pi\.dev|kimi\.com|"
                            r"nousresearch\.com)(?:/[\w./:-]*)?", url):
            return "unrecognized-link"
    return None


def capture(screen):
    if not info.get("version") or not os.getenv("WINDOWID", "").isdigit():
        return "withheld: version or window missing"
    lines = screen.display
    text = "\n".join(lines)
    reason = unsafe(text)
    if not re.search(r"Connect\s+a\s+Provider", text, re.I) or "Qwen" not in text:
        return "withheld: not the provider chooser"
    if reason and reason != "path":
        return "withheld: " + reason
    time.sleep(.35)
    def quiet(cmd, data=b""):
        return subprocess.run(cmd, input=data, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                              check=True, timeout=10).stdout
    try:
        window = os.environ["WINDOWID"]
        cmd = ["import", "-silent", "-window", window]
        area = "full"
        dimensions = (1184, 644)
        if reason == "path":
            # Only report a fixed category and 1-based row. Never report the
            # original path, location or neighbouring free form characters.
            classes = {"temp": r"/tmp/|/fixture/(?!demo\b)", "home": r"/(?:home|root|Users)/|~/\.",
                       "system": r"/(?:var|opt|run|mnt)/", "github": r"/github/"}
            flagged = [(idx, code) for idx, row in enumerate(lines) for code, pat in classes.items()
                       if re.search(pat, row, re.I)]
            info["blocked_rows"] = [[idx + 1, code] for idx, code in flagged]
            # Restrict the X11 capture to the fixed provider chooser. A two-row
            # guard on either side excludes startup notices and footers. An
            # unexpected layout or path in the chooser suppresses the image.
            if (not flagged or any(7 <= idx <= 26 for idx, _ in flagged)
                    or not re.search(r"Connect\s+a\s+Provider", lines[9], re.I)
                    or "Custom Provider" not in lines[23]):
                return "withheld: path inside or near chooser"
            body = lines[9:25]
            if unsafe("\n".join(body)):
                return "withheld: chooser text"
            # Clip the X11 region BEFORE the first URL-like token. Never
            # export the offending characters or right-hand descriptions.
            def boundary(row):
                hit = re.search(r"\S*[/\\@]|\S*(?:https?:|chat\.qwen\.ai)", row, re.I)
                return hit.start() if hit else len(row)
            right = min(map(boundary, body))
            chosen = "\n".join(line[:right] for line in body)
            if (right < 25 or unsafe(chosen) or re.search(r"[/\\@]|https?:", chosen, re.I)
                    or "Custom Provider" not in chosen or "Qwen Account" not in chosen):
                return "withheld: insufficient safe columns"
            layout = quiet(["xwininfo", "-id", window]).decode(errors="ignore")
            if not (re.search(r"Width:\s+1184\b", layout) and re.search(r"Height:\s+644\b", layout)):
                return "withheld: unexpected terminal geometry"
            dimensions = (2 + 10 * right, 320)
            cmd.extend(["-crop", f"{dimensions[0]}x320+0+182"])
            area = f"provider-rows-10-25-columns-1-{right}"
        png = quiet(cmd + ["-strip", "png:-"])
        size = struct.unpack(">II", png[16:24])
        if size != dimensions:
            return "withheld: capture geometry"
        ocr = quiet(["tesseract", "stdin", "stdout", "--psm", "6"], png).decode(errors="ignore")
        reason = unsafe(ocr)
        if (reason or not re.search(r"provider", ocr, re.I) or len(png) > 1_000_000
                or (area != "full" and re.search(r"[/\\@]|https?:", ocr, re.I))):
            return "withheld: OCR " + (reason or "inconclusive")
        info["xterm_region"] = area
        (PROOF / "xterm.png").write_bytes(png)
        return "xterm"
    except (OSError, subprocess.SubprocessError):
        return "withheld: capture error"


def isolated(command, seconds):
    env = dict(HOME="/fixture", USER="nobody", TERM="xterm-256color", COLORTERM="truecolor",
               PATH="/kit:/usr/bin:/bin", PYTHONPATH="/kit", LANG="C.UTF-8", SHELL="/bin/sh",
               DO_NOT_TRACK="1", DISABLE_TELEMETRY="1", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC="1",
               DISABLE_AUTOUPDATER="1", OPENCODE_DISABLE_AUTOUPDATE="1", OPENCODE_DISABLE_MODELS_FETCH="1",
               CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY="1", CLAUDE_CODE_DISABLE_TERMINAL_TITLE="1",
               XDG_CONFIG_HOME="/fixture/config", XDG_CACHE_HOME="/fixture/cache",
               TMPDIR="/fixture/scratch", TMP="/fixture/scratch", TEMP="/fixture/scratch")
    args = ["sudo", "-n", "timeout", "-k", "2s", f"{seconds}s", "bwrap", "--die-with-parent",
            "--unshare-all", "--uid", "65534", "--gid", "65534", "--cap-drop", "ALL",
            "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin", "--symlink", "usr/lib", "/lib",
            "--symlink", "usr/lib64", "/lib64", "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp",
            "--tmpfs", "/fixture", "--ro-bind", "/etc/passwd", "/etc/passwd", "--ro-bind", str(KIT), "/kit",
            "--chdir", "/tmp", "--clearenv"]
    for k, v in env.items():
        args.extend(["--setenv", k, v])
    # Fail closed if the sandbox is unavailable. Do not attach a runner home, repo, agent socket or token.
    staging = 'mkdir /tmp/packages; cp -R /kit/node_modules /tmp/packages/; ' if CLIENT == "openclaw" else ''
    args.extend(["--", "/bin/sh", "-ec", 'test "$(id -u)" = 65534 || exit 71; '
                 'test "$(wc -l < /proc/net/dev)" = 3 && grep -q "lo:" /proc/net/dev || exit 72; '
                 'mkdir -m700 "$HOME/demo" "$TMPDIR"; cd "$HOME/demo"; ' + staging + 'exec "$@"',
                 "probe", *command])
    screen = Viewport(118, 32)
    stream = pyte.ByteStream(screen)
    master, slave = pty.openpty()
    fcntl.ioctl(slave, termios.TIOCSWINSZ, struct.pack("HHHH", 32, 118, 0, 0))
    proc = subprocess.Popen(args, stdin=slave, stdout=slave, stderr=slave, start_new_session=True)
    os.close(slave)
    budget = 1_000_000
    begin = time.monotonic()
    end = begin + seconds + 4
    live = "--version" not in command and os.isatty(1) and os.getenv("WINDOWID", "").isdigit()
    if live:
        tty.setraw(1)
        os.write(1, b"\x1b[2J\x1b[H")
    sent = False
    while budget > 0 and time.monotonic() < end:
        if live and "capture" not in info and time.monotonic() > begin + seconds - 3:
            info["capture"] = capture(screen)
        if (not sent and "--version" not in command and time.monotonic() > begin + 6
                and CLIENT in ("opencode", "opencode-v1")):
            visible = " ".join(screen.display).lower()
            if "ask anything" in visible and "build" in visible:
                # No Enter key, login, model selection or tool invocation.
                info["startup_labels"] = evidence(screen)
                os.write(master, b"\x18")
                time.sleep(.12)
                os.write(master, b"m")
                info["scope"] = "Offline OpenCode model menu only, Ctrl+X then M"
                sent = True
        if not select.select([master], [], [], .1)[0]:
            if proc.poll() is not None:
                break
            continue
        try:
            chunk = os.read(master, 8192)
        except OSError:
            break
        if not chunk:
            break
        stream.feed(chunk)
        if live:
            os.write(1, chunk)
        budget -= len(chunk)
    if live and "capture" not in info:
        info["capture"] = capture(screen)
    os.close(master)
    return proc.wait(timeout=seconds + 4), screen


# Allowlisted text at actual PTY positions. No arbitrary text, paths, codes, QR blocks or URLs.
labels = re.compile(r"\b(?:welcome|start|login|log in|sign in|authentication|authenticate|authorize|api key|"
                    r"trust|folder|enter|exit|continue|press|select|theme|model|provider|command|settings|"
                    r"permission|workspace|help|esc|ctrl|tab|shift|ready|chat|agent|tools|session|build|plan|"
                    r"claude|codex|openai|opencode|kimi|gemini|aider|hermes|cursor|copilot|github|qwen|"
                    r"openclaw|goose|droid|factory|amp|crush|error|failed|missing|not found|denied|"
                    r"cannot find module|no module named|bwrap|traceback|offline|disconnected|configure|setup|"
                    r"commands|shortcuts|allow|trust|safety|load|managed|tool|repository|server|requires|node|"
                    r"update|http|network|connection|unable|connect|service|cache|file|directory|read|write|"
                    r"policy|save|config|configuration|EACCES|EROFS|ENOENT|spawn|package|install|binary|"
                    r"mode|auto|default|switch|ask|anything|models|agents|permissions|local|remote|status|"
                    r"approve|changes|toggle|settings|gateway|main|free|open|auth|oauth|account|language|"
                    r"help|back|next|cancel|quit|code|terminal|cli|email|editor|select|dark|light|prompt|"
                    r"chat|type|send|message|describe|login|signed|connect|choose|enable|disabled|device|"
                    r"plan|review|context|tokens|features|workspace|demo|new|project|files|yes|no|accept|"
                    r"finish|analytics|telemetry|restart|retry|blocked|unsupported|available|unavailable|"
                    r"recent|favorites?|favourites?|search|filter|all|move|close|clear|manage|remove|"
                    r"show|hide|custom|enabled|add|configured|providers|zen|go|pi|reasoning|thinking|"
                    r"sonnet|opus|haiku|anthropic|google|minimax|mimo|deepseek|gpt|groq|glm|"
                    r"openrouter|zai|ollama|nvidia|mistral|xai|grok|chatgpt|cost|free|key|keys|"
                    r"select model|choose model|select a model|choose a model|choose a provider or model|"
                    r"save|navigate|switch|loading|none|backspace|default|current|scoped|enabled|"
                    r"lifecycle|incomplete|scripts|reinstall|read-only|filesystem)\b", re.I)


def evidence(screen, menu=False):
    image = Image.new("RGB", (1200, 680), "#13171f")
    draw = ImageDraw.Draw(image)
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 16)
    draw.text((10, 5), f"{CLIENT}   {info['version']}   |   118 x 32 PTY, allowlisted labels only", "#95d6ef", font)
    hits, positions = set(), []
    colors = {"default": "#ecedff", "red": "#fb7185", "green": "#a3e635", "cyan": "#5eead4",
              "yellow": "#fde047", "magenta": "#e879f9", "blue": "#60a5fa"}
    for y, line in enumerate(screen.display):
        # Retain only UI geometry, no QR blocks or arbitrary Unicode.
        for box in re.finditer(r"[\u2500-\u257f›❯→•✦]+", line):
            draw.text((10 + 10 * box.start(), 30 + 20 * y), box[0], "#8395af", font)
        for match in labels.finditer(line):
            fg = screen.buffer[y][match.start()].fg
            color = "#" + fg if re.fullmatch("[0-9a-fA-F]{6}", fg) else colors.get(fg, "#ecedff")
            draw.text((10 + 10 * match.start(), 30 + 20 * y), match[0], color, font)
            hits.add(match[0].lower())
            positions.append([y+1, match.start()+1, match[0]])
    image.save(PROOF / ("models.png" if menu else "startup.png"))
    (PROOF / ("model-positions.json" if menu else "positions.json")).write_text(json.dumps(positions) + "\n")
    return sorted(hits)


try:
    cmd = prepare()
    stage("chmod", "-R", "a+rX", str(KIT))
    info["version_exit"], screen = isolated([*cmd, "--version"], 25 if CLIENT == "openclaw" else 12)
    version = screen.display
    m = re.search(r"\b[vV]?(\d{1,4}\.\d{1,3}\.\d{1,12}(?:-g?[a-f0-9]{6,9})?)\b", " ".join(version))
    info["version"] = m[1] if m and info["version_exit"] == 0 else None
    info["version_labels"] = sorted(set(labels.findall(" ".join(version))))
    options = {"goose": ["session"], "openclaw": ["tui"], "claude": ["--tools", ""],
               "terminal": ["--sandbox", "read-only"],
               "pi": ["--offline", "--no-tools", "--no-extensions", "--no-session"],
               "aider": ["--no-git", "--no-check-update", "--no-analytics"]}
    info["exit"], rows = isolated(cmd + options.get(CLIENT, []), 30 if CLIENT == "openclaw" else 14)
    info["labels"] = evidence(rows, "startup_labels" in info)
except (RuntimeError, OSError, StopIteration, subprocess.TimeoutExpired) as exc:
    info["failure"] = str(exc) if type(exc) is RuntimeError else type(exc).__name__
finally:
    info["received_mb"] = round((received() - initial) / 1e6, 1)
    (PROOF / "result.json").write_text(json.dumps(info, indent=2) + "\n")
    print(json.dumps(info))
    shutil.rmtree(KIT)
if not info.get("version") or not info.get("labels") or info.get("exit") not in (0, 124):
    sys.exit(1)
