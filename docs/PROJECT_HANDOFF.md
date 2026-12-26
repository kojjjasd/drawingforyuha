# 유하의 스케치북 (Yuha's Sketchbook) — Antigravity 인수인계 및 개발 가이드

> **최신 앱 버전:** `v3.3` (`index.html` + 모듈화 `css/`, `js/` + PWA `manifest.json`/`sw.js` + 도안 29종)  
> **대상 사용자:** 5세 아동 (아이패드 가로 모드 / Safari 웹 앱 기준)  
> **배포 형태:** 외부 프레임워크·빌드 도구 없는 정적 HTML5 + CSS + Vanilla JS 모듈 + PNG 도안 29종 (GitHub Pages 호스팅)

---

## 1. 패키지 폴더 구성

```text
.
├── index.html                          # 최신 v2.2 앱 (우하단 v2.2 표기)
├── coloring_*.png (15종)               # 기본 도안 리소스 (1200x900 4:3 비율 권장)
└── docs/
    ├── PROJECT_HANDOFF.md              # 본 문서 (개발 방향, 아키텍처, 버전 이력, 소스 요약)
    ├── coloring_prompt_guide_v2.md     # 나노 바나나(Nano Banana) 유아용 색칠 도안 생성 가이드 v2
    └── original_spec_5.md              # 초기 기획 사양서 (v1.1)
```

---

## 2. 앱 개발 방향 및 UX 원칙 (중요)

1. **레이아웃 일관성 유지 (5세 아이 기준):**
   - 아이가 다음번에 켤 때 헷갈리지 않도록 **상단 바 / 좌측 도구 레일 / 중앙 4:3 도화지 / 하단 팔레트 독** 구조를 유지합니다.
   - 별도 요청이 없는 한 기존 버튼 위치나 레이아웃 구조는 함부로 변경하지 않습니다.
2. **아이패드 터치 최적화:**
   - **화면 확대·스크롤 방지:** `touch-action: none`, `user-select: none`, `gesturestart/change/end` 차단으로 두 손가락 확대나 화면 밀림을 방지합니다.
   - **도화지 크기 고정:** 도구 전환(예: 도장 선택) 시 도화지 크기가 줄어들거나 흔들리지 않도록 하단 팔레트 탭으로 통합했습니다.
   - **스크롤 없는 도구 레일:** 좌측 도구 레일은 5개 도구(`브러시 · 크레파스 · 스프레이 · 채우기 · 지우개`) + `크기(작게·보통·크게)`가 아이패드 가로 화면에서 스크롤 없이 한눈에 들어오도록 구성했습니다.
3. **안전장치 & 피드백:**
   - 지우개 외 전체 지우기는 실수를 막기 위해 **길게 누르기(Hold)** 방식을 사용합니다.
   - 색 선택, 채우기, 도장, 저장, 되돌리기 시 효과음(Web Audio API 기반, 상단에서 음소거 가능)을 제공합니다.

---

## 3. 버전별 주요 개선 이력

- **v1.0 ~ v1.x:** 기본 4:3 도화지, 일반 20색 + 펄·글리터 20색, 선 밖 보호, Flood Fill, 사진 도안화(Sobel 엣지 검출), 10종 PNG 연동 및 5종 신규 도안 추가(총 15종).
- **v2.0:** 좌상단 제목을 **'유하의 스케치북'**으로 변경, 우하단 버전 표기 도입, 미세 펄 입자 밀도 강화, 기존 익숙한 레이아웃 복원.
- **v2.1:** 도장 선택 시 도화지가 줄어들던 상단 도장 바 제거 → 하단 팔레트 탭(`일반 20색` / `펄·글리터 20색` / `🌟 도장`)으로 이동, 도장 6종 → **12종**으로 확대(무지개, 리본, 초승달, 음표, 딸기, 발자국 추가), 전체 여백 축소.
- **v2.2 (현재 최신):**
  - 좌측 도구 레일에서 중복되던 `도장` 버튼을 제거하고 **`크레파스`**, **`스프레이`** 도구를 추가 (`브러시 · 크레파스 · 스프레이 · 채우기 · 지우개`).
  - **선 밖 보호 기능 개선:** 검은 외곽선 픽셀 위에서 터치를 시작해도 `findSeedPixel()`로 주변 빈 픽셀을 자동 탐색해 보호 영역이 풀리지 않도록 보완하고, 지우개(`eraser`)는 보호 대상에서 분리했습니다.

---

## 4. 핵심 기술 아키텍처 (`index.html` 기준)

1. **듀얼 캔버스 레이어 구조 (`1200 × 900`):**
   - `paint-canvas` (하단): 실제 색칠(브러시, 크레파스, 스프레이, Flood Fill, 도장, 지우개)이 그려지는 레이어.
   - `lineart-canvas` (상단, `pointer-events: none`): 도안 외곽선 레이어. 흰 배경을 투명화해 아래 색칠이 비치며, 외곽선이 지워지지 않습니다.
2. **선 밖 보호(Boundary Protect) & Flood Fill:**
   - 외곽선 픽셀 판정(알파 및 휘도 기준) + 스캔라인 Flood Fill + 경계 1px 확장(흰 틈 방지).
   - `findSeedPixel()`로 선 위에서 붓질을 시작해도 인접한 닫힌 영역을 찾아 마스크를 생성합니다.
