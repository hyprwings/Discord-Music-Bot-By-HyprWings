class StatsManager {
  constructor() {
    this.stats = {
      totalSongsPlayed: 0,
      currentlyPlaying: new Map(), // guildId -> { song, startTime }
      startTime: Date.now(),
      commandsUsed: 0
    };
  }

  // Increment total songs played
  incrementSongsPlayed() {
    this.stats.totalSongsPlayed++;
  }

  // Set currently playing song for a guild
  setCurrentlyPlaying(guildId, song) {
    this.stats.currentlyPlaying.set(guildId, {
      song: song,
      startTime: Date.now()
    });
  }

  // Remove currently playing song for a guild
  removeCurrentlyPlaying(guildId) {
    this.stats.currentlyPlaying.delete(guildId);
  }

  // Get currently playing song for a guild
  getCurrentlyPlaying(guildId) {
    return this.stats.currentlyPlaying.get(guildId);
  }

  // Get total currently playing songs across all guilds
  getTotalCurrentlyPlaying() {
    return this.stats.currentlyPlaying.size;
  }

  // Increment commands used
  incrementCommandsUsed() {
    this.stats.commandsUsed++;
  }

  // Get uptime in readable format
  getUptime() {
    const uptime = Date.now() - this.stats.startTime;
    const hours = Math.floor(uptime / (1000 * 60 * 60));
    const minutes = Math.floor((uptime % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  }

  // Get all stats
  getStats(client) {
    const totalUsers = client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0);
    const totalServers = client.guilds.cache.size;
    
    return {
      totalSongsPlayed: this.stats.totalSongsPlayed,
      currentlyPlaying: this.getTotalCurrentlyPlaying(),
      totalServers: totalServers,
      totalUsers: totalUsers,
      uptime: this.getUptime(),
      commandsUsed: this.stats.commandsUsed
    };
  }
}

module.exports = StatsManager;
