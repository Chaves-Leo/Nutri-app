// As seis regiões: identidade visual, nível sugerido, estação de trem e estado de implementação.
export const REGIONS = {
  vhalor: {
    id: 'vhalor', order: 1, name: 'Ilha de Vhalor', subtitle: 'Onde a Maré Negra começou',
    level: '1–4', boss: 'Grael, o Carcereiro do Cais', bossId: 'grael', built: true,
    station: { area: 'vhalor_porto', spawn: 'station', name: 'Estação do Porto' },
    theme: {
      sky: ['#0e1a22', '#2a3a40'], far: '#1a2a30', mid: '#16232a', near: '#101a1e', fog: 'rgba(120,150,150,0.10)',
      ground: { top: '#4a6a5a', fill: '#2a3438', dark: '#1a2226', accent: '#5a7a6a', brick: '#323e42' },
      plank: '#6a4a30', plankDark: '#3e2a1a', water: '#123a40', waterTop: '#3a7a78',
      ambient: 'rgba(6,12,20,0.55)', weather: 'rain', light: '#ffb060', music: 'vhalor', bossMusic: 'boss',
    },
  },
  forest: {
    id: 'forest', order: 2, name: 'Floresta dos Exilados', subtitle: 'Onde os banidos aprenderam a morder',
    level: '4–8', boss: 'Mãe-Raiz Sythra', bossId: 'sythra', built: false,
    station: { area: 'forest_gate', spawn: 'station', name: 'Parada do Bosque' },
    theme: { sky: ['#0a1410', '#1e3226'], far: '#132a1c', mid: '#0f2016', near: '#0a160e', ground: { top: '#4a7a30', fill: '#2a2a1e', dark: '#181a12', accent: '#6a9a3a', brick: '#33331f' }, plank: '#5a4028', plankDark: '#30200f', water: '#1a3020', waterTop: '#3a6a3a', ambient: 'rgba(4,14,8,0.6)', weather: 'spores', light: '#c8ff70', music: 'forest' },
  },
  drakmor: {
    id: 'drakmor', order: 3, name: 'Montanhas de Drakmor', subtitle: 'O ferro sob a neve',
    level: '8–12', boss: 'Torrak, o Monte que Anda', bossId: 'torrak', built: false,
    station: { area: 'drakmor_mine', spawn: 'station', name: 'Estação da Mina' },
    theme: { sky: ['#1a2030', '#5a6a80'], far: '#3a4658', mid: '#2a3444', near: '#1c2430', ground: { top: '#d8e0ea', fill: '#4a505a', dark: '#2a2e36', accent: '#a8b4c4', brick: '#555c66' }, plank: '#5a4a3a', plankDark: '#30281e', water: '#203040', waterTop: '#8ab0c8', ambient: 'rgba(10,14,30,0.45)', weather: 'snow', light: '#9ad8ff', music: 'mountain' },
  },
  forge: {
    id: 'forge', order: 4, name: 'Forja do Abismo', subtitle: 'Onde se refinam corações de deuses',
    level: '12–16', boss: 'Vhorz, a Infernarca', bossId: 'vhorz', built: false,
    station: { area: 'forge_gate', spawn: 'station', name: 'Plataforma da Fundição' },
    theme: { sky: ['#1a0806', '#4a1808'], far: '#2a0e0a', mid: '#200a08', near: '#140604', ground: { top: '#8a3a1a', fill: '#2a1a18', dark: '#160c0a', accent: '#ff6a2a', brick: '#3a2420' }, plank: '#4a3a34', plankDark: '#2a1e1a', water: '#a02a08', waterTop: '#ffb040', ambient: 'rgba(30,6,0,0.5)', weather: 'embers', light: '#ff7a30', music: 'forge' },
  },
  broken: {
    id: 'broken', order: 5, name: 'Reino Partido', subtitle: 'As ruínas da primeira tentativa',
    level: '16–20', boss: 'Rainha Estilhaçada Ilenya', bossId: 'ilenya', built: false,
    station: { area: 'broken_plaza', spawn: 'station', name: 'Estação de Ilenmar' },
    theme: { sky: ['#140a24', '#3a2050'], far: '#2a1a40', mid: '#1e1230', near: '#140c22', ground: { top: '#8a70c0', fill: '#2a2236', dark: '#18121f', accent: '#c8a0ff', brick: '#3a3048' }, plank: '#4a4060', plankDark: '#2a2236', water: '#2a1040', waterTop: '#a070ff', ambient: 'rgba(14,4,30,0.5)', weather: 'shards', light: '#c890ff', music: 'broken' },
  },
  throne: {
    id: 'throne', order: 6, name: 'Trono dos Deuses', subtitle: 'O fim da Linha',
    level: '20–25', boss: 'Varek, o Maquinista', bossId: 'varek', built: false,
    station: { area: 'throne_gate', spawn: 'station', name: 'Terminal do Trono' },
    theme: { sky: ['#0a0806', '#3a2a10'], far: '#2a2010', mid: '#1c160c', near: '#100c06', ground: { top: '#c8a040', fill: '#2a2418', dark: '#16120c', accent: '#ffd060', brick: '#3a3220' }, plank: '#5a4a2a', plankDark: '#30260f', water: '#1a1408', waterTop: '#ffd060', ambient: 'rgba(16,10,0,0.45)', weather: 'motes', light: '#ffd070', music: 'throne' },
  },
};
export const REGION_ORDER = ['vhalor', 'forest', 'drakmor', 'forge', 'broken', 'throne'];
