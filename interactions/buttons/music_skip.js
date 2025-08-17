
module.exports = {
  customId: 'music_skip',
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) {
      return interaction.reply({ content: 'Nothing is playing.', flags: 64 });
    }

    // Anyone can skip now (no DJ role restrictions)
    const voiceChannelMembers = queue.voiceChannel.members.size;
    
    // If only bot and user, or user is requester, skip immediately
    if (voiceChannelMembers <= 2 || queue.current.requester === interaction.user.id) {
      try {
        await queue.player.stopTrack();
        await interaction.update({ content: 'Skipped.', embeds: [], components: [] });
      } catch (error) {
        console.error('Error skipping track:', error);
        await interaction.reply({ content: 'Error skipping track.', flags: 64 });
      }
    } else {
      // Voting system
      if (!queue.votes) queue.votes = new Set();
      
      queue.votes.add(interaction.user.id);
      const required = Math.ceil((voiceChannelMembers - 1) / 2);
      
      if (queue.votes.size >= required) {
        try {
          await queue.player.stopTrack();
          await interaction.update({ content: 'Skip vote passed.', embeds: [], components: [] });
        } catch (error) {
          console.error('Error skipping track:', error);
          await interaction.reply({ content: 'Error skipping track.', flags: 64 });
        }
      } else {
        await interaction.reply({ 
          content: `Voted to skip (${queue.votes.size}/${required}).`, 
          flags: 64 
        });
      }
    }
  },
};
