const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('loop')
    .setDescription('Toggle loop mode.')
    .addStringOption(option => option.setName('mode').setDescription('off, track, queue').addChoices(
      { name: 'off', value: '0' },
      { name: 'track', value: '1' },
      { name: 'queue', value: '2' }
    ).setRequired(true)),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ No queue found.')], 
      flags: 64 
    });

    try {
      const mode = parseInt(interaction.options.getString('mode'));
      queue.loopMode = mode;
      const modes = ['off', 'track', 'queue'];
      const emojis = ['❌', '🔂', '🔁'];
      
      return interaction.reply({ 
        embeds: [new EmbedBuilder()
          .setColor(0x00FF00)
          .setDescription(`${emojis[mode]} Loop mode set to **${modes[mode]}**.`)] 
      });
    } catch (error) {
      console.error('Error setting loop mode:', error);
      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Error setting loop mode.')], 
        flags: 64 
      });
    }
  },
};
