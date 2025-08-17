# 🎵 AI Music Suggestion System

## Overview
An advanced AI-powered music suggestion system that uses Google's Gemini API to provide personalized song recommendations based on mood, activity, and time of day.

## Features

### 🤖 AI-Powered Suggestions
- **Gemini Integration**: Uses Google's Gemini Pro model for intelligent song recommendations
- **Context-Aware**: Considers time of day, mood, and activity for better suggestions
- **Fallback System**: Provides backup suggestions if AI is unavailable

### 🎵 Multiple Command Types

#### `/suggest play`
- Get AI suggestions and automatically play them
- Direct queue integration
- Customizable song count (1-10)
- Perfect for immediate music enjoyment

#### `/suggest list`
- Interactive song selection with beautiful embeds
- Select specific songs to play (up to 5 at once)
- Visual song information with reasons
- Multiple action buttons (Play All, Shuffle, Get New)
- Customizable song count (1-25)

#### `/suggest mood`
- Time-of-day aware suggestions
- Activity-based recommendations (working, relaxing, partying, etc.)
- Special formatting for different times (morning, afternoon, evening, night)
- Perfect for setting the right atmosphere

### 🎨 Interactive UI Features
- **Beautiful Embeds**: Rich Discord embeds with proper formatting
- **Select Menus**: Choose specific songs from suggestions
- **Action Buttons**: Play all, shuffle, get new suggestions
- **Real-time Updates**: Dynamic interaction handling
- **Emoji Integration**: Visual indicators for better UX

## Setup Instructions

### 1. Get Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Create a new API key
4. Copy the key

### 2. Environment Configuration
Add your Gemini API key to the `.env` file:
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

### 3. Installation
The required package `@google/generative-ai` has been automatically installed.

## Usage Examples

### Basic Mood Suggestion
```
/suggest list mood:chill and relaxing count:8
```
Gets 8 songs perfect for a chill mood with interactive selection.

### Direct Play
```
/suggest play mood:workout music count:5
```
Instantly plays 5 high-energy workout songs.

### Time-Based Suggestions
```
/suggest mood activity:working count:10
```
Gets work-appropriate music based on current time of day.

## AI Prompting System

### Smart Context Understanding
- **Mood Analysis**: Interprets user descriptions like "sad", "happy", "energetic"
- **Genre Recognition**: Understands genres like "rock", "pop", "classical", "hip-hop"
- **Activity Matching**: Matches activities to appropriate music styles
- **Time Awareness**: Considers time of day for better recommendations

### Response Format
The AI responds with structured JSON containing:
```json
[
  {
    "title": "Song Title",
    "artist": "Artist Name", 
    "reason": "Why this song fits the mood"
  }
]
```

## Interactive Components

### Select Menu Features
- **Multi-Selection**: Choose 1-5 songs simultaneously
- **Song Previews**: See artist and reason for each suggestion
- **Visual Indicators**: Music note emojis and clear formatting

### Button Actions
- **▶️ Play All**: Queues all suggested songs in order
- **🔀 Shuffle & Play**: Randomizes and plays all suggestions
- **🔄 Get New**: Generates fresh suggestions with same mood
- **🎵 Play Selected**: Plays only chosen songs from select menu

## Error Handling

### Robust Fallback System
- **API Failures**: Falls back to curated song list
- **Invalid Responses**: Handles malformed AI responses
- **Voice Channel Checks**: Ensures user is in voice channel
- **Suggestion Expiry**: Manages temporary suggestion storage

### User-Friendly Messages
- Clear error messages for common issues
- Helpful instructions for required actions
- Graceful degradation when services unavailable

## Technical Architecture

### File Structure
```
grok/
├── commands/music/suggest.js          # Main command logic
├── interactions/buttons/suggest_buttons.js  # Button handlers
├── interactions/selects/suggest_select.js   # Select menu handlers
└── events/interactionCreate.js       # Updated for suggestion handling
```

### Integration Points
- **Music Commands**: Seamless integration with existing play system
- **Queue Management**: Automatic song queuing with delays
- **Voice Channel**: Validation and connection handling
- **Embed System**: Consistent visual styling

## Customization Options

### Suggestion Counts
- **Play Command**: 1-10 songs
- **List Command**: 1-25 songs  
- **Mood Command**: 1-15 songs

### Styling Customization
- Embed colors can be modified in each command file
- Emoji choices are easily changeable
- Button styles and labels are customizable

## Performance Considerations

### Rate Limiting
- Built-in delays between song additions (600-1000ms)
- Prevents API spam and ensures stability
- Graceful handling of Lavalink limitations

### Memory Management
- Temporary suggestion storage with user-based cleanup
- Automatic expiry of old suggestions
- Efficient interaction handling

## Troubleshooting

### Common Issues
1. **"GEMINI_API_KEY not found"**: Add API key to .env file
2. **"Suggestions Expired"**: Use `/suggest` command again
3. **"Voice Channel Required"**: Join a voice channel first
4. **AI parsing errors**: System falls back to curated suggestions

### Debug Information
- Console logs for AI response parsing issues
- Error tracking for queue additions
- Interaction failure handling

## Future Enhancements

### Possible Additions
- **Playlist Integration**: Save suggestions as playlists
- **User Preferences**: Remember user's favorite genres
- **Collaborative Filtering**: Learn from server listening habits
- **Spotify Integration**: Enhanced song metadata
- **Mood History**: Track and improve suggestions over time

## Security Notes
- API key is stored securely in environment variables
- No user data is sent to external APIs beyond mood descriptions
- Temporary suggestion storage only (no persistent user tracking)
