const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { createNowPlayingEmbed } = require('../../utils/embedUtils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pause')
    .setDescription('Pause the current playback.'),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Nothing is playing.')], 
      flags: 64 
    });

    if (queue.paused) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Playback is already paused.')], 
      flags: 64 
    });

    try {
      await queue.player.setPaused(true);
      queue.paused = true;

      if (queue.updater) {
        clearInterval(queue.updater);
        queue.updater = null;
      }

      // Start idle timeout
      queue.idleTimeout = setTimeout(async () => {
        try {
          if (queue.player) {
            queue.player.destroy();
          }
          client.shoukaku.leaveVoiceChannel(interaction.guild.id);
          queue.textChannel.send({ content: 'Disconnected due to idle playback.' });
          client.queues.delete(interaction.guild.id);
        } catch (error) {
          console.error('Error disconnecting during idle timeout:', error);
        }
      }, 600000); // 10 minutes

      if (queue.nowPlayingMessage) {
        const embed = createNowPlayingEmbed(queue.current, queue.player.position, queue.volume, true, queue.loopMode, queue.currentFilter);
        await queue.nowPlayingMessage.edit({ embeds: [embed] });
      }

      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xFFA500).setDescription('⏸️ Playback paused.')] 
      });
    } catch (error) {
      console.error('Error pausing track:', error);
      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Error pausing playback.')], 
        flags: 64 
      });
    }
  },
};
