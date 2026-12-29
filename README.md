# Rozy Promo

Telegram bot that automatically posts a fixed promotional comment under each new channel post in its linked discussion group.

## Cloudflare Worker setup

1. Deploy this repository as a Cloudflare Worker. Build/deploy command: `npx wrangler deploy`.
2. In Worker Settings → Variables and Secrets, add these **secrets**:
   - `BOT_TOKEN`: token from @BotFather.
   - `WEBHOOK_SECRET`: a random 32–64 character value using letters, numbers, underscores, or hyphens.
   - `SETUP_KEY`: another long random value.
3. After deployment, send a POST request to `https://YOUR-WORKER.workers.dev/setup` with request header `X-Setup-Key: YOUR_SETUP_KEY`. This registers the Telegram webhook. Do not put the bot token in the URL or repository.
4. The bot must be an administrator in the channel and the linked discussion group. In the group it needs permission to send messages.

## Health check

Open the Worker URL. It should show: `Rozy Promo is running`.

The Worker replies to Telegram's automatic-forward message in the linked discussion group, so the promotional text appears as a comment under the channel post.
