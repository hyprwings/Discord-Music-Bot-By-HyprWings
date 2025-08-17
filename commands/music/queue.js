const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { createQueueEmbed } = require('../../utils/embedUtils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('queue')
    .setDescription('Show the current queue.'),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ No queue found.')], 
      flags: 64 
    });

    try {
      const embed = createQueueEmbed(queue);
      return interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Error displaying queue:', error);
      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Error displaying queue.')], 
        flags: 64 
      });
    }
  },
};
