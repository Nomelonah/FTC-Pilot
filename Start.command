#!/bin/bash
# FTC Pilot macOS 一键启动
# 双击本文件：启动本地服务并自动打开浏览器；在终端按 Control+C 可停止服务。

set -u

cd "$(dirname "$0")" || exit 1

pause_and_exit() {
    echo
    read -n 1 -s -r -p "按任意键关闭窗口…" < /dev/tty 2>/dev/null || true
    echo
    exit "${1:-1}"
}

# Finder 启动时可能找不到 Homebrew 安装的 node，补上常见路径。
if ! command -v node >/dev/null 2>&1; then
    for dir in /opt/homebrew/bin /usr/local/bin "$HOME/.volta/bin"; do
        if [ -x "$dir/node" ]; then
            PATH="$dir:$PATH"
            export PATH
            break
        fi
    done
fi

if ! command -v node >/dev/null 2>&1; then
    echo "未找到 Node.js。请先安装 Node.js 20 或更高版本：https://nodejs.org/"
    pause_and_exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null)"
if ! [[ "$NODE_MAJOR" =~ ^[0-9]+$ ]] || [ "$NODE_MAJOR" -lt 20 ]; then
    echo "需要 Node.js 20 或更高版本，当前为 $(node -v 2>/dev/null)。"
    pause_and_exit 1
fi

if [ ! -f server.mjs ]; then
    echo "没有找到 server.mjs。请把 Start.command 放在 FTC-Pilot 项目根目录后再运行。"
    pause_and_exit 1
fi

# 与 Start.cmd 保持一致：只监听本机、端口 3002、不使用主站统一登录密钥。
export SITE_AUTH_SECRET=""
export FTC_HOST="${FTC_HOST:-127.0.0.1}"
export FTC_PORT="${FTC_PORT:-3002}"

OPEN_HOST="$FTC_HOST"
if [ "$FTC_HOST" = "0.0.0.0" ] || [ "$FTC_HOST" = "::" ]; then
    OPEN_HOST="127.0.0.1"
fi
URL="http://${OPEN_HOST}:${FTC_PORT}/"

# 已经启动过时，不重复占用端口，直接打开页面。
if curl -fsS --max-time 1 "http://${OPEN_HOST}:${FTC_PORT}/health" >/dev/null 2>&1; then
    echo "FTC Pilot 已经在运行：$URL"
    open "$URL"
    exit 0
fi

LOG_FILE="$(mktemp -t ftc-pilot)"
cleanup() {
    if kill -0 "$SERVER_PID" 2>/dev/null; then
        kill "$SERVER_PID" 2>/dev/null || true
    fi
    rm -f "$LOG_FILE"
}

node server.mjs > "$LOG_FILE" 2>&1 &
SERVER_PID=$!
trap cleanup EXIT INT TERM

READY=0
for _ in $(seq 1 150); do
    if ! kill -0 "$SERVER_PID" 2>/dev/null; then
        break
    fi
    if curl -fsS --max-time 0.5 "http://${OPEN_HOST}:${FTC_PORT}/health" >/dev/null 2>&1; then
        READY=1
        break
    fi
    sleep 0.1
done

if [ "$READY" -ne 1 ]; then
    echo "FTC Pilot 启动失败："
    cat "$LOG_FILE"
    pause_and_exit 1
fi

echo
echo "FTC Pilot 已启动：$URL"
echo "游戏期间请保持这个窗口打开；按 Control+C 可停止服务。"
echo
open "$URL"

wait "$SERVER_PID"
STATUS=$?

if [ "$STATUS" -ne 0 ] && [ "$STATUS" -ne 130 ] && [ "$STATUS" -ne 143 ]; then
    echo "FTC Pilot 服务异常退出（代码 $STATUS）："
    tail -n 20 "$LOG_FILE"
    pause_and_exit "$STATUS"
fi

exit 0
