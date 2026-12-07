<div align="center">

# DraftOverlay

**英雄联盟赛事直播风格的英雄选择叠加层**

把你自己的 BP 实时变成 Worlds、LCK、LPL、LEC、LCS、LCP 或 CBLOL 的直播画面。

[English](README.md) · [Español](README.es.md) · **简体中文** · [한국어](README.ko.md) · [Português](README.pt-BR.md)

[![下载 Windows 版](https://img.shields.io/badge/下载-Windows%20x64-2f8cff?style=for-the-badge&logo=windows)](../../releases/latest/download/DraftOverlay-win-x64.zip)
[![许可证: GPL-3.0](https://img.shields.io/badge/许可证-GPL--3.0-blue?style=for-the-badge)](LICENSE)

![DraftOverlay · Worlds 主题](docs/worlds.jpg)

</div>

## 功能

- **实时**：直接读取你电脑上英雄联盟客户端的英雄选择，只在选人阶段显示在客户端上方。
- 每位玩家的**禁用、选择、皮肤和炫彩**，与客户端同步的倒计时，以及真实的游戏版本号。
- **赛区主题**：Worlds、LCK、LPL、LEC、LCS、LCP、CBLOL 和经典主题，均参照各自的直播画面。
- 叠加层支持 **22 种语言**（包括英雄名称）。菜单和设置跟随 Windows 语言。
- **战队简称、教练和战队标志**，均为可选。
- **选人阶段音乐**：全部随机、主题音乐包、单个歌单或单曲循环。
- 入场动画、确认禁用时的冲击效果、皮肤即时切换。

## 下载与安装（Windows）

1. 从[最新版本](../../releases/latest)下载 **[DraftOverlay-win-x64.zip](../../releases/latest/download/DraftOverlay-win-x64.zip)**。
2. 解压到任意位置（例如 `文档\DraftOverlay`）。
3. 打开 **`DraftOverlay.exe`**，系统托盘（时钟旁边）会出现一个图标。
4. 进入英雄选择，叠加层会自动出现。

> **出现“Windows 已保护你的电脑”？** 本程序没有代码签名（签名证书需要付费）。点击**更多信息 → 仍要运行**。全部源代码都在本仓库中，你可以自行检查。

不打游戏也想看看效果：托盘图标 → **观看演示**。

## 主题

| Worlds | LCK |
|:-:|:-:|
| ![Worlds](docs/worlds.jpg) | ![LCK](docs/lck.jpg) |
| **LPL** | **LEC** |
| ![LPL](docs/lpl.jpg) | ![LEC](docs/lec.jpg) |
| **LCS** | **LCP** |
| ![LCS](docs/lcs.jpg) | ![LCP](docs/lcp.jpg) |
| **CBLOL** | |
| ![CBLOL](docs/cblol.jpg) | |

## 音乐、标志和战队

| 选择播放内容 | 战队、教练和标志 |
|:-:|:-:|
| ![音乐窗口](docs/music-window.jpg) | ![战队窗口](docs/teams-window.jpg) |

程序**不附带音乐和赛区标志**（版权归各自所有者）。请把你自己的文件放到“音乐”文件夹：

```
音乐\DraftOverlay\
├── Worlds\              ← 每个主题一个资源包
│   ├── logo.png         ← 中间的标志（png、svg、webp 或 jpg）
│   ├── 管弦乐\           ← 歌单：放歌曲的子文件夹
│   └── ...
├── LCK\
└── song.mp3             ← 单独的歌曲：在没有自带音乐的主题中播放
```

托盘图标 → **音乐 → 选择音乐…** 选择播放内容，**主题 → 打开资源包** 打开文件夹。

## 安全吗？允许使用吗？

- 只**读取**客户端在你自己电脑上（`127.0.0.1`）公开的数据。不修改游戏、不注入任何东西、不向任何地方发送数据。
- 只显示你在客户端里本来就能看到的选人信息：没有隐藏信息，没有游戏优势。

## 从源码构建

- **Windows（Electron）**：`build-windows.sh`（需要 Node.js）。主进程在 `windows/`，叠加层页面在 `ui/`。
- **macOS（Swift）**：`build.sh`（需要 Xcode 命令行工具）。

## 许可证

Copyright (C) 2026 Shuhang

DraftOverlay 是基于 **[GNU 通用公共许可证 v3.0](LICENSE)** 的自由软件。你可以使用、研究、分享和修改它。如果发布修改版，必须继续使用 GPL-3.0、公开源代码并保留本版权声明。

Oswald 字体依照 SIL Open Font License 附带（`ui/fonts/OFL.txt`）。

## 法律声明

DraftOverlay isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

英雄图片在程序运行时从 Data Dragon 和 CommunityDragon 加载，不包含在本仓库中。截图中的赛区和战队标志归各自所有者所有。
