require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const { Shoukaku, Connectors } = require('shoukaku');
const fs = require('fs');
const path = require('path');
const StatsManager = require('./utils/StatsManager');
const ActivityManager = require('./utils/ActivityManager');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.commands = new Collection();
client.buttons = new Collection();
client.selects = new Collection();
client.queues = new Map();
client.settings = new Map();

// Initialize stats and activity managers
client.stats = new StatsManager();
client.activityManager = new ActivityManager(client, client.stats);

// Build Lavalink nodes from environment variables
const Nodes = [];

// Main node (Primary)
if (process.env.LAVALINK_HOST) {
  Nodes.push({
    name: 'nexorafox-primary',
    url: `${process.env.LAVALINK_HOST}:${process.env.LAVALINK_PORT}`,
    auth: process.env.LAVALINK_PASSWORD,
    secure: process.env.LAVALINK_SECURE === 'true',
  });
}

// Backup nodes configuration
const backupNodes = [
  {
    envPrefix: 'LAVALINK_NODE1',
    defaultName: 'jirayu-backup'
  },
  {
    envPrefix: 'LAVALINK_NODE2', 
    defaultName: 'jmlite-backup'
  },
  {
    envPrefix: 'LAVALINK_NODE3',
    defaultName: 'ajiblogs-backup'
  },
  {
    envPrefix: 'LAVALINK_NODE4',
    defaultName: 'serenetia-backup'
  }
];

// Add backup nodes
backupNodes.forEach((nodeConfig, index) => {
  const name = process.env[`${nodeConfig.envPrefix}_NAME`];
  const host = process.env[`${nodeConfig.envPrefix}_HOST`];
  const port = process.env[`${nodeConfig.envPrefix}_PORT`];
  const password = process.env[`${nodeConfig.envPrefix}_PASSWORD`];
  const secure = process.env[`${nodeConfig.envPrefix}_SECURE`];
  
  if (name && host && port && password) {
    Nodes.push({
      name: `${name}-backup`,
      url: `${host}:${port}`,
      auth: password,
      secure: secure === 'true',
    });
  }
});

console.log(`📡 Configured ${Nodes.length} Lavalink nodes:`);
Nodes.forEach((node, index) => {
  console.log(`  ${index + 1}. ${node.name} - ${node.url}`);
});

const shoukakuOptions = {
  resume: true,
  resumeTimeout: 30,
  reconnectTries: 2, // Reduced from 3 to avoid spam
  reconnectInterval: 10000, // Increased from 5000 to 10 seconds
  restTimeout: 15000, // Increased timeout
  moveOnDisconnect: true, // Enable automatic failover
  userAgent: 'HyprWings-MusicBot/1.0.0 (Shoukaku/4.0.1)',
  voiceConnectionTimeout: 15000
};

client.shoukaku = new Shoukaku(new Connectors.DiscordJS(client), Nodes, shoukakuOptions);

// Shoukaku event handling with enhanced logging
client.shoukaku.on('ready', (name) => {
  console.log(`✅ Lavalink node ${name} is ready and operational!`);
  const activeNodes = [...client.shoukaku.nodes.values()].filter(n => n.state === 2);
  console.log(`🌐 Active nodes: ${activeNodes.map(n => n.name).join(', ')} (${activeNodes.length}/${client.shoukaku.nodes.size})`);
});

client.shoukaku.on('error', (name, error) => {
  console.error(`❌ Lavalink node ${name} error:`, error.message);
  // Don't log full stack trace for connection errors to reduce spam
  if (!error.message.includes('ETIMEDOUT') && !error.message.includes('ENETUNREACH')) {
    console.error('Full error:', error);
  }
});

client.shoukaku.on('close', (name, code, reason) => {
  console.warn(`🔌 Lavalink node ${name} closed: ${code} - ${reason || 'No reason provided'}`);
  const remainingNodes = [...client.shoukaku.nodes.values()].filter(n => n.state === 2);
  console.log(`🔄 Remaining active nodes: ${remainingNodes.map(n => n.name).join(', ') || 'None'}`);
});

client.shoukaku.on('disconnected', (name, reason) => {
  console.warn(`🔌 Lavalink node ${name} disconnected: ${reason || 'Unknown reason'}`);
  const workingNodes = [...client.shoukaku.nodes.values()].filter(n => n.state === 2);
  if (workingNodes.length > 0) {
    console.log(`✅ Fallback available: ${workingNodes.map(n => n.name).join(', ')}`);
  } else {
    console.error('⚠️  Warning: No active Lavalink nodes available!');
  }
});

client.shoukaku.on('debug', (name, info) => {
  // Only log important debug info, not all debug messages
  if (info.includes('Lavalink is ready') || info.includes('Resuming') || info.includes('Load')) {
    console.debug(`🔧 ${name}: ${info}`);
  }
});

// Load commands
const commandFolders = fs.readdirSync(path.join(__dirname, 'commands'));
for (const folder of commandFolders) {
  const commandFiles = fs.readdirSync(path.join(__dirname, 'commands', folder)).filter(file => file.endsWith('.js'));
  for (const file of commandFiles) {
    const command = require(path.join(__dirname, 'commands', folder, file));
    client.commands.set(command.data.name, command);
  }
}

// Load events
const eventFiles = fs.readdirSync(path.join(__dirname, 'events')).filter(file => file.endsWith('.js'));
for (const file of eventFiles) {
  const event = require(path.join(__dirname, 'events', file));
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
}

// Load buttons
const buttonFiles = fs.readdirSync(path.join(__dirname, 'interactions/buttons')).filter(file => file.endsWith('.js'));
for (const file of buttonFiles) {
  const button = require(path.join(__dirname, 'interactions/buttons', file));
  client.buttons.set(button.customId, button);
}

// Load selects (if any beyond collectors)
const selectFiles = fs.readdirSync(path.join(__dirname, 'interactions/selects')).filter(file => file.endsWith('.js'));
for (const file of selectFiles) {
  const select = require(path.join(__dirname, 'interactions/selects', file));
  client.selects.set(select.customId, select);
}

client.login(process.env.BOT_TOKEN);
