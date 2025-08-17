const { EmbedBuilder } = require('discord.js');
const progressBar = require('./progressBar');

function createNowPlayingEmbed(track, position, volume, paused, loopMode, filter) {
  // Ensure position is valid
  position = position || 0;
  if (position < 0) position = 0;
  
  const duration = track.info.isStream ? 'Live Stream' : formatDuration(track.info.length);
  const pos = formatDuration(position);
  
  // Only show progress bar for non-live streams
  const bar = track.info.isStream ? 'Live Stream' : progressBar(position, track.info.length, 20);
  
  // Truncate title if too long for embed description (max 4096 chars)
  const title = track.info.title.length > 100 ? track.info.title.slice(0, 97) + '...' : track.info.title;
  const author = track.info.author.length > 100 ? track.info.author.slice(0, 97) + '...' : track.info.author;

  const embed = new EmbedBuilder()
    .setColor(paused ? 0xFFA500 : 0x00FF00)
    .setTitle('🎵 Now Playing')
    .setDescription(`**${title}**
by ${author}`)
    .setThumbnail(track.info.artworkUrl || null);

  // Add progress field only for non-live streams
  if (!track.info.isStream) {
    embed.addFields(
      { name: '⏱️ Progress', value: `${pos} / ${duration}
${bar}`, inline: false }
    );
  } else {
    embed.addFields(
      { name: '📡 Status', value: 'Live Stream', inline: false }
    );
  }
  
  embed.addFields(
    { name: '👤 Requester', value: track.requester ? `<@${track.requester}>` : 'Autoplay', inline: true },
    { name: '🔊 Volume', value: `${volume}%`, inline: true },
    { name: '⏯️ Status', value: paused ? '⏸️ Paused' : '▶️ Playing', inline: true },
    { name: '🔁 Loop', value: loopMode === 0 ? '❌ Off' : loopMode === 1 ? '🔂 Track' : '🔁 Queue', inline: true },
    { name: '🎛️ Filter', value: filter || 'None', inline: true }
  );

  return embed;
}

function createAddedToQueueEmbed(track) {
  // Truncate title and author if too long
  const title = track.info.title.length > 100 ? track.info.title.slice(0, 97) + '...' : track.info.title;
  const author = track.info.author.length > 100 ? track.info.author.slice(0, 97) + '...' : track.info.author;
  
  return new EmbedBuilder()
    .setColor(0x0099FF)
    .setTitle('✅ Added to Queue')
    .setDescription(`**${title}** by ${author}`)
    .setThumbnail(track.info.artworkUrl || null)
    .addFields(
      { name: '⏱️ Duration', value: formatDuration(track.info.length), inline: true },
      { name: '👤 Requested by', value: `<@${track.requester}>`, inline: true }
    )
    .setTimestamp();
}

function createQueueEmbed(queue) {
  const embed = new EmbedBuilder()
    .setColor(0x0099FF)
    .setTitle(`🎵 Queue for ${queue.guild.name}`)
    .setTimestamp();

  if (queue.current) {
    const currentTitle = queue.current.info.title.length > 60 ? queue.current.info.title.slice(0, 57) + '...' : queue.current.info.title;
    const currentAuthor = queue.current.info.author.length > 30 ? queue.current.info.author.slice(0, 27) + '...' : queue.current.info.author;
    const duration = formatDuration(queue.current.info.length);
    const position = formatDuration(queue.player?.position || 0);
    const progress = queue.current.info.isStream ? '🔴 LIVE' : progressBar(queue.player?.position || 0, queue.current.info.length, 15);
    
    embed.addFields({ 
      name: '🎵 Now Playing', 
      value: `**${currentTitle}** by ${currentAuthor}\n${position} / ${duration}\n${progress}\nRequested by <@${queue.current.requester}>`,
      inline: false 
    });
  }

  if (queue.tracks.length > 0) {
    const queueList = queue.tracks.slice(0, 10).map((track, i) => {
      const title = track.info.title.length > 50 ? track.info.title.slice(0, 47) + '...' : track.info.title;
      const author = track.info.author.length > 25 ? track.info.author.slice(0, 22) + '...' : track.info.author;
      return `**${i + 1}.** ${title} by ${author} [${formatDuration(track.info.length)}] - <@${track.requester}>`;
    }).join('\n');

    embed.addFields({ 
      name: `📋 Up Next (${queue.tracks.length} tracks)`, 
      value: queueList || 'No tracks in queue',
      inline: false 
    });

    if (queue.tracks.length > 10) {
      embed.addFields({ 
        name: '➕ And more...', 
        value: `${queue.tracks.length - 10} additional tracks`,
        inline: true 
      });
    }

    // Add queue stats
    const totalDuration = queue.tracks.reduce((acc, track) => acc + (track.info.length || 0), 0);
    embed.addFields({
      name: '📊 Queue Stats',
      value: `**Total Duration:** ${formatDuration(totalDuration)}\n**Loop Mode:** ${queue.loopMode === 0 ? '❌ Off' : queue.loopMode === 1 ? '🔂 Track' : '🔁 Queue'}`,
      inline: true
    });
  } else {
    embed.addFields({ 
      name: '📋 Queue', 
      value: 'No tracks in queue',
      inline: false 
    });
  }

  return embed;
}

function formatDuration(ms) {
  if (!ms || ms < 0) return '0:00';
  if (ms === 0) return '0:00';
  
  const seconds = Math.floor((ms / 1000) % 60);
  const minutes = Math.floor((ms / 1000 / 60) % 60);
  const hours = Math.floor(ms / 1000 / 3600);
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  } else {
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}

module.exports = { createNowPlayingEmbed, createAddedToQueueEmbed, createQueueEmbed, formatDuration };
