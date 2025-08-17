const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { createNowPlayingEmbed } = require('../../utils/embedUtils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('resume')
    .setDescription('Resume the paused playback.'),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Nothing is playing.')], 
      flags: 64 
    });
    if (!queue.paused) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Playback is not paused.')], 
      flags: 64 
    });

    try {
      await queue.player.setPaused(false);
      queue.paused = false;

      if (queue.idleTimeout) {
        clearTimeout(queue.idleTimeout);
        queue.idleTimeout = null;
      }

      if (queue.nowPlayingMessage) {
        const embed = createNowPlayingEmbed(queue.current, queue.player.position, queue.volume, false, queue.loopMode, queue.currentFilter);
        await queue.nowPlayingMessage.edit({ embeds: [embed] });
      }

      // Restart updater
      if (queue.nowPlayingMessage) {
        queue.updater = setInterval(async () => {
          if (queue.paused || !queue.current) return;
          try {
            const updatedEmbed = createNowPlayingEmbed(queue.current, queue.player.position, queue.volume, queue.paused, queue.loopMode, queue.currentFilter);
            await queue.nowPlayingMessage.edit({ embeds: [updatedEmbed] });
          } catch (error) {
            if (error.code === 10008) {
              clearInterval(queue.updater);
              queue.updater = null;
            } else {
              console.error('Error updating now playing message:', error);
            }
          }
        }, 3000);
      }

      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0x00FF00).setDescription('▶️ Playback resumed.')] 
      });
    } catch (error) {
      console.error('Error resuming track:', error);
      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Error resuming playback.')], 
        flags: 64 
      });
    }
  },
};
