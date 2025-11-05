const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  Partials,
} = require("discord.js");
const config = require("./config.json");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildPresences,
  ],
  partials: [Partials.Channel],
});

client.once("ready", () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
  client.user.setActivity("Server Status ⚙️", { type: 2 });
});

client.on("messageCreate", async (message) => {
  if (message.author.bot || !message.guild) return;

  const prefix = config.prefix;
  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  if (command === "status") {
    const guild = message.guild;

    // -------------------- الأعضاء --------------------
    const totalMembers = guild.memberCount;
    const online = guild.members.cache.filter((m) => m.presence?.status === "online").size;
    const idle = guild.members.cache.filter((m) => m.presence?.status === "idle").size;
    const dnd = guild.members.cache.filter((m) => m.presence?.status === "dnd").size;
    const offline = totalMembers - (online + idle + dnd);

    // -------------------- القنوات --------------------
    const textChannels = guild.channels.cache.filter(ch => ch.type === 0);
    const voiceChannels = guild.channels.cache.filter(ch => ch.type === 2);
    const categories = guild.channels.cache.filter(ch => ch.type === 4);

    // -------------------- الرتب --------------------
    const roles = guild.roles.cache
      .sort((a, b) => b.position - a.position)
      .map(r => r.name)
      .join(", ");

    // -------------------- الشات --------------------
    const messagesCount = {};
    for (const ch of textChannels.values()) {
      try {
        const msgs = await ch.messages.fetch({ limit: 100 });
        msgs.forEach(msg => {
          if (!messagesCount[msg.author.id]) messagesCount[msg.author.id] = 0;
          messagesCount[msg.author.id]++;
        });
      } catch {}
    }
    const totalMessages = Object.values(messagesCount).reduce((a, b) => a + b, 0);
    const top10Chat = Object.entries(messagesCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([id, count], i) => `**${i + 1}.** <@${id}> — 📝 ${count} رسالة`)
      .join("\n") || "لا توجد بيانات كافية 📭";

    // -------------------- الصوت --------------------
    const voiceMembers = guild.members.cache.filter(m => m.voice.channel);
    const top10Voice = [...voiceMembers.values()]
      .slice(0, 10)
      .map((m, i) => `**${i + 1}.** ${m.user.tag}`)
      .join("\n") || "لا يوجد أعضاء متصلين 🔇";

    // -------------------- بناء الإيمبد --------------------
    const embed = new EmbedBuilder()
      .setTitle(`📊 حالة السيرفر: ${guild.name}`)
      .setThumbnail(guild.iconURL({ dynamic: true }))
      .setColor("#00FFFF")
      .setDescription(`
**👥 الأعضاء**
> 🔹 الإجمالي: ${totalMembers}
> 🟢 أونلاين: ${online}
> 🌙 خامل: ${idle}
> ⛔ مشغول: ${dnd}
> ⚫ أوفلاين: ${offline}

**📺 القنوات**
> 💬 نصية: ${textChannels.size}
> 🔊 صوتية: ${voiceChannels.size}
> 🗂️ أقسام: ${categories.size}
> 📡 الإجمالي: ${textChannels.size + voiceChannels.size + categories.size}

**🎖️ الرتب**
> 🔢 عدد الرتب: ${guild.roles.cache.size}
> 🏷️ الرتب: ${roles}

**💬 الشات**
> 💬 عدد قنوات الشات: ${textChannels.size}
> 📝 عدد الرسائل المحسوبة: ${totalMessages}
> 🏆 أفضل 10 في الكتابة:
${top10Chat}

**🔊 الصوت**
> 🔊 عدد قنوات الصوت: ${voiceChannels.size}
> 🏆 أفضل 10 في الفويس:
${top10Voice}
> 👥 عدد الأعضاء في الفويس الآن: ${voiceMembers.size}
      `)
      .setFooter({ text: "Status Bot | Ahmed Elsawey", iconURL: guild.iconURL() })
      .setTimestamp();

    message.reply({ embeds: [embed] });
  }
});

client.login(config.token);
