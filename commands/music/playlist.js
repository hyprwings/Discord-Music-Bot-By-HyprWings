const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Directory to store playlists per guild - use container-friendly path
const PLAYLISTS_DIR = path.join(process.cwd(), 'data', 'playlists');

function getGuildPlaylistPath(guildId) {
  return path.join(PLAYLISTS_DIR, `${guildId}.json`);
}

function ensureDir() {
  try {
    if (!fs.existsSync(PLAYLISTS_DIR)) {
      fs.mkdirSync(PLAYLISTS_DIR, { recursive: true });
    }
  } catch (error) {
    console.error('Error creating playlists directory:', error);
    // Try alternative path
    try {
      const altDir = path.join(__dirname, '..', '..', 'data', 'playlists');
      if (!fs.existsSync(altDir)) {
        fs.mkdirSync(altDir, { recursive: true });
      }
      console.log('Created alternative directory:', altDir);
    } catch (altError) {
      console.error('Error creating alternative directory:', altError);
    }
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('playlist')
    .setDescription('Manage music playlists for this server')
    .addSubcommand(sub =>
      sub.setName('create')
        .setDescription('Create a new playlist')
        .addStringOption(opt =>
          opt.setName('name').setDescription('Playlist name').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('add')
        .setDescription('Add a song to a playlist')
        .addStringOption(opt =>
          opt.setName('name').setDescription('Playlist name').setRequired(true))
        .addStringOption(opt =>
          opt.setName('url').setDescription('Song URL or search').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('remove')
        .setDescription('Remove a song from a playlist')
        .addStringOption(opt =>
          opt.setName('name').setDescription('Playlist name').setRequired(true))
        .addIntegerOption(opt =>
          opt.setName('index').setDescription('Song index (1-based)').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('list')
        .setDescription('List all playlists for this server'))
    .addSubcommand(sub =>
      sub.setName('show')
        .setDescription('Show songs in a playlist')
        .addStringOption(opt =>
          opt.setName('name').setDescription('Playlist name').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('play')
        .setDescription('Play a playlist')
        .addStringOption(opt =>
          opt.setName('name').setDescription('Playlist name').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('delete')
        .setDescription('Delete a playlist')
        .addStringOption(opt =>
          opt.setName('name').setDescription('Playlist name').setRequired(true))),

  async execute(interaction, client) {
    ensureDir();
    const guildId = interaction.guild.id;
    const sub = interaction.options.getSubcommand();
    const name = interaction.options.getString('name');
    const playlistPath = getGuildPlaylistPath(guildId);
    
    // Initialize playlists object
    let playlists = {};
    
    // Load existing playlists if file exists
    try {
      if (fs.existsSync(playlistPath)) {
        const fileContent = fs.readFileSync(playlistPath, 'utf8');
        playlists = JSON.parse(fileContent);
      }
    } catch (error) {
      console.error('Error reading playlist file:', error);
      playlists = {};
    }

    if (sub === 'create') {
      if (playlists[name]) {
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Playlist Exists').setDescription(`A playlist named **${name}** already exists.`)
        ], flags: 64 });
      }
      
      try {
        playlists[name] = [];
        fs.writeFileSync(playlistPath, JSON.stringify(playlists, null, 2));
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0x00FF00).setTitle('Playlist Created').setDescription(`Playlist **${name}** created!`)
        ], flags: 64 });
      } catch (error) {
        console.error('Error creating playlist:', error);
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Error').setDescription('Failed to create playlist. Please try again.')
        ], flags: 64 });
      }
    }

    if (sub === 'add') {
      const url = interaction.options.getString('url');
      if (!playlists[name]) {
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Playlist Not Found').setDescription(`No playlist named **${name}** found.`)
        ], flags: 64 });
      }
      
      try {
        playlists[name].push(url);
        fs.writeFileSync(playlistPath, JSON.stringify(playlists, null, 2));
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0x00FF00).setTitle('Song Added').setDescription(`Added to **${name}**:\n${url}`)
        ], flags: 64 });
      } catch (error) {
        console.error('Error adding song to playlist:', error);
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Error').setDescription('Failed to add song to playlist. Please try again.')
        ], flags: 64 });
      }
    }

    if (sub === 'remove') {
      // If no index provided, show select menu for song removal
      const index = interaction.options.getInteger('index');
      if (!playlists[name]) {
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Playlist Not Found').setDescription(`No playlist named **${name}** found.`)
        ], flags: 64 });
      }
      if (!playlists[name].length) {
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Playlist Empty').setDescription('No songs to remove.')
        ], flags: 64 });
      }
      if (!index) {
        // Show select menu for song removal
        const options = playlists[name].slice(0, 25).map((song, i) => ({
          label: `${i + 1}. ${song.slice(0, 90)}`,
          value: i.toString()
        }));
        const row = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId(`playlist_remove_${name}`)
            .setPlaceholder('Select a song to remove')
            .addOptions(options)
        );
        return interaction.reply({ content: 'Select a song to remove:', components: [row], flags: 64 });
      }
      const idx = index - 1;
      if (idx < 0 || idx >= playlists[name].length) {
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Invalid Index').setDescription('Invalid song index.')
        ], flags: 64 });
      }
      const removed = playlists[name].splice(idx, 1);
      try {
        fs.writeFileSync(playlistPath, JSON.stringify(playlists, null, 2));
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFFA500).setTitle('Song Removed').setDescription(`Removed from **${name}**:\n${removed[0]}`)
        ], flags: 64 });
      } catch (error) {
        console.error('Error removing song from playlist:', error);
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Error').setDescription('Failed to remove song from playlist. Please try again.')
        ], flags: 64 });
      }
    }

    if (sub === 'list') {
      const names = Object.keys(playlists);
      if (!names.length) return interaction.reply({ embeds: [
        new EmbedBuilder().setColor(0xFF0000).setTitle('No Playlists').setDescription('No playlists found for this server.')
      ], flags: 64 });
      
      const embed = new EmbedBuilder()
        .setColor(0x0099FF)
        .setTitle('🎵 Server Playlists')
        .setDescription(names.map(n => `• **${n}** (${playlists[n].length} songs)`).join('\n'))
        .setFooter({ text: `Total: ${names.length} playlist${names.length === 1 ? '' : 's'}` });
      
      // Add select menu for quick show/play only if there are names and not too many
      if (names.length > 0 && names.length <= 25) {
        try {
          const options = names.map(n => ({
            label: n.length > 90 ? n.slice(0, 87) + '...' : n,
            value: n.length > 100 ? n.slice(0, 100) : n,
            description: `${playlists[n].length} song${playlists[n].length === 1 ? '' : 's'}`
          }));
          
          const row = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
              .setCustomId('playlist_select')
              .setPlaceholder('Select a playlist to view')
              .addOptions(options)
          );
          return interaction.reply({ embeds: [embed], components: [row], flags: 64 });
        } catch (error) {
          console.error('Error creating select menu:', error);
          // Fallback to just the embed without select menu
          return interaction.reply({ embeds: [embed], flags: 64 });
        }
      } else {
        return interaction.reply({ embeds: [embed], flags: 64 });
      }
    }

    if (sub === 'show') {
      if (!playlists[name]) {
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Playlist Not Found').setDescription(`No playlist named **${name}** found.`)
        ], flags: 64 });
      }
      const songs = playlists[name];
      if (!songs.length) return interaction.reply({ embeds: [
        new EmbedBuilder().setColor(0xFF0000).setTitle('Playlist Empty').setDescription('No songs in this playlist.')
      ], flags: 64 });
      const embed = new EmbedBuilder()
        .setColor(0x0099FF)
        .setTitle(`Songs in ${name}`)
        .setDescription(songs.slice(0, 20).map((s, i) => `${i + 1}. ${s}`).join('\n') + (songs.length > 20 ? `\n...and ${songs.length - 20} more` : ''));
      // Add select menu for quick play/removal
      const options = songs.slice(0, 25).map((s, i) => ({
        label: `${i + 1}. ${s.slice(0, 90)}`,
        value: i.toString()
      }));
      const row = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(`playlist_song_select_${name}`)
          .setPlaceholder('Select a song for options')
          .addOptions(options)
      );
      return interaction.reply({ embeds: [embed], components: [row], flags: 64 });
    }

    if (sub === 'play') {
      await interaction.deferReply();
      if (!playlists[name]) {
        return interaction.editReply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Playlist Not Found').setDescription(`No playlist named **${name}** found.`)
        ] });
      }
      const urls = playlists[name];
      if (!urls.length) return interaction.editReply({ embeds: [
        new EmbedBuilder().setColor(0xFF0000).setTitle('Playlist Empty').setDescription('No songs in this playlist.')
      ] });

      // Check voice channel
      const voiceChannel = interaction.member.voice.channel;
      if (!voiceChannel) return interaction.editReply({ content: 'You need to be in a voice channel!' });

      const permissions = voiceChannel.permissionsFor(client.user);
      if (!permissions.has('Connect') || !permissions.has('Speak')) {
        return interaction.editReply({ content: 'I need permissions to join and speak!' });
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
        const { ActionRowBuilder, ButtonBuilder } = require('discord.js');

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
          }, 3000); // Update every 3 seconds for better responsiveness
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
        return interaction.editReply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('No Songs Found').setDescription('No valid songs found in this playlist.')
        ] });
      }

      // Start playing if nothing is currently playing
      if (!queue.current) {
        await playNext(queue, client);
      }

      return interaction.editReply({ embeds: [
        new EmbedBuilder()
          .setColor(0x00FF00)
          .setTitle('🎵 Playlist Loaded')
          .setDescription(`Successfully loaded **${addedCount}** out of **${totalSongs}** songs from playlist **${name}**`)
          .addFields(
            { name: 'Playlist', value: name, inline: true },
            { name: 'Songs Added', value: `${addedCount}/${totalSongs}`, inline: true },
            { name: 'Status', value: queue.current ? 'Added to queue' : 'Now playing', inline: true }
          )
      ] });
    }

    if (sub === 'delete') {
      if (!playlists[name]) {
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Playlist Not Found').setDescription(`No playlist named **${name}** found.`)
        ], flags: 64 });
      }
      
      try {
        delete playlists[name];
        fs.writeFileSync(playlistPath, JSON.stringify(playlists, null, 2));
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFFA500).setTitle('Playlist Deleted').setDescription(`Playlist **${name}** has been deleted.`)
        ], flags: 64 });
      } catch (error) {
        console.error('Error deleting playlist:', error);
        return interaction.reply({ embeds: [
          new EmbedBuilder().setColor(0xFF0000).setTitle('Error').setDescription('Failed to delete playlist. Please try again.')
        ], flags: 64 });
      }
    }
  }
};

async function playNext(queue, client) {
  if (queue.tracks.length === 0) {
    if (queue.autoplay && queue.current) {
      try {
        const node = client.shoukaku.getIdealNode();
        if (node) {
          const relatedQuery = `ytsearch:${queue.current.info.author} - ${queue.current.info.title}`;
          const result = await node.rest.resolve(relatedQuery);
          
          let tracks = [];
          if (result && result.data && Array.isArray(result.data)) {
            tracks = result.data;
          } else if (result && result.tracks) {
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
