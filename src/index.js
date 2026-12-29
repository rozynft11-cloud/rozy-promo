const PROMO_TEXT = `꧁༺ 🎀 ROZY ༻꧂

🎁 ПОДАРКИ ЗА АКТИВНОСТЬ!

💎 Розыгрыши и приятные сюрпризы.

🌹 Будь активным — получай подарки!

📩 Мой ЛС: @rozy_nft`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response("Rozy Promo is running", { status: 200 });
    }

    if (request.method === "POST" && url.pathname === "/telegram") {
      if (env.WEBHOOK_SECRET) {
        const supplied = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
        if (supplied !== env.WEBHOOK_SECRET) {
          return new Response("Forbidden", { status: 403 });
        }
      }

      let update;
      try {
        update = await request.json();
      } catch {
        return new Response("Bad Request", { status: 400 });
      }

      const message = update.message;
      if (message?.is_automatic_forward && message.chat?.id && message.message_id) {
        const api = `https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`;
        const result = await fetch(api, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            chat_id: message.chat.id,
            text: PROMO_TEXT,
            reply_parameters: { message_id: message.message_id, allow_sending_without_reply: true },
            disable_web_page_preview: true
          })
        });

        if (!result.ok) {
          console.error("Telegram sendMessage failed:", result.status, await result.text());
        }
      }

      return new Response("OK", { status: 200 });
    }

    if (request.method === "GET" && url.pathname === "/setup") {
      return new Response(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rozy Promo setup</title></head><body style="font:16px system-ui;max-width:520px;margin:40px auto;padding:16px"><h2>Rozy Promo — подключение Telegram</h2><p>Введи SETUP_KEY, который сохранил в секретах Cloudflare.</p><form id="f"><input id="k" type="password" placeholder="SETUP_KEY" required style="width:100%;padding:12px;box-sizing:border-box"><button style="margin-top:12px;padding:12px 18px">Подключить бота</button></form><pre id="out" style="white-space:pre-wrap"></pre><script>document.getElementById('f').addEventListener('submit',async e=>{e.preventDefault();const out=document.getElementById('out');out.textContent='Подключаю...';try{const r=await fetch('/setup',{method:'POST',headers:{'X-Setup-Key':document.getElementById('k').value}});out.textContent=await r.text()}catch(err){out.textContent='Ошибка запроса: '+err}});</script></body></html>`, {headers:{"content-type":"text/html; charset=utf-8"}});
    }

    if (request.method === "POST" && url.pathname === "/setup") {
      if (!env.SETUP_KEY || request.headers.get("X-Setup-Key") !== env.SETUP_KEY) {
        return new Response("Forbidden", { status: 403 });
      }
      if (!env.BOT_TOKEN || !env.WEBHOOK_SECRET) {
        return new Response("Missing BOT_TOKEN or WEBHOOK_SECRET", { status: 500 });
      }

      const webhookUrl = `${url.origin}/telegram`;
      const api = `https://api.telegram.org/bot${env.BOT_TOKEN}/setWebhook`;
      const result = await fetch(api, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          url: webhookUrl,
          secret_token: env.WEBHOOK_SECRET,
          allowed_updates: ["message"]
        })
      });
      return new Response(await result.text(), {
        status: result.status,
        headers: { "content-type": "application/json" }
      });
    }

    return new Response("Not Found", { status: 404 });
  }
};