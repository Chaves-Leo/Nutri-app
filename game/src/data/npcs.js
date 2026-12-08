// Personagens não jogáveis e seus diálogos. Diálogos curtos: a ação não deve parar por muito tempo.
// talk(q) recebe um contexto de consulta e devolve { lines, actions }.
// q.stage(id): -1 não iniciada, índice do estágio, ou 'done'. q.flag(f), q.mat(m), q.level

const P = 'Aren';

export const NPCS = {
  odo: {
    name: 'Odo', title: 'Chefe da Estação',
    look: { skin: '#c89a78', hair: '#d8d8d0', body: '#4a3a2a', chest: '#b08a3a', arm: '#4a3a2a', legs: '#2a2420', boots: '#1a1410', belt: '#6a4a2a', weapon: null },
    talk(q) {
      const s = q.stage('main_1');
      if (s === -1 || s === 0) {
        return {
          lines: [
            ['Odo', 'Aren! Graças aos trilhos. A Maré Negra subiu com a lua e trouxe os afogados para o cais.'],
            ['Odo', 'O Âmago da ilha pulsa sob o Farol Quebrado. Grael, o velho carcereiro, devia guardá-lo... mas passei a noite ouvindo correntes.'],
            [P, 'E o trem?'],
            ['Odo', 'Morto. Sem o pulso do Âmago nenhuma caldeira acende. Traga o coração e eu te levo aonde a Linha alcançar.'],
            ['Odo', 'O cais fica a leste. Bram tem aço, Ysolde tem remédio. Não vá de mãos vazias.'],
          ],
          actions: [{ quest: 'start', id: 'main_1' }, { quest: 'talk', id: 'main_1' }],
        };
      }
      if (s === 1 || s === 2) return { lines: [['Odo', 'O Farol fica no fim do cais, depois das docas alagadas. Descanse nas lanternas pelo caminho: elas guardam seu progresso.']] };
      if (s === 3) {
        return {
          lines: [
            ['Odo', 'Isso... é um Âmago. Ainda quente. Ainda batendo.'],
            [P, 'Grael falou de uma menina de olhos de brasa, levada pelo Maquinista.'],
            ['Odo', 'Lyra. Sua irmã está viva, então. E se o Maquinista está drenando os corações, ela está no fim da Linha.'],
            ['Odo', 'A caldeira aceitou o fragmento. O trem anda de novo. Fale comigo na plataforma quando quiser partir.'],
          ],
          actions: [{ quest: 'talk', id: 'main_1' }, { flag: 'train_restored' }],
        };
      }
      return { lines: [['Odo', 'A Linha está viva de novo. Por pouco tempo, temo. Para onde?']], actions: [{ open: 'travel' }] };
    },
  },

  ysolde: {
    name: 'Ysolde', title: 'Mercadora',
    look: { skin: '#e0b898', hair: '#8a3a2a', body: '#6a3a4a', robe: '#4a2a36', arm: '#6a3a4a', legs: '#2a1a20', belt: '#c0a050', weapon: null },
    talk() { return { lines: [['Ysolde', 'Poções, lenha, ferro de segunda mão. Ouro na mesa, por favor.']], actions: [{ open: 'shop', id: 'ysolde' }] }; },
  },

  bram: {
    name: 'Bram', title: 'Ferreiro',
    look: { skin: '#b88a68', hair: '#2a1a12', body: '#5a3a28', chest: '#3a2a20', arm: '#b88a68', legs: '#3a2a22', belt: '#2a1a10', bulk: 1.3, weapon: 'club', wood: '#3a3a40' },
    talk(q) {
      const c = q.stage('side_captain');
      if (c === 1) {
        return {
          lines: [['Bram', 'Morrow caiu? Aquele homem afundou três navios e saiu andando de todos.'], ['Bram', 'Tome. Ferro do porão dele. Que sirva melhor a você do que serviu a ele.']],
          actions: [{ quest: 'talk', id: 'side_captain' }, { open: 'forge', id: 'bram' }],
        };
      }
      if (c === -1 && q.stage('main_1') >= 1) {
        return {
          lines: [
            ['Bram', 'Antes de ir: tem um capitão afogado na gruta sob o cais. Morrow. Arrasta metade da guarnição com ele.'],
            ['Bram', 'Derrube-o e eu pago em ferro. Agora, quer que eu forje ou melhore alguma coisa?'],
          ],
          actions: [{ quest: 'start', id: 'side_captain' }, { open: 'forge', id: 'bram' }],
        };
      }
      return { lines: [['Bram', 'Traga madeira e ferro e eu faço milagre. Diamante, se um dia achar, faço dois.']], actions: [{ open: 'forge', id: 'bram' }] };
    },
  },

  maren: {
    name: 'Maren', title: 'Guardiã da Vigília',
    look: { skin: '#d8b8a0', hair: '#e8e8e8', body: '#3a3a4a', robe: '#2a2a38', arm: '#3a3a4a', legs: '#1a1a22', weapon: null },
    talk(q) {
      const s = q.stage('side_wood');
      if (s === -1) {
        return {
          lines: [['Maren', 'Enquanto essa fogueira arder, os afogados não sobem a escada do porto.'], ['Maren', 'Mas a lenha acaba. Seis braçadas de madeira, juramentado. As árvores do cais ainda servem.']],
          actions: [{ quest: 'start', id: 'side_wood' }],
        };
      }
      if (s === 0) {
        if (q.mat('wood') >= 6) return { lines: [['Maren', 'Que a chama te devolva o favor.']], actions: [{ quest: 'deliver', id: 'side_wood' }] };
        return { lines: [['Maren', `Ainda faltam ${6 - q.mat('wood')} de madeira. As árvores do cais, lembra?`]] };
      }
      return { lines: [['Maren', 'A chama está alta. Vá em paz... ou o mais perto disso que esta ilha permite.']] };
    },
  },

  tobb: {
    name: 'Tobb', title: 'Pescador',
    look: { skin: '#c89878', hair: '#5a4a3a', head: 'hood', hood: '#4a5a3a', body: '#5a6a4a', arm: '#5a6a4a', legs: '#3a3a2a', weapon: 'harpoon', wood: '#5a4a34' },
    talk(q) {
      const s = q.stage('side_locket');
      if (s === -1) {
        return {
          lines: [['Tobb', 'Meu filho desceu à gruta da maré atrás de caranguejos. Antes da Maré Negra.'], ['Tobb', 'Não peço que o traga. Só... traga alguma coisa dele. Qualquer coisa.']],
          actions: [{ quest: 'start', id: 'side_locket' }],
        };
      }
      if (s === 0) return { lines: [['Tobb', 'A gruta fica sob as docas, depois da escada de cordas. Cuidado com a água.']] };
      if (s === 1) {
        return {
          lines: [['Tobb', '...O medalhão dele.'], ['Tobb', 'Fique com isto. Ele ia querer que alguém usasse. Que alguém voltasse.']],
          actions: [{ quest: 'talk', id: 'side_locket' }],
        };
      }
      return { lines: [['Tobb', 'O mar devolve tudo, um dia. Hoje devolveu o bastante.']] };
    },
  },
};

