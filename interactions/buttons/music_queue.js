const { EmbedBuilder } = require('discord.js');

module.exports = {
  customId: 'music_queue',
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) {
      return interaction.reply({ content: 'Nothing is playing.', flags: 64 });
    }

    try {
      let description = `**Now Playing:**\n[${queue.current.info.title}](${queue.current.info.uri}) - ${queue.current.info.author}\n\n`;
      
      if (queue.tracks.length > 0) {
        description += '**Up Next:**\n';
        const upcoming = queue.tracks.slice(0, 10); // Show max 10 tracks
        
        upcoming.forEach((track, index) => {
          const duration = new Date(track.info.length).toISOString().substr(11, 8).replace(/^00:/, '');
          description += `${index + 1}. [${track.info.title}](${track.info.uri}) - ${track.info.author} \`${duration}\`\n`;
        });
        
        if (queue.tracks.length > 10) {
          description += `\n*...and ${queue.tracks.length - 10} more tracks*`;
        }
      } else {
        description += '*No tracks in queue*';
      }

      const embed = new EmbedBuilder()
        .setTitle('🎵 Music Queue')
        .setDescription(description)
        .setColor('#0099ff')
        .setFooter({ text: `Total tracks: ${queue.tracks.length + 1} | Loop: ${queue.loopMode === 0 ? 'none' : queue.loopMode === 1 ? 'track' : 'queue'}` });

      await interaction.reply({ embeds: [embed], flags: 64 });
    } catch (error) {
      console.error('Error showing queue:', error);
      await interaction.reply({ content: 'Error showing queue.', flags: 64 });
    }
  },
};
