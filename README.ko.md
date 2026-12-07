<div align="center">

# DraftOverlay

**리그 오브 레전드 중계 스타일의 챔피언 선택 오버레이**

내 밴픽을 실시간으로 Worlds, LCK, LPL, LEC, LCS, LCP, CBLOL 중계 화면처럼.

[English](README.md) · [Español](README.es.md) · [简体中文](README.zh-CN.md) · **한국어** · [Português](README.pt-BR.md)

[![Windows용 다운로드](https://img.shields.io/badge/다운로드-Windows%20x64-2f8cff?style=for-the-badge&logo=windows)](../../releases/latest/download/DraftOverlay-win-x64.zip)
[![라이선스: GPL-3.0](https://img.shields.io/badge/라이선스-GPL--3.0-blue?style=for-the-badge)](LICENSE)

![Worlds 테마의 DraftOverlay](docs/worlds.jpg)

</div>

## 기능

- **실시간**: 내 PC의 리그 오브 레전드 클라이언트에서 챔피언 선택을 직접 읽어, 챔피언 선택 중에만 위에 표시됩니다.
- 모든 플레이어의 **밴, 픽, 스킨, 크로마**, 클라이언트와 맞춘 타이머, 실제 게임 패치 버전.
- **리그 테마**: Worlds, LCK, LPL, LEC, LCS, LCP, CBLOL, 클래식. 각 리그 중계 화면을 참고했습니다.
- 오버레이 **22개 언어** 지원(챔피언 이름 포함). 메뉴와 설정은 Windows 언어를 따릅니다.
- **팀 약칭, 코치, 팀 로고** (모두 선택 사항).
- **챔피언 선택 중 음악**: 전체 무작위, 테마 팩, 재생 목록 하나 또는 한 곡 반복.
- 입장 애니메이션, 밴 확정 효과, 빠른 스킨 전환.

## 다운로드 및 설치 (Windows)

1. [최신 릴리스](../../releases/latest)에서 **[DraftOverlay-win-x64.zip](../../releases/latest/download/DraftOverlay-win-x64.zip)** 을 다운로드합니다.
2. 원하는 곳에 압축을 풉니다 (예: `문서\DraftOverlay`).
3. **`DraftOverlay.exe`** 를 실행하면 시스템 트레이(시계 옆)에 아이콘이 나타납니다.
4. 챔피언 선택에 들어가면 오버레이가 자동으로 나타납니다.

> **"Windows의 PC 보호" 창이 뜨나요?** 이 앱은 코드 서명이 되어 있지 않습니다(인증서는 유료). **추가 정보 → 실행** 을 누르세요. 전체 소스 코드가 이 저장소에 있으니 직접 확인할 수 있습니다.

게임 없이 보려면: 트레이 아이콘 → **데모 보기**.

## 테마

| Worlds | LCK |
|:-:|:-:|
| ![Worlds](docs/worlds.jpg) | ![LCK](docs/lck.jpg) |
| **LPL** | **LEC** |
| ![LPL](docs/lpl.jpg) | ![LEC](docs/lec.jpg) |
| **LCS** | **LCP** |
| ![LCS](docs/lcs.jpg) | ![LCP](docs/lcp.jpg) |
| **CBLOL** | |
| ![CBLOL](docs/cblol.jpg) | |

## 음악, 로고, 팀

| 재생할 음악 선택 | 팀, 코치, 로고 |
|:-:|:-:|
| ![음악 창](docs/music-window.jpg) | ![팀 창](docs/teams-window.jpg) |

앱에는 **음악과 리그 로고가 포함되어 있지 않습니다** (저작권은 각 소유자에게 있음). 음악 폴더에 직접 넣으세요:

```
음악\DraftOverlay\
├── Worlds\              ← 테마별 팩
│   ├── logo.png         ← 가운데 로고 (png, svg, webp, jpg)
│   ├── 오케스트라\       ← 재생 목록: 노래가 든 하위 폴더
│   └── ...
├── LCK\
└── song.mp3             ← 개별 곡: 자체 음악이 없는 테마에서 재생
```

트레이 아이콘 → **음악 → 음악 선택…** 으로 재생할 음악을, **테마 → 팩 열기** 로 폴더를 엽니다.

## 안전한가요? 사용해도 되나요?

- 클라이언트가 내 컴퓨터(`127.0.0.1`)에 공개하는 데이터를 **읽기만** 합니다. 게임을 건드리거나, 무언가를 주입하거나, 데이터를 외부로 보내지 않습니다.
- 클라이언트에서 이미 볼 수 있는 챔피언 선택 정보만 보여 줍니다. 숨겨진 정보도, 게임상의 이점도 없습니다.

## 소스에서 빌드

- **Windows (Electron)**: `build-windows.sh` (Node.js 필요). 메인 프로세스는 `windows/`, 오버레이 페이지는 `ui/`.
- **macOS (Swift)**: `build.sh` (Xcode 명령줄 도구 필요).

## 라이선스

Copyright (C) 2026 Shuhang

DraftOverlay는 **[GNU 일반 공중 사용 허가서 v3.0](LICENSE)** 을 따르는 자유 소프트웨어입니다. 사용, 연구, 공유, 수정할 수 있습니다. 수정한 버전을 배포할 경우 GPL-3.0을 유지하고, 소스 코드를 공개하며, 이 저작권 표시를 남겨야 합니다.

Oswald 글꼴은 SIL Open Font License로 포함되어 있습니다 (`ui/fonts/OFL.txt`).

## 법적 고지

DraftOverlay isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

챔피언 이미지는 앱 실행 중 Data Dragon과 CommunityDragon에서 불러오며, 이 저장소에 포함되어 있지 않습니다. 스크린샷의 리그 및 팀 로고는 각 소유자의 것입니다.
