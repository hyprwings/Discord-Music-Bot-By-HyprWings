const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('invite')
    .setDescription('Get the bot invite link to add it to your server'),

  async execute(interaction, client) {
    const inviteEmbed = new EmbedBuilder()
      .setTitle('🎵 Invite HyprWings Music Bot')
      .setDescription('Thank you for wanting to add me to your server!')
      .addFields(
        {
          name: '🔗 Invite Link',
          value: '[Click here to invite me!](https://discord.com/oauth2/authorize?client_id=1388347788827431053&permissions=36768832&scope=bot%20applications.commands)',
          inline: false
        },
        {
          name: '🎯 Required Permissions',
          value: '• Connect to Voice Channels\n• Speak in Voice Channels\n• Use Slash Commands\n• Send Messages\n• Embed Links\n• Read Message History',
          inline: false
        },
        {
          name: '🎵 Features',
          value: '• High-quality music streaming\n• AI-powered song suggestions\n• Playlist management\n• Audio filters & effects\n• Interactive controls',
          inline: false
        },
        {
          name: '🤖 AI Integration',
          value: 'Powered by Google Gemini AI for intelligent music recommendations',
          inline: false
        }
      )
      .setColor('#0099ff')
      .setThumbnail(client.user.displayAvatarURL())
      .setFooter({ 
        text: 'HyprWings Music Bot | Powered by Lavalink v4 & Gemini AI', 
        iconURL: client.user.displayAvatarURL() 
      })
      .setTimestamp();

    await interaction.reply({ embeds: [inviteEmbed] });
  },
};
