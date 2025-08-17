const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder } = require('discord.js');
const { createNowPlayingEmbed } = require('../../utils/embedUtils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Get AI-powered music suggestions')
    .addSubcommand(sub =>
      sub.setName('play')
        .setDescription('Get suggestions and play them directly')
        .addStringOption(opt =>
          opt.setName('mood').setDescription('Describe your mood, genre, or preferences').setRequired(true))
        .addIntegerOption(opt =>
          opt.setName('count').setDescription('Number of songs to suggest (1-10)').setMinValue(1).setMaxValue(10)))
    .addSubcommand(sub =>
      sub.setName('list')
        .setDescription('Get a list of suggested songs with interactive selection')
        .addStringOption(opt =>
          opt.setName('mood').setDescription('Describe your mood, genre, or preferences').setRequired(true))
        .addIntegerOption(opt =>
          opt.setName('count').setDescription('Number of songs to suggest (1-25)').setMinValue(1).setMaxValue(25)))
    .addSubcommand(sub =>
      sub.setName('mood')
        .setDescription('Get suggestions based on current time and mood')
        .addStringOption(opt =>
          opt.setName('activity').setDescription('What are you doing? (working, relaxing, partying, etc.)'))
        .addIntegerOption(opt =>
          opt.setName('count').setDescription('Number of songs to suggest (1-15)').setMinValue(1).setMaxValue(15))),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const mood = interaction.options.getString('mood') || interaction.options.getString('activity');
    const count = interaction.options.getInteger('count') || 5;

    await interaction.deferReply();

    try {
      const suggestions = await getAISuggestions(mood, count, sub);
      
      if (sub === 'play') {
        await handlePlaySuggestions(interaction, client, suggestions, mood);
      } else if (sub === 'list') {
        await handleListSuggestions(interaction, suggestions, mood, client);
      } else if (sub === 'mood') {
        await handleMoodSuggestions(interaction, suggestions, mood || 'current mood', client);
      }
    } catch (error) {
      console.error('Error getting AI suggestions:', error);
      await interaction.editReply({
        embeds: [new EmbedBuilder()
          .setColor(0xFF0000)
          .setTitle('❌ AI Suggestion Error')
          .setDescription('Sorry, I couldn\'t get suggestions right now. Please try again later.')
        ]
      });
    }
  },
};

// Export the getAISuggestions function for use in interactions
module.exports.getAISuggestions = getAISuggestions;

async function getAISuggestions(mood, count, type) {
  const { GoogleGenerativeAI } = require('@google/generative-ai');
  
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY not found in environment variables');
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  // Use gemini-1.5-flash for free tier
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const currentTime = new Date();
  const timeOfDay = getTimeOfDay(currentTime);
  const hour = currentTime.getHours();
  
  // Create an enhanced system prompt for better music recommendations
  let systemPrompt = `You are an expert music curator and DJ with deep knowledge of all music genres, artists, and songs from the 1960s to 2024. Your job is to recommend songs that perfectly match the user's mood, activity, or preference.

Current Context:
- Time: ${timeOfDay} (${hour}:00)
- User Request: "${mood}"
- Songs Needed: ${count}
- Context Type: ${type}

Instructions:
1. Analyze the user's mood/preference deeply
2. Consider the current time of day for appropriateness
3. Recommend popular, well-known songs that are easily searchable
4. Provide variety in artists and sub-genres
5. Give brief but meaningful reasons for each recommendation

CRITICAL: Respond with ONLY a JSON array in this EXACT format (no extra text, no markdown, no explanations):
[{"title":"Song Title","artist":"Artist Name","reason":"Brief reason why this fits"}]`;

  let userPrompt = '';
  
  if (type === 'mood') {
    userPrompt = `Based on the current time (${timeOfDay}) and the activity "${mood}", suggest ${count} songs that would create the perfect atmosphere. Consider both the time of day and the specific activity context.`;
  } else {
    userPrompt = `I'm looking for ${count} songs that match this vibe: "${mood}". Please suggest popular songs that capture this mood perfectly.`;
  }
  
  // Add specific guidance for better recommendations
  userPrompt += `\n\nPreferences:
- Focus on mainstream/popular songs for better search results
- Include a mix of recent hits (2020-2024) and classics
- Ensure songs match the energy level of the mood
- Consider the time context: ${timeOfDay} at ${hour}:00`;

  try {
    const result = await model.generateContent(systemPrompt + "\n\nUser Request: " + userPrompt);
    const response = await result.response;
    const text = response.text();
    
    console.log('Raw AI Response:', text); // Debug log
    
    // Better JSON cleaning approach
    let cleanText = text.trim();
    
    // Remove markdown code blocks
    cleanText = cleanText.replace(/```json\n?/g, '').replace(/\n?```/g, '');
    cleanText = cleanText.replace(/```\n?/g, '').replace(/\n?```/g, '');
    
    // Find the JSON array
    const startIndex = cleanText.indexOf('[');
    const endIndex = cleanText.lastIndexOf(']');
    
    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      cleanText = cleanText.substring(startIndex, endIndex + 1);
    }
    
    console.log('Cleaned Response:', cleanText); // Debug log
    
    const suggestions = JSON.parse(cleanText);
    
    if (!Array.isArray(suggestions) || suggestions.length === 0) {
      throw new Error('Invalid suggestions format');
    }
    
    // Validate each suggestion has required fields
    const validSuggestions = suggestions.filter(song => 
      song && song.title && song.artist && song.reason
    ).slice(0, count);
    
    if (validSuggestions.length === 0) {
      throw new Error('No valid suggestions found');
    }
    
    return validSuggestions;
    
  } catch (parseError) {
    console.error('Error parsing AI response:', parseError);
    // Remove the undefined 'text' reference
    console.log('Falling back to smart suggestions...');
    
    // Enhanced fallback with mood-based suggestions
    return generateSmartFallback(mood, count, type, timeOfDay);
  }
}

