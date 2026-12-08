# CINZAS DO TRONO — Documento de Design (Fase 1)

Action RPG 2D, pixel art, fantasia sombria. Campanha alvo: 4–7 h, 6 regiões, 4 classes, 6 chefes.

## 1. Decisão de tecnologia

**Escolhido: JavaScript (ES modules) + Canvas 2D + WebAudio, sem dependências de runtime.**

Godot 4 seria a primeira opção num estúdio, mas foi descartado *para este projeto* por três razões técnicas:

1. **Verificação**: o ambiente de desenvolvimento não tem Godot nem tela. Com HTML5 o jogo é executado,
   testado e capturado em tela com Playwright a cada fase — "não declarar concluído o que não funciona"
   só é possível se eu conseguir rodar.
2. **Distribuição**: roda em qualquer navegador desktop, sem instalação. Exportação para desktop nativo
   (Electron/Tauri/NW.js) é um empacotamento posterior, sem reescrever lógica.
3. **Escopo**: Canvas 2D em resolução lógica 480×270 com escala inteira dá pixel art nítida e custo de
   renderização baixíssimo.

Única dependência de desenvolvimento: `esbuild` (gera um `dist/index.html` único que abre com duplo clique).

## 2. Sinopse

Há três séculos, a Ordem dos Juramentados derrotou os **Altos** — deuses titânicos — e arrancou seus
corações, os **Âmagos**. Selados em seis cidadelas, eles passaram a mover a **Linha Velada**, a rede de
trens que uniu os reinos.

Os Âmagos estão morrendo. **Varek Thorne, o Maquinista**, engenheiro-mor da Linha e antigo mentor do
protagonista, decidiu fundi-los no Trono dos Deuses e se tornar o único deus — "para que os mortais
nunca mais ajoelhem diante de ninguém". Para isso drena as regiões, corrompe os guardiões e usa
**Lyra**, irmã de **Aren**, como Condutora viva.

Aren, ex-guarda juramentado de Vhalor, vê os afogados se erguerem do mar na **Maré Negra** e parte
pela Linha atrás da irmã.

Reviravoltas: (R2) os Juramentados venceram os Altos por traição; (R3) o Maquinista é Varek;
(R4) Lyra é a chave do Trono; (R5) Aren carrega um estilhaço de Âmago implantado por Varek na infância
— é a "sexta chave". Final: Aren destrói o coração fundido, os trens param para sempre, Lyra é salva.
Pós-créditos: sob o mar de Vhalor, um **sétimo Âmago** volta a bater.

## 3. Regiões, chefes e progressão

| # | Região | Paleta / clima | Nível sug. | Chefe | Mecânica do chefe | Recompensa |
|---|---|---|---|---|---|---|
| 1 | Ilha de Vhalor | ardósia, mar verde-petróleo, chuva | 1–4 | **Grael, o Carcereiro do Cais** | âncora (golpe pesado), corrente rasteira (pular), investida que o atordoa na parede; F2: puxão de corrente, ondas de choque, invoca afogados | Fragmento de Âmago (libera trem), Habilidade 2, Elo do Carcereiro |
| 2 | Floresta dos Exilados | verde-musgo, esporos, vaga-lumes | 4–8 | **Mãe-Raiz Sythra** | raízes que brotam do chão (telegrafadas), mudas invocadas; F2: se teleporta entre troncos | Semente-Âmago, arco/adagas raros |
| 3 | Montanhas de Drakmor | cinza-azulado, neve | 8–12 | **Torrak, o Monte que Anda** | golem gigante; pisões derrubam pedras do teto; núcleo exposto após golpe = janela de dano | primeiras fontes de Diamante |
| 4 | Forja do Abismo | basalto, lava laranja, brasas | 12–16 | **Vhorz, a Infernarca** | piso de lava sobe e desce; ondas de fogo; F2: fragmento de Alto desperto | ferreira Hulda, armas avançadas |
| 5 | Reino Partido | violeta, cristais flutuantes | 16–20 | **Rainha Estilhaçada Ilenya** | clones em espelhos (só um é real), estilhaços orbitais | Vibranium, lendários, revelação de Aren |
| 6 | Trono dos Deuses | dourado e preto, relâmpagos | 20–25 | **Varek, o Maquinista** (3 fases) | duelo → trono-máquina com Âmagos → forma Ascendida | final |

