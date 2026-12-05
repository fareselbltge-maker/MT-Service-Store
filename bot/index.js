require("dotenv").config();
const { Client, GatewayIntentBits, ChannelType } = require("discord.js");

const required = ["DISCORD_BOT_TOKEN", "DISCORD_GUILD_ID", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SELLER_ROLE_ID"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const supabaseUrl = process.env.SUPABASE_URL.replace(/\/$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const sellerRoleId = process.env.SELLER_ROLE_ID;
const guildId = process.env.DISCORD_GUILD_ID;
const ticketCategoryIds = new Set((process.env.TICKET_CATEGORY_IDS || "").split(",").map(x => x.trim()).filter(Boolean));
const ticketPrefixes = (process.env.TICKET_CHANNEL_PREFIXES || "ticket-,support-").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);

async function db(path, options = {}) {
  const response = await fetch(supabaseUrl + "/rest/v1/" + path, {
    ...options,
    headers: {
      apikey: serviceKey,
      Authorization: "Bearer " + serviceKey,
      "Content-Type": "application/json",
      Prefer: options.prefer || "return=minimal",
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase ${response.status}: ${detail.slice(0, 400)}`);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function isTicketChannel(channel) {
  if (!channel || !channel.guild) return false;
  if (channel.parentId && ticketCategoryIds.has(channel.parentId)) return true;
  const name = (channel.name || "").toLowerCase();
  return ticketPrefixes.some(prefix => name.startsWith(prefix));
}

async function openTicket(channel) {
  if (!channel.guild || !isTicketChannel(channel)) return;
  try {
    await db("ticket_sessions?on_conflict=channel_id", {
      method: "POST",
      body: JSON.stringify({
        channel_id: channel.id,
        guild_id: channel.guild.id,
        channel_name: channel.name || "ticket",
        opened_at: new Date().toISOString(),
        status: "open"
      }),
      prefer: "resolution=ignore-duplicates,return=minimal"
    });
  } catch (error) {
    console.error("Could not register ticket channel:", error.message);
  }
}

async function closeTicket(channel) {
  try {
    await db("rpc/close_ticket_session", {
      method: "POST",
      body: JSON.stringify({ p_channel_id: channel.id, p_guild_id: channel.guild?.id || guildId })
    });
    console.log("Ticket closure recorded:", channel.id);
  } catch (error) {
    console.error("Could not record ticket closure:", error.message);
  }
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildMembers, GatewayIntentBits.MessageContent],
});

client.once("ready", async () => {
  console.log(`MT Service tracker online as ${client.user.tag}`);
  for (const guild of client.guilds.cache.values()) {
    if (guildId && guild.id !== guildId) continue;
    try {
      const channels = await guild.channels.fetch();
      for (const channel of channels.values()) {
        if (isTicketChannel(channel)) await openTicket(channel);
      }
    } catch (error) {
      console.error("Ticket channel scan failed:", error.message);
    }
  }
});

client.on("messageCreate", async message => {
  if (!message.guild || message.author.bot || message.webhookId) return;
  if (guildId && message.guild.id !== guildId) return;
  const member = message.member || await message.guild.members.fetch(message.author.id).catch(() => null);
  if (!member || !member.roles.cache.has(sellerRoleId)) return;
  const ticket = isTicketChannel(message.channel);
  const event = {
    message_id: message.id,
    guild_id: message.guild.id,
    seller_id: message.author.id,
    channel_id: message.channel.id,
    event_type: "message",
    is_ticket: ticket,
    created_at: message.createdAt.toISOString()
  };
  try {
    await db("activity_events?on_conflict=message_id", {
      method: "POST",
      body: JSON.stringify(event),
      prefer: "resolution=ignore-duplicates,return=minimal"
    });
    if (ticket) await openTicket(message.channel);
  } catch (error) {
    console.error("Could not save activity event:", error.message);
  }
});

client.on("channelCreate", channel => { void openTicket(channel); });
client.on("channelDelete", channel => {
  if (isTicketChannel(channel)) void closeTicket(channel);
});
client.on("channelUpdate", (_oldChannel, newChannel) => {
  if (isTicketChannel(newChannel)) void openTicket(newChannel);
});

client.on("error", error => console.error("Discord client error:", error));
process.on("unhandledRejection", error => console.error("Unhandled rejection:", error));
client.login(process.env.DISCORD_BOT_TOKEN);