// Diálogos de cena (chefes, eventos)
export const SCENES = {
  grael_intro: [
    ['Grael', 'Mais um juramentado... Eu também jurei. Guardar o coração. Ninguém entra. Ninguém sai.'],
    ['Grael', 'O Maquinista levou a menina de olhos de brasa pela Linha. Disse que o mar ficaria em paz.'],
    ['Grael', 'O mar... NUNCA fica em paz.'],
  ],
  grael_phase2: [['Grael', 'AS CORRENTES... NÃO SÃO MINHAS!']],
  grael_death: [
    ['Grael', 'Leve... o coração. Antes que ele o leve.'],
    [P, 'Quem é o Maquinista?'],
    ['Grael', 'O homem que te ensinou... a jurar.'],
  ],
  locket_found: [[P, 'Um medalhão preso entre as pedras. Tem um retrato de menino. Tobb vai querer isto.']],
  train_locked: [['Odo', 'Sem o Âmago a caldeira não acende. Primeiro o Farol, Aren.']],
};

export const INTRO_TEXT = [
  'Há trezentos anos, os Juramentados derrotaram os Altos e arrancaram seus corações.',
  'Os Âmagos moveram trens, acenderam cidades e uniram os reinos ao longo da Linha Velada.',
  'Agora os corações estão morrendo. E alguém decidiu não deixá-los morrer sozinhos.',
  'Esta noite, na Ilha de Vhalor, o mar devolveu seus mortos.',
];