3. **펄·글리터 브러시 및 질감 도구:**
   - 고밀도 미세 반짝이 입자 패턴 및 스트로크 경로 입자 분산.
   - `크레파스`: 다중 마이크로 닷/질감 표현, `스프레이`: `sprayTimer` 기반 연속 분사 효과.
4. **로컬 상태 저장 & 사진 도안화:**
   - `localStorage`로 마지막 선택 도안/도구/선 밖 보호 상태 유지, `ImageData` 기반 Undo 스택.
   - 로컬 사진 파일 선택 → Blur → Sobel Edge Detection → 이진화를 통해 직접 색칠 도안으로 변환.

---

## 5. 도안 리소스 목록 (15종 PNG)

| ID | 제목 | 파일명 | 비고 |
| :--- | :--- | :--- | :--- |
| `fairy_mushroom` | 요정 버섯집 | `coloring_fairy_mushroom.png` | 기본 10종 |
| `rainbow_unicorn` | 무지개 유니콘 | `coloring_rainbow_unicorn.png` | 경계 누수 보완 수정본 적용 |
| `cat_baker` | 빵 굽는 고양이 | `coloring_cat_baker.png` | 기본 10종 |
| `princess_castle` | 공주 성 | `coloring_princess_castle.png` | 기본 10종 |
| `bunny_cake` | 토끼와 케이크 | `coloring_bunny_cake.png` | 기본 10종 |
| `butterfly_flowers` | 나비와 꽃밭 | `coloring_butterfly_flowers.png` | 기본 10종 |
| `mermaid_princess` | 인어공주 | `coloring_mermaid_princess.png` | 경계 누수 보완 수정본 적용 |
| `icecream_party` | 아이스크림 파티 | `coloring_icecream_party.png` | 기본 10종 |
| `ballerina_princess` | 발레리나 공주 | `coloring_ballerina_princess.png` | 기본 10종 |
| `flower_princess` | 꽃의 요정 공주 | `coloring_flower_princess.png` | 경계 누수 보완 수정본 적용 |
| `space_astronaut` | 우주 여행 | `coloring_space_astronaut.png` | 신규 5종 |
| `cute_dinosaurs` | 아기 공룡 친구들 | `coloring_cute_dinosaurs.png` | 신규 5종 |
| `ocean_whale` | 바다 속 고래 | `coloring_ocean_whale.png` | 신규 5종 |
| `animal_train` | 동물 친구 기차 | `coloring_animal_train.png` | 신규 5종 |
| `carousel_pony` | 신나는 회전목마 | `coloring_carousel_pony.png` | 신규 5종 |

> PNG 파일이 로드되지 않는 오프라인/테스트 환경에서도 동작하도록 `index.html` 내부에 15종 닫힌 경로 SVG 폴백이 내장되어 있습니다.

---

## 6. 노트북 리서치 소스 요약

- **HTML5 캔버스 구현 참고:** MDN (Applying styles and colors, Compositing and clipping), Perfection Kills (canvas drawing techniques), DEV Community (paint tool), Stack Overflow (twinkling effect).
- **무료·퍼블릭 도메인 도안 소스:** Openclipart, FreeSVG.org, Wikimedia Commons (Printable coloring books), Public domain vectors 등 CC0/퍼블릭 도메인 위주 큐레이션.
- **도안 생성 프롬프트 가이드 (`docs/coloring_prompt_guide_v2.md`):** 나노 바나나(Nano Banana) 등으로 도안을 추가 생성할 때 **틈새 없는 닫힌 외곽선(`completely closed outlines`), 흐린 회색 스케치 선 배제, 4:3 가로 비율**을 유지해 Flood Fill 누수를 막기 위한 규칙 정리.
- **배포 및 수정 가이드:** GitHub Pages 정적 웹 앱 배포(`main` 브랜치 루트), 웹 UI(`Add file > Upload files` 또는 연필 아이콘 수정)로 덮어쓰기, 아이패드 Safari `공유 > 홈 화면에 추가`를 통한 전체 화면 웹 앱 설치.

---

## 7. Antigravity에서 이어서 작업할 때 권장 체크리스트

1. **파일 분리/리팩토링 (선택):** 현재 단일 `index.html` 구조이므로, Antigravity에서 유지보수성을 높이려면 `css/style.css`, `js/app.js`, `js/templates.js` 등으로 모듈화하거나 현재처럼 단일 파일 배포 구조를 유지할 수 있습니다.
2. **성능 점검 포인트:** `v2.2`의 선 밖 보호 브러시가 아이패드에서 빠르게 문지를 때 끊김이 느껴진다면, `paintBackupCanvas` + `regionMaskCanvas` + `destination-in` 부분 영역(Dirty Rect) 합성 방식으로 최적화할 수 있습니다.
3. **도안 추가 시:** `docs/coloring_prompt_guide_v2.md` 규칙에 맞춰 4:3 PNG를 생성한 뒤 `TEMPLATES` 배열과 폴백 SVG를 함께 추가하면 됩니다.
