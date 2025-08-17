const { SlashCommandBuilder } = require('discord.js');
const { createNowPlayingEmbed } = require('../../utils/embedUtils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('volume')
    .setDescription('Set the playback volume.')
    .addIntegerOption(option => option.setName('level').setDescription('Volume level (1-200)').setRequired(true)),
  async execute(interaction, client) {
    await interaction.deferReply();
    
    const queue = client.queues.get(interaction.guild.id);
    if (!queue) return interaction.editReply({ content: 'Nothing is playing.' });

    const vol = interaction.options.getInteger('level');
    if (vol < 1 || vol > 200) return interaction.editReply({ content: 'Volume must be between 1 and 200.' });

    await queue.player.setVolume(vol / 100); // Lavalink v4 uses 0.0 - 1.0 scale
    queue.volume = vol;

    if (queue.nowPlayingMessage) {
      const embed = createNowPlayingEmbed(queue.current, queue.player.position, vol, queue.paused, queue.loopMode, queue.currentFilter);
      await queue.nowPlayingMessage.edit({ embeds: [embed] });
    }

    return interaction.editReply({ content: `Volume set to ${vol}%.` });
  },
};
