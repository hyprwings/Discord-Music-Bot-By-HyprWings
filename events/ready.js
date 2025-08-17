const { REST, Routes } = require('discord.js');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    console.log(`Logged in as ${client.user.tag}`);

    const commands = Array.from(client.commands.values()).map(cmd => cmd.data.toJSON());

    const rest = new REST({ version: '10' }).setToken(process.env.BOT_TOKEN);

    try {
      await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commands });
      console.log('Successfully registered global slash commands.');
    } catch (error) {
      console.error('Error registering commands:', error);
    }

    // Start activity updates
    client.activityManager.startActivityUpdates();
    console.log('Activity manager started');

    // Log initial stats
    const stats = client.stats.getStats(client);
    console.log(`Bot ready! Serving ${stats.totalServers} servers with ${stats.totalUsers} users`);
  },
};
