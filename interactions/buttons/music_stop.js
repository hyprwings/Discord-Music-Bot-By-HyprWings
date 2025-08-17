
module.exports = {
  customId: 'music_stop',
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) {
      return interaction.reply({ content: 'Nothing is playing.', flags: 64 });
    }

    // Clear the queue and stop the player
    queue.tracks = [];
    queue.current = null;
    
    // Clear any active intervals
    if (queue.updater) {
      clearInterval(queue.updater);
      queue.updater = null;
    }

    try {
      await queue.player.stopTrack();
      
      // Destroy the player and disconnect
      if (queue.player) {
        queue.player.destroy();
      }
      
      // Leave voice channel using Shoukaku
      client.shoukaku.leaveVoiceChannel(interaction.guild.id);
      
      client.queues.delete(interaction.guild.id);
      
      await interaction.update({ content: 'Stopped and disconnected.', embeds: [], components: [] });
    } catch (error) {
      console.error('Error stopping player:', error);
      await interaction.reply({ content: 'Error stopping the player.', flags: 64 });
    }
  },
};
