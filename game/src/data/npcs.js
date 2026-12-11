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
            ['Odo', 'A caldeira aceitou o fragmento. O trem anda de novo, e os trilhos até a Floresta dos Exilados estão livres.'],
            ['Odo', 'Use a estação aqui do lado quando quiser partir. A parada de lá se chama Parada do Bosque.'],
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
          actions: [{ quest: 'start', id: 'side_captain' }, { quest: 'talk', id: 'side_captain' }, { open: 'forge', id: 'bram' }],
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

  hilde: {
    name: 'Hilde', title: 'Curandeira',
    look: { skin: '#e0c0a0', hair: '#c8c0b0', head: 'hood', hood: '#3a4a2a', body: '#4a5a34', robe: '#3a4a2a', arm: '#4a5a34', legs: '#2a2a1a', belt: '#8a6a3a', weapon: null },
    talk(q) {
      const s = q.stage('side_cellar');
      if (s === -1) {
        return {
          lines: [
            ['Hilde', 'Entre, entre, e feche a porta. A chuva estraga as ervas.'],
            ['Hilde', 'Desde a Maré Negra, as ratazanas do cais subiram pelo esgoto e tomaram meu porão. Roeram metade dos meus bálsamos.'],
            [P, 'Quantas?'],
            ['Hilde', 'Seis, pelo barulho. Grandes como gatos. A escada fica ali no fundo. Leve uma tocha... ou só a espada.'],
          ],
          actions: [{ quest: 'start', id: 'side_cellar' }],
        };
      }
      if (s === 0) {
        const left = Math.max(0, 6 - q.progress('side_cellar'));
        return { lines: [['Hilde', `Ainda ouço guinchos lá embaixo. Faltam ${left}. A escada do porão fica no fundo da casa.`]] };
      }
      if (s === 1) {
        return {
          lines: [['Hilde', 'Silêncio no porão! Faz semanas que não ouço isso.'], ['Hilde', 'Tome. Poções de verdade, não a água colorida que vendem no porto.']],
          actions: [{ quest: 'talk', id: 'side_cellar' }],
        };
      }
      return { lines: [['Hilde', 'Se o corte for fundo, volte aqui. Se for muito fundo, volte mais rápido.']] };
    },
  },

  corvin: {
    name: 'Corvin', title: 'Taverneiro',
    look: { skin: '#c8987a', hair: '#3a2a1a', beard: true, body: '#5a3a2a', chest: '#c8b890', arm: '#c8987a', legs: '#2a2220', belt: '#2a1a10', bulk: 1.2, weapon: null },
    talk(q) {
      const s = q.stage('side_harpoon');
      if (s === -1) {
        return {
          lines: [
            ['Corvin', 'A Taverna do Arpão serve qualquer um que ainda respire. Os outros, eu ponho pra fora.'],
            ['Corvin', 'Os arpoadores afogados fecharam o cais. Nenhum barco sai, nenhum peixe entra, ninguém bebe.'],
            ['Corvin', 'Derrube quatro deles e eu te dou o elmo do meu velho. Ainda cheira a sal, mas protege.'],
          ],
          actions: [{ quest: 'start', id: 'side_harpoon' }],
        };
      }
      if (s === 0) {
        const left = Math.max(0, 4 - q.progress('side_harpoon'));
        return { lines: [['Corvin', `Ainda faltam ${left} arpoadores. Ficam nas docas, atirando de longe. Esquive e aproxime-se.`]] };
      }
      if (s === 1) {
        return {
          lines: [['Corvin', 'Já ouvi os barqueiros cantando de novo. Foi você, então.'], ['Corvin', 'O elmo é seu. Equipe-o no inventário, no espaço de capacete.']],
          actions: [{ quest: 'talk', id: 'side_harpoon' }],
        };
      }
      return { lines: [['Corvin', 'Primeira caneca é por conta da casa. A segunda também, depois do que você fez.']] };
    },
  },

  pell: {
    name: 'Pell', title: 'Marinheiro Velho',
    look: { skin: '#b88a6a', hair: '#e0e0d8', beard: '#e8e8e0', body: '#2a3a5a', chest: '#c8b890', arm: '#2a3a5a', legs: '#2a2a30', belt: '#5a3a1a', weapon: null },
    talk(q) {
      if (q.flag('boss_grael')) return { lines: [['Pell', 'O farol acendeu de novo? Então ainda há esperança na Linha. A próxima estação é a Floresta dos Exilados.'], ['Pell', 'Dizem que lá as árvores lembram de quem as cortou.']] };
      return {
        lines: [
          ['Pell', 'Navego desde antes de você nascer, garoto. Nunca vi a maré ficar preta.'],
          ['Pell', 'Dica de velho: nos telhados e plataformas do cais há baús esquecidos. E as lanternas guardam seu caminho, descanse nelas.'],
        ],
      };
    },
  },

  huld: {
    name: 'Huld', title: 'Sargento da Guarda',
    look: { skin: '#c8a080', hair: '#5a5048', beard: '#5a5048', head: 'helm', helm: '#7a8088', body: '#5a606c', chest: '#9aa0aa', shoulder: '#8a909a', arm: '#5a606c', legs: '#2a2a30', belt: '#3a2a1a', cape: '#7a1c1c', weapon: 'sword', steel: '#9aa0aa' },
    talk(q) {
      const s = q.stage('side_guard');
      if (s === -1) {
        return {
          lines: [
            ['Huld', 'Sobrou meia guarnição depois da Maré Negra. E metade das lanças enferrujou na chuva.'],
            ['Huld', 'Traga 5 de Ferro e o arsenal volta a funcionar. Pago em ouro e em piche, que afogado detesta fogo.'],
          ],
          actions: [{ quest: 'start', id: 'side_guard' }],
        };
      }
      if (s === 0) {
        if (q.mat('iron') >= 5) return { lines: [['Huld', 'Ferro bom, ou quase. Os rapazes agradecem.']], actions: [{ quest: 'deliver', id: 'side_guard' }] };
        return { lines: [['Huld', `Faltam ${5 - q.mat('iron')} de Ferro. Tem veio no cais e na gruta. Bram também vende.`]] };
      }
      return { lines: [['Huld', 'Enquanto houver um de nós de pé, o porto não cai. Vá tranquilo, juramentado.']] };
    },
  },

  // ---------------------------------------------------------------- Região 2: Parada do Bosque
  vessa: {
    name: 'Vessa', title: 'Líder dos Exilados',
    look: { skin: '#c89a74', hair: '#2a1a12', head: 'hood', hood: '#2e3e22', body: '#3e4a2a', chest: '#6a5a3a', arm: '#3e4a2a', legs: '#2a2418', boots: '#1a140e', belt: '#5a3a22', cape: '#24321a', weapon: 'bow', wood: '#4a3424' },
    talk(q) {
      const s = q.stage('main_2');
      if (s === -1 || s === 0) {
        return {
          lines: [
            ['Vessa', 'Um juramentado descendo do trem. Faz dez anos que isso não acontece. Mãos longe da espada e conversamos.'],
            ['Vessa', 'Somos os banidos das cidades da Linha. A floresta nos aceitou quando ninguém mais aceitou.'],
            ['Vessa', 'Mas a Mãe-Raiz enlouqueceu. Sythra guardava o Âmago no Coração da Mata. Desde que o homem dos trilhos passou, ela ataca tudo que respira.'],
            [P, 'O Maquinista esteve aqui.'],
            ['Vessa', 'Com uma menina de cabelo cor de brasa. Siga a Trilha dos Banidos e atravesse o Brejo. O Coração fica no fim.'],
          ],
          actions: [{ quest: 'start', id: 'main_2' }, { quest: 'talk', id: 'main_2' }],
        };
      }
      if (s === 1 || s === 2) return { lines: [['Vessa', 'Leste, sempre leste. Trilha, depois o Brejo, depois o Coração. Acenda as lanternas: elas ainda nos protegem.'], ['Vessa', 'Ilka forja com diamante, se você achar algum. Dizem que a toca do alfa tem um veio.']] };
      if (s === 3) {
        return {
          lines: [
            ['Vessa', 'Está batendo... mais devagar que antes, mas está batendo.'],
            ['Vessa', 'Leve-o. A floresta vai sarar sozinha agora, sem ninguém sugando o coração dela.'],
            ['Vessa', 'Com dois corações na caldeira, o trem tem força para abrir caminho na neve. Os trilhos até Drakmor estão livres.'],
            ['Vessa', 'Lá em cima, procure Brenna, a chefe da mina. Se o Maquinista passou pelas montanhas, ela viu.'],
          ],
          actions: [{ quest: 'talk', id: 'main_2' }, { flag: 'tracks_drakmor' }],
        };
      }
      return { lines: [['Vessa', 'A Parada é sua casa também, juramentado. O trem já sobe até Drakmor: use a estação quando quiser.']], actions: [{ open: 'travel' }] };
    },
  },

  dag: {
    name: 'Dag', title: 'Caçador',
    look: { skin: '#b8885e', hair: '#6a4a2a', beard: '#6a4a2a', head: 'hood', hood: '#5a5450', body: '#5a4a32', chest: '#8a7a52', arm: '#5a4a32', legs: '#3a3022', boots: '#1e1812', belt: '#3a2a1a', weapon: 'dagger', steel: '#a8a8a0' },
    talk(q) {
      const w = q.stage('side_wolves'), sc = q.stage('side_scout');
      if (w === -1) {
        return {
          lines: [['Dag', 'Os lobos cinzentos estão mais ousados. Atacaram dois dos nossos na trilha.'], ['Dag', 'Derrube seis e eu te dou um capuz feito com a pele de um deles. Esquente-se com a vingança.']],
          actions: [{ quest: 'start', id: 'side_wolves' }],
        };
      }
      if (w === 0) return { lines: [['Dag', `Ainda faltam ${Math.max(0, 6 - q.progress('side_wolves'))}. Eles pulam de longe: quando o lobo se agachar, saia da frente.`]] };
      if (w === 1) return { lines: [['Dag', 'Seis! A matilha vai pensar duas vezes.'], ['Dag', 'O capuz é seu. Os lobos sentem o cheiro e hesitam.']], actions: [{ quest: 'talk', id: 'side_wolves' }] };
      if (sc === -1) {
        return {
          lines: [['Dag', 'Uma coisa a mais. Meu batedor, Fenn, sumiu no Brejo há uma semana. Levava o único mapa das trilhas até Drakmor.'], ['Dag', 'Se achar o mapa, traga. Se achar o Fenn... me diga com cuidado.']],
          actions: [{ quest: 'start', id: 'side_scout' }],
        };
      }
      if (sc === 0) return { lines: [['Dag', 'O Brejo fica depois da trilha. Fenn sempre parava perto da água funda.']] };
      if (sc === 1) return { lines: [['Dag', '...O mapa. E nada do Fenn.'], ['Dag', 'Fique com o ouro dele. Ele ia preferir que fosse para alguém que ainda caminha.']], actions: [{ quest: 'talk', id: 'side_scout' }] };
      return { lines: [['Dag', 'Mantenha a lâmina limpa e o vento na cara. Assim o lobo não te sente.']] };
    },
  },

  lorn: {
    name: 'Lorn', title: 'Mascate',
    look: { skin: '#d0a882', hair: '#8a6a3a', head: 'cap', helm: '#6a4a2a', body: '#6a4a2e', chest: '#a88a5a', arm: '#6a4a2e', legs: '#3a2a1e', belt: '#2a1a10', bulk: 1.15, weapon: null },
    talk() { return { lines: [['Lorn', 'Poção grande, piche, lenha seca. Diamante só quando alguém me trouxer um... coisa rara por aqui.']], actions: [{ open: 'shop', id: 'lorn' }] }; },
  },

  ilka: {
    name: 'Ilka', title: 'Curtidora e Ferreira',
    look: { skin: '#a8785a', hair: '#c8c0b0', body: '#4a3a2a', chest: '#6a4a2a', arm: '#a8785a', legs: '#2a2218', belt: '#3a2a1a', bulk: 1.15, weapon: 'club', wood: '#4a4a52' },
    talk(q) {
      const a = q.stage('side_alpha');
      if (a === -1 && q.level >= 5) {
        return {
          lines: [['Ilka', 'Tem um lobo velho na toca, perto da trilha. Presa-Velha. Do tamanho de um boi e duas vezes mais esperto.'], ['Ilka', 'Me traga a notícia de que ele caiu e eu faço um amuleto com o dente dele. Agora, forja?']],
          actions: [{ quest: 'start', id: 'side_alpha' }, { quest: 'talk', id: 'side_alpha' }, { open: 'forge', id: 'ilka' }],
        };
      }
      if (a === 1) return { lines: [['Ilka', 'Presa-Velha caiu? Então a toca é nossa de novo.'], ['Ilka', 'Aqui. Furei o dente e passei um cordão. Dá sorte. Ou pelo menos dá medo.']], actions: [{ quest: 'talk', id: 'side_alpha' }, { open: 'forge', id: 'ilka' }] };
      return { lines: [['Ilka', 'Um diamante e eu faço uma arma que corta raiz como manteiga. Sem diamante, faço o que der.']], actions: [{ open: 'forge', id: 'ilka' }] };
    },
  },

  mirra: {
    name: 'Mirra', title: 'Ervanária',
    look: { skin: '#e0c0a0', hair: '#3a5a2a', body: '#4a5a3a', robe: '#3a4a2a', arm: '#4a5a3a', legs: '#2a2a1a', belt: '#8a6a3a', weapon: null },
    talk(q) {
      const s = q.stage('side_moths');
      if (s === -1) {
        return {
          lines: [['Mirra', 'Cuidado onde pisa, tem semente secando no chão.'], ['Mirra', 'As mariposas pálidas estão envenenando minhas plantas. O pó das asas mata tudo que toca.'], ['Mirra', 'Cinco delas, na trilha e no brejo. Faça isso e eu te dou algo que eu mesma costurei.']],
          actions: [{ quest: 'start', id: 'side_moths' }],
        };
      }
      if (s === 0) return { lines: [['Mirra', `Ainda faltam ${Math.max(0, 5 - q.progress('side_moths'))} mariposas. Se o veneno pegar, beba uma poção ou descanse numa lanterna.`]] };
      if (s === 1) return { lines: [['Mirra', 'O jardim respirou hoje. Obrigada.'], ['Mirra', 'Tome a bolsa de ervas. E uma poção grande, por precaução.']], actions: [{ quest: 'talk', id: 'side_moths' }] };
      return { lines: [['Mirra', 'Ervas não curam tudo. Mas curam mais do que a maioria das espadas.']] };
    },
  },

  // ---------------------------------------------------------------- Região 3: Estação da Mina
  brenna: {
    name: 'Brenna', title: 'Chefe da Mina',
    look: { skin: '#c8987a', hair: '#8a3a1a', head: 'cap', helm: '#7a6a3a', body: '#5a4a3a', chest: '#8a6a4a', shoulder: '#6a6e76', arm: '#5a4a3a', legs: '#3a3028', boots: '#1e1a16', belt: '#3a2a1a', cape: '#4a3a5a', bulk: 1.15, weapon: 'pick', wood: '#5a4a34', steel: '#9aa0a8' },
    talk(q) {
      const s = q.stage('main_3');
      if (s === -1 || s === 0) {
        return {
          lines: [
            ['Brenna', 'Um trem subindo a serra. Achei que nunca mais ia ouvir esse apito.'],
            ['Brenna', 'Você chegou numa hora ruim, juramentado. O Monte acordou.'],
            [P, 'O Monte?'],
            ['Brenna', 'Torrak. A montanha que anda. Dormiu trezentos anos com o Âmago no peito, e a gente cavava em volta dele como formiga em volta de um boi.'],
            ['Brenna', 'Faz um mês, um homem de casaco de maquinista subiu com uma menina. Foram até o Cume. Desde então, Torrak anda, e cada passo dele derruba uma galeria.'],
            ['Brenna', 'Suba a Encosta, atravesse o Desfiladeiro do Vento e chegue ao Cume. Se puder acalmar o Monte... acalme. Se não puder, derrube.'],
          ],
          actions: [{ quest: 'start', id: 'main_3' }, { quest: 'talk', id: 'main_3' }],
        };
      }
      if (s === 1 || s === 2) return { lines: [['Brenna', 'Encosta, depois o Desfiladeiro, depois o Cume. Quando o chão brilhar vermelho, é gelo caindo: corra.'], ['Brenna', 'Korr forja com diamante. As Galerias Fundas, no meio da Encosta, ainda têm veio, se você tiver estômago para descer.']] };
      if (s === 3) {
        return {
          lines: [
            ['Brenna', 'O apito da caldeira mudou de tom. É o coração do Monte, não é?'],
            [P, 'Havia um cravo de ferro no peito dele. Alguém prendeu ali de propósito.'],
            ['Brenna', 'O Maquinista. Ele não rouba os corações: ele os amarra à Linha, como quem atrela um boi.'],
            ['Brenna', 'Os trilhos para a Forja do Abismo passam por dentro da montanha. A avalanche tinha fechado tudo, mas com o Monte quieto meus mineiros abriram o túnel enquanto você descia.'],
            ['Brenna', 'O trem desce até a Plataforma da Fundição. Procure Ashka, a Mestra-Fundidora. Se o Maquinista desceu para o fogo, ela sabe.'],
          ],
          actions: [{ quest: 'talk', id: 'main_3' }, { flag: 'tracks_forge' }],
        };
      }
      return { lines: [['Brenna', 'O túnel da Forja está aberto. Use a estação quando quiser descer. E leve casaco leve: lá embaixo o inverno não existe.']], actions: [{ open: 'travel' }] };
    },
  },

  korr: {
    name: 'Korr', title: 'Mestre-Ferreiro',
    look: { skin: '#a8785a', hair: '#1a1a1a', beard: '#c8c8c8', body: '#3a3a42', chest: '#5a3a22', arm: '#a8785a', legs: '#2a2a30', belt: '#2a1a10', bulk: 1.4, weapon: 'club', wood: '#5a5a66' },
    talk(q) {
      const o = q.stage('side_ore'), f = q.stage('side_foreman');
      if (o === -1) {
        return {
          lines: [['Korr', 'A avalanche soterrou meu estoque inteiro. Tenho diamante, mas sem ferro não faço nem prego.'], ['Korr', 'Traga 10 de Ferro e eu te dou um capacete que já salvou mais cabeças do que eu consigo contar. Enquanto isso, forja?']],
          actions: [{ quest: 'start', id: 'side_ore' }, { open: 'forge', id: 'korr' }],
        };
      }
      if (o === 0) {
        if (q.mat('iron') >= 10) return { lines: [['Korr', 'Isso sim é ferro. Pegue o capacete, que eu volto ao trabalho.']], actions: [{ quest: 'deliver', id: 'side_ore' }, { open: 'forge', id: 'korr' }] };
        return { lines: [['Korr', `Faltam ${10 - q.mat('iron')} de Ferro. A Encosta e as Galerias têm veio. Sel também vende, caro.`]], actions: [{ open: 'forge', id: 'korr' }] };
      }
      if (f === -1 && q.level >= 9) {
        return {
          lines: [
            ['Korr', 'Gorst era meu capataz. Desceu nas Galerias Fundas para tirar a equipe quando o Monte acordou. Não voltou.'],
            ['Korr', 'Dizem que ainda tem gente lá embaixo batendo picareta no escuro. Gente que não respira.'],
            ['Korr', 'Se for o Gorst... dê descanso a ele. Ele ia preferir assim.'],
          ],
          actions: [{ quest: 'start', id: 'side_foreman' }, { quest: 'talk', id: 'side_foreman' }, { open: 'forge', id: 'korr' }],
        };
      }
      if (f === 1) return { lines: [['Korr', '...Então ele descansou.'], ['Korr', 'A picareta dele tinha uma pedra de gelo que nunca derreteu. Arranquei para você. Use bem.']], actions: [{ quest: 'talk', id: 'side_foreman' }, { open: 'forge', id: 'korr' }] };
      return { lines: [['Korr', 'Diamante corta. Vibranium canta. Se um dia achar vibranium, traga: levo qualquer arma ao nível máximo.']], actions: [{ open: 'forge', id: 'korr' }] };
    },
  },

  sel: {
    name: 'Sel', title: 'Intendente',
    look: { skin: '#e0b898', hair: '#3a3a4a', head: 'hood', hood: '#4a5a72', body: '#4a5a72', robe: '#3a4a62', arm: '#4a5a72', legs: '#2a2a32', belt: '#a08a3a', weapon: null },
    talk() { return { lines: [['Sel', 'Poções, piche, ferro e o único diamante à venda nesta serra. Preço de montanha.']], actions: [{ open: 'shop', id: 'sel' }] }; },
  },

  teodor: {
    name: 'Teodor', title: 'Engenheiro Aposentado',
    look: { skin: '#d8b898', hair: '#e8e8e8', beard: '#e8e8e8', body: '#3a3a3a', chest: '#a08a5a', arm: '#3a3a3a', legs: '#2a2420', belt: '#5a3a1a', weapon: null },
    talk(q) {
      const s = q.stage('side_journal');
      if (s === -1) {
        return {
          lines: [
            ['Teodor', 'Esta estação fui eu que desenhei. Há trinta anos. Junto com um rapaz brilhante chamado Varek.'],
            [P, 'Varek?'],
            ['Teodor', 'Vocês o chamam de Maquinista agora. Na época ele só queria que os trens andassem.'],
            ['Teodor', 'Deixei meu diário de obra nas Galerias Fundas, na plataforma mais alta. Se ainda existir, traga. Tem coisa ali que eu não lembro mais... e coisa que eu queria esquecer.'],
          ],
          actions: [{ quest: 'start', id: 'side_journal' }],
        };
      }
      if (s === 0) return { lines: [['Teodor', 'As Galerias ficam na entrada de mina, no meio da Encosta. O diário estava na plataforma mais alta, perto do veio de diamante.']] };
      if (s === 1) {
        return {
          lines: [
            ['Teodor', '...Minha letra. Meu Deus, como eu era jovem.'],
            ['Teodor', 'Aqui. "A Linha não é uma ferrovia. É um circuito. Cada estação é uma câmara, cada Âmago é um pistão, e no fim da Linha fica o Trono."'],
            ['Teodor', '"Falta uma peça", escreveu Varek. "Alguém que segure o fogo sem se queimar." Eu achei que era metáfora.'],
            ['Teodor', 'Fique com isto. E com este diamante, que guardei para um dia ruim. Hoje é um.'],
          ],
          actions: [{ quest: 'talk', id: 'side_journal' }],
        };
      }
      return { lines: [['Teodor', 'Os trens ainda são bonitos, sabia? Mesmo agora. É isso que dói.']] };
    },
  },

  tess: {
    name: 'Tess', title: 'Cozinheira',
    look: { skin: '#e0b090', hair: '#d8c070', body: '#6a4a3a', robe: '#5a3a2a', arm: '#6a4a3a', legs: '#2a2220', belt: '#e8e0d0', bulk: 1.2, weapon: null },
    talk(q) {
      const s = q.stage('side_ghouls');
      if (s === -1) {
        return {
          lines: [
            ['Tess', 'Senta, come alguma coisa. Ensopado de bode. Não pergunte qual bode.'],
            ['Tess', 'A equipe do Gorst comia aqui todo dia. Agora eles andam pela Encosta e pelas Galerias com a pele azul e os olhos acesos.'],
            ['Tess', 'Derrube seis deles. Não por vingança. Para que parem de andar.'],
          ],
          actions: [{ quest: 'start', id: 'side_ghouls' }],
        };
      }
      if (s === 0) return { lines: [['Tess', `Faltam ${Math.max(0, 6 - q.progress('side_ghouls'))}. Eles atacam duas vezes seguidas: bloqueie a primeira e espere a segunda.`]] };
      if (s === 1) return { lines: [['Tess', 'Obrigada. Vou deixar seis pratos virados na mesa hoje.'], ['Tess', 'Leve a lamparina do Gorst. E duas poções. Você vai precisar mais do que eles.']], actions: [{ quest: 'talk', id: 'side_ghouls' }] };
      return { lines: [['Tess', 'Sempre tem ensopado. Sempre. É a única regra desta cozinha.']] };
    },
  },

  // ---------------------------------------------------------------- Região 4: Plataforma da Fundição
  ashka: {
    name: 'Ashka', title: 'Mestra-Fundidora',
    look: { skin: '#8a5a44', hair: '#e0dcd8', body: '#3a2a26', chest: '#7a3a1a', shoulder: '#6a5a58', arm: '#8a5a44', legs: '#2a2020', boots: '#141010', belt: '#c08a3a', cape: '#5a1a10', bulk: 1.2, weapon: 'club', wood: '#3a3a44' },
    talk(q) {
      const s = q.stage('main_4');
      if (s === -1 || s === 0) {
        return {
          lines: [
            ['Ashka', 'Um trem descendo pelo túnel novo. Brenna mandou recado: "vai chegar alguém teimoso". Você tem cara.'],
            ['Ashka', 'Esta é a Forja do Abismo. Há trezentos anos os Juramentados trouxeram para cá os corações dos Altos e aprenderam a refiná-los. Toda caldeira da Linha começou aqui.'],
            ['Ashka', 'Mas o Âmago da Forja nunca foi arrancado. Ele tem dona: Vhorz, a Infernarca. A última Alta que ainda dormia.'],
            [P, 'E agora ela acordou.'],
            ['Ashka', 'O Maquinista desceu com a menina e uma corrente de ferro negro. Desde então o rio sobe e os fornos acendem sozinhos. Meus fundidores viraram escória que anda.'],
            ['Ashka', 'Atravesse a Fundição Velha e o Rio de Magma até o Coração da Forja. E escute: Vhorz não odeia você. Ela odeia correntes.'],
          ],
          actions: [{ quest: 'start', id: 'main_4' }, { quest: 'talk', id: 'main_4' }],
        };
      }
      if (s === 1 || s === 2) return { lines: [['Ashka', 'Fundição Velha, Rio de Magma, Coração. As grelhas cospem fogo em ritmo: espere a fumaça e conte.'], ['Ashka', 'Dorn trabalha vibranium. Se achar um veio roxo nas Caldeiras ou numa ilha do rio, minere.']] };
      if (s === 3) {
        return {
          lines: [
            ['Ashka', 'O rio baixou. Os fornos apagaram sozinhos pela primeira vez em um mês.'],
            [P, 'Ela não lutou com raiva no fim. Falou de uma menina chamada Lira.'],
            ['Ashka', 'Lira... então esse é o nome da chave. O Maquinista não está roubando corações, Aren. Está ensinando uma criança a carregá-los.'],
            ['Ashka', 'Depois da Forja, a Linha segue até Ilenmar, no Reino Partido. A ponte caiu na guerra antiga e ninguém a refez. Meus fundidores começam hoje.'],
            ['Ashka', 'Até lá, a Fundição é sua. Dorn sabe o que fazer com vibranium. Eu sei o que fazer com uma dívida.'],
          ],
          actions: [{ quest: 'talk', id: 'main_4' }],
        };
      }
      return { lines: [['Ashka', 'A ponte de Ilenmar está sendo forjada viga por viga. Quando ficar pronta, o trem leva você ao Reino Partido.']] };
    },
  },

  dorn: {
    name: 'Dorn', title: 'Forjador do Abismo',
    look: { skin: '#6a4434', hair: '#2a1a14', beard: '#2a1a14', body: '#2a2224', chest: '#5a3a22', arm: '#6a4434', legs: '#2a2020', belt: '#3a2210', bulk: 1.45, weapon: 'club', wood: '#3a3a44' },
    talk(q) {
      const c = q.stage('side_coal'), o = q.stage('side_overseer');
      if (c === -1) {
        return {
          lines: [['Dorn', 'Vibranium só aceita ser trabalhado com pó de diamante na têmpera. E meu estoque derreteu junto com a ala leste.'], ['Dorn', 'Traga 3 Diamantes e eu te faço uma máscara de fundidor. Ela aguenta olhar dentro da fornalha. E aguenta pancada. Enquanto isso, forja?']],
          actions: [{ quest: 'start', id: 'side_coal' }, { open: 'forge', id: 'dorn' }],
        };
      }
      if (c === 0) {
        if (q.mat('diamond') >= 3) return { lines: [['Dorn', 'Três pedras limpas. Vou moer com cuidado. Tome a máscara.']], actions: [{ quest: 'deliver', id: 'side_coal' }, { open: 'forge', id: 'dorn' }] };
        return { lines: [['Dorn', `Faltam ${3 - q.mat('diamond')} Diamante(s). A Fundição Velha tem veio, Mila vende, e o Halvard guardava alguns.`]], actions: [{ open: 'forge', id: 'dorn' }] };
      }
      if (o === -1 && q.level >= 13) {
        return {
          lines: [
            ['Dorn', 'Halvard era o Mestre-Fundidor. Quando os fornos acenderam sozinhos, ele trancou a Caldeira 4 por dentro, com os aprendizes do lado de fora.'],
            ['Dorn', 'Salvou os meninos. Ele mesmo não saiu. Ainda ouço o martelo dele, batendo do outro lado da parede.'],
            ['Dorn', 'Entre pelas Caldeiras Submersas, no meio da Fundição Velha. Dê a ele o descanso que ele deu aos outros.'],
          ],
          actions: [{ quest: 'start', id: 'side_overseer' }, { quest: 'talk', id: 'side_overseer' }, { open: 'forge', id: 'dorn' }],
        };
      }
      if (o === 1) return { lines: [['Dorn', '...O martelo parou.'], ['Dorn', 'Este era o selo dele. E este vibranium estava na bigorna, guardado para a obra-prima que ele nunca fez. Faça a sua.']], actions: [{ quest: 'talk', id: 'side_overseer' }, { open: 'forge', id: 'dorn' }] };
      return { lines: [['Dorn', 'Vibranium canta quando está pronto. Se cantar desafinado, volta para o fogo.']], actions: [{ open: 'forge', id: 'dorn' }] };
    },
  },

  mila: {
    name: 'Mila', title: 'Fornecedora',
    look: { skin: '#d0a080', hair: '#2a1a14', head: 'cap', helm: '#5a3a22', body: '#5a3a2a', chest: '#a87a4a', arm: '#5a3a2a', legs: '#2a2220', belt: '#2a1a10', weapon: null },
    talk() { return { lines: [['Mila', 'Poções, piche, diamante e, se um dia a Forja esfriar, vibranium. Tudo a preço de abismo.']], actions: [{ open: 'shop', id: 'mila' }] }; },
  },

  imra: {
    name: 'Imra', title: 'Arquivista',
    look: { skin: '#c8a088', hair: '#b8b0a8', head: 'hood', hood: '#3a2a22', body: '#4a3a2e', robe: '#3a2a22', arm: '#4a3a2e', legs: '#2a2220', belt: '#c08a3a', weapon: null },
    talk(q) {
      const s = q.stage('side_ribbon');
      if (s === -1) {
        return {
          lines: [
            ['Imra', 'Guardo os registros da Fundição há quarenta anos. Cada lâmina, cada nome, cada trem que passou.'],
            ['Imra', 'Um mês atrás passou um que não está em registro nenhum. Um homem de casaco de maquinista e uma menina de cabelo cor de brasa.'],
            ['Imra', 'Ela deixou cair alguma coisa no Rio de Magma, numa plataforma alta, e chorou. Ele não deixou que ela voltasse.'],
            ['Imra', 'Se encontrar, traga para mim. Gosto de saber o nome das coisas.'],
          ],
          actions: [{ quest: 'start', id: 'side_ribbon' }],
        };
      }
      if (s === 0) return { lines: [['Imra', 'A plataforma mais alta do Rio de Magma, na terceira ilha. Cuidado com as fagulhas: elas mergulham em quem está no ar.']] };
      if (s === 1) {
        return {
          lines: [
            ['Imra', 'Uma fita. Bordada com um "L".'],
            ['Imra', 'Aqui, no livro de passageiros de trinta anos atrás: "Varek, engenheiro da Linha. Acompanhado da filha, Lira, oito anos."'],
            [P, 'Trinta anos atrás? A menina que todos descrevem tem uns oito anos. Hoje.'],
            ['Imra', 'Então ou o registro mente, ou ela não envelhece. Eu parei de apostar contra os registros. Fique com o ouro, e com este diamante.'],
          ],
          actions: [{ quest: 'talk', id: 'side_ribbon' }],
        };
      }
      return { lines: [['Imra', 'Lira. Escrevi o nome dela no registro de hoje. Agora ela existe duas vezes.']] };
    },
  },

  orla: {
    name: 'Orla', title: 'Fundidora de Turno',
    look: { skin: '#b07a5a', hair: '#8a2a12', body: '#4a3a32', chest: '#7a5a3a', arm: '#b07a5a', legs: '#2a2220', belt: '#3a2210', bulk: 1.1, weapon: null },
    talk(q) {
      const s = q.stage('side_slag');
      if (s === -1) {
        return {
          lines: [
            ['Orla', 'Cuidado onde pisa, tem gente dormindo. Bom... tinha.'],
            ['Orla', 'Os servos de escória lá fora eram fundidores do meu turno. O fogo entrou neles e não saiu mais.'],
            ['Orla', 'Derrube oito. Vou fundir as cinzas num amuleto, para que alguma coisa deles continue protegendo alguém.'],
          ],
          actions: [{ quest: 'start', id: 'side_slag' }],
        };
      }
      if (s === 0) return { lines: [['Orla', `Faltam ${Math.max(0, 8 - q.progress('side_slag'))}. Eles golpeiam duas vezes e queimam: depois do segundo golpe, é a sua vez.`]] };
      if (s === 1) return { lines: [['Orla', 'Oito. Obrigada.'], ['Orla', 'Aqui está o amuleto. Ele espanta o calor... ou eu gosto de pensar que sim. E duas poções, que lá embaixo ninguém vende fiado.']], actions: [{ quest: 'talk', id: 'side_slag' }] };
      return { lines: [['Orla', 'Durma um pouco antes de descer de novo. O rio não vai fugir.']] };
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
  sythra_intro: [
    ['Sythra', 'Mais um que vem cortar. Mais um que vem levar.'],
    ['Sythra', 'O homem dos trilhos também veio. Pediu meu coração com educação. Eu disse não. Ele levou mesmo assim... metade.'],
    ['Sythra', 'A outra metade, criança de ferro, você vai ter que arrancar.'],
  ],
  sythra_phase2: [['Sythra', 'A MATA LEMBRA DE CADA MACHADO!']],
  sythra_death: [
    ['Sythra', 'Tão... quente. Ele disse que doeria menos.'],
    [P, 'O Maquinista esteve aqui. E a menina?'],
    ['Sythra', 'Chorava... pelas árvores. Ele a chamava de chave.'],
  ],
  torrak_intro: [
    ['Torrak', 'PEQUENO. QUENTE. MAIS UM QUE VEM CAVAR.'],
    ['Torrak', 'O HOMEM DE FERRO CRAVOU ISTO EM MIM. AGORA A MONTANHA DÓI. A MONTANHA ANDA.'],
    ['Torrak', 'SE VOCÊ QUER O CORAÇÃO... SUBA EM MIM E TIRE.'],
  ],
  torrak_phase2: [['Torrak', 'O GELO ESTÁ RACHANDO... EU ESTOU RACHANDO!']],
  torrak_death: [
    ['Torrak', 'Ah... o cravo saiu. Faz silêncio de novo.'],
    [P, 'O Maquinista. Para onde ele foi?'],
    ['Torrak', 'Para baixo. Para o fogo. A menina segurava o meu coração com as mãos nuas... e não se queimou.'],
  ],
  vhorz_intro: [
    ['Vhorz', 'Outro carcereiro. Vocês sempre chegam com correntes nas mãos e juramentos na boca.'],
    ['Vhorz', 'O homem de ferro me prendeu ao trilho dele. A menina chorou enquanto ele apertava o elo.'],
    ['Vhorz', 'Eu era fogo antes de vocês saberem acender uma vela. Venha, juramentado. Queime.'],
  ],
  vhorz_phase2: [['Vhorz', 'A CORRENTE ESTÁ DERRETENDO... E EU TAMBÉM!']],
  vhorz_death: [
    ['Vhorz', 'O elo... partiu. Que silêncio estranho.'],
    [P, 'A menina. Quem é ela?'],
    ['Vhorz', 'Lira. Ela me segurou com as mãos nuas e me pediu desculpas. Nenhum de vocês jamais pediu.'],
    ['Vhorz', 'Ele a leva para Ilenmar, onde a primeira tentativa falhou. Vá... antes que ele tente de novo.'],
  ],
  ribbon_found: [[P, 'Uma fita de cabelo cor de brasa, presa num prego da plataforma. Bordada com um "L". Imra vai querer ver isto.']],
  journal_found: [[P, 'Um diário de couro, duro de gelo. Na capa: "Obras da Linha — T. e V." Teodor vai querer ver isto.']],
  scout_map_found: [[P, 'Um mapa de couro preso entre as raízes. Trilhas até as montanhas. Dag vai querer ver isto.']],
  train_locked: [['Odo', 'Sem o Âmago a caldeira não acende. Primeiro o Farol, Aren.']],
};

export const INTRO_TEXT = [
  'Há trezentos anos, os Juramentados derrotaram os Altos e arrancaram seus corações.',
  'Os Âmagos moveram trens, acenderam cidades e uniram os reinos ao longo da Linha Velada.',
  'Agora os corações estão morrendo. E alguém decidiu não deixá-los morrer sozinhos.',
  'Esta noite, na Ilha de Vhalor, o mar devolveu seus mortos.',
];
