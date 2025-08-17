const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('stop')
    .setDescription('Stop playback and clear the queue.'),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue) return interaction.reply({ content: 'Nothing is playing.', flags: 64 });

    // Clear any intervals
    if (queue.updater) {
      clearInterval(queue.updater);
      queue.updater = null;
    }

    // Stop the player and disconnect
    try {
      if (queue.player) {
        queue.player.destroy();
      }
      // Use Shoukaku to leave voice channel
      client.shoukaku.leaveVoiceChannel(interaction.guild.id);
    } catch (error) {
      console.error('Error disconnecting:', error);
    }

    // Clean up queue
    client.queues.delete(interaction.guild.id);
    
    // Remove from currently playing stats
    client.stats.removeCurrentlyPlaying(interaction.guild.id);
    
    await interaction.reply({ content: '⏹️ Stopped playback and disconnected from voice channel.' });
  },
};
