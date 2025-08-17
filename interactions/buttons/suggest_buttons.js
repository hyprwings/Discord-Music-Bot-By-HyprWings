const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder } = require('discord.js');
const { createNowPlayingEmbed } = require('../../utils/embedUtils');

module.exports = {
  customId: 'suggest_buttons',
  async execute(interaction, client) {
    if (!interaction.isButton()) return;
    
    const customId = interaction.customId;
    if (!customId.startsWith('suggest_')) return;

    console.log(`Processing suggest button: ${customId}`); // Debug log

    try {
      await interaction.deferUpdate();
    } catch (error) {
      console.error('Error deferring update:', error);
      return;
    }

    const userId = interaction.user.id;
    const userSuggestions = client.suggestions?.get(userId);
    
    if (!userSuggestions && !customId.includes('new')) {
      return interaction.editReply({
        embeds: [new EmbedBuilder()
          .setColor(0xFF0000)
          .setTitle('❌ Suggestions Expired')
          .setDescription('Your suggestions have expired. Please use `/suggest` again.')
        ],
        components: []
      });
    }

    const voiceChannel = interaction.member.voice.channel;

    try {
      switch (customId) {
        case 'suggest_play_all':
          if (!voiceChannel) {
            return interaction.editReply({
              embeds: [new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('❌ Voice Channel Required')
                .setDescription('You need to be in a voice channel to play suggestions!')
              ]
            });
          }

          await playAllSuggestions(interaction, client, userSuggestions.suggestions, false);
          break;

        case 'suggest_shuffle_all':
          if (!voiceChannel) {
            return interaction.editReply({
              embeds: [new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('❌ Voice Channel Required')
                .setDescription('You need to be in a voice channel to play suggestions!')
              ]
            });
          }

          const shuffled = [...userSuggestions.suggestions].sort(() => Math.random() - 0.5);
          await playAllSuggestions(interaction, client, shuffled, true);
          break;

        case 'suggest_mood_play':
        case 'suggest_mood_queue':
          if (!voiceChannel) {
            return interaction.editReply({
              embeds: [new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('❌ Voice Channel Required')
                .setDescription('You need to be in a voice channel to play suggestions!')
              ]
            });
          }

          await playAllSuggestions(interaction, client, userSuggestions.suggestions, false, customId.includes('mood'));
          break;

        case 'suggest_new':
          await handleNewSuggestions(interaction, client, userSuggestions);
          break;

        default:
          console.log(`Unknown suggest button: ${customId}`);
          break;
      }
    } catch (error) {
      console.error('Error in suggest button handler:', error);
      try {
        await interaction.editReply({
          embeds: [new EmbedBuilder()
            .setColor(0xFF0000)
            .setTitle('❌ Button Error')
            .setDescription('Something went wrong with this button. Please try again.')
          ],
          components: []
        });
      } catch (replyError) {
        console.error('Error sending error message:', replyError);
      }
    }
  }
};

async function playAllSuggestions(interaction, client, suggestions, shuffled = false, isMood = false) {
  const actionText = shuffled ? 'Shuffling & Playing' : 'Playing';
  const emoji = shuffled ? '🔀' : '▶️';
  
  const embed = new EmbedBuilder()
    .setColor(shuffled ? 0x9D4EDD : 0x00FF00)
    .setTitle(`${emoji} ${actionText} All Suggestions`)
    .setDescription(`Adding **${suggestions.length}** songs to the queue${shuffled ? ' (shuffled)' : ''}...`)
    .addFields(
      suggestions.slice(0, 8).map((song, i) => ({
        name: `${i + 1}. ${song.title}`,
        value: `by ${song.artist}`,
        inline: true
      }))
    );

  if (suggestions.length > 8) {
    embed.addFields({
      name: `And ${suggestions.length - 8} more...`,
      value: 'All songs will be added to the queue!',
      inline: false
    });
  }

  embed.setFooter({ text: '🤖 AI Suggestions • Songs are being queued' });

  await interaction.editReply({ embeds: [embed], components: [] });

  // Queue all songs using direct music system integration
  const voiceChannel = interaction.member.voice.channel;
  
  for (const song of suggestions) {
    try {
      const ytSearchQuery = `ytsearch:${song.artist} ${song.title}`;
      
      // Get or create queue
      let queue = client.queues.get(interaction.guild.id);
      
      if (!queue) {
        // Check if there's already a player
        let player = client.shoukaku.players.get(interaction.guild.id);
        
        if (!player) {
          // Create player connection
          try {
            player = await client.shoukaku.joinVoiceChannel({
              guildId: interaction.guild.id,
              channelId: voiceChannel.id,
              shardId: 0,
            });
          } catch (connectionError) {
            console.error('Error connecting to voice channel:', connectionError);
            continue; // Skip this song and try next
          }
        }
        
        // Create new queue
        queue = {
          tracks: [],
          isPlaying: false,
          loop: 'off',
          loopMode: 0,
          player: player,
          textChannel: interaction.channel,
          voiceChannel: voiceChannel,
          guild: interaction.guild,
          votes: new Map(),
          autoplay: false,
          volume: 100,
          paused: false,
          currentFilter: 'None'
        };
        client.queues.set(interaction.guild.id, queue);
        
        // Set up player event listeners for proper queue handling
        player.on('start', () => sendNowPlaying(queue));
        player.on('end', reason => {
          if (reason.reason !== 'stopped') {
            handleTrackEnd(queue, client);
          }
        });
        player.on('stuck', () => {
          console.log('Player stuck, skipping track');
          queue.player.stopTrack();
        });
        player.on('closed', () => {
          console.log('Player connection closed');
          client.queues.delete(interaction.guild.id);
        });
      }

      // Search for the song
      const node = client.shoukaku.getIdealNode();
      if (!node) {
        console.log('No Lavalink nodes available');
        continue;
      }
      
      const searchQuery = `ytsearch:${song.artist} ${song.title}`;
      const result = await node.rest.resolve(searchQuery);
      
      // Handle different possible response structures for Lavalink v4
      let tracks = [];
      if (result && result.data && Array.isArray(result.data)) {
        tracks = result.data;
      } else if (result && result.tracks) {
        tracks = result.tracks;
      } else if (result && Array.isArray(result)) {
        tracks = result;
      }
      
      if (!tracks || tracks.length === 0) {
        console.log(`No results found for: ${searchQuery}`);
        continue; // Skip this song
      }

      const track = tracks[0];
      track.requester = interaction.user;
      
      // Add to queue
      queue.tracks.push(track);
      
      // Start playing if not already playing
      if (!queue.isPlaying) {
        queue.isPlaying = true;
        playNext(queue, client);
      }
      
      console.log(`Added "${song.title}" by ${song.artist} to queue`);
      await new Promise(resolve => setTimeout(resolve, 600));
      
    } catch (error) {
      console.error(`Error adding ${song.title} to queue:`, error);
    }
  }
}

