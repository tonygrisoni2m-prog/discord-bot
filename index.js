require('dotenv').config();
const {
  Client, GatewayIntentBits, EmbedBuilder, PermissionFlagsBits,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ModalBuilder, TextInputBuilder, TextInputStyle,
  ChannelType, PermissionOverwriteBuilder
} = require('discord.js');
const fs = require('fs');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
});

const PREFIX = '+';

// ─────────────────────────────────────────
//  TICKET SYSTEM
// ─────────────────────────────────────────
const TICKET_FILE = './tickets.json';

function loadTickets() {
  if (!fs.existsSync(TICKET_FILE)) fs.writeFileSync(TICKET_FILE, JSON.stringify({}));
  return JSON.parse(fs.readFileSync(TICKET_FILE));
}
function saveTickets(data) {
  fs.writeFileSync(TICKET_FILE, JSON.stringify(data, null, 2));
}

// ─────────────────────────────────────────
//  FICHIER POUR stocker les warns
const WARNS_FILE = './warns.json';

// Charger ou initialiser les warns
function loadWarns() {
  if (!fs.existsSync(WARNS_FILE)) {
    fs.writeFileSync(WARNS_FILE, JSON.stringify({}));
  }
  return JSON.parse(fs.readFileSync(WARNS_FILE));
}

function saveWarns(data) {
  fs.writeFileSync(WARNS_FILE, JSON.stringify(data, null, 2));
}

// Embed helper
function makeEmbed(color, title, description) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();
}

