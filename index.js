// Discord.js v14 server utility bot
// Node.js 18+
// Set: DISCORD_TOKEN, CLIENT_ID, and optionally GUILD_ID

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  Events,
} = require("discord.js");

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token || !clientId) {
  console.error("Missing DISCORD_TOKEN or CLIENT_ID environment variable.");
  process.exit(1);
}

const commands = [
  new SlashCommandBuilder().setName("ping").setDescription("Check the bot response time."),
  new SlashCommandBuilder().setName("help").setDescription("Show the available commands."),
  new SlashCommandBuilder().setName("serverinfo").setDescription("Show server information."),
  new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("Show information about a member.")
    .addUserOption(option =>
      option.setName("user").setDescription("Member to look up").setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Show a member's avatar.")
    .addUserOption(option =>
      option.setName("user").setDescription("Member to view").setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName("poll")
    .setDescription("Create a two-choice poll.")
    .addStringOption(option =>
      option.setName("question").setDescription("Poll question").setMaxLength(200).setRequired(true)
    )
    .addStringOption(option =>
      option.setName("option1").setDescription("First choice").setMaxLength(80).setRequired(true)
    )
    .addStringOption(option =>
      option.setName("option2").setDescription("Second choice").setMaxLength(80).setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName("announce")
    .setDescription("Post a customizable announcement.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addChannelOption(option =>
      option
        .setName("channel")
        .setDescription("Channel for the announcement")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false)
    )
    .addStringOption(option =>
      option.setName("title").setDescription("Embed title").setMaxLength(256).setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("description")
        .setDescription("Announcement text")
        .setMaxLength(4000)
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("color").setDescription("Hex color, such as #5865F2").setRequired(false)
    )
    .addStringOption(option =>
      option.setName("image").setDescription("Large image URL").setRequired(false)
    )
    .addStringOption(option =>
      option.setName("thumbnail").setDescription("Thumbnail image URL").setRequired(false)
    )
    .addStringOption(option =>
      option.setName("footer").setDescription("Footer text").setMaxLength(2048).setRequired(false)
    )
    .addStringOption(option =>
      option.setName("footer_icon").setDescription("Footer icon URL").setRequired(false)
    )
    .addStringOption(option =>
      option.setName("author").setDescription("Author name").setMaxLength(256).setRequired(false)
    )
    .addStringOption(option =>
      option.setName("author_icon").setDescription("Author icon URL").setRequired(false)
    )
    .addStringOption(option =>
      option.setName("url").setDescription("URL linked to the title").setRequired(false)
    )
    .addStringOption(option =>
      option.setName("message").setDescription("Text above the embed").setMaxLength(2000).setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName("clear")
    .setDescription("Delete recent messages.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(option =>
      option
        .setName("amount")
        .setDescription("Number of messages")
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Kick a member.")
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(option =>
      option.setName("user").setDescription("Member to kick").setRequired(true)
    )
    .addStringOption(option =>
      option.setName("reason").setDescription("Reason").setMaxLength(500).setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a member.")
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(option =>
      option.setName("user").setDescription("Member to ban").setRequired(true)
    )
    .addStringOption(option =>
      option.setName("reason").setDescription("Reason").setMaxLength(500).setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName("timeout")
    .setDescription("Timeout a member.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(option =>
      option.setName("user").setDescription("Member to timeout").setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName("seconds")
        .setDescription("Duration in seconds")
        .setMinValue(1)
        .setMaxValue(2419200)
        .setRequired(true)
    )
    .addStringOption(option =>
      option.setName("reason").setDescription("Reason").setMaxLength(500).setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName("untimeout")
    .setDescription("Remove a member's timeout.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(option =>
      option.setName("user").setDescription("Member to untimeout").setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName("slowmode")
    .setDescription("Set channel slowmode.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addIntegerOption(option =>
      option
        .setName("seconds")
        .setDescription("Slowmode delay; use 0 to disable")
        .setMinValue(0)
        .setMaxValue(21600)
        .setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName("lock")
    .setDescription("Lock this channel for everyone.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder()
    .setName("unlock")
    .setDescription("Unlock this channel.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
].map(command => command.toJSON());

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

const rest = new REST({ version: "10" }).setToken(token);

client.once(Events.ClientReady, async readyClient => {
  try {
    const route = guildId
      ? Routes.applicationGuildCommands(clientId, guildId)
      : Routes.applicationCommands(clientId);

    await rest.put(route, { body: commands });
    console.log(`Logged in as ${readyClient.user.tag}`);
    console.log(`Registered ${commands.length} slash commands`);
  } catch (error) {
    console.error("Could not register slash commands:", error);
  }
});

function isValidUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    if (interaction.commandName === "ping") {
      return interaction.reply({
        content: `Pong! WebSocket latency: ${Math.round(client.ws.ping)} ms.`,
      });
    }

    if (interaction.commandName === "help") {
      const names = commands.map(command => `/${command.name}`).join(", ");
      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle("Server Utility Commands")
        .setDescription(names)
        .setFooter({ text: "Some commands require permissions." });

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (interaction.commandName === "serverinfo") {
      const guild = interaction.guild;

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(guild.name)
        .addFields(
          { name: "Members", value: String(guild.memberCount), inline: true },
          {
            name: "Created",
            value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`,
            inline: true,
          },
          { name: "Owner", value: `<@${guild.ownerId}>`, inline: true }
        );

      if (guild.iconURL()) {
        embed.setThumbnail(guild.iconURL({ size: 256 }));
      }

      return interaction.reply({ embeds: [embed] });
    }

    if (interaction.commandName === "userinfo") {
      const user = interaction.options.getUser("user") || interaction.user;
      const member = await interaction.guild.members
        .fetch(user.id)
        .catch(() => null);

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`User Info: ${user.tag}`)
        .setThumbnail(user.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: "User ID", value: user.id, inline: true },
          {
            name: "Account Created",
            value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`,
            inline: true,
          }
        );

      if (member?.joinedTimestamp) {
        embed.addFields({
          name: "Joined Server",
          value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`,
          inline: true,
        });
      }

      return interaction.reply({ embeds: [embed] });
    }

    if (interaction.commandName === "avatar") {
      const user = interaction.options.getUser("user") || interaction.user;
      const image = user.displayAvatarURL({ size: 1024 });

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(`${user.username}'s Avatar`)
        .setImage(image);

      return interaction.reply({ embeds: [embed] });
    }

    if (interaction.commandName === "poll") {
      const question = interaction.options.getString("question", true);
      const option1 = interaction.options.getString("option1", true);
      const option2 = interaction.options.getString("option2", true);

      const embed = new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle(`📊 ${question}`)
        .setDescription(`🇦 ${option1}\n🇧 ${option2}`)
        .setFooter({ text: `Poll by ${interaction.user.username}` });

      const message = await interaction.reply({
        embeds: [embed],
        fetchReply: true,
      });

      await message.react("🇦");
      await message.react("🇧");
      return;
    }

    if (interaction.commandName === "announce") {
      const title = interaction.options.getString("title", true);
      const description = interaction.options.getString("description", true);
      const colorInput = interaction.options.getString("color") || "#5865F2";
      const image = interaction.options.getString("image");
      const thumbnail = interaction.options.getString("thumbnail");
      const footer = interaction.options.getString("footer");
      const footerIcon = interaction.options.getString("footer_icon");
      const author = interaction.options.getString("author");
      const authorIcon = interaction.options.getString("author_icon");
      const url = interaction.options.getString("url");
      const extraMessage = interaction.options.getString("message");

      if (!/^#?[0-9a-fA-F]{6}$/.test(colorInput)) {
        return interaction.reply({
          content: "Color must be a six-digit hex value, such as `#5865F2`.",
          ephemeral: true,
        });
      }

      for (const [label, value] of [
        ["image", image],
        ["thumbnail", thumbnail],
        ["footer icon", footerIcon],
        ["author icon", authorIcon],
        ["title URL", url],
      ]) {
        if (value && !isValidUrl(value)) {
          return interaction.reply({
            content: `The ${label} must be a valid HTTP or HTTPS URL.`,
            ephemeral: true,
          });
        }
      }

      if (footerIcon && !footer) {
        return interaction.reply({
          content: "Add footer text when using a footer icon.",
          ephemeral: true,
        });
      }

      if (authorIcon && !author) {
        return interaction.reply({
          content: "Add an author name when using an author icon.",
          ephemeral: true,
        });
      }

      const embed = new EmbedBuilder()
        .setColor(parseInt(colorInput.replace("#", ""), 16))
        .setTitle(title)
        .setDescription(description)
        .setTimestamp();

      if (url) embed.setURL(url);
      if (image) embed.setImage(image);
      if (thumbnail) embed.setThumbnail(thumbnail);

      if (footer) {
        embed.setFooter({
          text: footer,
          ...(footerIcon ? { iconURL: footerIcon } : {}),
        });
      }

      if (author) {
        embed.setAuthor({
          name: author,
          ...(authorIcon ? { iconURL: authorIcon } : {}),
        });
      }

      const channel =
        interaction.options.getChannel("channel") || interaction.channel;

      await channel.send({
        content: extraMessage || undefined,
        embeds: [embed],
        allowedMentions: { parse: [] },
      });

      return interaction.reply({
        content: `Announcement posted in ${channel}.`,
        ephemeral: true,
      });
    }

    if (interaction.commandName === "clear") {
      const amount = interaction.options.getInteger("amount", true);
      const deleted = await interaction.channel.bulkDelete(amount, true);

      return interaction.reply({
        content: `Deleted ${deleted.size} recent message(s). Messages older than 14 days may be skipped.`,
        ephemeral: true,
      });
    }

    if (
      interaction.commandName === "kick" ||
      interaction.commandName === "ban"
    ) {
      const user = interaction.options.getUser("user", true);
      const reason =
        interaction.options.getString("reason") ||
        `Action by ${interaction.user.tag}`;

      if (interaction.commandName === "kick") {
        await interaction.guild.members.kick(user.id, reason);
      } else {
        await interaction.guild.members.ban(user.id, { reason });
      }

      return interaction.reply({
        content: `${user.tag} was ${
          interaction.commandName === "kick" ? "kicked" : "banned"
        }. Reason: ${reason}`,
        ephemeral: true,
      });
    }

    if (
      interaction.commandName === "timeout" ||
      interaction.commandName === "untimeout"
    ) {
      const user = interaction.options.getUser("user", true);
      const member = await interaction.guild.members.fetch(user.id);

      if (interaction.commandName === "timeout") {
        const seconds = interaction.options.getInteger("seconds", true);
        const reason =
          interaction.options.getString("reason") ||
          `Timeout by ${interaction.user.tag}`;

        await member.timeout(seconds * 1000, reason);

        return interaction.reply({
          content: `${user.tag} was timed out for ${seconds} seconds.`,
          ephemeral: true,
        });
      }

      await member.timeout(
        null,
        `Timeout removed by ${interaction.user.tag}`
      );

      return interaction.reply({
        content: `${user.tag}'s timeout was removed.`,
        ephemeral: true,
      });
    }

    if (interaction.commandName === "slowmode") {
      const seconds = interaction.options.getInteger("seconds", true);

      await interaction.channel.setRateLimitPerUser(seconds);

      return interaction.reply({
        content: seconds
          ? `Slowmode set to ${seconds} second(s).`
          : "Slowmode disabled.",
        ephemeral: true,
      });
    }

    if (
      interaction.commandName === "lock" ||
      interaction.commandName === "unlock"
    ) {
      const locked = interaction.commandName === "lock";

      await interaction.channel.permissionOverwrites.edit(
        interaction.guild.roles.everyone,
        { SendMessages: locked ? false : null }
      );

      return interaction.reply({
        content: locked
          ? "🔒 This channel is locked for @everyone."
          : "🔓 This channel is unlocked for @everyone.",
      });
    }
  } catch (error) {
    console.error(
      `Command /${interaction.commandName} failed:`,
      error
    );

    const message =
      "That command could not be completed. Check the bot's permissions and try again.";

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({
        content: message,
        ephemeral: true,
      }).catch(() => {});
    } else {
      await interaction.reply({
        content: message,
        ephemeral: true,
      }).catch(() => {});
    }
  }
});

app.listen(PORT, () => {
  console.log("[EXPRESS SERVICE RUNNING] Listening on incoming gateway port " + PORT);
});

const KEEP_ALIVE_INTERVAL = 5 * 60 * 1000;
function startKeepAlive() {
  const urlStr = process.env.RENDER_EXTERNAL_URL || "http://localhost:" + PORT;
  const mod = urlStr.startsWith("https") ? https : http;
  setInterval(() => {
    mod.get(urlStr, { timeout: 5000 }, (res) => {
      let d = "";
      res.on("data", (c) => d += c);
      res.on("end", () => {
        try {
          const j = JSON.parse(d);
          if (j.status === "ok") console.log("[KEEP-ALIVE] Ping successful — " + new Date().toLocaleTimeString());
        } catch (_) {}
      });
    }).on("error", (err) => {
      console.log("[KEEP-ALIVE] Ping failed (expected if just started): " + err.message);
    });
  }, KEEP_ALIVE_INTERVAL);
}
startKeepAlive();

client.login(token);
