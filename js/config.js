(function (global) {
  'use strict';

  const YuhaApp = global.YuhaApp = global.YuhaApp || {};

  YuhaApp.CONFIG = {
    APP_VERSION: 'v3.4',
    CANVAS_W: 1200,
    CANVAS_H: 900,
    MAX_UNDO: 16,
    SETTINGS_KEY: 'yuha_sketchbook_settings_v3',

    NORMAL_COLORS: [
      { name: '무지개 마법', hex: '#ff5c9e', isRainbow: true },
      { name: '딸기 레드', hex: '#ef3352' },
      { name: '연지 코랄', hex: '#ff6b8b' },
      { name: '복숭아 핑크', hex: '#ff9ebb' },
      { name: '솜사탕 핑크', hex: '#ffc8dd' },
      { name: '귤색 오렌지', hex: '#ff7b25' },
      { name: '살구 크림', hex: '#ffb26b' },
      { name: '해바라기 옐로', hex: '#ffd426' },
      { name: '레몬 파스텔', hex: '#fff08a' },
      { name: '연두 새싹', hex: '#8be04e' },
      { name: '초록 숲', hex: '#25b864' },
      { name: '민트 아이스', hex: '#5ce1c6' },
      { name: '하늘 블루', hex: '#4cc9f0' },
      { name: '바다 블루', hex: '#1e88e5' },
      { name: '남색 밤하늘', hex: '#3949ab' },
      { name: '라벤더', hex: '#b892ff' },
      { name: '포도 퍼플', hex: '#8338ec' },
      { name: '마젠타 핫핑크', hex: '#e01e84' },
      { name: '코코아 브라운', hex: '#8d5524' },
      { name: '부드러운 살구', hex: '#f5cbb0' },
      { name: '까만 밤', hex: '#26232b' }
    ],

    /* Natural opalescent satin pearl colors: base hex + luminous highlight + subtle iridescent tint */
    GLITTER_COLORS: [
      { name: '오팔 무지개 펄', hex: '#f082c8', shimmer: '#fff5fb', tint: '#d4f5ff', isRainbow: true },
      { name: '펄 루비', hex: '#d92b66', shimmer: '#ffdce8', tint: '#ff9ec7' },
      { name: '펄 로즈핑크', hex: '#f569a4', shimmer: '#fff0f7', tint: '#ffd6eb' },
      { name: '펄 베이비핑크', hex: '#ffa6ca', shimmer: '#ffffff', tint: '#ffe6f2' },
      { name: '펄 샴페인피치', hex: '#f7a07e', shimmer: '#fff4df', tint: '#ffd8c4' },
      { name: '펄 골드', hex: '#e8b323', shimmer: '#fffbe6', tint: '#ffe794' },
      { name: '펄 레몬', hex: '#f7dd59', shimmer: '#ffffff', tint: '#fff7c2' },
      { name: '펄 라임', hex: '#84d44a', shimmer: '#f4ffde', tint: '#c9f59d' },
      { name: '펄 에메랄드', hex: '#1fb582', shimmer: '#dcfff2', tint: '#8ff0d2' },
      { name: '펄 민트', hex: '#49dec8', shimmer: '#f0fffe', tint: '#b5f7ff' },
      { name: '펄 아쿠아', hex: '#3bc4f2', shimmer: '#ebfbff', tint: '#b5e8ff' },
      { name: '펄 스카이', hex: '#6aaeff', shimmer: '#f2f8ff', tint: '#cfe2ff' },
      { name: '펄 사파이어', hex: '#4163d4', shimmer: '#e3ecff', tint: '#9cb8ff' },
      { name: '펄 라일락', hex: '#b694fc', shimmer: '#f8f2ff', tint: '#e4cfff' },
      { name: '펄 아메시스트', hex: '#8e45e6', shimmer: '#f3e0ff', tint: '#cfa8ff' },
      { name: '펄 홀로핑크', hex: '#e647a8', shimmer: '#e8fbff', tint: '#ffc4eb' },
      { name: '펄 코랄', hex: '#f56e6e', shimmer: '#fff2de', tint: '#ffb8ad' },
      { name: '펄 브론즈', hex: '#b87d50', shimmer: '#ffeed4', tint: '#e6b892' },
      { name: '펄 실버', hex: '#b5c0cc', shimmer: '#ffffff', tint: '#e3ecf5' },
      { name: '펄 진주화이트', hex: '#ede8f5', shimmer: '#ffffff', tint: '#ffeef8' },
      { name: '펄 밤하늘', hex: '#3c4270', shimmer: '#fff0b3', tint: '#8c94d4' }
    ],

    STAMPS: [
      { id: 'heart', name: '하트' },
      { id: 'star', name: '별' },
      { id: 'flower', name: '꽃' },
      { id: 'sparkle', name: '반짝이' },
      { id: 'crown', name: '왕관' },
      { id: 'butterfly', name: '나비' },
      { id: 'rainbow', name: '무지개' },
      { id: 'ribbon', name: '리본' },
      { id: 'crescent', name: '초승달' },
      { id: 'note', name: '음표' },
      { id: 'strawberry', name: '딸기' },
      { id: 'paw', name: '발자국' }
    ],

    BRUSH_SIZES: {
      small: { brush: 11, crayon: 16, spray: 22, stamp: 54 },
      medium: { brush: 24, crayon: 30, spray: 38, stamp: 86 },
      large: { brush: 44, crayon: 48, spray: 58, stamp: 126 }
    },

    TOOL_LABELS: {
      brush: '브러시',
      crayon: '크레파스',
      spray: '스프레이',
      fill: '채우기',
      eraser: '지우개',
      stamp: '도장'
    },

    TOOL_HINTS: {
      brush: '✨ 쓱쓱 부드럽게 칠해요',
      crayon: '🖍️ 사각사각 볼터치·무늬를 그려봐요',
      spray: '🌟 채우기 위에 별가루를 뿌려봐요!',
      fill: '🪣 톡 눌러 한 번에 채워요',
      eraser: '🧼 지우고 싶은 곳을 쓱쓱 지워요',
      stamp: '💖 콕콕 예쁜 도장을 찍어봐요'
    }
  };
})(window);
