#!/bin/bash
# ダブルクリックで: AivisSpeech を起動 → 準備できるまで待つ → 口の形ラボを開く
cd "$(dirname "$0")"
if ! curl -s -o /dev/null --max-time 2 http://127.0.0.1:10101/version; then
  echo "AivisSpeech を起動しています…"
  open -a "AivisSpeech" 2>/dev/null || echo "AivisSpeech のアプリが見つかりませんでした。手で起動してください。"
  for i in $(seq 1 90); do
    if curl -s -o /dev/null --max-time 2 http://127.0.0.1:10101/version; then break; fi
    sleep 1
  done
fi
if curl -s -o /dev/null --max-time 2 http://127.0.0.1:10101/version; then
  echo "AivisSpeech OK"
else
  echo "AivisSpeech の準備ができていません（画面は開きますが声は出ません）"
fi
python3 serve.py
