const CHANNEL_ID = "1558577707611332618";

function clean(value) {
  return String(value || "").replace(/<@!?\\d+>/g, "").replace(/\\s+/g, " ").trim();
}

function readComponents(components = []) {
  const texts = [], images = [];
  const visit = component => {
    if (!component || typeof component !== "object") return;
    for (const key of ["content", "label", "description"]) {
      if (typeof component[key] === "string" && component[key].trim()) texts.push(clean(component[key]));
    }
    const mediaUrl = component.media?.url || component.media?.proxy_url;
    if (mediaUrl) images.push(mediaUrl);
    for (const item of component.items || []) {
      const url = item?.media?.url || item?.media?.proxy_url || item?.url;
      if (url) images.push(url);
      if (item?.description) texts.push(clean(item.description));
    }
    if (component.accessory) visit(component.accessory);
    if (Array.isArray(component.components)) component.components.forEach(visit);
  };
  components.forEach(visit);
  return { texts: [...new Set(texts)], images: [...new Set(images)] };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "s-maxage=45, stale-while-revalidate=90");
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return res.status(503).json({ error: "Discord bot is not configured" });
  try {
    const response = await fetch(`https://discord.com/api/v10/channels/${CHANNEL_ID}/messages?limit=100`, {
      headers: { Authorization: `Bot ${token}` }
    });
    if (!response.ok) {
      console.error("Discord deliveries channel returned", response.status);
      return res.status(502).json({ error: "Could not read the deliveries channel. Check bot permissions." });
    }
    const messages = await response.json();
    const deliveries = messages.map(message => {
      const componentData = readComponents(message.components || []);
      const embeds = (message.embeds || []).map(embed => ({
        title: clean(embed.title),
        description: clean(embed.description),
        url: embed.url || null,
        image: embed.image?.url || embed.thumbnail?.url || null,
        fields: (embed.fields || []).map(field => ({
          name: clean(field.name), value: clean(field.value)
        }))
      }));
      const attachments = (message.attachments || []).map(file => ({
        url: file.url,
        name: file.filename || "Attachment",
        contentType: file.content_type || "",
        size: file.size || 0
      }));
      const content = clean(message.content);
      const componentText = componentData.texts.join("\\n");
      const text = [content, ...embeds.flatMap(embed => [embed.title, embed.description, ...embed.fields.map(field => [field.name, field.value].filter(Boolean).join(": "))]), componentText]
        .filter(Boolean).join("\\n");
      const images = [
        ...embeds.flatMap(embed => [embed.image]),
        ...componentData.images,
        ...attachments.filter(file => file.contentType.startsWith("image/")).map(file => file.url)
      ].filter(Boolean);
      return {
        id: message.id,
        content: text,
        embeds,
        attachments,
        images: [...new Set(images)],
        author: {
          name: message.member?.nick || message.author?.global_name || message.author?.username || "Discord User",
          avatar: message.author?.avatar
            ? `https://cdn.discordapp.com/avatars/${message.author.id}/${message.author.avatar}.webp?size=96`
            : null,
          bot: Boolean(message.author?.bot)
        },
        timestamp: message.timestamp,
        edited: Boolean(message.edited_timestamp),
        url: `https://discord.com/channels/${message.guild_id || process.env.DISCORD_GUILD_ID || "807954856743665685"}/${CHANNEL_ID}/${message.id}`
      };
    }).filter(item => item.content || item.images.length || item.attachments.length)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return res.status(200).json({ deliveries, fetchedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Deliveries feed error:", error.message);
    return res.status(500).json({ error: "Unexpected Discord API error" });
  }
};
