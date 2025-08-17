const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { createNowPlayingEmbed } = require('../../utils/embedUtils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('nowplaying')
    .setDescription('Show the currently playing song.'),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) return interaction.reply({ 
      embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Nothing is playing.')], 
      flags: 64 
    });

    try {
      const embed = createNowPlayingEmbed(queue.current, queue.player.position, queue.volume, queue.paused, queue.loopMode, queue.currentFilter);
      return interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Error displaying now playing:', error);
      return interaction.reply({ 
        embeds: [new EmbedBuilder().setColor(0xFF0000).setDescription('❌ Error displaying current song.')], 
        flags: 64 
      });
    }
  },
};