async function handleNewSuggestions(interaction, client, userSuggestions) {
  const { mood } = userSuggestions;
  
  const embed = new EmbedBuilder()
    .setColor(0xF39C12)
    .setTitle('🔄 Getting New Suggestions')
    .setDescription(`Generating fresh AI suggestions for: **${mood}**\n\nPlease wait...`)
    .setFooter({ text: '🤖 Gemini AI is thinking...' });

  await interaction.editReply({ embeds: [embed], components: [] });

  try {
    // Get new suggestions using the function from suggest.js
    const suggestCommand = require('../../commands/music/suggest.js');
    const newSuggestions = await suggestCommand.getAISuggestions(mood, 8, 'list');
    
    // Update stored suggestions
    client.suggestions.set(interaction.user.id, { suggestions: newSuggestions, mood });
    
    // Create new embed with fresh suggestions
    const freshEmbed = new EmbedBuilder()
      .setColor(0x9D4EDD)
      .setTitle('🎵 Fresh AI Suggestions')
      .setDescription(`Here are **${newSuggestions.length}** new songs for: **${mood}**`)
      .addFields(
        newSuggestions.map((song, i) => ({
          name: `${i + 1}. ${song.title}`,
          value: `🎤 **${song.artist}**\n💭 *${song.reason}*`,
          inline: true
        }))
      )
      .setFooter({ text: '🤖 Fresh suggestions from Gemini AI' });

    // Recreate interaction components
    const options = newSuggestions.slice(0, 25).map((song, i) => ({
      label: `${song.title}`.slice(0, 100),
      value: `suggest_${i}`,
      description: `by ${song.artist}`.slice(0, 100),
      emoji: '🎵'
    }));

    const selectRow = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('suggest_song_select')
        .setPlaceholder('🎵 Select songs to play')
        .setMinValues(1)
        .setMaxValues(Math.min(5, newSuggestions.length))
        .addOptions(options)
    );

    const buttonRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('suggest_play_all')
        .setLabel('Play All Suggestions')
        .setEmoji('▶️')
        .setStyle('Success'),
      new ButtonBuilder()
        .setCustomId('suggest_shuffle_all')
        .setLabel('Shuffle & Play All')
        .setEmoji('🔀')
        .setStyle('Primary'),
      new ButtonBuilder()
        .setCustomId('suggest_new')
        .setLabel('Get New Suggestions')
        .setEmoji('🔄')
        .setStyle('Secondary')
    );

    await interaction.editReply({ 
      embeds: [freshEmbed], 
      components: [selectRow, buttonRow] 
    });

  } catch (error) {
    console.error('Error getting new suggestions:', error);
    await interaction.editReply({
      embeds: [new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('❌ Error Getting New Suggestions')
        .setDescription('Sorry, I couldn\'t generate new suggestions. Please try `/suggest` again.')
      ],
      components: []
    });
  }
}

// Add the playNext function for music playback
async function playNext(queue, client) {
  if (queue.tracks.length === 0) {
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
  } else if (queue.loopMode === 2) {
    queue.tracks.push(ended);
    await playNext(queue, client);
  } else {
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