client.once('ready', () => {
  console.log(`✅ Bot connecté en tant que ${client.user.tag}`);
  client.user.setActivity('Modération | +help', { type: 3 });
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // ─────────────────────────────────────────
  //  +help
  // ─────────────────────────────────────────
  if (command === 'help') {
    const embed = makeEmbed(
      '#5865F2',
      '📋 Liste des Commandes',
      [
        '`+ban @membre [raison]` — Bannir un membre',
        '`+unban <userID>` — Dé-bannir un utilisateur',
        '`+kick @membre [raison]` — Expulser un membre',
        '`+warn @membre <raison>` — Avertir un membre (MP envoyé)',
        '`+warns @membre` — Voir les warns d\'un membre',
        '`+clearwarns @membre` — Supprimer tous les warns',
        '`+mute @membre [durée en min] [raison]` — Muter un membre',
        '`+unmute @membre` — Démuter un membre',
        '`+clear <nombre>` — Supprimer des messages',
        '`+userinfo @membre` — Infos sur un membre',
        '`+help` — Afficher ce menu',
      ].join('\n')
    );
    return message.channel.send({ embeds: [embed] });
  }

  // ─────────────────────────────────────────
  //  +ban
  // ─────────────────────────────────────────
  if (command === 'ban') {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Permission refusée', 'Tu n\'as pas la permission de bannir.')] });

    const target = message.mentions.members.first();
    if (!target)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Mentionne un membre à bannir.\nUsage : `+ban @membre [raison]`')] });

    const reason = args.slice(1).join(' ') || 'Aucune raison fournie';

    try {
      await target.send({ embeds: [makeEmbed('#ED4245', '🔨 Tu as été banni', `**Serveur :** ${message.guild.name}\n**Raison :** ${reason}\n**Modérateur :** ${message.author.tag}`)] }).catch(() => {});
      await target.ban({ reason });
      message.channel.send({ embeds: [makeEmbed('#ED4245', '🔨 Membre Banni', `**${target.user.tag}** a été banni.\n**Raison :** ${reason}`)] });
    } catch {
      message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Impossible de bannir ce membre.')] });
    }
  }

  // ─────────────────────────────────────────
  //  +unban
  // ─────────────────────────────────────────
  if (command === 'unban') {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Permission refusée', 'Tu n\'as pas la permission de dé-bannir.')] });

    const userId = args[0];
    if (!userId)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Fournis l\'ID de l\'utilisateur.\nUsage : `+unban <userID>`')] });

    try {
      await message.guild.members.unban(userId);
      message.channel.send({ embeds: [makeEmbed('#57F287', '✅ Membre Dé-banni', `L\'utilisateur \`${userId}\` a été dé-banni.`)] });
    } catch {
      message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Impossible de trouver cet utilisateur dans les bans.')] });
    }
  }

  // ─────────────────────────────────────────
  //  +kick
  // ─────────────────────────────────────────
  if (command === 'kick') {
    if (!message.member.permissions.has(PermissionFlagsBits.KickMembers))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Permission refusée', 'Tu n\'as pas la permission de kick.')] });

    const target = message.mentions.members.first();
    if (!target)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Mentionne un membre à kick.\nUsage : `+kick @membre [raison]`')] });

    const reason = args.slice(1).join(' ') || 'Aucune raison fournie';

    try {
      await target.send({ embeds: [makeEmbed('#FEE75C', '👢 Tu as été expulsé', `**Serveur :** ${message.guild.name}\n**Raison :** ${reason}\n**Modérateur :** ${message.author.tag}`)] }).catch(() => {});
      await target.kick(reason);
      message.channel.send({ embeds: [makeEmbed('#FEE75C', '👢 Membre Expulsé', `**${target.user.tag}** a été kick.\n**Raison :** ${reason}`)] });
    } catch {
      message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Impossible de kick ce membre.')] });
    }
  }

  // ─────────────────────────────────────────
  //  +warn
  // ─────────────────────────────────────────
  if (command === 'warn') {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Permission refusée', 'Tu n\'as pas la permission de warn.')] });

    const target = message.mentions.members.first();
    if (!target)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Mentionne un membre.\nUsage : `+warn @membre <raison>`')] });

    const reason = args.slice(1).join(' ');
    if (!reason)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Tu dois fournir une raison.\nUsage : `+warn @membre <raison>`')] });

    const warns = loadWarns();
    const userId = target.id;

    if (!warns[userId]) warns[userId] = [];
    warns[userId].push({ reason, mod: message.author.tag, date: new Date().toLocaleString('fr-FR') });
    saveWarns(warns);

    const count = warns[userId].length;

    // MP au membre
    await target.send({
      embeds: [makeEmbed('#FEE75C', '⚠️ Tu as reçu un avertissement', [
        `**Serveur :** ${message.guild.name}`,
        `**Raison :** ${reason}`,
        `**Modérateur :** ${message.author.tag}`,
        `**Total avertissements :** ${count}`,
      ].join('\n'))],
    }).catch(() => {});

    message.channel.send({
      embeds: [makeEmbed('#FEE75C', '⚠️ Avertissement Envoyé', [
        `**Membre :** ${target.user.tag}`,
        `**Raison :** ${reason}`,
        `**Total warns :** ${count}`,
        `*(Un MP a été envoyé au membre)*`,
      ].join('\n'))],
    });
  }

  // ─────────────────────────────────────────
  //  +warns
  // ─────────────────────────────────────────
  if (command === 'warns') {
    const target = message.mentions.members.first();
    if (!target)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Mentionne un membre.\nUsage : `+warns @membre`')] });

    const warns = loadWarns();
    const userWarns = warns[target.id];

    if (!userWarns || userWarns.length === 0) {
      return message.channel.send({ embeds: [makeEmbed('#57F287', '✅ Aucun Warn', `**${target.user.tag}** n\'a aucun avertissement.`)] });
    }

    const list = userWarns.map((w, i) => `**#${i + 1}** — ${w.reason}\n*Par ${w.mod} le ${w.date}*`).join('\n\n');
    message.channel.send({ embeds: [makeEmbed('#FEE75C', `⚠️ Warns de ${target.user.tag}`, list)] });
  }

  // ─────────────────────────────────────────
  //  +clearwarns
  // ─────────────────────────────────────────
  if (command === 'clearwarns') {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Permission refusée', 'Tu n\'as pas la permission de supprimer des warns.')] });

    const target = message.mentions.members.first();
    if (!target)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Mentionne un membre.\nUsage : `+clearwarns @membre`')] });

    const warns = loadWarns();
    warns[target.id] = [];
    saveWarns(warns);

    message.channel.send({ embeds: [makeEmbed('#57F287', '✅ Warns Supprimés', `Tous les warns de **${target.user.tag}** ont été supprimés.`)] });
  }

  // ─────────────────────────────────────────
  //  +mute
  // ─────────────────────────────────────────
  if (command === 'mute') {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Permission refusée', 'Tu n\'as pas la permission de muter.')] });

    const target = message.mentions.members.first();
    if (!target)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Mentionne un membre.\nUsage : `+mute @membre [durée en min] [raison]`')] });

    const duration = parseInt(args[1]) || 10; // minutes
    const reason = args.slice(2).join(' ') || 'Aucune raison fournie';
    const ms = duration * 60 * 1000;

    try {
      await target.timeout(ms, reason);
      await target.send({ embeds: [makeEmbed('#EB459E', '🔇 Tu as été muté', `**Serveur :** ${message.guild.name}\n**Durée :** ${duration} minutes\n**Raison :** ${reason}`)] }).catch(() => {});
      message.channel.send({ embeds: [makeEmbed('#EB459E', '🔇 Membre Muté', `**${target.user.tag}** a été muté pendant **${duration} minutes**.\n**Raison :** ${reason}`)] });
    } catch {
      message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Impossible de muter ce membre.')] });
    }
  }

  // ─────────────────────────────────────────
  //  +unmute
  // ─────────────────────────────────────────
  if (command === 'unmute') {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Permission refusée', 'Tu n\'as pas la permission de démuter.')] });

    const target = message.mentions.members.first();
    if (!target)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Mentionne un membre.\nUsage : `+unmute @membre`')] });

    try {
      await target.timeout(null);
      message.channel.send({ embeds: [makeEmbed('#57F287', '🔊 Membre Démuté', `**${target.user.tag}** a été démuté.`)] });
    } catch {
      message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Impossible de démuter ce membre.')] });
    }
  }

  // ─────────────────────────────────────────
  //  +clear
  // ─────────────────────────────────────────
  if (command === 'clear') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Permission refusée', 'Tu n\'as pas la permission de supprimer des messages.')] });

    const amount = parseInt(args[0]);
    if (!amount || amount < 1 || amount > 100)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Donne un nombre entre 1 et 100.\nUsage : `+clear <nombre>`')] });

    await message.channel.bulkDelete(amount + 1, true).catch(() => {});
    const confirm = await message.channel.send({ embeds: [makeEmbed('#57F287', '🗑️ Messages Supprimés', `**${amount}** messages ont été supprimés.`)] });
    setTimeout(() => confirm.delete().catch(() => {}), 3000);
  }

  // ─────────────────────────────────────────
  //  +userinfo
  // ─────────────────────────────────────────
  if (command === 'userinfo') {
    const target = message.mentions.members.first() || message.member;
    const warns = loadWarns();
    const warnCount = (warns[target.id] || []).length;

    const embed = new EmbedBuilder()
      .setColor('#5865F2')
      .setTitle(`👤 Infos — ${target.user.tag}`)
      .setThumbnail(target.user.displayAvatarURL())
      .addFields(
        { name: 'ID', value: target.id, inline: true },
        { name: 'Surnom', value: target.displayName, inline: true },
        { name: 'Compte créé le', value: target.user.createdAt.toLocaleDateString('fr-FR'), inline: true },
        { name: 'Rejoint le', value: target.joinedAt.toLocaleDateString('fr-FR'), inline: true },
        { name: 'Rôle principal', value: target.roles.highest.toString(), inline: true },
        { name: '⚠️ Warns', value: String(warnCount), inline: true },
      )
      .setTimestamp();

    message.channel.send({ embeds: [embed] });
  }

  // ─────────────────────────────────────────
  //  +setprise #salon
  // ─────────────────────────────────────────
  if (command === 'setprise') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Permission refusée', 'Tu dois être administrateur.')] });

    const channel = message.mentions.channels.first();
    if (!channel)
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Mentionne un salon.\nUsage : `+setprise #salon`')] });

    const tickets = loadTickets();
    tickets[message.guild.id] = tickets[message.guild.id] || {};
    tickets[message.guild.id].priseChannel = channel.name;
    saveTickets(tickets);

    message.reply({ embeds: [makeEmbed('#57F287', '✅ Salon Configuré', `Les nouvelles demandes de ticket seront envoyées dans ${channel}.`)] });
  }

  // ─────────────────────────────────────────
  //  +config (setup ticket panel)
  // ─────────────────────────────────────────
  if (command === 'config') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Permission refusée', 'Tu dois être administrateur.')] });

    const tickets = loadTickets();
    tickets[message.guild.id] = tickets[message.guild.id] || {};
    tickets[message.guild.id].staffRole = args[0]?.replace(/[<@&>]/g, '') || null;
    saveTickets(tickets);

    // Embed panel avec bouton
    const embed = new EmbedBuilder()
      .setColor('#5865F2')
      .setTitle('🎫 Support — Créer un Ticket')
      .setDescription([
        '**Besoin d\'aide ou tu as un problème ?**',
        '',
        'Clique sur le bouton ci-dessous pour ouvrir un ticket.',
        'Un membre du staff te répondra dès que possible.',
        '',
        '> ⚠️ N\'ouvre un ticket que si tu en as vraiment besoin.',
      ].join('\n'))
      .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('open_ticket')
        .setLabel('📩 Créer un Ticket')
        .setStyle(ButtonStyle.Primary)
    );

    await message.channel.send({ embeds: [embed], components: [row] });
    message.reply({ embeds: [makeEmbed('#57F287', '✅ Panel Configuré', 'Le panel de ticket a été envoyé dans ce salon !')] });
  }

  // ─────────────────────────────────────────
  //  +closeticket
  // ─────────────────────────────────────────
  if (command === 'closeticket') {
    const channel = message.channel;
    if (!channel.name.startsWith('ticket-'))
      return message.reply({ embeds: [makeEmbed('#ED4245', '❌ Erreur', 'Cette commande ne peut être utilisée que dans un salon ticket.')] });

    const embed = makeEmbed('#ED4245', '🔒 Ticket Fermé', `Ticket fermé par **${message.author.tag}**.\nSalon supprimé dans 5 secondes.`);
    await message.channel.send({ embeds: [embed] });
    setTimeout(() => channel.delete().catch(() => {}), 5000);
  }
});

