const { SlashCommandBuilder } = require('discord.js');
const { createNowPlayingEmbed } = require('../../utils/embedUtils');

const filters = {
  none: null,
  bassboost: { equalizer: [{ band: 0, gain: 0.3 }, { band: 1, gain: 0.3 }, { band: 2, gain: 0.3 }] },
  nightcore: { timescale: { pitch: 1.2, rate: 1.2 } },
  vaporwave: { timescale: { pitch: 0.5 } },
  pop: { equalizer: [{ band: 0, gain: -0.25 }, { band: 1, gain: 0.48 }, { band: 2, gain: 0.59 }, { band: 3, gain: 0.72 }, { band: 4, gain: 0.56 }, { band: 5, gain: 0.15 }, { band: 6, gain: -0.24 }, { band: 7, gain: -0.24 }, { band: 8, gain: -0.16 }, { band: 9, gain: -0.16 }] },
  soft: { lowPass: { smoothing: 20.0 } },
  treblebass: { equalizer: [{ band: 0, gain: 0.6 }, { band: 1, gain: 0.67 }, { band: 2, gain: 0.67 }, { band: 3, gain: 0 }, { band: 4, gain: -0.5 }, { band: 5, gain: 0.15 }, { band: 6, gain: -0.45 }, { band: 7, gain: 0.23 }, { band: 8, gain: 0.35 }, { band: 9, gain: 0.45 }, { band: 10, gain: 0.55 }, { band: 11, gain: 0.6 }, { band: 12, gain: 0.55 }] },
  eightd: { rotation: { rotationHz: 0.2 } },
  karaoke: { karaoke: { level: 1.0, monoLevel: 1.0, filterBand: 220, filterWidth: 100 } },
  vibrato: { vibrato: { depth: 0.75, frequency: 5 } },
  tremolo: { tremolo: { depth: 0.75, frequency: 5 } },
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('filter')
    .setDescription('Apply a music filter.')
    .addStringOption(option => 
      option.setName('preset')
        .setDescription('Filter preset')
        .setRequired(true)
        .addChoices(
          { name: 'None', value: 'none' },
          { name: 'Bassboost', value: 'bassboost' },
          { name: 'Nightcore', value: 'nightcore' },
          { name: 'Vaporwave', value: 'vaporwave' },
          { name: 'Pop', value: 'pop' },
          { name: 'Soft', value: 'soft' },
          { name: 'Treblebass', value: 'treblebass' },
          { name: '8D', value: 'eightd' },
          { name: 'Karaoke', value: 'karaoke' },
          { name: 'Vibrato', value: 'vibrato' },
          { name: 'Tremolo', value: 'tremolo' }
        )),
  async execute(interaction, client) {
    await interaction.deferReply();
    
    const queue = client.queues.get(interaction.guild.id);
    if (!queue || !queue.current) return interaction.editReply({ content: 'Nothing is playing.' });

    const preset = interaction.options.getString('preset');
    const filter = filters[preset];

    if (preset === 'none') {
      await queue.player.setFilters({});
    } else {
      await queue.player.setFilters(filter);
    }

    queue.currentFilter = preset;

    if (queue.nowPlayingMessage) {
      const embed = createNowPlayingEmbed(queue.current, queue.player.position, queue.volume, queue.paused, queue.loopMode, preset);
      await queue.nowPlayingMessage.edit({ embeds: [embed] });
    }

    return interaction.editReply({ content: `Applied filter: ${preset}` });
  },
};
