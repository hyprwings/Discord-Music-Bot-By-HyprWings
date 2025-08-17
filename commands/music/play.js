const { SlashCommandBuilder, ActionRowBuilder, StringSelectMenuBuilder, EmbedBuilder, ComponentType, ButtonBuilder } = require('discord.js');
const { createAddedToQueueEmbed, createNowPlayingEmbed } = require('../../utils/embedUtils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('play')
    .setDescription('Play a song or playlist.')
    .addStringOption(option => option.setName('query').setDescription('YouTube URL or search keywords').setRequired(true)),
  async execute(interaction, client) {
    await interaction.deferReply();
    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) return interaction.editReply({ content: 'You need to be in a voice channel!', flags: 64 });

    const permissions = voiceChannel.permissionsFor(client.user);
    if (!permissions.has('Connect') || !permissions.has('Speak')) return interaction.editReply({ content: 'I need permissions to join and speak!', flags: 64 });

    const query = interaction.options.getString('query');
    let queue = client.queues.get(interaction.guild.id);

    if (!queue) {
      // Check if there's already a player
      let player = client.shoukaku.players.get(interaction.guild.id);
      
      if (!player) {
        // Only create connection if no player exists
        try {
          player = await client.shoukaku.joinVoiceChannel({
            guildId: interaction.guild.id,
            channelId: voiceChannel.id,
            shardId: 0,
          });
        } catch (error) {
          if (error.message.includes('already have an existing connection')) {
            // If connection exists, get the existing player
            player = client.shoukaku.players.get(interaction.guild.id);
            if (!player) {
              return interaction.editReply({ content: 'Connection error. Please try again.', flags: 64 });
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
        loopMode: 0, // 0: off, 1: track, 2: queue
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
      player.on('start', () => sendNowPlaying(queue));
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

    const isUrl = (str) => {
      try {
        new URL(str);
        return true;
      } catch {
        return false;
      }
    };

    // Get available node for searching
    const node = client.shoukaku.getIdealNode();
    if (!node) {
      return interaction.editReply({ content: 'No Lavalink nodes available. Please try again later.' });
    }

    try {
      const searchQuery = isUrl(query) ? query : `ytsearch:${query}`;
      console.log(`Searching for: ${searchQuery}`);
      
      const result = await node.rest.resolve(searchQuery);
      console.log('Full search result:', JSON.stringify(result, null, 2));

      // Handle different possible response structures for Lavalink v4
      let tracks = [];
      let playlistInfo = null;
      
      if (result && result.data && Array.isArray(result.data)) {
        // Lavalink v4 format: tracks are directly in data array
        tracks = result.data;
        playlistInfo = result.playlistInfo;
      } else if (result && result.tracks) {
        // Older format: tracks in tracks property
        tracks = result.tracks;
        playlistInfo = result.playlistInfo;
      } else if (result && Array.isArray(result)) {
        // Direct array format
        tracks = result;
      }

      console.log(`Found ${tracks.length} tracks`);

      if (!tracks || tracks.length === 0) {
        return interaction.editReply({ content: 'No results found.' });
      }

      if (!isUrl(query)) {
        const top5 = tracks.slice(0, 5);
        const options = top5.map((track, i) => {
          const prefix = `${i + 1}. `;
          const maxTitleLength = 100 - prefix.length;
          const truncatedTitle = track.info.title.length > maxTitleLength 
            ? track.info.title.slice(0, maxTitleLength - 3) + '...'
            : track.info.title;
          
          return {
            label: `${prefix}${truncatedTitle}`,
            value: i.toString(),
            description: track.info.author.slice(0, 100), // Description can be up to 100 chars
          };
        });

        // Store search results in queue for select handler
        queue.searchResults = top5;

        const row = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('select_song')
            .setPlaceholder('Select a song')
            .addOptions(options)
        );

        return interaction.editReply({ content: 'Choose a song:', components: [row] });
      } else {
        tracks.forEach(t => t.requester = interaction.user.id);
        
        if (playlistInfo && playlistInfo.name) {
          queue.tracks.push(...tracks);
          await interaction.editReply({ content: `Added playlist **${playlistInfo.name}** (${tracks.length} tracks) to queue.` });
        } else {
          queue.tracks.push(tracks[0]);
          const embed = createAddedToQueueEmbed(tracks[0]);
          await interaction.editReply({ embeds: [embed] });
        }
        if (!queue.current) await playNext(queue, client);
      }
    } catch (error) {
      console.error('Search error:', error);
      return interaction.editReply({ content: 'An error occurred while searching. Please try again.' });
    }
  },
};

async function playNext(queue, client) {
  if (queue.tracks.length === 0) {
    if (queue.autoplay && queue.current) {
      // Autoplay related resolver examples:
      // 1. Basic: Search for author - title to find similar.
      // 2. Append 'mix' or 'playlist' for YouTube mixes: `${queue.current.info.title} mix`
      // 3. Use current track URI to find related: but since no API, search `related to ${queue.current.info.title}`
      // Here using basic example.
      try {
        const node = client.shoukaku.getIdealNode();
        if (node) {
          const relatedQuery = `ytsearch:${queue.current.info.author} - ${queue.current.info.title}`;
          const result = await node.rest.resolve(relatedQuery);
          
          let tracks = [];
          if (result && result.data && Array.isArray(result.data)) {
            // Lavalink v4 format
            tracks = result.data;
          } else if (result && result.tracks) {
            // Older format
            tracks = result.tracks;
          }
          
          if (tracks && tracks.length > 0) {
            const nextTrack = tracks.find(t => t.info.uri !== queue.current.info.uri);
            if (nextTrack) {
              nextTrack.requester = 'autoplay';
              queue.current = nextTrack;
              await queue.player.playTrack({ encodedTrack: nextTrack.encoded });
              return;
            }
          }
        }
      } catch (error) {
        console.error('Autoplay error:', error);
      }
    }
    
    try {
      // Destroy the player and disconnect
      if (queue.player) {
        queue.player.destroy();
      }
      
      // Leave voice channel using Shoukaku
      client.shoukaku.leaveVoiceChannel(queue.guild.id);
    } catch (error) {
      console.error('Error disconnecting:', error);
    }
    queue.textChannel.send({ content: 'Queue ended. Disconnected.' });
    client.queues.delete(queue.guild.id);
    // Remove from currently playing when queue ends
    client.stats.removeCurrentlyPlaying(queue.guild.id);
    return;
  }

  queue.current = queue.tracks.shift();
  await queue.player.playTrack({ encodedTrack: queue.current.encoded });
  
  // Track stats
  client.stats.incrementSongsPlayed();
  client.stats.setCurrentlyPlaying(queue.guild.id, queue.current);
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
    // Still playing same song, no need to update stats
  } else if (queue.loopMode === 2) {
    queue.tracks.push(ended);
    await playNext(queue, client);
  } else {
    // If no more tracks, remove from currently playing
    if (queue.tracks.length === 0) {
      client.stats.removeCurrentlyPlaying(queue.guild.id);
    }
    await playNext(queue, client);
  }
}

async function sendNowPlaying(queue) {
  // Clear any existing updater first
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
  }, 3000); // Update every 3 seconds for better responsiveness

  // Reaction-based voting for skip
  await message.react('⏭');

  const collector = message.createReactionCollector({
    filter: (reaction, user) => reaction.emoji.name === '⏭' && !user.bot,
    time: queue.current.info.length,
  });

  collector.on('collect', (reaction, user) => {
    if (queue.votes.has(user.id)) return;
    queue.votes.add(user.id);
    const required = Math.ceil((queue.voiceChannel.members.size - 1) / 2);
    if (queue.votes.size >= required) {
      queue.player.stopTrack();
      collector.stop();
    } else {
      queue.textChannel.send({ content: `Vote to skip: ${queue.votes.size}/${required}` });
    }
  });
}

function autoDeleteMessage(interaction, seconds) {
  if (seconds > 0) {
    setTimeout(() => interaction.deleteReply().catch(() => {}), seconds * 1000);
  }
}
