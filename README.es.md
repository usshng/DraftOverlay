<div align="center">

# DraftOverlay

**Overlay de selección de campeones para League of Legends, con estilo de retransmisión**

Tu propio draft, en directo, como en Worlds, LCK, LPL, LEC, LCS, LCP o CBLOL.

[English](README.md) · **Español** · [简体中文](README.zh-CN.md) · [한국어](README.ko.md) · [Português](README.pt-BR.md)

[![Descargar para Windows](https://img.shields.io/badge/Descargar-Windows%20x64-2f8cff?style=for-the-badge&logo=windows)](../../releases/latest/download/DraftOverlay-win-x64.zip)
[![Licencia: GPL-3.0](https://img.shields.io/badge/Licencia-GPL--3.0-blue?style=for-the-badge)](LICENSE)

![DraftOverlay con el tema Worlds](docs/worlds.jpg)

</div>

## Qué hace

- **En tiempo real:** lee la selección de campeones del cliente de LoL en tu PC y aparece encima solo mientras estás en la selección.
- **Baneos, picks, skins y cromas** de cada jugador, temporizador sincronizado con el cliente y el parche real del juego.
- **Temas de ligas:** Worlds, LCK, LPL, LEC, LCS, LCP, CBLOL y uno clásico, cada uno con el estilo de su retransmisión.
- **22 idiomas** para el overlay (nombres de campeones incluidos). Menús y opciones en el idioma de Windows.
- **Siglas, coaches y logos de equipo**, todo opcional.
- **Música durante la selección:** todo aleatorio, un paquete de tema, una lista o una canción en bucle.
- Animación de entrada, golpe al confirmar un baneo y cambio de skins instantáneo.

## Descarga e instalación (Windows)

1. Descarga **[DraftOverlay-win-x64.zip](../../releases/latest/download/DraftOverlay-win-x64.zip)** de la [última versión](../../releases/latest).
2. Descomprímelo donde quieras (por ejemplo `Documentos\DraftOverlay`).
3. Abre **`DraftOverlay.exe`**. Aparece un icono en la bandeja del sistema, junto al reloj.
4. Entra en una selección de campeones: el overlay aparece solo.

> **¿«Windows protegió su PC»?** La app no está firmada (los certificados cuestan dinero). Pulsa **Más información → Ejecutar de todas formas**. Todo el código está en este repositorio para que puedas comprobar qué hace.

Para verlo sin jugar: icono de la bandeja → **Ver demo**.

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

## Música, logos y equipos

| Elegir qué suena | Equipos, coaches y logos |
|:-:|:-:|
| ![Ventana de música](docs/music-window.jpg) | ![Ventana de equipos](docs/teams-window.jpg) |

La app **no incluye música ni logos de ligas** (tienen derechos de sus dueños). Pon los tuyos en tu carpeta de Música:

```
Música\DraftOverlay\
├── Worlds\              ← un paquete por tema
│   ├── logo.png         ← logo del centro (png, svg, webp o jpg)
│   ├── Orquesta\        ← listas: subcarpetas con canciones
│   └── ...
├── LCK\
└── cancion.mp3          ← sueltas: suenan en los temas sin música propia
```

Icono de la bandeja → **Música → Elegir música…** para elegir qué suena, y **Tema → Abrir paquete** para abrir la carpeta.

## ¿Es seguro? ¿Está permitido?

- Solo **lee** datos que el propio cliente expone en tu equipo (`127.0.0.1`). No toca el juego, no inyecta nada y no envía datos a ningún sitio.
- Solo muestra información de la selección que ya ves en el cliente: nada oculto, ninguna ventaja en la partida.

## Compilar

- **Windows (Electron):** `build-windows.sh` (necesita Node.js). Proceso principal en `windows/`, página del overlay en `ui/`.
- **macOS (Swift):** `build.sh` (necesita las herramientas de Xcode).

## Licencia

Copyright (C) 2026 Shuhang

DraftOverlay es software libre con la **[GNU General Public License v3.0](LICENSE)**. Puedes usarlo, estudiarlo, compartirlo y modificarlo. Si distribuyes una versión modificada, debe seguir siendo GPL-3.0, con su código publicado y manteniendo este aviso de autoría.

La fuente Oswald se incluye con la licencia SIL Open Font License (`ui/fonts/OFL.txt`).

## Aviso legal

DraftOverlay isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

Las imágenes de campeones se cargan desde Data Dragon y CommunityDragon mientras se usa la app; no forman parte de este repositorio. Los logos de ligas y equipos de las capturas pertenecen a sus dueños.
