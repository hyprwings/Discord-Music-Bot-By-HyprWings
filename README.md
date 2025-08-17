# 🎵 HyprWings Music Bot

A powerful Discord music bot with AI-powered song suggestions, high-quality audio streaming, and advanced music controls.

## ✨ Features

### 🎵 **Core Music Features**
- **High-Quality Audio Streaming** via Lavalink v4
- **Multiple Audio Sources** (YouTube, Spotify, SoundCloud, etc.)
- **Advanced Queue Management** with loop modes
- **Audio Filters & Effects** (Bassboost, Nightcore, 8D, and more)
- **Real-time Progress Tracking** with visual progress bars
- **Playlist Support** with shuffle and play options

### 🤖 **AI-Powered Suggestions**
- **Google Gemini AI Integration** for intelligent music recommendations
- **Three Suggestion Modes**:
  - `/suggest play` - Get AI suggestions and play immediately
  - `/suggest list` - Interactive song selection with beautiful UI
  - `/suggest mood` - Time-aware suggestions based on activities
- **Smart Fallback System** for robust JSON parsing
- **Personalized Recommendations** based on your preferences

### 🎛️ **Advanced Controls**
- **Interactive UI** with buttons and select menus
- **Music Controls**: Play, Pause, Skip, Stop, Loop, Shuffle
- **Volume Control** and **Seek** functionality
- **Vote-to-Skip** system for fair queue management
- **Real-time Now Playing** displays with song details

### 📊 **Statistics & Monitoring**
- **Live Activity Status** showing current music activity
- **Bot Statistics** with server count, user count, and songs played
- **Multiple Lavalink Nodes** with automatic failover
- **Performance Monitoring** with memory usage and ping stats

## 🚀 Quick Start

### Prerequisites
- Node.js 16.9.0 or higher
- Discord Bot Token
- Lavalink v4 Server(s)
- Google Gemini API Key (free tier available)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd HyprWings-MusicBot
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**
Copy `.env.example` to `.env` and fill in your credentials:
```env
BOT_TOKEN=your_discord_bot_token
CLIENT_ID=your_discord_client_id
GEMINI_API_KEY=your_gemini_api_key

# Primary Lavalink Node
LAVALINK_HOST=your_primary_lavalink_host
LAVALINK_PORT=your_primary_lavalink_port
LAVALINK_PASSWORD=your_primary_lavalink_password
LAVALINK_SECURE=false

# Backup Nodes (optional but recommended)
LAVALINK_NODE1_NAME=backup1
LAVALINK_NODE1_HOST=backup_host_1
# ... (see .env.example for full configuration)
```

4. **Start the bot**
```bash
node bot.js
```

## 🎵 Commands

### **Music Playback**
- `/play <song>` - Play a song or add to queue
- `/pause` - Pause current track
- `/resume` - Resume playback
- `/skip` - Skip current track
- `/stop` - Stop playback and clear queue
- `/nowplaying` - Show current song information

### **Queue Management**
- `/queue` - View current queue
- `/shuffle` - Shuffle the queue
- `/loop [mode]` - Set loop mode (off/track/queue)
- `/remove <position>` - Remove song from queue
- `/clear` - Clear the entire queue

### **AI Suggestions** 🤖
- `/suggest play <description> [count]` - Get AI suggestions and play
- `/suggest list <description> [count]` - Choose from AI suggestions
- `/suggest mood <activity> [count]` - Mood-based recommendations

### **Audio Controls**
- `/volume <1-100>` - Set playback volume
- `/seek <time>` - Seek to specific time (e.g., 2:30)
- `/filter <type>` - Apply audio filters

### **Information**
- `/help` - Show all commands
- `/stats` - View bot statistics
- `/invite` - Get bot invite link
- `/ping` - Check bot latency

## 🎛️ Available Audio Filters

- **bassboost** - Enhanced bass frequencies
- **nightcore** - Higher pitch and tempo
- **vaporwave** - Slowed and atmospheric
- **8d** - 8D surround sound effect
- **karaoke** - Vocal removal for karaoke
- **tremolo** - Trembling effect
- **vibrato** - Vibrating pitch effect
- **lowpass** - Low-pass filter
- **rotation** - Audio rotation effect
- **distortion** - Audio distortion
- **timescale** - Time stretching effects

## 🔧 Configuration

### **Lavalink Setup**
The bot supports multiple Lavalink nodes for high availability:

1. **Primary Node**: Main server for audio processing
2. **Backup Nodes**: Automatic failover for reliability
3. **Load Balancing**: Distributes load across available nodes

