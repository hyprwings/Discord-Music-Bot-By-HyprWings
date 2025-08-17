const { EmbedBuilder, ActionRowBuilder, ButtonBuilder } = require('discord.js');
const { createNowPlayingEmbed } = require('../../utils/embedUtils');

module.exports = {
  customId: 'select_song',
  async execute(interaction, client) {
    try {
      if (!interaction.member.voice.channel) {
        return interaction.reply({ content: 'You need to be in a voice channel!', flags: 64 });
      }

      const queue = client.queues.get(interaction.guild.id);
      if (!queue || !queue.searchResults) {
        return interaction.reply({ content: 'No search results found!', flags: 64 });
      }

      const selectedIndex = parseInt(interaction.values[0]);
      const selectedTrack = queue.searchResults[selectedIndex];
      
      if (!selectedTrack) {
        return interaction.reply({ content: 'Invalid selection!', flags: 64 });
      }

      // Add requester info
      selectedTrack.requester = interaction.user.id;

      if (!queue.current) {
        // Start playing immediately
        queue.current = selectedTrack;
        await queue.player.playTrack({ encodedTrack: selectedTrack.encoded });

        const embed = createNowPlayingEmbed(selectedTrack, 0, 100, false, queue.loop || 'none', queue.currentFilter || 'None');
        
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('music_pause').setEmoji('⏯').setStyle(1),
          new ButtonBuilder().setCustomId('music_skip').setEmoji('⏭').setStyle(1),
          new ButtonBuilder().setCustomId('music_loop').setEmoji('🔁').setStyle(1),
          new ButtonBuilder().setCustomId('music_stop').setEmoji('⏹').setStyle(4)
        );

        await interaction.update({ content: null, embeds: [embed], components: [row] });
      } else {
        // Add to queue
        queue.tracks.push(selectedTrack);
        
        const embed = new EmbedBuilder()
          .setColor(0x0099FF)
          .setTitle('Added to Queue')
          .setDescription(`**${selectedTrack.info.title}** by ${selectedTrack.info.author}`)
          .setThumbnail(selectedTrack.info.artworkUrl || null)
          .addFields(
            { name: 'Position in Queue', value: `${queue.tracks.length}`, inline: true },
            { name: 'Duration', value: formatDuration(selectedTrack.info.length), inline: true }
          );

        await interaction.update({ content: null, embeds: [embed], components: [] });
      }

      // Clean up search results
      delete queue.searchResults;

    } catch (error) {
      console.error('Error in select_song:', error);
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({ content: 'Error processing your selection!', flags: 64 });
      }
    }
  },
};

function formatDuration(ms) {
  const seconds = Math.floor((ms / 1000) % 60);
  const minutes = Math.floor((ms / 1000 / 60) % 60);
  const hours = Math.floor(ms / 1000 / 3600);
  return `${hours ? `${hours}:` : ''}${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}
