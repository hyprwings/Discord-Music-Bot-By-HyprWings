const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Display all available commands and their descriptions'),
  async execute(interaction, client) {
    const embed = new EmbedBuilder()
      .setColor(0x0099FF)
      .setTitle('🎵 Music Bot Commands')
      .setDescription('Here are all the available commands:')
      .setThumbnail(client.user.displayAvatarURL())
      .addFields(
        {
          name: '🎶 **Music Commands**',
          value: 
            '`/play <query>` - Play a song or playlist\n' +
            '`/skip` - Skip the current song\n' +
            '`/stop` - Stop playback and clear queue\n' +
            '`/pause` - Pause the current song\n' +
            '`/resume` - Resume the paused song\n' +
            '`/queue` - Display the current queue\n' +
            '`/nowplaying` - Show current playing song\n' +
            '`/loop <mode>` - Set loop mode (off/track/queue)\n' +
            '`/shuffle` - Shuffle the queue\n' +
            '`/remove <position>` - Remove song from queue\n' +
            '`/clear` - Clear the entire queue\n' +
            '`/playlist` - Manage music playlists for this server (create, add, remove, list, show, play, delete)',
          inline: false
        },
        {
          name: '🤖 **AI Suggestions**',
          value:
            '`/suggest play <mood> [count]` - Get AI suggestions and play them directly\n' +
            '`/suggest list <mood> [count]` - Interactive song selection with beautiful UI\n' +
            '`/suggest mood [activity] [count]` - Time-aware suggestions based on current activity\n' +
            '*Powered by Google Gemini AI for personalized music recommendations*',
          inline: false
        },
        {
          name: '🔊 **Audio Controls**',
          value:
            '`/volume <level>` - Set volume (1-100)\n' +
            '`/seek <time>` - Seek to specific time\n' +
            '`/filter <type>` - Apply audio filters',
          inline: false
        },
        {
          name: '📊 **Information**',
          value:
            '`/help` - Show this help menu\n' +
            '`/ping` - Check bot latency\n' +
            '`/stats` - View bot statistics\n' +
            '`/invite` - Get bot invite link',
          inline: false
        },
        {
          name: '🎛️ **Available Filters**',
          value:
            '`bassboost`, `nightcore`, `vaporwave`, `8d`, `karaoke`\n' +
            '`tremolo`, `vibrato`, `lowpass`, `rotation`, `distortion`, `timescale`',
          inline: false
        }
      )
      .setFooter({ 
        text: `Bot by HyprWings | Powered by Lavalink v4 & Gemini AI`, 
        iconURL: client.user.displayAvatarURL() 
      })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
