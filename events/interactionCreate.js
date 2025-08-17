module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      
      // Track command usage
      client.stats.incrementCommandsUsed();
      
      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error(error);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({ content: 'There was an error executing this command!', flags: 64 });
        } else if (interaction.deferred && !interaction.replied) {
          await interaction.editReply({ content: 'There was an error executing this command!' });
        }
      }
    } else if (interaction.isButton()) {
      let button = client.buttons.get(interaction.customId);
      
      // Check for dynamic playlist buttons
      if (!button && (interaction.customId.startsWith('playlist_play_') || interaction.customId.startsWith('playlist_shuffle_'))) {
        button = client.buttons.get('playlist_actions');
      }
      
      // Check for suggestion buttons
      if (!button && interaction.customId.startsWith('suggest_')) {
        button = client.buttons.get('suggest_buttons');
      }
      
      if (!button) return;
      try {
        await button.execute(interaction, client);
      } catch (error) {
        console.error(error);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({ content: 'There was an error with this button!', flags: 64 });
        } else if (interaction.deferred && !interaction.replied) {
          await interaction.editReply({ content: 'There was an error with this button!' });
        }
      }
    } else if (interaction.isStringSelectMenu()) {
      let select = client.selects.get(interaction.customId);
      
      // Check for dynamic playlist selects
      if (!select && interaction.customId === 'playlist_select') {
        select = client.selects.get('playlist_select');
      }
      
      // Check for suggestion selects
      if (!select && interaction.customId.startsWith('suggest_')) {
        select = client.selects.get('suggest_select');
      }
      
      if (!select) return; // Collectors handle search selects, this for others if added
      try {
        await select.execute(interaction, client);
      } catch (error) {
        console.error(error);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({ content: 'There was an error with this select menu!', flags: 64 });
        } else if (interaction.deferred && !interaction.replied) {
          await interaction.editReply({ content: 'There was an error with this select menu!' });
        }
      }
    }
  },
};
