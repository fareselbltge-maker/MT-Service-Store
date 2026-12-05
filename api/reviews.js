const CHANNEL_ID = "1558577766025400450";
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120");
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return res.status(503).json({ error: "Discord bot is not configured" });
  try {
    const response = await fetch(`https://discord.com/api/v10/channels/${CHANNEL_ID}/messages?limit=50`, {
      headers: { Authorization: `Bot ${token}` }
    });
    if (!response.ok) return res.status(502).json({ error: "Could not read the reviews channel" });
    const messages = await response.json();
    const reviews = messages.filter(m => !m.author?.bot && m.content?.trim()).map(m => ({
      username: m.member?.nick || m.author.global_name || m.author.username,
      avatar: m.author.avatar
        ? `https://cdn.discordapp.com/avatars/${m.author.id}/${m.author.avatar}.png?size=96`
        : `https://cdn.discordapp.com/embed/avatars/${Number(m.author.discriminator || 0) % 5}.png`,
      message: m.content.slice(0, 700),
      date: new Date(m.timestamp).toLocaleDateString("ar-EG")
    }));
    return res.status(200).json(reviews);
  } catch (error) {
    return res.status(500).json({ error: "Unexpected Discord API error" });
  }
};