## 4. Classes

| | Guerreiro | Mago | Arqueiro (Elfo) | Assassino |
|---|---|---|---|---|
| Recurso | Fúria (enche ao bater/apanhar) | Mana (regenera) | Foco (regenera) | Energia (regen rápida) |
| Ataque básico | combo de espada 3 golpes | projétil arcano (combo de 3, o 3º explode) | flecha rápida | combo de adagas 4 golpes |
| Pesado | golpe descendente que **quebra guarda** | orbe carregado | flecha carregada perfurante | estocada (crítico ×2 pelas costas) |
| Defesa | **escudo** (parry nos 0,15 s iniciais) | **barreira** (consome mana) | rolamento longo + pulo duplo | dash sombrio atravessa inimigos, i-frames maiores |
| Hab. 1 | Impacto Sísmico (onda no chão) | Lança de Gelo (lentidão/congelamento) | Armadilha de Espinhos | Passo Sombrio (teleporta às costas do alvo) |
| Hab. 2 (pós-chefe 1) | Investida de Escudo | Explosão Ígnea (área + queimadura) | Flecha Perfurante | Leque de Lâminas |
| Especial | Fúria Titânica (Fúria cheia: superarmadura +dano) | Tempestade Arcana (custa mana, recarga) | Chuva de Flechas (recarga) | Véu (invisível 3 s; próximo golpe crítico ×3) |
| Talentos | 8 por classe, 3 ramos | 8 | 8 | 8 |

## 5. Economia

Materiais: **Madeira** (comum) → **Ferro** (incomum) → **Diamante** (raro, a partir da R3) → **Vibranium**
(lendário, a partir da R5). Ouro é só moeda.

- Coleta: nós no mapa (árvores, veios), baús (únicos por save), drops de inimigos, missões e chefes.
- Melhoria +1…+5 em cada equipamento: +1/+2 madeira/ferro, +3 ferro/diamante, +4 diamante,
  +5 vibranium. Cada nível = +12 % nos atributos base do item.
- Fabricação: armas e armaduras por tier, sempre com tela de requisitos e confirmação.
- Toda operação é atômica: valida tudo antes de consumir qualquer coisa.

## 6. Arquitetura

```
game/
  index.html            ponto de entrada (ES modules)
  src/main.js           bootstrap + loop fixo de 60 Hz
  src/core/             eventos, entrada (teclado/mouse/gamepad + remapeamento), áudio, música, armazenamento
  src/gfx/              rig procedural de pixel art, tiles, fundos, partículas, iluminação, fonte bitmap
  src/data/             classes, itens, inimigos, regiões, missões, lojas, receitas, talentos, diálogos
  src/systems/          inventário, atributos, fabricação, loja, progressão, missões, save, viagem, combate
  src/world/            nível/tilemap, física, áreas (mapas ASCII por região)
  src/entities/         jogador, inimigos (6 comportamentos reutilizáveis), chefes, projéteis, interativos
  src/ui/               telas DOM (menus, HUD, loja, forja, trem) — a lógica não depende da UI
  tests/unit            node:test para sistemas puros (inventário, forja, save, dano…)
  tests/e2e             Playwright: jogo inicia, classe, combate, chefe, save/load
```

Princípios: dados separados de comportamento; sistemas puros testáveis operando sobre o `profile`
(o estado persistente); eventos (`bus`) ligando combate → FX/áudio/missões; sprites gerados
procedural­mente em tempo de carga e cacheados (substituíveis por spritesheets finais sem mexer na
lógica); inimigos fora da área ativa não são atualizados.

## 7. Riscos

| Risco | Mitigação |
|---|---|
| Escopo (4–7 h com 6 chefes) é grande | entregar por fases, sempre jogável; sistemas genéricos + dados por região |
| Arte procedural pode parecer genérica | rig com contorno, sombreamento e paleta por região; trocável por arte final |
| "Vibranium" é nome associado a outra propriedade intelectual | nome isolado em `data/materials.js`; recomendo renomear antes de qualquer publicação comercial |
| localStorage indisponível (iframe) | fallback em memória + exportar/importar código de save |
| Balanceamento entre 4 classes | números centralizados em `data/`, testes de DPS/tempo de luta |
