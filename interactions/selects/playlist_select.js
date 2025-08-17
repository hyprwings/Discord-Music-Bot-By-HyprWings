const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const PLAYLISTS_DIR = path.join(__dirname, '../../../../data/playlists');

function getGuildPlaylistPath(guildId) {
  return path.join(PLAYLISTS_DIR, `${guildId}.json`);
}

module.exports = {
  customId: 'playlist_select',
  async execute(interaction, client) {
    try {
      const guildId = interaction.guild.id;
      const playlistName = interaction.values[0];
      const playlistPath = getGuildPlaylistPath(guildId);
      
      if (!fs.existsSync(playlistPath)) {
        return interaction.reply({ content: 'No playlists found!', flags: 64 });
      }

      const playlists = JSON.parse(fs.readFileSync(playlistPath, 'utf8'));
      const songs = playlists[playlistName];

      if (!songs) {
        return interaction.reply({ content: 'Playlist not found!', flags: 64 });
      }

      if (!songs.length) {
        return interaction.reply({ content: 'Playlist is empty!', flags: 64 });
      }

      const embed = new EmbedBuilder()
        .setColor(0x0099FF)
        .setTitle(`🎵 ${playlistName}`)
        .setDescription(songs.slice(0, 20).map((s, i) => `${i + 1}. ${s}`).join('\n') + (songs.length > 20 ? `\n...and ${songs.length - 20} more` : ''))
        .addFields(
          { name: 'Total Songs', value: songs.length.toString(), inline: true },
          { name: 'Server', value: interaction.guild.name, inline: true }
        );

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`playlist_play_${playlistName}`)
          .setLabel('Play Playlist')
          .setEmoji('▶️')
          .setStyle('Success'),
        new ButtonBuilder()
          .setCustomId(`playlist_shuffle_${playlistName}`)
          .setLabel('Shuffle & Play')
          .setEmoji('🔀')
          .setStyle('Primary')
      );

      await interaction.update({ embeds: [embed], components: [row] });

    } catch (error) {
      console.error('Error in playlist_select:', error);
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({ content: 'Error processing your selection!', flags: 64 });
      }
    }
  },
};
