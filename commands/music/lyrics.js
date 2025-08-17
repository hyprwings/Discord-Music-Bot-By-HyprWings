const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const axios = require('axios');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('lyrics')
    .setDescription('Get lyrics for the current song.'),
  async execute(interaction, client) {
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) return interaction.reply({ content: 'Nothing is playing.', flags: 64 });

    const title = queue.current.info.title;
    const artist = queue.current.info.author;

    try {
      const response = await axios.get(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`);
      const lyrics = response.data.lyrics;

      if (!lyrics) return interaction.reply({ content: 'No lyrics found.', flags: 64 });

      const embed = new EmbedBuilder()
        .setColor(0x0099FF)
        .setTitle(`Lyrics for ${title} by ${artist}`)
        .setDescription(lyrics.slice(0, 4096)); // Discord limit

      return interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error(error);
      return interaction.reply({ content: 'Error fetching lyrics.', flags: 64 });
    }
  },
};
