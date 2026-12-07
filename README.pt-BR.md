<div align="center">

# DraftOverlay

**Overlay de seleção de campeões para League of Legends, no estilo das transmissões**

O seu próprio draft, ao vivo, como no Worlds, LCK, LPL, LEC, LCS, LCP ou CBLOL.

[English](README.md) · [Español](README.es.md) · [简体中文](README.zh-CN.md) · [한국어](README.ko.md) · **Português**

[![Baixar para Windows](https://img.shields.io/badge/Baixar-Windows%20x64-2f8cff?style=for-the-badge&logo=windows)](../../releases/latest/download/DraftOverlay-win-x64.zip)
[![Licença: GPL-3.0](https://img.shields.io/badge/Licen%C3%A7a-GPL--3.0-blue?style=for-the-badge)](LICENSE)

![DraftOverlay com o tema Worlds](docs/worlds.jpg)

</div>

## O que faz

- **Tempo real:** lê a seleção de campeões direto do cliente do LoL no seu PC e aparece por cima só durante a seleção.
- **Bans, picks, skins e cromas** de cada jogador, cronômetro sincronizado com o cliente e o patch real do jogo.
- **Temas das ligas:** Worlds, LCK, LPL, LEC, LCS, LCP, CBLOL e um clássico, cada um no estilo da sua transmissão.
- **22 idiomas** no overlay (nomes dos campeões incluídos). Menus e opções seguem o idioma do Windows.
- **Siglas, técnicos e logos dos times**, tudo opcional.
- **Música durante a seleção:** tudo aleatório, um pacote de tema, uma playlist ou uma música em loop.
- Animação de entrada, impacto ao confirmar um ban e troca de skin instantânea.

## Download e instalação (Windows)

1. Baixe **[DraftOverlay-win-x64.zip](../../releases/latest/download/DraftOverlay-win-x64.zip)** da [versão mais recente](../../releases/latest).
2. Descompacte onde quiser (por exemplo `Documentos\DraftOverlay`).
3. Abra **`DraftOverlay.exe`**. Um ícone aparece na bandeja do sistema, ao lado do relógio.
4. Entre na seleção de campeões: o overlay aparece sozinho.

> **"O Windows protegeu o computador"?** O app não tem assinatura de código (certificados são pagos). Clique em **Mais informações → Executar assim mesmo**. Todo o código está neste repositório para você conferir o que ele faz.

Para ver sem jogar: ícone da bandeja → **Ver demo**.

## Temas

| Worlds | LCK |
|:-:|:-:|
| ![Worlds](docs/worlds.jpg) | ![LCK](docs/lck.jpg) |
| **LPL** | **LEC** |
| ![LPL](docs/lpl.jpg) | ![LEC](docs/lec.jpg) |
| **LCS** | **LCP** |
| ![LCS](docs/lcs.jpg) | ![LCP](docs/lcp.jpg) |
| **CBLOL** | |
| ![CBLOL](docs/cblol.jpg) | |

## Música, logos e times

| Escolher o que toca | Times, técnicos e logos |
|:-:|:-:|
| ![Janela de música](docs/music-window.jpg) | ![Janela de times](docs/teams-window.jpg) |

O app **não inclui músicas nem logos das ligas** (pertencem aos seus donos). Coloque os seus na pasta Músicas:

```
Músicas\DraftOverlay\
├── Worlds\              ← um pacote por tema
│   ├── logo.png         ← logo do centro (png, svg, webp ou jpg)
│   ├── Orquestra\       ← playlists: subpastas com músicas
│   └── ...
├── CBLOL\
└── musica.mp3           ← avulsas: tocam nos temas sem música própria
```

Ícone da bandeja → **Música → Escolher música…** para escolher o que toca, e **Tema → Abrir pacote** para abrir a pasta.

## É seguro? É permitido?

- Só **lê** dados que o próprio cliente expõe no seu computador (`127.0.0.1`). Não mexe no jogo, não injeta nada e não envia dados para lugar nenhum.
- Só mostra informações da seleção que você já vê no cliente: nada escondido, nenhuma vantagem na partida.

## Compilar

- **Windows (Electron):** `build-windows.sh` (precisa de Node.js). Processo principal em `windows/`, página do overlay em `ui/`.
- **macOS (Swift):** `build.sh` (precisa das ferramentas de linha de comando do Xcode).

## Licença

Copyright (C) 2026 Shuhang

DraftOverlay é software livre sob a **[GNU General Public License v3.0](LICENSE)**. Você pode usar, estudar, compartilhar e modificar. Se distribuir uma versão modificada, ela deve continuar GPL-3.0, com o código publicado e mantendo este aviso de autoria.

A fonte Oswald é incluída sob a SIL Open Font License (`ui/fonts/OFL.txt`).

## Aviso legal

DraftOverlay isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

As imagens dos campeões são carregadas do Data Dragon e do CommunityDragon enquanto o app roda; não fazem parte deste repositório. Os logos de ligas e times nas capturas pertencem aos seus donos.
