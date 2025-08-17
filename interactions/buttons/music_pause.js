const { ButtonBuilder, ActionRowBuilder } = require('discord.js');
const { createNowPlayingEmbed } = require('../../utils/embedUtils');

module.exports = {
  customId: 'music_pause',
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) {
      return interaction.reply({ content: 'Nothing is playing.', flags: 64 });
    }

    try {
      const currentlyPaused = queue.player.paused;
      
      if (currentlyPaused) {
        // Resume
        await queue.player.setPaused(false);
        queue.paused = false;
        
        // Restart the progress updater
        if (queue.updater) clearInterval(queue.updater);
        queue.updater = setInterval(async () => {
          if (queue.paused || !queue.current) return;
          try {
            const updatedEmbed = createNowPlayingEmbed(queue.current, queue.player.position, queue.volume, queue.paused, queue.loopMode, queue.currentFilter);
            await interaction.message.edit({ embeds: [updatedEmbed] });
          } catch (error) {
            if (error.code === 10008) clearInterval(queue.updater);
          }
        }, 5000);
        
        // Clear idle timeout if it exists
        if (queue.idleTimeout) {
          clearTimeout(queue.idleTimeout);
          queue.idleTimeout = null;
        }
      } else {
        // Pause
        await queue.player.setPaused(true);
        queue.paused = true;
        
        // Clear the progress updater
        if (queue.updater) {
          clearInterval(queue.updater);
          queue.updater = null;
        }
        
        // Set idle timeout
        queue.idleTimeout = setTimeout(async () => {
          try {
            await queue.player.connection.disconnect();
            queue.textChannel.send({ content: 'Disconnected due to idle playback.' });
            client.queues.delete(interaction.guild.id);
          } catch (error) {
            console.error('Error disconnecting:', error);
          }
        }, 600000);
      }

      const embed = createNowPlayingEmbed(queue.current, queue.player.position, queue.volume, queue.paused, queue.loopMode, queue.currentFilter);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('music_pause').setEmoji('⏯').setStyle('Primary'),
        new ButtonBuilder().setCustomId('music_skip').setEmoji('⏭').setStyle('Primary'),
        new ButtonBuilder().setCustomId('music_loop').setEmoji('🔁').setStyle('Primary'),
        new ButtonBuilder().setCustomId('music_stop').setEmoji('⏹').setStyle('Danger')
      );

      await interaction.update({ embeds: [embed], components: [row] });
    } catch (error) {
      console.error('Error with pause/resume:', error);
      await interaction.reply({ content: 'Error with pause/resume.', flags: 64 });
    }
  },
};