function generateSmartFallback(mood, count, type, timeOfDay) {
  const moodLower = mood.toLowerCase();
  
  // Mood-based song libraries
  const songLibrary = {
    chill: [
      { title: "Blinding Lights", artist: "The Weeknd", reason: "Smooth and atmospheric" },
      { title: "Heat Waves", artist: "Glass Animals", reason: "Chill and dreamy vibes" },
      { title: "Watermelon Sugar", artist: "Harry Styles", reason: "Relaxed summer feel" },
      { title: "Peaches", artist: "Justin Bieber ft. Daniel Caesar", reason: "Smooth R&B vibes" },
      { title: "Positions", artist: "Ariana Grande", reason: "Sultry and laid-back" },
      { title: "golden", artist: "Harry Styles", reason: "Mellow and peaceful" },
      { title: "Therefore I Am", artist: "Billie Eilish", reason: "Dark chill vibes" }
    ],
    energetic: [
      { title: "Levitating", artist: "Dua Lipa", reason: "High energy dance vibes" },
      { title: "Industry Baby", artist: "Lil Nas X & Jack Harlow", reason: "Pumped up energy" },
      { title: "Stay", artist: "The Kid LAROI & Justin Bieber", reason: "Upbeat and catchy" },
      { title: "Good as Hell", artist: "Lizzo", reason: "Confidence boosting energy" },
      { title: "Don't Start Now", artist: "Dua Lipa", reason: "Dance floor energy" },
      { title: "Physical", artist: "Dua Lipa", reason: "Workout ready beats" },
      { title: "Electricity", artist: "Dua Lipa", reason: "Electric energy" }
    ],
    sad: [
      { title: "drivers license", artist: "Olivia Rodrigo", reason: "Emotional and heartfelt" },
      { title: "Someone You Loved", artist: "Lewis Capaldi", reason: "Deep emotional connection" },
      { title: "All Too Well", artist: "Taylor Swift", reason: "Nostalgic and moving" },
      { title: "Hurt", artist: "Johnny Cash", reason: "Raw emotional power" },
      { title: "Mad World", artist: "Gary Jules", reason: "Melancholic atmosphere" },
      { title: "Skinny Love", artist: "Bon Iver", reason: "Haunting and beautiful" },
      { title: "Black", artist: "Pearl Jam", reason: "Deep emotional resonance" }
    ],
    party: [
      { title: "As It Was", artist: "Harry Styles", reason: "Feel-good party anthem" },
      { title: "Anti-Hero", artist: "Taylor Swift", reason: "Catchy party vibes" },
      { title: "Flowers", artist: "Miley Cyrus", reason: "Empowering party energy" },
      { title: "Unholy", artist: "Sam Smith ft. Kim Petras", reason: "Dark party energy" },
      { title: "I'm Good (Blue)", artist: "David Guetta & Bebe Rexha", reason: "Dance party essential" },
      { title: "Tití Me Preguntó", artist: "Bad Bunny", reason: "Latin party vibes" },
      { title: "Running Up That Hill", artist: "Kate Bush", reason: "Epic party build-up" }
    ],
    focus: [
      { title: "Lofi Hip Hop Radio", artist: "ChilledCow", reason: "Perfect focus background" },
      { title: "Weightless", artist: "Marconi Union", reason: "Scientifically calming" },
      { title: "Clair de Lune", artist: "Claude Debussy", reason: "Classical focus enhancer" },
      { title: "Gymnopédie No. 1", artist: "Erik Satie", reason: "Minimal and focusing" },
      { title: "On Earth as It Is in Heaven", artist: "Ólafur Arnalds", reason: "Ambient concentration" },
      { title: "Nuvole Bianche", artist: "Ludovico Einaudi", reason: "Beautiful piano focus" },
      { title: "Experience", artist: "Ludovico Einaudi", reason: "Inspiring and concentrating" }
    ],
    workout: [
      { title: "Till I Collapse", artist: "Eminem", reason: "Ultimate workout motivation" },
      { title: "Stronger", artist: "Kanye West", reason: "Power and determination" },
      { title: "Eye of the Tiger", artist: "Survivor", reason: "Classic workout anthem" },
      { title: "Pump It", artist: "Black Eyed Peas", reason: "High energy pump up" },
      { title: "Thunder", artist: "Imagine Dragons", reason: "Explosive workout energy" },
      { title: "Believer", artist: "Imagine Dragons", reason: "Motivational power" },
      { title: "Lose Yourself", artist: "Eminem", reason: "Peak motivation energy" }
    ]
  };
  
  // Time-based adjustments
  const timeBasedSongs = {
    morning: [
      { title: "Good Morning", artist: "Kanye West", reason: "Perfect morning starter" },
      { title: "Here Comes the Sun", artist: "The Beatles", reason: "Classic morning vibes" },
      { title: "Walking on Sunshine", artist: "Katrina and the Waves", reason: "Bright morning energy" }
    ],
    afternoon: [
      { title: "Lovely Day", artist: "Bill Withers", reason: "Perfect afternoon mood" },
      { title: "Three Little Birds", artist: "Bob Marley", reason: "Chill afternoon vibes" }
    ],
    evening: [
      { title: "Sunset Lover", artist: "Petit Biscuit", reason: "Perfect evening wind-down" },
      { title: "Golden Hour", artist: "Jvke", reason: "Evening golden vibes" }
    ],
    night: [
      { title: "Midnight City", artist: "M83", reason: "Perfect for late nights" },
      { title: "Nightcall", artist: "Kavinsky", reason: "Atmospheric night vibes" }
    ]
  };
  
  // Default popular songs
  const defaultSongs = [
    { title: "As It Was", artist: "Harry Styles", reason: "Currently trending hit" },
    { title: "Heat Waves", artist: "Glass Animals", reason: "Popular across all moods" },
    { title: "Stay", artist: "The Kid LAROI & Justin Bieber", reason: "Universal appeal" },
    { title: "Levitating", artist: "Dua Lipa", reason: "Feel-good energy" },
    { title: "Blinding Lights", artist: "The Weeknd", reason: "Massive hit appeal" },
    { title: "Watermelon Sugar", artist: "Harry Styles", reason: "Summer vibes any time" },
    { title: "drivers license", artist: "Olivia Rodrigo", reason: "Emotional connection" },
    { title: "Peaches", artist: "Justin Bieber", reason: "Smooth and catchy" }
  ];
  
  let selectedSongs = [];
  
  // Try to match mood keywords
  for (const [moodKey, songs] of Object.entries(songLibrary)) {
    if (moodLower.includes(moodKey) || moodLower.includes(moodKey.slice(0, -1))) {
      selectedSongs = [...songs];
      break;
    }
  }
  
  // Check for specific genre/activity keywords
  if (moodLower.includes('work') || moodLower.includes('study') || moodLower.includes('focus')) {
    selectedSongs = songLibrary.focus;
  } else if (moodLower.includes('gym') || moodLower.includes('exercise') || moodLower.includes('run')) {
    selectedSongs = songLibrary.workout;
  } else if (moodLower.includes('dance') || moodLower.includes('club')) {
    selectedSongs = songLibrary.party;
  } else if (moodLower.includes('relax') || moodLower.includes('calm')) {
    selectedSongs = songLibrary.chill;
  }
  
  // Add time-based songs if available
  if (timeBasedSongs[timeOfDay] && selectedSongs.length < count) {
    selectedSongs = [...selectedSongs, ...timeBasedSongs[timeOfDay]];
  }
  
  // Fallback to default if no match
  if (selectedSongs.length === 0) {
    selectedSongs = defaultSongs;
  }
  
  // Shuffle and return requested count
  const shuffled = selectedSongs.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function generateFallbackSuggestions(mood, count) {
  // Legacy fallback - now calls the smart fallback
  return generateSmartFallback(mood, count, 'list', 'any');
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

function getTimeOfDay(date) {
  const hour = date.getHours();
  if (hour < 6) return 'late night';
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  if (hour < 21) return 'evening';
  return 'night';
}

async function handlePlaySuggestions(interaction, client, suggestions, mood) {
  const voiceChannel = interaction.member.voice.channel;
  if (!voiceChannel) {
    return interaction.editReply({
      embeds: [new EmbedBuilder()
        .setColor(0xFF0000)
        .setTitle('❌ Voice Channel Required')
        .setDescription('You need to be in a voice channel to play suggestions!')
      ]
    });
  }

  const embed = new EmbedBuilder()
    .setColor(0x00FF00)
    .setTitle('🎵 AI Suggestions - Playing Now')
    .setDescription(`Playing **${suggestions.length}** AI-suggested songs for: **${mood}**`)
    .addFields(
      suggestions.map((song, i) => ({
        name: `${i + 1}. ${song.title}`,
        value: `by ${song.artist}\n*${song.reason}*`,
        inline: false
      }))
    )
    .setFooter({ text: '🤖 Powered by Gemini AI • Songs will be queued automatically' });

  await interaction.editReply({ embeds: [embed] });

  // Queue all suggestions using direct music system integration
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
          tracks: [], // Use tracks instead of songs to match existing system
          isPlaying: false,
          loop: 'off',
          loopMode: 0, // Add loopMode for compatibility
          player: player,
          textChannel: interaction.channel,
          voiceChannel: voiceChannel,
          guild: interaction.guild,
          votes: new Map(), // Add votes for compatibility
          autoplay: false, // Add autoplay for compatibility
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
      await new Promise(resolve => setTimeout(resolve, 800)); // Delay between additions
      
    } catch (error) {
      console.error(`Error adding ${song.title} to queue:`, error);
    }
  }
}

