const { EmbedBuilder, ActionRowBuilder, ButtonBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const PLAYLISTS_DIR = path.join(__dirname, '../../../../data/playlists');

function getGuildPlaylistPath(guildId) {
  return path.join(PLAYLISTS_DIR, `${guildId}.json`);
}

module.exports = {
  customId: 'playlist_actions',
  async execute(interaction, client) {
    try {
      await interaction.deferReply();
      
      const isPlayAction = interaction.customId.startsWith('playlist_play_');
      const isShuffle = interaction.customId.startsWith('playlist_shuffle_');
      const playlistName = interaction.customId.replace(isPlayAction ? 'playlist_play_' : 'playlist_shuffle_', '');
      
      const guildId = interaction.guild.id;
      const playlistPath = getGuildPlaylistPath(guildId);
      
      if (!fs.existsSync(playlistPath)) {
        return interaction.editReply({ content: 'No playlists found!' });
      }

      const playlists = JSON.parse(fs.readFileSync(playlistPath, 'utf8'));
      let urls = playlists[playlistName];

      if (!urls || !urls.length) {
        return interaction.editReply({ content: 'Playlist is empty or not found!' });
      }

      // Check voice channel
      const voiceChannel = interaction.member.voice.channel;
      if (!voiceChannel) {
        return interaction.editReply({ content: 'You need to be in a voice channel!' });
      }

      const permissions = voiceChannel.permissionsFor(client.user);
      if (!permissions.has('Connect') || !permissions.has('Speak')) {
        return interaction.editReply({ content: 'I need permissions to join and speak!' });
      }

      // Shuffle if requested
      if (isShuffle) {
        urls = [...urls].sort(() => Math.random() - 0.5);
      }

      // Get or create queue
      let queue = client.queues.get(interaction.guild.id);
      if (!queue) {
        let player = client.shoukaku.players.get(interaction.guild.id);
        if (!player) {
          try {
            player = await client.shoukaku.joinVoiceChannel({
              guildId: interaction.guild.id,
              channelId: voiceChannel.id,
              shardId: 0,
            });
          } catch (error) {
            if (error.message.includes('already have an existing connection')) {
              player = client.shoukaku.players.get(interaction.guild.id);
              if (!player) {
                return interaction.editReply({ content: 'Connection error. Please try again.' });
              }
            } else {
              throw error;
            }
          }
        }

        queue = {
          guild: interaction.guild,
          textChannel: interaction.channel,
          voiceChannel: voiceChannel,
          player,
          tracks: [],
          current: null,
          volume: 100,
          paused: false,
          loopMode: 0,
          autoplay: false,
          votes: new Set(),
          nowPlayingMessage: null,
          timeout: null,
          idleTimeout: null,
          updater: null,
          currentFilter: 'none',
        };

        client.queues.set(interaction.guild.id, queue);

        // Player events
        const { createNowPlayingEmbed } = require('../../utils/embedUtils');

        player.on('start', async () => {
          // Clear any existing updater
          if (queue.updater) {
            clearInterval(queue.updater);
            queue.updater = null;
          }

          const embed = createNowPlayingEmbed(queue.current, 0, queue.volume, queue.paused, queue.loopMode, queue.currentFilter);
          const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('music_pause').setEmoji('⏯').setStyle('Primary'),
            new ButtonBuilder().setCustomId('music_skip').setEmoji('⏭').setStyle('Primary'),
            new ButtonBuilder().setCustomId('music_loop').setEmoji('🔁').setStyle('Primary'),
            new ButtonBuilder().setCustomId('music_stop').setEmoji('⏹').setStyle('Danger')
          );
          const message = await queue.textChannel.send({ embeds: [embed], components: [row] });
          queue.nowPlayingMessage = message;

          // Start progress updater
          queue.updater = setInterval(async () => {
            if (queue.paused || !queue.current) return;
            try {
              const updatedEmbed = createNowPlayingEmbed(queue.current, queue.player.position, queue.volume, queue.paused, queue.loopMode, queue.currentFilter);
              await message.edit({ embeds: [updatedEmbed] });
            } catch (error) {
              if (error.code === 10008) {
                // Message deleted
                clearInterval(queue.updater);
                queue.updater = null;
              } else {
                console.error('Error updating now playing message:', error);
              }
            }
          }, 3000); // Update every 3 seconds
        });

        player.on('end', () => handleTrackEnd(queue, client));
        player.on('exception', (data) => {
          console.error('Track exception:', data);
          queue.textChannel.send({ content: 'An error occurred while playing the track.' });
          handleTrackEnd(queue, client);
        });
        player.on('stuck', (data) => {
          console.warn('Track stuck:', data);
          handleTrackEnd(queue, client);
        });
      }

      // Get node for searching
      const node = client.shoukaku.getIdealNode();
      if (!node) {
        return interaction.editReply({ content: 'No Lavalink nodes available. Please try again later.' });
      }

      let addedCount = 0;
      const totalSongs = urls.length;

      // Process each URL in the playlist
      for (const url of urls) {
        try {
          const isUrl = (str) => {
            try {
              new URL(str);
              return true;
            } catch {
              return false;
            }
          };

          const searchQuery = isUrl(url) ? url : `ytsearch:${url}`;
          const result = await node.rest.resolve(searchQuery);

          let tracks = [];
          if (result && result.data && Array.isArray(result.data)) {
            tracks = result.data;
          } else if (result && result.tracks) {
            tracks = result.tracks;
          } else if (result && Array.isArray(result)) {
            tracks = result;
          }

          if (tracks && tracks.length > 0) {
            const track = tracks[0];
            track.requester = interaction.user.id;
            queue.tracks.push(track);
            addedCount++;
          }
        } catch (error) {
          console.error(`Error processing ${url}:`, error);
        }
      }

      if (addedCount === 0) {
        return interaction.editReply({ content: 'No valid songs found in this playlist.' });
      }

      // Start playing if nothing is currently playing
      if (!queue.current) {
        await playNext(queue, client);
      }

      const embed = new EmbedBuilder()
        .setColor(0x00FF00)
        .setTitle(isShuffle ? '🔀 Playlist Shuffled & Playing' : '▶️ Playlist Playing')
        .setDescription(`Successfully loaded **${addedCount}** out of **${totalSongs}** songs from playlist **${playlistName}**`)
        .addFields(
          { name: 'Playlist', value: playlistName, inline: true },
          { name: 'Songs Added', value: `${addedCount}/${totalSongs}`, inline: true },
          { name: 'Mode', value: isShuffle ? 'Shuffled' : 'Normal', inline: true },
          { name: 'Status', value: queue.current ? 'Added to queue' : 'Now playing', inline: true }
        );

      return interaction.editReply({ embeds: [embed] });

    } catch (error) {
      console.error('Error in playlist play button:', error);
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({ content: 'Error playing playlist!', flags: 64 });
      } else {
        await interaction.editReply({ content: 'Error playing playlist!' });
      }
    }
  },
};

async function playNext(queue, client) {
  if (queue.tracks.length === 0) {
    try {
      if (queue.player) {
        queue.player.destroy();
      }
      client.shoukaku.leaveVoiceChannel(queue.guild.id);
    } catch (error) {
      console.error('Error disconnecting:', error);
    }
    queue.textChannel.send({ content: 'Queue ended. Disconnected.' });
    client.queues.delete(queue.guild.id);
    return;
  }

  queue.current = queue.tracks.shift();
  await queue.player.playTrack({ encodedTrack: queue.current.encoded });
}

async function handleTrackEnd(queue, client) {
  if (queue.updater) {
    clearInterval(queue.updater);
    queue.updater = null;
  }
  const ended = queue.current;
  queue.votes.clear();

  if (queue.loopMode === 1) {
    queue.current = ended;
    await queue.player.playTrack({ encodedTrack: ended.encoded });
  } else if (queue.loopMode === 2) {
    queue.tracks.push(ended);
    await playNext(queue, client);
  } else {
    await playNext(queue, client);
  }
}
