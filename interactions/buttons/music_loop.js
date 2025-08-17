const { createNowPlayingEmbed } = require('../../utils/embedUtils');
const { ButtonBuilder, ActionRowBuilder } = require('discord.js');

module.exports = {
  customId: 'music_loop',
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) {
      return interaction.reply({ content: 'Nothing is playing.', flags: 64 });
    }

    try {
      // Toggle loop mode (0 = none, 1 = track, 2 = queue)
      queue.loopMode = (queue.loopMode + 1) % 3;

      const embed = createNowPlayingEmbed(queue.current, queue.player.position, queue.volume, queue.paused, queue.loopMode, queue.currentFilter);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('music_pause').setEmoji('⏯').setStyle('Primary'),
        new ButtonBuilder().setCustomId('music_skip').setEmoji('⏭').setStyle('Primary'),
        new ButtonBuilder().setCustomId('music_loop').setEmoji('🔁').setStyle('Primary'),
        new ButtonBuilder().setCustomId('music_stop').setEmoji('⏹').setStyle('Danger')
      );

      await interaction.update({ embeds: [embed], components: [row] });
    } catch (error) {
      console.error('Error updating loop:', error);
      await interaction.reply({ content: 'Error updating loop mode.', flags: 64 });
    }
  },
};
