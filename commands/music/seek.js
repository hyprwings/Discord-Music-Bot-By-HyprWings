const { SlashCommandBuilder } = require('discord.js');
const { createNowPlayingEmbed } = require('../../utils/embedUtils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('seek')
    .setDescription('Seek to a position in the current song.')
    .addIntegerOption(option => option.setName('seconds').setDescription('Position in seconds').setRequired(true)),
  async execute(interaction, client) {
    await interaction.deferReply();
    
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) return interaction.editReply({ content: 'Nothing is playing.' });
    if (queue.current.info.isStream) return interaction.editReply({ content: 'Cannot seek in live streams.' });

    const seconds = interaction.options.getInteger('seconds');
    if (seconds < 0 || seconds * 1000 > queue.current.info.length) return interaction.editReply({ content: 'Invalid seek position.' });

    await queue.player.seekTo(seconds * 1000);

    if (queue.nowPlayingMessage) {
      const embed = createNowPlayingEmbed(queue.current, seconds * 1000, queue.volume, queue.paused, queue.loopMode, queue.currentFilter);
      await queue.nowPlayingMessage.edit({ embeds: [embed] });
    }

    return interaction.editReply({ content: `Seeked to ${seconds} seconds.` });
  },
};
