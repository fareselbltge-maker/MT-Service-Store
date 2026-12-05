const CATEGORIES = [
  { id: "nitro", name: "Discord Nitro", channel: "1558577730314838108", icon: "✦" },
  { id: "effects", name: "Discord Effects", channel: "1558577731313205268", icon: "✧" },
  { id: "boost", name: "Server Boosts", channel: "1558577737348677713", icon: "⚡" },
  { id: "accounts", name: "Accounts", channel: "1558577747909935184", icon: "◉" },
  { id: "robux", name: "Robux", channel: "1572597606411014254", icon: "R$" },
  { id: "visa", name: "Visa", channel: "1558577744915464263", icon: "▤" },
  { id: "credit", name: "Credit", channel: "1562807089422925954", icon: "◇" }
];

function clean(value) {
  return String(value || "").replace(/<@!?\d+>/g, "").replace(/\s+/g, " ").trim();
}
function parseMessage(message, category) {
  const embed = message.embeds?.[0] || {};
  const fields = (embed.fields || []).map(f => [clean(f.name), clean(f.value)].filter(Boolean).join(": "));
  const description = clean(embed.description);
  const content = clean(message.content);
  const title = clean(embed.title) || content.split(/\n|\r/)[0]?.slice(0, 90) || category.name;
  const detail = [description, ...fields, clean(content.split(/\n|\r/).slice(1).join(" "))].filter(Boolean).join(" · ");
  const combined = [title, description, ...fields, content].join(" ");
  const priceMatch = combined.match(/(?:السعر|price|starting at|ابتداءً من)?\s*[:：-]?\s*((?:\$|€|£|ج\.م\.?\s*)?\d+(?:[.,]\d+)?\s*(?:جنيه|ج\.م|EGP|USD|دولار|\$|LE)?)/i);
  const image = embed.image?.url || embed.thumbnail?.url || message.attachments?.[0]?.url || null;
  return {
    id: message.id, category: category.id, categoryName: category.name, icon: category.icon,
    name: title || category.name, description: detail.slice(0, 420),
    price: priceMatch ? clean(priceMatch[1]) : null, image,
    discordUrl: `https://discord.com/channels/${message.guild_id || process.env.DISCORD_GUILD_ID}/${category.channel}/${message.id}`,
    updatedAt: message.edited_timestamp || message.timestamp
  };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120");
  const token = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID || "807954856743665685";
  if (!token) return res.status(503).json({ error: "Discord bot is not configured" });
  try {
    const results = await Promise.all(CATEGORIES.map(async category => {
      const response = await fetch(`https://discord.com/api/v10/channels/${category.channel}/messages?limit=50`, {
        headers: { Authorization: `Bot ${token}` }
      });
      if (!response.ok) throw new Error(`Discord channel ${category.channel} returned ${response.status}`);
      const messages = await response.json();
      return messages.filter(m => !m.author?.bot || m.embeds?.length || m.attachments?.length)
        .map(m => parseMessage({ ...m, guild_id: guildId }, category));
    }));
    const products = results.flat().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    return res.status(200).json({ categories: CATEGORIES.map(({id,name,icon}) => ({id,name,icon})), products, fetchedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Products feed error:", error.message);
    return res.status(502).json({ error: "Could not read product channels. Check bot channel permissions." });
  }
};