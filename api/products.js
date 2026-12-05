const CATEGORIES = [
  { id: "nitro", name: "Discord Nitro", channel: "1558577730314838108", icon: "✦", color: "#5865F2" },
  { id: "effects", name: "Discord Effects", channel: "1558577731313205268", icon: "✧", color: "#a855f7" },
  { id: "boost", name: "Server Boosts", channel: "1558577737348677713", icon: "⚡", color: "#ec4899" },
  { id: "accounts", name: "Accounts", channel: "1558577747909935184", icon: "◉", color: "#0ea5e9" },
  { id: "robux", name: "Robux", channel: "1572597606411014254", icon: "R$", color: "#16a34a" },
  { id: "visa", name: "Visa", channel: "1558577744915464263", icon: "▤", color: "#1d4ed8" },
  { id: "credit", name: "Credit", channel: "1562807089422925954", icon: "◇", color: "#d97706" }
];

const MONEY = /(?:(?:[$€£¥₹]|USD|EUR|GBP|EGP|SAR|AED)\\s*\\d+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)?\\s*(?:[$€£¥₹]|USD|US\\s*Dollars?|EUR|GBP|EGP|L\\.?E\\.?|LE|جنيه(?:\\s*مصري)?|ج\\.?م\\.?|دولار(?:\\s*أمريكي)?|ريال(?:\\s*سعودي)?|SAR|AED|درهم(?:\\s*إماراتي)?|د\\.?إ\\.?))/i;

function clean(value) {
  return String(value || "").replace(/<@!?\\d+>/g, "").replace(/\\s+/g, " ").trim();
}
function escapeXml(value) {
  return String(value || "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&apos;" }[c]));
}
function fallbackArtwork(category, title) {
  const label = escapeXml(title.slice(0, 30));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="520" viewBox="0 0 900 520"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${category.color}"/><stop offset="1" stop-color="#171923"/></linearGradient><radialGradient id="r"><stop stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="900" height="520" rx="34" fill="url(#g)"/><circle cx="720" cy="90" r="250" fill="url(#r)"/><circle cx="130" cy="470" r="260" fill="url(#r)"/><path d="M0 390 Q240 250 460 390 T900 330 V520 H0Z" fill="#fff" opacity=".08"/><text x="450" y="245" text-anchor="middle" font-family="Arial,sans-serif" font-size="112" font-weight="900" fill="#fff">${escapeXml(category.icon)}</text><text x="450" y="345" text-anchor="middle" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#fff">${label}</text><text x="450" y="405" text-anchor="middle" font-family="Arial,sans-serif" font-size="19" letter-spacing="5" fill="#fff" opacity=".8">MT SERVICE STORE</text></svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}
function parseMessage(message, category) {
  const embed = message.embeds?.[0] || {};
  const fields = (embed.fields || []).map(f => [clean(f.name), clean(f.value)].filter(Boolean).join(": "));
  const description = clean(embed.description);
  const content = clean(message.content);
  const title = clean(embed.title) || content.split(/\\n|\\r/)[0]?.slice(0, 90) || category.name;
  const detail = [description, ...fields, clean(content.split(/\\n|\\r/).slice(1).join(" "))].filter(Boolean).join(" · ");
  const combined = [title, description, ...fields, content].join(" ");
  const priceMatch = combined.match(MONEY);
  if (!priceMatch) return null;
  const image = embed.image?.url || embed.thumbnail?.url || message.attachments?.find(a => a.content_type?.startsWith("image/"))?.url || null;
  return {
    id: message.id, category: category.id, categoryName: category.name, icon: category.icon,
    name: title || category.name, description: detail.slice(0, 420),
    price: clean(priceMatch[0]), image: image || fallbackArtwork(category, title || category.name),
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
      const response = await fetch(`https://discord.com/api/v10/channels/${category.channel}/messages?limit=100`, {
        headers: { Authorization: `Bot ${token}` }
      });
      if (!response.ok) throw new Error(`Discord channel ${category.channel} returned ${response.status}`);
      const messages = await response.json();
      return messages
        .filter(m => !m.author?.bot || m.embeds?.length || m.attachments?.length)
        .map(m => parseMessage({ ...m, guild_id: guildId }, category))
        .filter(Boolean);
    }));
    const products = results.flat().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    return res.status(200).json({ categories: CATEGORIES.map(({id,name,icon}) => ({id,name,icon})), products, fetchedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Products feed error:", error.message);
    return res.status(502).json({ error: "Could not read product channels. Check bot channel permissions." });
  }
};