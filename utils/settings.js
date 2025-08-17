const fs = require('fs');
const path = require('path');

const settingsFile = path.join(__dirname, '..', 'data', 'settings.json');

if (!fs.existsSync(path.join(__dirname, '..', 'data'))) {
  fs.mkdirSync(path.join(__dirname, '..', 'data'));
}
if (!fs.existsSync(settingsFile)) {
  fs.writeFileSync(settingsFile, JSON.stringify({ guilds: {} }, null, 2));
}

function getSettings(guildId) {
  const data = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
  if (!data.guilds[guildId]) {
    data.guilds[guildId] = {
      djRole: null,
      autoplay: true,
      autoDelete: 5, // seconds, 0 to disable
    };
    fs.writeFileSync(settingsFile, JSON.stringify(data, null, 2));
  }
  return data.guilds[guildId];
}

function setSettings(guildId, updates) {
  const data = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
  if (!data.guilds[guildId]) data.guilds[guildId] = {};
  Object.assign(data.guilds[guildId], updates);
  fs.writeFileSync(settingsFile, JSON.stringify(data, null, 2));
}

module.exports = { getSettings, setSettings };
