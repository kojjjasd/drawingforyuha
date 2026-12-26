# 유하의 스케치북 (Yuha's Sketchbook) `v3.3`

아이패드 가로 모드(Safari PWA)에 최적화된 5세 아동용 색칠하기·그림그리기 웹 앱입니다.  
외부 프레임워크나 빌드 도구 없이 **GitHub Pages에 올리면 즉시 실행**됩니다.

## 주요 기능
- **도안 29종 + 빈 도화지 + 내 사진 도안화**
  - `👑 공주·요정` (10종): 별빛 마법 공주, 장미 보석 공주, 눈꽃 수정 공주, 요정 버섯집, 신데렐라 호박마차, 마법 찻잔 파티, 공주 성, 인어공주, 발레리나 공주, 꽃의 요정 공주
  - `🚜 중장비·탈것` (7종): 포크레인과 덤프트럭, 출동! 소방차, 출동! 경찰차, 하늘의 헬리콥터, 멋진 로봇 친구, 동물 친구 기차, 우주 여행
  - `🐾 동물·공룡` (9종): 리본 공주 토끼, 보석 왕관 고양이, 보석 날개 유니콘, 강아지 소풍, 무지개 유니콘, 빵 굽는 고양이, 나비와 꽃밭, 아기 공룡 친구들, 바다 속 고래
  - `🍰 간식·놀이` (3종): 토끼와 케이크, 아이스크림 파티, 신나는 회전목마
- **도안별 자동 저장 & 이어 그리기 (IndexedDB):** 도안을 바꾸면 기존 그림은 자동 보관되고 새 도안은 깨끗하게 열립니다.
- **자연스러운 펄·진주 색 & 무지개 마법색:** 이음매 없는 새틴 진주 광택, GPU 가속 펄 브러시/크레파스, 별가루·하트 스프레이, 펄 지원 도장 12종.
- **되돌리기/다시 실행(Undo/Redo), 유하의 그림첩(갤러리), 예쁜 액자·서명 저장 및 iPad 공유(Web Share API), 완전 오프라인 PWA.**

## 폴더 구조
```text
.
├── index.html                  # 메인 앱
├── manifest.json               # PWA 매니페스트 (아이패드 홈 화면 추가)
├── sw.js                       # 오프라인 캐싱 서비스 워커
├── icon-180.png / icon-512.png # 홈 화면 앱 아이콘
├── css/
│   └── style.css               # 스타일시트
├── js/
│   ├── config.js               # 팔레트·도구 설정
│   ├── templates.js            # 도안 23종 목록·카테고리·SVG 폴백
│   ├── storage.js              # localStorage & IndexedDB 저장소
│   ├── audio.js                # Web Audio 효과음 및 그리기 사운드
│   ├── pearl.js                # 자연스러운 펄·진주 엔진 & 크레파스 스프라이트
│   ├── effects.js              # 실시간 반짝이 파티클 & 완성 폭죽
│   ├── drawing.js              # GPU 가속 캔버스 드로잉·경계 보호·Flood Fill
│   ├── photo.js                # 사진 도안화(Sobel 엣지 필터)
│   └── app.js                  # 메인 상태·도안 전환·갤러리·저장 컨트롤러
├── coloring_*.png (23종)       # 1200x900 색칠 도안 리소스
└── docs/                       # 기획서 및 도안 생성 가이드
```

## GitHub Pages 배포 방법

### 방법 1. Git 명령어로 올리기 (추천)
```bash
git init
git add .
git commit -m "Release Yuha's Sketchbook v3.2"
git branch -M main
git remote add origin https://github.com/<내-아이디>/<저장소-이름>.git
git push -u origin main
```
이후 GitHub 저장소 **Settings → Pages → Branch: `main` / `/ (root)` → Save**를 누르면 1~2분 뒤 배포됩니다.

### 방법 2. GitHub 웹에서 바로 업로드하기
1. GitHub 저장소에서 **Add file → Upload files**를 클릭합니다.
2. 이 폴더의 파일과 `css/`, `js/` 폴더를 그대로 드래그 앤 드롭한 뒤 **Commit changes**를 누릅니다.
   *(기존 `v2.2` 저장소에 덮어쓰는 경우 `index.html`은 교체되고 `css/`, `js/`, 신규 `coloring_*.png`, `manifest.json`, `sw.js`, `icon-*.png`가 함께 올라갑니다.)*

## 아이패드에서 앱처럼 쓰기
1. 아이패드 **Safari**에서 배포된 GitHub Pages 주소를 엽니다.
2. 상단 **공유 버튼(□↑) → 홈 화면에 추가**를 누르면 예쁜 팔레트 아이콘과 함께 전체 화면 웹 앱으로 설치됩니다.
3. 첫 접속 후에는 와이파이가 없는 차 안·비행기에서도 오프라인으로 도안 23종을 모두 색칠할 수 있습니다.
