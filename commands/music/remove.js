const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('remove')
    .setDescription('Remove a song from the queue.')
    .addIntegerOption(option => option.setName('index').setDescription('Queue position').setRequired(true)),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ No queue found.')], 
      flags: 64 
    });

    const index = interaction.options.getInteger('index') - 1;
    if (index < 0 || index >= queue.tracks.length) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription(`❌ Invalid index. Valid range: 1-${queue.tracks.length}`)], 
      flags: 64 
    });

    try {
      const removed = queue.tracks.splice(index, 1)[0];
      return interaction.reply({ 
        embeds: [new EmbedBuilder()
          .setColor(0xFFA500)
          .setDescription(`🗑️ Removed **${removed.info.title}** from the queue.`)] 
      });
    } catch (error) {
      console.error('Error removing track:', error);
      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Error removing track from queue.')], 
        flags: 64 
      });
    }
  },
};
