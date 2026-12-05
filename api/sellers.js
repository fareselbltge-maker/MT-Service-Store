const CHANNEL_ID = "1558577766025400450";
const SELLER_ROLE_ID = "1558577666515533844";
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return res.status(503).json({ error: "Discord bot is not configured" });
  const headers = { Authorization: `Bot ${token}` };
  try {
    const channelResponse = await fetch(`https://discord.com/api/v10/channels/${CHANNEL_ID}`, { headers });
    if (!channelResponse.ok) return res.status(502).json({ error: "Could not identify the Discord server" });
    const channel = await channelResponse.json();
    const guildId = channel.guild_id;
    if (!guildId) return res.status(502).json({ error: "The configured channel is not part of a server" });
    const members = [];
    let after = "0";
    for (let page = 0; page < 10; page++) {
      const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members?limit=1000&after=${after}`, { headers });
      if (!response.ok) return res.status(502).json({ error: "Could not read server members. Check the Server Members intent." });
      const batch = await response.json();
      members.push(...batch);
      if (batch.length < 1000) break;
      after = batch[batch.length - 1].user.id;
    }
    const sellers = members
      .filter(member => member.roles?.includes(SELLER_ROLE_ID))
      .map(member => {
        const user = member.user;
        const defaultAvatar = Number((BigInt(user.id) >> 22n) % 6n);
        return {
          id: user.id,
          verified: true,
          username: member.nick || user.global_name || user.username,
          discordUsername: user.username,
          avatar: user.avatar
            ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.webp?size=256`
            : `https://cdn.discordapp.com/embed/avatars/${defaultAvatar}.png`
        };
      });
    return res.status(200).json(sellers);
  } catch (error) {
    return res.status(500).json({ error: "Unexpected Discord API error" });
  }
};
