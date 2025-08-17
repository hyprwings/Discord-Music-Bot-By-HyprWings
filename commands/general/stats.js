const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('stats')
    .setDescription('Show bot statistics and usage information'),

  async execute(interaction, client) {
    const stats = client.stats.getStats(client);
    
    // Calculate some additional stats
    const ping = client.ws.ping;
    const memoryUsage = process.memoryUsage();
    const memoryUsedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);
    
    // Get node.js version
    const nodeVersion = process.version;
    
    const statsEmbed = new EmbedBuilder()
      .setTitle('🤖 HyprWings Music Bot Statistics')
      .setColor('#0099ff')
      .addFields(
        {
          name: '🎵 Music Statistics',
          value: `**Currently Playing:** ${stats.currentlyPlaying} songs\n**Total Songs Played:** ${stats.totalSongsPlayed.toLocaleString()}\n**Commands Used:** ${stats.commandsUsed.toLocaleString()}`,
          inline: true
        },
        {
          name: '📊 Server Statistics',
          value: `**Total Servers:** ${stats.totalServers.toLocaleString()}\n**Total Users:** ${stats.totalUsers.toLocaleString()}\n**Uptime:** ${stats.uptime}`,
          inline: true
        },
        {
          name: '⚙️ Technical Information',
          value: `**Ping:** ${ping}ms\n**Memory Usage:** ${memoryUsedMB}MB\n**Node.js:** ${nodeVersion}`,
          inline: true
        },
        {
          name: '🌐 Lavalink Status',
          value: `**Active Nodes:** ${client.shoukaku.nodes.size}\n**Connected Nodes:** ${[...client.shoukaku.nodes.values()].filter(n => n.state === 2).length}`,
          inline: true
        },
        {
          name: '🎶 Active Queues',
          value: `**Music Queues:** ${client.queues.size}\n**Voice Connections:** ${client.shoukaku.connections.size}`,
          inline: true
        },
        {
          name: '🤖 Bot Information',
          value: `**Discord.js:** v14\n**Shoukaku:** v4\n**Lavalink:** v4`,
          inline: true
        }
      )
      .setThumbnail(client.user.displayAvatarURL())
      .setFooter({ 
        text: 'HyprWings Music Bot | Powered by Gemini AI', 
        iconURL: client.user.displayAvatarURL() 
      })
      .setTimestamp();

    // Add currently playing songs if any
    if (stats.currentlyPlaying > 0) {
      const playingList = [];
      let count = 0;
      
      for (const [guildId, playingData] of client.stats.stats.currentlyPlaying) {
        if (count >= 5) break; // Limit to 5 to avoid embed length issues
        
        const guild = client.guilds.cache.get(guildId);
        const guildName = guild ? guild.name : 'Unknown Server';
        const songTitle = playingData.song.title || playingData.song.info?.title || 'Unknown Song';
        
        playingList.push(`**${guildName}:** ${songTitle}`);
        count++;
      }
      
      if (playingList.length > 0) {
        const moreText = client.stats.stats.currentlyPlaying.size > 5 ? `\n*...and ${client.stats.stats.currentlyPlaying.size - 5} more*` : '';
        statsEmbed.addFields({
          name: '🎵 Currently Playing Songs',
          value: playingList.join('\n') + moreText,
          inline: false
        });
      }
    }

    await interaction.reply({ embeds: [statsEmbed] });
  },
};
