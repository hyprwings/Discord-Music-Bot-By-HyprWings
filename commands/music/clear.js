const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Clear the queue.'),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ No queue found.')], 
      flags: 64 
    });

    if (queue.tracks.length === 0) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Queue is already empty.')], 
      flags: 64 
    });

    try {
      const clearedCount = queue.tracks.length;
      queue.tracks = [];
      return interaction.reply({ 
        embeds: [new EmbedBuilder()
          .setColor(0x00FF00)
          .setDescription(`🧹 Queue cleared! Removed **${clearedCount}** tracks.`)] 
      });
    } catch (error) {
      console.error('Error clearing queue:', error);
      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Error clearing queue.')], 
        flags: 64 
      });
    }
  },
};