// ─────────────────────────────────────────
//  INTERACTIONS (bouton + modal)
// ─────────────────────────────────────────
client.on('interactionCreate', async (interaction) => {

  // Bouton "Créer un Ticket"
  if (interaction.isButton() && interaction.customId === 'open_ticket') {
    const modal = new ModalBuilder()
      .setCustomId('ticket_modal')
      .setTitle('📩 Créer un Ticket');

    const nomIg = new TextInputBuilder()
      .setCustomId('nom_ig')
      .setLabel('Ton nom In-Game')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('Ex: Jean_Dupont')
      .setRequired(true);

    const raison = new TextInputBuilder()
      .setCustomId('raison')
      .setLabel('Raison du ticket')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('Ex: Problème de whitelist, bug, report...')
      .setRequired(true);

    const description = new TextInputBuilder()
      .setCustomId('description')
      .setLabel('Description détaillée')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('Explique ton problème en détail...')
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(nomIg),
      new ActionRowBuilder().addComponents(raison),
      new ActionRowBuilder().addComponents(description),
    );

    await interaction.showModal(modal);
  }

  // Soumission du modal
  if (interaction.isModalSubmit() && interaction.customId === 'ticket_modal') {
    const nomIg = interaction.fields.getTextInputValue('nom_ig');
    const raison = interaction.fields.getTextInputValue('raison');
    const description = interaction.fields.getTextInputValue('description');
    const guild = interaction.guild;
    const member = interaction.member;

    const tickets = loadTickets();
    const config = tickets[guild.id] || {};
    const staffRoleId = config.staffRole || null;
    const priseChannelName = config.priseChannel || 'prise-de-ticket';

    // Trouver le salon #prise-de-ticket
    const priseChannel = guild.channels.cache.find(c => c.name === priseChannelName);
    if (!priseChannel) {
      return interaction.reply({ content: `❌ Salon \`#${priseChannelName}\` introuvable ! Crée-le ou configure-le avec \`+setprise #salon\``, ephemeral: true });
    }

    // Sauvegarder les infos du ticket en attente
    const ticketId = `${guild.id}_${member.id}_${Date.now()}`;
    tickets[ticketId] = { userId: member.id, nomIg, raison, description, guildId: guild.id };
    saveTickets(tickets);

    // Embed dans #prise-de-ticket
    const embed = new EmbedBuilder()
      .setColor('#FEE75C')
      .setTitle('📬 Nouveau Ticket en Attente')
      .setThumbnail(member.user.displayAvatarURL())
      .addFields(
        { name: '👤 Joueur', value: `${member} (${member.user.tag})`, inline: true },
        { name: '🎮 Nom IG', value: nomIg, inline: true },
        { name: '📌 Raison', value: raison, inline: false },
        { name: '📝 Description', value: description, inline: false },
      )
      .setFooter({ text: `ID Ticket : ${ticketId}` })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`accept_ticket_${ticketId}`)
        .setLabel('✅ Accepter le Ticket')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`deny_ticket_${ticketId}`)
        .setLabel('❌ Refuser')
        .setStyle(ButtonStyle.Danger)
    );

    await priseChannel.send({
      content: staffRoleId ? `<@&${staffRoleId}> — Nouveau ticket de ${member} !` : `📬 Nouveau ticket de ${member} !`,
      embeds: [embed],
      components: [row]
    });

    await interaction.reply({ content: `✅ Ton ticket a bien été envoyé ! Un membre du staff va le prendre en charge.`, ephemeral: true });
  }

  // Bouton Accepter ticket
  if (interaction.isButton() && interaction.customId.startsWith('accept_ticket_')) {
    const ticketId = interaction.customId.replace('accept_ticket_', '');
    const tickets = loadTickets();
    const ticketData = tickets[ticketId];

    if (!ticketData) return interaction.reply({ content: '❌ Ticket introuvable ou déjà traité.', ephemeral: true });

    const guild = interaction.guild;
    const staffMember = interaction.member;
    const config = tickets[guild.id] || {};
    const staffRoleId = config.staffRole || null;

    const ticketMember = await guild.members.fetch(ticketData.userId).catch(() => null);
    if (!ticketMember) return interaction.reply({ content: '❌ Le joueur a quitté le serveur.', ephemeral: true });

    // Créer le salon privé
    const ticketChannel = await guild.channels.create({
      name: `ticket-${ticketMember.user.username.toLowerCase()}`,
      type: ChannelType.GuildText,
      permissionOverwrites: [
        { id: guild.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] },
        { id: ticketMember.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
        { id: staffMember.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
        { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] },
        ...(staffRoleId ? [{ id: staffRoleId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] }] : []),
      ],
    });

    // Embed récap dans le salon ticket
    const recapEmbed = new EmbedBuilder()
      .setColor('#57F287')
      .setTitle('🎫 Ticket Accepté')
      .setThumbnail(ticketMember.user.displayAvatarURL())
      .addFields(
        { name: '👤 Joueur', value: `${ticketMember}`, inline: true },
        { name: '🎮 Nom IG', value: ticketData.nomIg, inline: true },
        { name: '📌 Raison', value: ticketData.raison, inline: false },
        { name: '📝 Description', value: ticketData.description, inline: false },
      )
      .setTimestamp();

    const closeRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('close_ticket_btn')
        .setLabel('🔒 Fermer le Ticket')
        .setStyle(ButtonStyle.Danger)
    );

    await ticketChannel.send({
      content: `${ticketMember} — **${staffMember} a pris votre ticket !** Il va vous répondre sous peu.`,
      embeds: [recapEmbed],
      components: [closeRow]
    });

    // Modifier le message dans #prise-de-ticket pour indiquer que c'est pris
    await interaction.update({
      embeds: [
        new EmbedBuilder()
          .setColor('#57F287')
          .setTitle('✅ Ticket Accepté')
          .setDescription(`Ticket de **${ticketMember.user.tag}** pris par **${staffMember.user.tag}**.\nSalon : ${ticketChannel}`)
          .setTimestamp()
      ],
      components: []
    });

    // Supprimer les données du ticket en attente
    delete tickets[ticketId];
    saveTickets(tickets);
  }

  // Bouton Refuser ticket
  if (interaction.isButton() && interaction.customId.startsWith('deny_ticket_')) {
    const ticketId = interaction.customId.replace('deny_ticket_', '');
    const tickets = loadTickets();
    const ticketData = tickets[ticketId];

    if (!ticketData) return interaction.reply({ content: '❌ Ticket introuvable.', ephemeral: true });

    const guild = interaction.guild;
    const ticketMember = await guild.members.fetch(ticketData.userId).catch(() => null);

    // MP au joueur
    if (ticketMember) {
      await ticketMember.send({ embeds: [makeEmbed('#ED4245', '❌ Ticket Refusé', `Ton ticket sur **${guild.name}** a été refusé par le staff.\n**Raison :** ${ticketData.raison}`)] }).catch(() => {});
    }

    await interaction.update({
      embeds: [
        new EmbedBuilder()
          .setColor('#ED4245')
          .setTitle('❌ Ticket Refusé')
          .setDescription(`Ticket de **${ticketData.nomIg}** refusé par **${interaction.user.tag}**.`)
          .setTimestamp()
      ],
      components: []
    });

    delete tickets[ticketId];
    saveTickets(tickets);
  }

  // Bouton fermer ticket
  if (interaction.isButton() && interaction.customId === 'close_ticket_btn') {
    const channel = interaction.channel;
    await interaction.reply({ embeds: [makeEmbed('#ED4245', '🔒 Ticket Fermé', `Fermé par **${interaction.user.tag}**.\nSalon supprimé dans 5 secondes.`)] });
    setTimeout(() => channel.delete().catch(() => {}), 5000);
  }
});

client.login(process.env.DISCORD_TOKEN);