### **Environment Variables**
```env
# Discord Configuration
BOT_TOKEN=                    # Your Discord bot token
CLIENT_ID=                    # Your Discord application client ID

# Primary Lavalink Node
LAVALINK_HOST=               # Primary Lavalink server host
LAVALINK_PORT=               # Primary Lavalink server port
LAVALINK_PASSWORD=           # Primary Lavalink server password
LAVALINK_SECURE=false        # Use WSS (true) or WS (false)

# Backup Nodes (Up to 4 supported)
LAVALINK_NODE1_NAME=         # Name for backup node 1
LAVALINK_NODE1_HOST=         # Host for backup node 1
LAVALINK_NODE1_PORT=         # Port for backup node 1
LAVALINK_NODE1_PASSWORD=     # Password for backup node 1
LAVALINK_NODE1_SECURE=false  # Security setting for backup node 1

# AI Configuration
GEMINI_API_KEY=              # Google Gemini API key for AI suggestions
```

## 🎯 Bot Permissions

When inviting the bot, ensure it has these permissions:
- **Connect** - Join voice channels
- **Speak** - Play audio in voice channels
- **Use Slash Commands** - Execute bot commands
- **Send Messages** - Send responses and now playing messages
- **Embed Links** - Display rich embeds
- **Read Message History** - Access chat context

**Quick Invite Link**: 
```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=36768832&scope=bot%20applications.commands
```

## 📊 Statistics Dashboard

The bot provides comprehensive statistics:
- **Real-time Activity**: Shows current playing songs in Discord status
- **Server Metrics**: Total servers, users, and uptime
- **Music Stats**: Songs played, active queues, and command usage
- **Technical Info**: Memory usage, ping, and node status

## 🛠️ Technical Details

### **Built With**
- **Discord.js v14** - Discord API wrapper
- **Shoukaku v4** - Lavalink client for audio
- **Lavalink v4** - Audio server for high-quality streaming
- **Google Gemini AI** - AI-powered music recommendations
- **Node.js** - Runtime environment

### **Architecture**
- **Modular Command System** - Easy to extend and maintain
- **Event-Driven Design** - Responsive to Discord events
- **Queue Management** - Persistent music queues per server
- **Error Handling** - Graceful error recovery and user feedback
- **Statistics Tracking** - Real-time bot usage monitoring

### **Performance Features**
- **Multiple Lavalink Nodes** - Load distribution and failover
- **Memory Optimization** - Efficient resource usage
- **Connection Pooling** - Stable voice connections
- **Auto-Cleanup** - Prevents memory leaks and ghost connections

## 🔧 Development

### **Project Structure**
```
grok/
├── bot.js                 # Main bot file
├── commands/              # Slash commands
│   ├── music/            # Music-related commands
│   └── general/          # General bot commands
├── events/               # Discord event handlers
├── interactions/         # Button and select menu handlers
├── utils/                # Utility classes and functions
└── .env                  # Environment configuration
```

### **Adding New Commands**
1. Create a new file in the appropriate `commands/` subfolder
2. Export an object with `data` (SlashCommandBuilder) and `execute` function
3. The bot will automatically load and register the command

### **Adding New Features**
1. **Events**: Add to `events/` folder
2. **Interactions**: Add to `interactions/buttons/` or `interactions/selects/`
3. **Utilities**: Add to `utils/` folder

## 🆘 Troubleshooting

### **Common Issues**

**Bot not responding to commands:**
- Check bot permissions in Discord server
- Verify bot token is correct
- Ensure bot is online and connected

**Music not playing:**
- Check Lavalink server status
- Verify voice channel permissions
- Confirm audio source availability

**AI suggestions not working:**
- Verify Gemini API key is valid
- Check API quota and usage limits
- Ensure internet connectivity

**Connection issues:**
- Check Lavalink node configurations
- Verify firewall settings
- Monitor node status in bot logs

### **Getting Help**

If you encounter issues:
1. Check the console logs for error messages
2. Verify all environment variables are set correctly
3. Test with `/ping` command to check bot connectivity
4. Use `/stats` to view node and connection status

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🎉 Credits

**HyprWings Music Bot** - Created with ❤️ by the HyprWings team

- **Discord.js** - Discord API library
- **Shoukaku** - Lavalink client
- **Google Gemini** - AI recommendations
- **Lavalink** - Audio processing server

---

**Invite the bot**: [Get Invite Link](https://discord.com/oauth2/authorize?client_id=1388347788827431053&permissions=36768832&scope=bot%20applications.commands)

**Support**: For support and updates, join our Discord community!
