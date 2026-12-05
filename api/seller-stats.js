const SELLER_ROLE_ID = process.env.SELLER_ROLE_ID || "1558577666515533844";

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const sellerId = String(req.query.id || "");
  if (!/^\d{17,20}$/.test(sellerId)) return res.status(400).json({ error: "Invalid seller id" });

  const token = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !guildId || !supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: "Activity tracking is not configured" });
  }

  try {
    const memberResponse = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${sellerId}`, {
      headers: { Authorization: `Bot ${token}` }
    });
    if (!memberResponse.ok) return res.status(404).json({ error: "Seller not found" });
    const member = await memberResponse.json();
    if (!member.roles?.includes(SELLER_ROLE_ID)) return res.status(403).json({ error: "User is not a seller" });

    const response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/get_seller_activity_stats`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ p_seller_id: sellerId })
    });
    if (!response.ok) return res.status(502).json({ error: "Could not load seller statistics" });
    const stats = await response.json();
    return res.status(200).json({ tracking: true, ...stats });
  } catch (error) {
    console.error("Seller stats API error:", error);
    return res.status(500).json({ error: "Unexpected activity API error" });
  }
};
