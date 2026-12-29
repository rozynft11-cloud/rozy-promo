import json
import os
import urllib.error
import urllib.request
from pathlib import Path

TOKEN = os.environ["BOT_TOKEN"]
API = f"https://api.telegram.org/bot{TOKEN}"
OFFSET_FILE = Path("data/update_offset.txt")
PROMO_TEXT = """꧁༺ 🎀 ROZY ༻꧂

🎁 ПОДАРКИ ЗА АКТИВНОСТЬ!

💎 Розыгрыши и приятные сюрпризы.

🌹 Будь активным — получай подарки!

📩 Мой ЛС: @rozy_nft"""


def telegram(method, payload=None):
    data = json.dumps(payload or {}).encode()
    request = urllib.request.Request(
        f"{API}/{method}",
        data=data,
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            result = json.loads(response.read().decode())
    except urllib.error.HTTPError as error:
        body = error.read().decode(errors="replace")
        raise RuntimeError(f"Telegram {method} failed: HTTP {error.code}: {body}")
    if not result.get("ok"):
        raise RuntimeError(f"Telegram {method} failed: {result}")
    return result["result"]


def main():
    OFFSET_FILE.parent.mkdir(parents=True, exist_ok=True)
    try:
        offset = int(OFFSET_FILE.read_text().strip())
    except (FileNotFoundError, ValueError):
        offset = 0

    # Remove the old webhook so Telegram allows long polling.
    telegram("deleteWebhook", {"drop_pending_updates": False})
    updates = telegram("getUpdates", {
        "offset": offset,
        "limit": 100,
        "timeout": 0,
        "allowed_updates": ["message"],
    })

    next_offset = offset
    for update in updates:
        next_offset = max(next_offset, update["update_id"] + 1)
        message = update.get("message") or {}
        if not message.get("is_automatic_forward"):
            continue
        chat_id = (message.get("chat") or {}).get("id")
        message_id = message.get("message_id")
        if not chat_id or not message_id:
            continue
        telegram("sendMessage", {
            "chat_id": chat_id,
            "text": PROMO_TEXT,
            "reply_parameters": {
                "message_id": message_id,
                "allow_sending_without_reply": True,
            },
            "disable_web_page_preview": True,
        })
        print(f"Posted promo reply to forwarded channel post {message_id}")

    if updates:
        OFFSET_FILE.write_text(str(next_offset) + "\n")
    print(f"Checked Telegram updates: {len(updates)}")


if __name__ == "__main__":
    main()
