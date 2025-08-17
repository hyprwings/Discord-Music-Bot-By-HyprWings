module.exports = {
  name: 'voiceStateUpdate',
  async execute(oldState, newState, client) {
    const guildId = oldState.guild.id || newState.guild.id;
    const queue = client.queues.get(guildId);
    if (!queue) return;

    const botChannel = queue.voiceChannel;

    // Someone left the channel
    if (oldState.channelId === botChannel.id && oldState.channelId !== newState.channelId) {
      const channel = oldState.guild.channels.cache.get(botChannel.id);
      if (channel.members.size === 1 && channel.members.has(client.user.id)) {
        queue.timeout = setTimeout(async () => {
          await queue.player.disconnect();
          queue.textChannel.send({ content: 'Disconnected due to empty channel.' });
          client.queues.delete(guildId);
        }, 300000); // 5 minutes
      }
    }

    // Someone joined the channel
    if (newState.channelId === botChannel.id && oldState.channelId !== newState.channelId) {
      if (queue.timeout) {
        clearTimeout(queue.timeout);
        queue.timeout = null;
      }
    }
  },
};
