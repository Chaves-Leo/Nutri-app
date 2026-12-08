# Cinzas do Trono

Action RPG 2D em pixel art, com fantasia sombria. Roda **inteiramente no navegador** (HTML5 Canvas + WebAudio). Não depende de servidor, internet nem serviços pagos.

## Jogar

**Opção 1 — arquivo único (recomendado):**

```bash
npm install
npm run build
```

Isso gera `dist/index.html`, um único arquivo (~300 KB) com todo o jogo. Para jogar, abra com duplo clique no Chrome, Edge ou Firefox.

**Opção 2 — direto do código-fonte (desenvolvimento):**

```bash
npm start
```

Depois, abra `http://localhost:8080`. Módulos ES não carregam via `file://`, por isso esta opção precisa do servidor local.

## Controles (remapeáveis em Configurações)

| Ação | Teclado | Gamepad |
|---|---|---|
| Mover | A/D ou setas | D-pad / analógico |
| Pular (↓ + pular desce de plataformas) | Espaço / Z | A |
| Ataque rápido / pesado | J / K (ou mouse esq./dir.) | X / Y |
| Esquiva (invencível no início) | L / Shift | B |
| Bloquear / Barreira | Q | LB |
| Habilidades 1, 2 e especial | U, I, O (ou 1, 2, 3) | RB, LT, RT |
| Poção | R / 4 | R3 |
| Arremessar item (Frasco de Piche) | F / 5 | ↓ + R3 |
| Interagir | E / Enter | L3 |
| Inventário / Missões | Tab / M | Select |
| Pausa | Esc / P | Start |

## Testes

```bash
npm test                  # testes unitários (sistemas: inventário, crafting, save...)
npm run test:e2e          # ponta a ponta no Chromium (Playwright), código-fonte
npm run test:e2e -- --dist  # o mesmo, contra o arquivo único dist/index.html
```

## Arquitetura

- `src/core/`: loop, entrada (teclado/mouse/gamepad), áudio sintetizado, música procedural, eventos e armazenamento.
- `src/data/`: tudo orientado a dados — classes, itens, inimigos, regiões, missões, lojas, receitas e diálogos.
- `src/systems/`: regras puras e testáveis — inventário, progressão, crafting, missões e save versionado.
- `src/entities/`: jogador, inimigos, chefes, projéteis e interativos.
- `src/world/`: áreas (mapas ASCII), física, câmera e o `World`.
- `src/gfx/`: arte 100% procedural.
  - `backgrounds.js` gera os fundos em paralaxe: nuvens, montanhas, cidade em enxaimel, florestas, cristais, cavernas.
  - `tiles.js` gera os blocos de pedra com volume, grama e musgo, madeira, água animada e o cenário.
  - `rig.js` cuida dos personagens; `noise.js` e `raster.js` cuidam de ruído, dithering e buffers de pixels.
- `src/ui/`: HUD e menus em DOM, com navegação por teclado, mouse e gamepad.

### Trocar por arte desenhada à mão

O jogo não usa nenhuma imagem externa. O banco de sprites (`src/gfx/spritebank.js`) devolve quadros no formato `{W,H,ox,oy,anims{frames[{img,flip}]}}`. Uma folha de sprites PNG pode substituir qualquer personagem nesse mesmo formato, desde que você tenha a licença de uso.

## Estado atual

- **Jogável:** capítulo 1, a Ilha de Vhalor.
  - Porto, Cais Afogado, Gruta da Maré e Farol Quebrado.
  - Chefe Grael, com 2 fases.
  - Missões, lojas, forja, talentos e trem.
- **Todas as classes são jogáveis:** Guerreiro, Mago, Arqueiro e Assassino.
- **Regiões 2–6 e chefes 2–6:** ainda em construção. Na tela de viagem elas aparecem como "trilhos em reconstrução".