async function handleListSuggestions(interaction, suggestions, mood, client) {
  const embed = new EmbedBuilder()
    .setColor(0x9D4EDD)
    .setTitle('🎵 AI Music Suggestions')
    .setDescription(`Here are **${suggestions.length}** songs suggested for: **${mood}**`)
    .addFields(
      suggestions.map((song, i) => ({
        name: `${i + 1}. ${song.title}`,
        value: `🎤 **${song.artist}**\n💭 *${song.reason}*`,
        inline: true
      }))
    )
    .setFooter({ text: '🤖 Powered by Gemini AI • Select songs to play or add to queue' });

  // Create select menu for song selection
  const options = suggestions.slice(0, 25).map((song, i) => ({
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
      .setMaxValues(Math.min(5, suggestions.length))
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

  // Store suggestions in client for later use
  if (!client.suggestions) client.suggestions = new Map();
  client.suggestions.set(interaction.user.id, { suggestions, mood });

  await interaction.editReply({ 
    embeds: [embed], 
    components: [selectRow, buttonRow] 
  });
}

async function handleMoodSuggestions(interaction, suggestions, activity, client) {
  const timeOfDay = getTimeOfDay(new Date());
  const embed = new EmbedBuilder()
    .setColor(0xF39C12)
    .setTitle(`🌟 Perfect ${timeOfDay.charAt(0).toUpperCase() + timeOfDay.slice(1)} Vibes`)
    .setDescription(`AI-curated songs for ${activity} during ${timeOfDay}`)
    .addFields(
      suggestions.map((song, i) => ({
        name: `${['🥇', '🥈', '🥉', '🏅', '⭐'][i] || '🎵'} ${song.title}`,
        value: `**${song.artist}**\n${song.reason}`,
        inline: false
      }))
    )
    .setFooter({ text: `🤖 Gemini AI • Perfect for ${timeOfDay} ${activity}` });

  const buttonRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('suggest_mood_play')
      .setLabel(`Play ${timeOfDay.charAt(0).toUpperCase() + timeOfDay.slice(1)} Mix`)
      .setEmoji('🎵')
      .setStyle('Success'),
    new ButtonBuilder()
      .setCustomId('suggest_mood_queue')
      .setLabel('Add to Queue')
      .setEmoji('➕')
      .setStyle('Primary')
  );

  // Store suggestions
  if (!client.suggestions) client.suggestions = new Map();
  client.suggestions.set(interaction.user.id, { suggestions, mood: activity });

  await interaction.editReply({ embeds: [embed], components: [buttonRow] });
}
