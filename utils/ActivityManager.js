const { ActivityType } = require('discord.js');

class ActivityManager {
  constructor(client, statsManager) {
    this.client = client;
    this.statsManager = statsManager;
    this.currentActivityIndex = 0;
    this.updateInterval = null;
  }

  // Start updating activities
  startActivityUpdates() {
    // Update immediately
    this.updateActivity();
    
    // Then update every 15 seconds
    this.updateInterval = setInterval(() => {
      this.updateActivity();
    }, 15000);
  }

  // Stop updating activities
  stopActivityUpdates() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  // Update bot activity
  updateActivity() {
    try {
      const stats = this.statsManager.getStats(this.client);
      const activities = this.getActivities(stats);
      
      if (activities.length === 0) return;
      
      const activity = activities[this.currentActivityIndex % activities.length];
      this.client.user.setActivity(activity.name, { type: activity.type });
      
      this.currentActivityIndex++;
    } catch (error) {
      console.error('Error updating activity:', error);
    }
  }

  // Get array of activities to cycle through
  getActivities(stats) {
    const activities = [
      {
        name: `🎵 ${stats.currentlyPlaying} songs playing`,
        type: ActivityType.Listening
      },
      {
        name: `📊 ${stats.totalServers} servers`,
        type: ActivityType.Watching
      },
      {
        name: `👥 ${stats.totalUsers.toLocaleString()} users`,
        type: ActivityType.Watching
      },
      {
        name: `🎶 ${stats.totalSongsPlayed} songs played`,
        type: ActivityType.Playing
      }
    ];

    // If there are currently playing songs, add specific song info
    if (stats.currentlyPlaying > 0) {
      // Get a random currently playing song to display
      const playingEntries = Array.from(this.statsManager.stats.currentlyPlaying.values());
      if (playingEntries.length > 0) {
        const randomPlaying = playingEntries[Math.floor(Math.random() * playingEntries.length)];
        const songTitle = randomPlaying.song.title || randomPlaying.song.info?.title || 'Unknown Song';
        
        activities.unshift({
          name: `🎵 ${songTitle}`,
          type: ActivityType.Listening
        });
      }
    }

    // Add help command activity
    activities.push({
      name: '/help for commands',
      type: ActivityType.Playing
    });

    return activities;
  }

  // Set a custom activity (for special events)
  setCustomActivity(name, type = ActivityType.Playing) {
    this.client.user.setActivity(name, { type });
  }

  // Reset to normal activity cycling
  resetActivity() {
    this.updateActivity();
  }
}

module.exports = ActivityManager;
