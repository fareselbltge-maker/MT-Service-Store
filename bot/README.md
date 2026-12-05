# MT Service Discord Activity Tracker

The bot records seller message counts and ticket activity in Supabase. It stores message IDs and metadata only; it does not read or store message text, so Message Content Intent is not needed.

## Setup

1. Create a Supabase project.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. Create a Discord application and bot, invite it to the MT Service server, and enable these privileged gateway intents in the Developer Portal:
   - Server Members Intent
4. Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.
5. The MT Service defaults are `DISCORD_GUILD_ID=807954856743665685`, `SELLER_ROLE_ID=1558577666515533844`, and `TICKET_CATEGORY_IDS=1558577686451060756`. Adjust them in `.env` only if your Discord setup changes.
6. Install and run with Node.js 20 or newer: `npm install`, then `npm start`.

## Hosting

Run this as a persistent Node.js worker on a host that supports always-on processes. Do not run the Gateway bot as a Vercel serverless function.

## Website environment variables

Set these on the Vercel project (Production and Preview as needed):
- `DISCORD_BOT_TOKEN`
- `DISCORD_GUILD_ID`
- `SELLER_ROLE_ID`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

The Supabase service-role key must remain server-side only. Never put it in browser JavaScript or commit it to GitHub.

## How counting works

- Only non-bot, non-webhook messages by members with the seller role are recorded.
- Messages in configured ticket channels count as ticket messages; other guild messages count as server messages.
- A ticket is counted as completed when a recognized ticket channel is deleted. The bot attributes that completion to the seller with the most recorded messages in that ticket. If your ticket bot archives channels instead of deleting them, add its close-event integration before relying on completed-ticket counts.
- Tracking starts after the bot is online. It does not backfill older messages.
