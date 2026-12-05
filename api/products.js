const CATEGORIES = [
  { id: "nitro", name: "Discord Nitro", channel: "1558577730314838108", icon: "✦", color: "#5865F2" },
  { id: "effects", name: "Discord Effects", channel: "1558577731313205268", icon: "✧", color: "#a855f7" },
  { id: "boost", name: "Server Boosts", channel: "1558577737348677713", icon: "⚡", color: "#ec4899" },
  { id: "accounts", name: "Accounts", channel: "1558577747909935184", icon: "◉", color: "#0ea5e9" },
  { id: "robux", name: "Robux", channel: "1572597606411014254", icon: "R$", color: "#16a34a" },
  { id: "visa", name: "Visa", channel: "1558577744915464263", icon: "▤", color: "#1d4ed8" },
  { id: "credit", name: "Credit", channel: "1562807089422925954", icon: "◇", color: "#d97706" },
  { id: "post-prices", name: "Post Prices", channel: "1558577757842047036", icon: "📣", color: "#c026d3" }
];

const MONEY = /(?:(?:[$€£¥₹]|USD|EUR|GBP|EGP|SAR|AED)\s*\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s*(?:<a?:[A-Za-z0-9_]+:\d+>|[$€£¥₹]|USD|US\s*Dollars?|EUR|GBP|EGP|L\.?E\.?|LE|جنيه(?:\s*مصري)?|ج\.?م\.?|دولار(?:\s*أمريكي)?|ريال(?:\s*سعودي)?|SAR|AED|درهم(?:\s*إماراتي)?|د\.?إ\.?))/i;

function clean(value) {
  return String(value || "").replace(/<@!?\d+>/g, "").replace(/\s+/g, " ").trim();
}
// Real photographic fallbacks for Discord posts that do not include their own image.
const CATEGORY_PHOTOS = {
  // Category-specific artwork: official/product imagery rather than unrelated stock photos.
  nitro: "https://cdn.prod.website-files.com/6257adef93867e50d84d30e2/688bbfec88fb6c55f8e87c0f_imgonline-com-ua-Resize-JSJAo2mDwZhTEs.webp",
  effects: "https://cdn.prod.website-files.com/6257adef93867e50d84d30e2/688bbfec88fb6c55f8e87c0f_imgonline-com-ua-Resize-JSJAo2mDwZhTEs.webp",
  boost: "https://support.discord.com/hc/article_attachments/360049474152",
  accounts: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=85",
  robux: "https://tr.rbxcdn.com/180DAY-70b6a4a95f337d0c4cf5379cd51774e8/420/420/Image/Png/noFilter",
  visa: "https://static-ecapac.acer.com/media/wysiwyg/HK/payment_icons/Visa.jpg",
  credit: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=1200&q=85",
  "post-prices": "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=85"
};
function fallbackPhoto(category) {
  return CATEGORY_PHOTOS[category.id] || CATEGORY_PHOTOS.accounts;
}
// Discord Components V2 uses nested component objects rather than embeds.
// Walk every nested component so Text Display, Sections, Containers and Media Gallery work.
function readComponents(components = []) {
  const texts = [];
  const images = [];
  const visit = component => {
    if (!component || typeof component !== "object") return;
    if (typeof component.content === "string") texts.push(clean(component.content));
    if (typeof component.label === "string") texts.push(clean(component.label));
    if (typeof component.description === "string") texts.push(clean(component.description));

    // Thumbnail (type 11) and Media Gallery (type 12) media objects.
    const mediaUrl = component.media?.url || component.media?.proxy_url;
    if (mediaUrl) images.push(mediaUrl);
    for (const item of component.items || []) {
      const itemUrl = item?.media?.url || item?.media?.proxy_url || item?.url;
      if (itemUrl) images.push(itemUrl);
      if (item?.description) texts.push(clean(item.description));
    }
    if (component.url && component.type === 12) images.push(component.url);

    if (component.accessory) visit(component.accessory);
    if (Array.isArray(component.components)) component.components.forEach(visit);
  };
  components.forEach(visit);
  return { texts: texts.filter(Boolean), images: images.filter(Boolean) };
}

function parseMessage(message, category) {
  const embed = message.embeds?.[0] || {};
  const componentData = readComponents(message.components || []);
  const fields = (embed.fields || []).map(f => [clean(f.name), clean(f.value)].filter(Boolean).join(": "));
  const description = clean(embed.description);
  const content = clean(message.content);
  const componentText = componentData.texts.join(" · ");
  const allText = [content, clean(embed.title), description, ...fields, componentText].filter(Boolean).join("\n");
  const lines = allText.split(/\n|·/).map(clean).filter(Boolean);
  const title = clean(embed.title) || lines[0]?.slice(0, 90) || category.name;
  const detail = [description, ...fields, ...lines.filter(line => line !== title)].filter(Boolean).join(" · ");
  const priceMatches = [...allText.matchAll(new RegExp(MONEY.source, "gi"))].map(match => clean(match[0]));
  const uniquePrices = [...new Set(priceMatches)];
  if (!uniquePrices.length) return null;
  const attachmentImage = message.attachments?.find(a => a.content_type?.startsWith("image/"))?.url;
  const image = embed.image?.url || embed.thumbnail?.url || componentData.images[0] || attachmentImage || null;
  return {
    id: message.id, category: category.id, categoryName: category.name, icon: category.icon,
    name: title || category.name, description: detail.slice(0, 420),
    price: uniquePrices.join(" · "), image: image || fallbackPhoto(category),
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
        .filter(m => !m.author?.bot || m.embeds?.length || m.attachments?.length || m.components?.length)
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