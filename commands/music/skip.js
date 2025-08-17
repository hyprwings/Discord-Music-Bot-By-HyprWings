const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('skip')
    .setDescription('Skip the current song.'),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Nothing is playing.')], 
      flags: 64 
    });

    const isRequester = queue.current.requester === interaction.user.id;

    if (isRequester || queue.voiceChannel.members.size <= 2) {
      try {
        await queue.player.stopTrack();
        return interaction.reply({ 
          embeds: [new EmbedBuilder().setColor(0x00FF00).setDescription('⏭️ Skipped the current song.')] 
        });
      } catch (error) {
        console.error('Error skipping track:', error);
        return interaction.reply({ 
          embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Error skipping the track.')], 
          flags: 64 
        });
      }
    } else {
      queue.votes.add(interaction.user.id);
      const required = Math.ceil((queue.voiceChannel.members.size - 1) / 2);
      if (queue.votes.size >= required) {
        try {
          await queue.player.stopTrack();
          return interaction.reply({ 
            embeds: [new EmbedBuilder().setColor(0x00FF00).setDescription('⏭️ Skip vote passed! Skipping...')] 
          });
        } catch (error) {
          console.error('Error skipping track:', error);
          return interaction.reply({ 
            embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Error skipping the track.')], 
            flags: 64 
          });
        }
      } else {
        return interaction.reply({ 
          embeds: [new EmbedBuilder().setColor(0x0099FF).setDescription(`🗳️ Voted to skip (${queue.votes.size}/${required})`)] 
        });
      }
    }
  },
};
