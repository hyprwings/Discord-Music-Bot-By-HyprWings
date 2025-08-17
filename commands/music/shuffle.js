const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('shuffle')
    .setDescription('Shuffle the queue.'),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || queue.tracks.length < 2) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Not enough tracks to shuffle (need at least 2).')], 
      flags: 64 
    });

    try {
      queue.tracks = queue.tracks.sort(() => Math.random() - 0.5);
      return interaction.reply({ 
        embeds: [new EmbedBuilder()
          .setColor(0x00FF00)
          .setDescription(`🔀 Queue shuffled! **${queue.tracks.length}** tracks randomized.`)] 
      });
    } catch (error) {
      console.error('Error shuffling queue:', error);
      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Error shuffling queue.')], 
        flags: 64 
      });
    }
  },
};
