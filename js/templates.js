(function (global) {
  'use strict';

  const YuhaApp = global.YuhaApp = global.YuhaApp || {};

  const TEMPLATE_CATEGORIES = [
    { id: 'princess', label: '👑 공주' },
    { id: 'fairy', label: '🧚 요정·인어' },
    { id: 'animal', label: '🐾 동물·공룡' },
    { id: 'fun', label: '🍰 간식·놀이' },
    { id: 'vehicle', label: '🚜 탈것·로봇' },
    { id: 'blank', label: '📄 자유' },
    { id: 'all', label: '✨ 전체' }
  ];

  const TEMPLATES = [
    /* 공주 (6종) */
    { id: 'anime_star_princess', name: '별빛 마법 공주', file: 'coloring_anime_star_princess.png', category: 'princess' },
    { id: 'anime_rose_princess', name: '장미 보석 공주', file: 'coloring_anime_rose_princess.png', category: 'princess' },
    { id: 'anime_ice_princess', name: '눈꽃 수정 공주', file: 'coloring_anime_ice_princess.png', category: 'princess' },
    { id: 'princess_carriage', name: '신데렐라 호박마차', file: 'coloring_princess_carriage.png', category: 'princess' },
    { id: 'princess_castle', name: '공주 성', file: 'coloring_princess_castle.png', category: 'princess' },
    { id: 'flower_princess', name: '꽃의 요정 공주', file: 'coloring_flower_princess.png', category: 'princess' },
    /* 요정·인어·발레 (6종) */
    { id: 'anime_mermaid', name: '보석 인어공주', file: 'coloring_anime_mermaid.png', category: 'fairy' },
    { id: 'anime_ballerina', name: '리본 발레리나 공주', file: 'coloring_anime_ballerina.png', category: 'fairy' },
    { id: 'anime_fairy', name: '꽃날개 보석 요정', file: 'coloring_anime_fairy.png', category: 'fairy' },
    { id: 'fairy_mushroom', name: '요정 버섯집', file: 'coloring_fairy_mushroom.png', category: 'fairy' },
    { id: 'mermaid_princess', name: '인어공주', file: 'coloring_mermaid_princess.png', category: 'fairy' },
    { id: 'ballerina_princess', name: '발레리나 공주', file: 'coloring_ballerina_princess.png', category: 'fairy' },
    /* 동물·공룡 (10종) */
    { id: 'ribbon_puppy', name: '티아라 공주 강아지', file: 'coloring_ribbon_puppy.png', category: 'animal' },
    { id: 'ribbon_bunny', name: '리본 공주 토끼', file: 'coloring_ribbon_bunny.png', category: 'animal' },
    { id: 'crown_kitten', name: '보석 왕관 고양이', file: 'coloring_crown_kitten.png', category: 'animal' },
    { id: 'jewel_unicorn', name: '보석 날개 유니콘', file: 'coloring_jewel_unicorn.png', category: 'animal' },
    { id: 'puppy_picnic', name: '강아지 소풍', file: 'coloring_puppy_picnic.png', category: 'animal' },
    { id: 'rainbow_unicorn', name: '무지개 유니콘', file: 'coloring_rainbow_unicorn.png', category: 'animal' },
    { id: 'cat_baker', name: '빵 굽는 고양이', file: 'coloring_cat_baker.png', category: 'animal' },
    { id: 'butterfly_flowers', name: '나비와 꽃밭', file: 'coloring_butterfly_flowers.png', category: 'animal' },
    { id: 'cute_dinosaurs', name: '아기 공룡 친구들', file: 'coloring_cute_dinosaurs.png', category: 'animal' },
    { id: 'ocean_whale', name: '바다 속 고래', file: 'coloring_ocean_whale.png', category: 'animal' },
    /* 간식·놀이 (6종) */
    { id: 'princess_cake', name: '보석 공주 케이크', file: 'coloring_princess_cake.png', category: 'fun' },
    { id: 'crown_parfait', name: '반짝이 왕관 파르페', file: 'coloring_crown_parfait.png', category: 'fun' },
    { id: 'unicorn_tea_party', name: '마법 찻잔 파티', file: 'coloring_unicorn_tea_party.png', category: 'fun' },
    { id: 'bunny_cake', name: '토끼와 케이크', file: 'coloring_bunny_cake.png', category: 'fun' },
    { id: 'icecream_party', name: '아이스크림 파티', file: 'coloring_icecream_party.png', category: 'fun' },
    { id: 'carousel_pony', name: '신나는 회전목마', file: 'coloring_carousel_pony.png', category: 'fun' },
    /* 중장비·탈것·로봇 (7종) */
    { id: 'excavator_truck', name: '포크레인과 덤프트럭', file: 'coloring_excavator_truck.png', category: 'vehicle' },
    { id: 'fire_truck', name: '출동! 소방차', file: 'coloring_fire_truck.png', category: 'vehicle' },
    { id: 'police_car', name: '출동! 경찰차', file: 'coloring_police_car.png', category: 'vehicle' },
    { id: 'helicopter', name: '하늘의 헬리콥터', file: 'coloring_helicopter.png', category: 'vehicle' },
    { id: 'robot_friend', name: '멋진 로봇 친구', file: 'coloring_robot_friend.png', category: 'vehicle' },
    { id: 'animal_train', name: '동물 친구 기차', file: 'coloring_animal_train.png', category: 'vehicle' },
    { id: 'space_astronaut', name: '우주 여행', file: 'coloring_space_astronaut.png', category: 'vehicle' },
    /* 자유 그리기 (1종) */
    { id: 'blank', name: '빈 도화지', file: null, category: 'blank' }
  ];

  /* Closed-path SVG fallback artwork (1200x900) for offline/file:// fallback */
  function getFallbackSvgMarkup(id) {
    const S = 'stroke="#000000" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"';
    const W = `fill="#ffffff" ${S}`;
    const N = `fill="none" ${S}`;
    const B = 'fill="#000000"';

    switch (id) {
      case 'blank':
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"></svg>';

      case 'fairy_mushroom':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M40 770 Q320 710 600 755 Q880 800 1160 740 L1160 870 L40 870 Z" ${W}/>
          <circle cx="200" cy="180" r="60" ${W}/>
          <path d="M880 180 Q910 130 960 145 Q1000 110 1050 145 Q1095 140 1100 190 Q1125 235 1070 250 L900 250 Q850 230 880 180 Z" ${W}/>
          <rect x="740" y="210" width="75" height="160" rx="14" ${W}/>
          <path d="M430 480 L770 480 L800 760 L400 760 Z" ${W}/>
          <path d="M260 490 C260 220 940 220 940 490 Q830 535 720 495 Q600 540 480 495 Q370 535 260 490 Z" ${W}/>
          <circle cx="430" cy="360" r="46" ${W}/>
          <circle cx="600" cy="315" r="54" ${W}/>
          <circle cx="775" cy="370" r="42" ${W}/>
          <circle cx="515" cy="435" r="28" ${W}/>
          <path d="M525 760 L525 600 A75 75 0 0 1 675 600 L675 760 Z" ${W}/>
          <circle cx="645" cy="685" r="10" ${B}/>
          <circle cx="475" cy="610" r="38" ${W}/>
          <circle cx="725" cy="610" r="38" ${W}/>
          <g transform="translate(210,700)">
            <path d="M0 55 L0 0" ${N}/>
            <circle cx="0" cy="-28" r="18" ${W}/>
            <circle cx="28" cy="0" r="18" ${W}/>
            <circle cx="0" cy="28" r="18" ${W}/>
            <circle cx="-28" cy="0" r="18" ${W}/>
            <circle cx="0" cy="0" r="18" ${W}/>
          </g>
          <g transform="translate(970,695)">
            <path d="M0 55 L0 0" ${N}/>
            <circle cx="0" cy="-28" r="18" ${W}/>
            <circle cx="28" cy="0" r="18" ${W}/>
            <circle cx="0" cy="28" r="18" ${W}/>
            <circle cx="-28" cy="0" r="18" ${W}/>
            <circle cx="0" cy="0" r="18" ${W}/>
          </g>
        </svg>`;

      case 'rainbow_unicorn':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M120 710 A480 480 0 0 1 1080 710" ${N}/>
          <path d="M180 710 A420 420 0 0 1 1020 710" ${N}/>
          <path d="M240 710 A360 360 0 0 1 960 710" ${N}/>
          <path d="M300 710 A300 300 0 0 1 900 710" ${N}/>
          <path d="M90 700 Q110 625 190 640 Q240 590 320 635 Q390 615 410 690 Q425 750 350 765 L120 765 Q70 745 90 700 Z" ${W}/>
          <path d="M780 700 Q810 625 890 640 Q945 590 1020 635 Q1090 620 1110 690 Q1125 750 1050 765 L810 765 Q760 745 780 700 Z" ${W}/>
          <path d="M750 545 C870 490 935 585 885 675 C850 645 815 655 765 620 Z" ${W}/>
          <path d="M480 515 L455 730 L525 730 L535 585 Z" ${W}/>
          <path d="M685 520 L690 730 L760 730 L750 530 Z" ${W}/>
          <ellipse cx="620" cy="560" rx="165" ry="110" ${W}/>
          <path d="M530 475 C570 390 675 415 660 495 C615 510 560 510 530 475 Z" ${W}/>
          <path d="M475 340 C485 265 570 255 580 345 C540 365 495 360 475 340 Z" ${W}/>
          <path d="M500 295 L445 160 L545 265 Z" ${W}/>
          <circle cx="485" cy="390" r="115" ${W}/>
          <ellipse cx="400" cy="425" rx="68" ry="52" ${W}/>
          <path d="M530 270 L565 205 L595 290 Z" ${W}/>
          <circle cx="465" cy="370" r="11" ${B}/>
          <path d="M370 435 Q390 455 415 442" ${N}/>
          <polygon points="220,210 238,255 286,258 248,288 260,335 220,308 180,335 192,288 154,258 202,255" ${W}/>
          <polygon points="970,220 988,265 1036,268 998,298 1010,345 970,318 930,345 942,298 904,268 952,265" ${W}/>
        </svg>`;

      case 'cat_baker':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <rect x="70" y="655" width="1060" height="190" rx="22" ${W}/>
          <path d="M415 510 C390 390 610 390 585 510 L620 710 L380 710 Z" ${W}/>
          <circle cx="500" cy="360" r="135" ${W}/>
          <path d="M390 275 L370 165 L455 235 Z" ${W}/>
          <path d="M610 275 L630 165 L545 235 Z" ${W}/>
          <path d="M405 245 C370 175 435 110 500 135 C565 110 630 175 595 245 Z" ${W}/>
          <rect x="410" y="235" width="180" height="44" rx="14" ${W}/>
          <circle cx="450" cy="355" r="12" ${B}/>
          <circle cx="550" cy="355" r="12" ${B}/>
          <polygon points="500,375 485,395 515,395" ${W}/>
          <path d="M465 405 Q485 425 500 405 Q515 425 535 405" ${N}/>
          <path d="M340 365 L395 375 M335 395 L395 395 M660 365 L605 375 M665 395 L605 395" ${N}/>
          <path d="M430 505 L570 505 L590 675 L410 675 Z" ${W}/>
          <path d="M500 570 C475 540 440 575 500 625 C560 575 525 540 500 570 Z" ${W}/>
          <path d="M740 555 L970 555 C970 675 740 675 740 555 Z" ${W}/>
          <path d="M895 555 L955 420 L980 432 L925 555 Z" ${W}/>
          <g transform="translate(220,545)">
            <path d="M-45 45 L45 45 L35 115 L-35 115 Z" ${W}/>
            <path d="M-55 45 C-55 -10 55 -10 55 45 Z" ${W}/>
            <circle cx="0" cy="-12" r="16" ${W}/>
          </g>
        </svg>`;

      case 'princess_castle':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M40 780 Q600 720 1160 780 L1160 870 L40 870 Z" ${W}/>
          <rect x="490" y="250" width="220" height="520" ${W}/>
          <polygon points="470,250 600,90 730,250" ${W}/>
          <rect x="230" y="400" width="160" height="370" ${W}/>
          <polygon points="210,400 310,255 410,400" ${W}/>
          <rect x="810" y="400" width="160" height="370" ${W}/>
          <polygon points="790,400 890,255 990,400" ${W}/>
          <rect x="370" y="500" width="460" height="270" ${W}/>
          <path d="M510 770 L510 615 A90 90 0 0 1 690 615 L690 770 Z" ${W}/>
          <path d="M600 525 L600 770" ${N}/>
          <path d="M600 355 C575 325 535 360 600 415 C665 360 625 325 600 355 Z" ${W}/>
          <rect x="285" y="485" width="50" height="80" rx="25" ${W}/>
          <rect x="865" y="485" width="50" height="80" rx="25" ${W}/>
          <path d="M600 90 L600 35 L665 55 L600 75" ${W}/>
          <path d="M310 255 L310 205 L365 222 L310 240" ${W}/>
          <path d="M890 255 L890 205 L945 222 L890 240" ${W}/>
          <path d="M100 185 Q130 135 190 150 Q235 110 285 150 Q330 145 335 195 Q355 240 295 250 L120 250 Q70 230 100 185 Z" ${W}/>
          <path d="M860 155 Q890 110 950 125 Q990 90 1035 125 Q1075 120 1080 165 Q1100 205 1045 215 L880 215 Q835 198 860 155 Z" ${W}/>
        </svg>`;

      case 'bunny_cake':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <ellipse cx="220" cy="240" rx="85" ry="105" ${W}/>
          <path d="M220 345 Q205 450 240 545" ${N}/>
          <ellipse cx="385" cy="215" rx="45" ry="135" transform="rotate(-12 385 215)" ${W}/>
          <ellipse cx="515" cy="215" rx="45" ry="135" transform="rotate(12 515 215)" ${W}/>
          <ellipse cx="450" cy="595" rx="135" ry="155" ${W}/>
          <circle cx="450" cy="390" r="125" ${W}/>
          <circle cx="405" cy="375" r="12" ${B}/>
          <circle cx="495" cy="375" r="12" ${B}/>
          <ellipse cx="450" cy="405" rx="16" ry="11" ${W}/>
          <path d="M425 430 Q450 450 475 430" ${N}/>
          <ellipse cx="350" cy="555" rx="58" ry="34" transform="rotate(-25 350 555)" ${W}/>
          <ellipse cx="550" cy="555" rx="58" ry="34" transform="rotate(25 550 555)" ${W}/>
          <rect x="650" y="595" width="380" height="175" rx="22" ${W}/>
          <rect x="705" y="455" width="270" height="140" rx="20" ${W}/>
          <path d="M650 635 Q700 675 750 635 Q800 675 850 635 Q900 675 950 635 Q1000 675 1030 635" ${N}/>
          <path d="M705 495 Q750 530 795 495 Q840 530 885 495 Q930 530 975 495" ${N}/>
          <rect x="755" y="365" width="28" height="90" rx="8" ${W}/>
          <rect x="826" y="355" width="28" height="100" rx="8" ${W}/>
          <rect x="897" y="365" width="28" height="90" rx="8" ${W}/>
          <path d="M769 310 C790 335 785 360 769 360 C753 360 748 335 769 310 Z" ${W}/>
          <path d="M840 300 C861 325 856 350 840 350 C824 350 819 325 840 300 Z" ${W}/>
          <path d="M911 310 C932 335 927 360 911 360 C895 360 890 335 911 310 Z" ${W}/>
        </svg>`;

      case 'butterfly_flowers':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M40 770 Q350 700 650 755 Q950 810 1160 735 L1160 870 L40 870 Z" ${W}/>
          <path d="M580 355 C440 120 175 180 215 385 C245 505 430 495 575 450 Z" ${W}/>
          <path d="M620 355 C760 120 1025 180 985 385 C955 505 770 495 625 450 Z" ${W}/>
          <path d="M575 455 C390 480 250 615 350 705 C445 775 560 660 585 525 Z" ${W}/>
          <path d="M625 455 C810 480 950 615 850 705 C755 775 640 660 615 525 Z" ${W}/>
          <circle cx="355" cy="315" r="65" ${W}/>
          <circle cx="845" cy="315" r="65" ${W}/>
          <circle cx="435" cy="595" r="48" ${W}/>
          <circle cx="765" cy="595" r="48" ${W}/>
          <ellipse cx="600" cy="455" rx="38" ry="150" ${W}/>
          <circle cx="600" cy="275" r="52" ${W}/>
          <circle cx="582" cy="268" r="8" ${B}/>
          <circle cx="618" cy="268" r="8" ${B}/>
          <path d="M580 292 Q600 310 620 292" ${N}/>
          <path d="M575 230 Q545 160 510 155" ${N}/>
          <path d="M625 230 Q655 160 690 155" ${N}/>
          <g transform="translate(180,680)">
            <path d="M0 95 L0 0" ${N}/>
            <circle cx="0" cy="-42" r="28" ${W}/>
            <circle cx="42" cy="-12" r="28" ${W}/>
            <circle cx="26" cy="36" r="28" ${W}/>
            <circle cx="-26" cy="36" r="28" ${W}/>
            <circle cx="-42" cy="-12" r="28" ${W}/>
            <circle cx="0" cy="0" r="26" ${W}/>
          </g>
          <g transform="translate(1020,670)">
            <path d="M0 95 L0 0" ${N}/>
            <circle cx="0" cy="-42" r="28" ${W}/>
            <circle cx="42" cy="-12" r="28" ${W}/>
            <circle cx="26" cy="36" r="28" ${W}/>
            <circle cx="-26" cy="36" r="28" ${W}/>
            <circle cx="-42" cy="-12" r="28" ${W}/>
            <circle cx="0" cy="0" r="26" ${W}/>
          </g>
        </svg>`;

      case 'mermaid_princess':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M60 760 Q360 675 640 735 Q920 795 1140 725 L1140 870 L60 870 Z" ${W}/>
          <path d="M460 220 C350 250 325 430 415 510 L785 510 C875 430 850 250 740 220 Z" ${W}/>
          <path d="M510 505 C490 655 595 755 770 720 C845 705 885 655 865 600 C805 640 695 620 690 505 Z" ${W}/>
          <path d="M860 605 C955 545 1035 615 975 685 C935 725 895 700 860 645 Z" ${W}/>
          <path d="M855 645 C925 715 900 805 815 775 C775 760 795 705 840 655 Z" ${W}/>
          <path d="M525 365 L675 365 L690 505 L510 505 Z" ${W}/>
          <ellipse cx="560" cy="425" rx="44" ry="34" ${W}/>
          <ellipse cx="640" cy="425" rx="44" ry="34" ${W}/>
          <circle cx="600" cy="260" r="110" ${W}/>
          <polygon points="545,160 568,105 600,145 632,105 655,160" ${W}/>
          <circle cx="565" cy="255" r="10" ${B}/>
          <circle cx="635" cy="255" r="10" ${B}/>
          <path d="M580 295 Q600 315 620 295" ${N}/>
          <polygon points="240,665 262,720 320,724 275,762 290,818 240,786 190,818 205,762 160,724 218,720" ${W}/>
          <circle cx="220" cy="250" r="36" ${W}/>
          <circle cx="285" cy="345" r="24" ${W}/>
          <circle cx="965" cy="285" r="40" ${W}/>
          <circle cx="920" cy="390" r="24" ${W}/>
        </svg>`;

      case 'icecream_party':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M475 495 L725 495 L600 845 Z" ${W}/>
          <path d="M510 580 L690 580 M545 675 L655 675 M575 760 L625 760" ${N}/>
          <circle cx="535" cy="435" r="95" ${W}/>
          <circle cx="665" cy="435" r="95" ${W}/>
          <circle cx="600" cy="320" r="105" ${W}/>
          <circle cx="600" cy="185" r="42" ${W}/>
          <path d="M600 143 Q625 95 660 110" ${N}/>
          <g transform="translate(245,515)">
            <rect x="-18" y="130" width="36" height="125" rx="16" ${W}/>
            <rect x="-78" y="-95" width="156" height="235" rx="75" ${W}/>
            <path d="M-76 30 Q-38 55 0 30 Q38 55 76 30" ${N}/>
          </g>
          <g transform="translate(955,540)">
            <path d="M15 -95 L45 -225 L80 -215 L45 -95 Z" ${W}/>
            <path d="M-80 -60 L80 -60 L60 185 L-60 185 Z" ${W}/>
            <path d="M-92 -60 C-92 -145 92 -145 92 -60 Z" ${W}/>
            <circle cx="0" cy="-145" r="28" ${W}/>
          </g>
        </svg>`;

      case 'ballerina_princess':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <circle cx="600" cy="155" r="52" ${W}/>
          <polygon points="565,118 582,82 600,108 618,82 635,118" ${W}/>
          <path d="M475 340 C405 240 465 135 555 125" ${N}/>
          <path d="M725 340 C795 240 735 135 645 125" ${N}/>
          <path d="M555 570 L535 775 L575 775 L585 570 Z" ${W}/>
          <path d="M645 570 L665 775 L625 775 L615 570 Z" ${W}/>
          <ellipse cx="550" cy="795" rx="34" ry="22" ${W}/>
          <ellipse cx="650" cy="795" rx="34" ry="22" ${W}/>
          <path d="M535 340 L665 340 L650 470 L550 470 Z" ${W}/>
          <path d="M545 465 C430 475 390 565 445 605 Q520 630 600 605 Q680 630 755 605 C810 565 770 475 655 465 Z" ${W}/>
          <circle cx="600" cy="260" r="95" ${W}/>
          <circle cx="570" cy="255" r="9" ${B}/>
          <circle cx="630" cy="255" r="9" ${B}/>
          <path d="M582 290 Q600 308 618 290" ${N}/>
          <polygon points="225,265 242,305 286,308 252,336 263,378 225,354 187,378 198,336 164,308 208,305" ${W}/>
          <polygon points="975,265 992,305 1036,308 1002,336 1013,378 975,354 937,378 948,336 914,308 958,305" ${W}/>
        </svg>`;

      case 'flower_princess':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M555 370 C395 235 240 315 295 450 C335 535 470 505 555 445 Z" ${W}/>
          <path d="M645 370 C805 235 960 315 905 450 C865 535 730 505 645 445 Z" ${W}/>
          <path d="M545 455 C445 495 395 620 475 660 C535 690 570 595 570 500 Z" ${W}/>
          <path d="M655 455 C755 495 805 620 725 660 C665 690 630 595 630 500 Z" ${W}/>
          <path d="M535 365 L665 365 L650 485 L550 485 Z" ${W}/>
          <path d="M545 480 L430 755 Q515 795 600 745 Q685 795 770 755 L655 480 Z" ${W}/>
          <circle cx="600" cy="260" r="98" ${W}/>
          <circle cx="535" cy="175" r="28" ${W}/>
          <circle cx="600" cy="160" r="28" ${W}/>
          <circle cx="665" cy="175" r="28" ${W}/>
          <circle cx="568" cy="262" r="9" ${B}/>
          <circle cx="632" cy="262" r="9" ${B}/>
          <path d="M582 295 Q600 312 618 295" ${N}/>
          <path d="M840 610 L965 385" ${N}/>
          <polygon points="975,320 990,360 1032,363 1000,390 1010,430 975,406 940,430 950,390 918,363 960,360" ${W}/>
        </svg>`;

      case 'space_astronaut':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <circle cx="940" cy="215" r="95" ${W}/>
          <ellipse cx="940" cy="215" rx="175" ry="42" transform="rotate(-18 940 215)" ${N}/>
          <path d="M235 160 A105 105 0 1 0 325 320 A82 82 0 1 1 235 160 Z" ${W}/>
          <path d="M520 570 L415 655 L450 475 Z" ${W}/>
          <path d="M680 570 L785 655 L750 475 Z" ${W}/>
          <path d="M540 620 L660 620 L635 795 L600 720 L565 795 Z" ${W}/>
          <path d="M600 135 C725 235 735 470 675 620 L525 620 C465 470 475 235 600 135 Z" ${W}/>
          <path d="M532 255 L668 255" ${N}/>
          <circle cx="600" cy="390" r="78" ${W}/>
          <circle cx="600" cy="390" r="46" ${W}/>
          <polygon points="220,570 238,615 286,618 248,648 260,695 220,668 180,695 192,648 154,618 202,615" ${W}/>
          <polygon points="965,560 983,605 1031,608 993,638 1005,685 965,658 925,685 937,638 899,608 947,605" ${W}/>
        </svg>`;

      case 'cute_dinosaurs':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M40 770 Q600 710 1160 770 L1160 870 L40 870 Z" ${W}/>
          <path d="M275 505 C180 505 140 605 175 695 L230 695 L230 765 L305 765 L305 715 L385 715 L385 765 L455 765 L455 585 C445 505 395 450 385 330 C380 265 445 265 445 215 C445 155 320 155 305 220 C290 295 305 465 275 505 Z" ${W}/>
          <circle cx="385" cy="210" r="10" ${B}/>
          <path d="M375 245 Q405 260 425 245" ${N}/>
          <circle cx="285" cy="595" r="32" ${W}/>
          <circle cx="360" cy="565" r="24" ${W}/>
          <ellipse cx="615" cy="685" rx="75" ry="95" ${W}/>
          <path d="M548 675 L585 700 L615 668 L650 700 L685 670" ${N}/>
          <path d="M845 505 C765 505 720 580 735 675 L770 765 L835 765 L835 715 L915 715 L915 765 L980 765 L995 665 C1065 655 1105 595 1065 520 C1030 455 965 415 895 445 C875 455 860 480 845 505 Z" ${W}/>
          <path d="M895 445 L865 375 L940 425 L995 370 L995 445" ${W}/>
          <circle cx="965" cy="520" r="10" ${B}/>
          <path d="M975 565 Q1005 580 1030 560" ${N}/>
        </svg>`;

      case 'ocean_whale':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M40 735 Q160 690 280 735 Q400 780 520 735 Q640 690 760 735 Q880 780 1000 735 Q1100 695 1160 735 L1160 870 L40 870 Z" ${W}/>
          <path d="M565 290 C540 215 470 205 455 245 C445 275 495 295 540 315" ${W}/>
          <path d="M595 290 C620 215 690 205 705 245 C715 275 665 295 620 315" ${W}/>
          <path d="M840 500 C945 470 1005 390 1035 340 C1085 385 1075 465 1005 510 C1075 555 1065 635 995 635 C955 605 910 585 835 585 Z" ${W}/>
          <path d="M310 515 C310 315 845 315 855 515 C855 645 715 675 555 675 C385 675 310 615 310 515 Z" ${W}/>
          <path d="M325 570 Q510 555 655 668" ${N}/>
          <circle cx="430" cy="485" r="14" ${B}/>
          <path d="M375 535 Q415 565 455 535" ${N}/>
          <ellipse cx="220" cy="395" rx="65" ry="44" ${W}/>
          <polygon points="282,395 322,360 322,430" ${W}/>
          <circle cx="192" cy="388" r="8" ${B}/>
          <circle cx="240" cy="245" r="24" ${W}/>
          <circle cx="885" cy="240" r="28" ${W}/>
          <circle cx="945" cy="175" r="18" ${W}/>
        </svg>`;

      case 'animal_train':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <line x1="50" y1="775" x2="1150" y2="775" ${N}/>
          <rect x="650" y="340" width="415" height="330" rx="28" ${W}/>
          <rect x="630" y="295" width="455" height="50" rx="20" ${W}/>
          <rect x="700" y="395" width="135" height="125" rx="18" ${W}/>
          <rect x="880" y="395" width="135" height="125" rx="18" ${W}/>
          <circle cx="768" cy="465" r="42" ${W}/>
          <circle cx="948" cy="465" r="42" ${W}/>
          <rect x="570" y="545" width="90" height="32" rx="10" ${W}/>
          <rect x="135" y="405" width="445" height="265" rx="26" ${W}/>
          <rect x="335" y="265" width="245" height="405" rx="24" ${W}/>
          <rect x="315" y="220" width="285" height="48" rx="18" ${W}/>
          <rect x="185" y="255" width="76" height="150" rx="14" ${W}/>
          <rect x="380" y="315" width="155" height="135" rx="18" ${W}/>
          <circle cx="458" cy="390" r="48" ${W}/>
          <circle cx="425" cy="348" r="18" ${W}/>
          <circle cx="491" cy="348" r="18" ${W}/>
          <circle cx="445" cy="388" r="7" ${B}/>
          <circle cx="471" cy="388" r="7" ${B}/>
          <circle cx="220" cy="705" r="68" ${W}/>
          <circle cx="385" cy="705" r="68" ${W}/>
          <circle cx="535" cy="705" r="68" ${W}/>
          <circle cx="745" cy="705" r="68" ${W}/>
          <circle cx="975" cy="705" r="68" ${W}/>
          <path d="M210 155 C190 120 140 145 190 190 C240 145 230 120 210 155 Z" ${W}/>
          <path d="M295 95 C270 55 210 85 270 135 C330 85 320 55 295 95 Z" ${W}/>
        </svg>`;

      case 'carousel_pony':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <rect x="210" y="725" width="780" height="85" rx="34" ${W}/>
          <rect x="575" y="290" width="50" height="435" ${W}/>
          <line x1="365" y1="295" x2="365" y2="725" ${N}/>
          <line x1="835" y1="295" x2="835" y2="725" ${N}/>
          <g transform="translate(365,515)">
            <ellipse cx="0" cy="20" rx="105" ry="62" ${W}/>
            <path d="M-75 55 L-95 145 L-60 145 L-45 65 Z" ${W}/>
            <path d="M55 55 L75 145 L40 145 L25 65 Z" ${W}/>
            <circle cx="-85" cy="-45" r="52" ${W}/>
            <ellipse cx="-125" cy="-35" rx="34" ry="24" ${W}/>
            <path d="M98 0 C155 -20 165 65 120 95 C105 65 100 35 98 0 Z" ${W}/>
            <path d="M-40 -35 L40 -35 L30 15 L-30 15 Z" ${W}/>
          </g>
          <g transform="translate(835,515)">
            <ellipse cx="0" cy="20" rx="105" ry="62" ${W}/>
            <path d="M-75 55 L-95 145 L-60 145 L-45 65 Z" ${W}/>
            <path d="M55 55 L75 145 L40 145 L25 65 Z" ${W}/>
            <circle cx="85" cy="-45" r="52" ${W}/>
            <ellipse cx="125" cy="-35" rx="34" ry="24" ${W}/>
            <path d="M-98 0 C-155 -20 -165 65 -120 95 C-105 65 -100 35 -98 0 Z" ${W}/>
            <path d="M-40 -35 L40 -35 L30 15 L-30 15 Z" ${W}/>
          </g>
          <path d="M190 295 L1010 295 L600 120 Z" ${W}/>
          <line x1="600" y1="120" x2="395" y2="295" ${N}/>
          <line x1="600" y1="120" x2="805" y2="295" ${N}/>
          <line x1="600" y1="120" x2="600" y2="295" ${N}/>
          <path d="M190 295 Q245 345 300 295 Q355 345 410 295 Q465 345 520 295 Q575 345 630 295 Q685 345 740 295 Q795 345 850 295 Q905 345 960 295 Q985 320 1010 295" ${W}/>
          <path d="M600 120 L600 55 L675 80 L600 105" ${W}/>
        </svg>`;

      case 'excavator_truck':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M40 760 Q600 680 1160 760 L1160 870 L40 870 Z" ${W}/>
          <rect x="140" y="610" width="320" height="100" rx="50" ${W}/>
          <rect x="170" y="420" width="230" height="190" rx="28" ${W}/>
          <rect x="210" y="455" width="140" height="110" rx="16" ${W}/>
          <path d="M390 480 L500 280 L545 305 L435 505 Z" ${W}/>
          <path d="M510 295 L615 470 L575 495 L475 320 Z" ${W}/>
          <path d="M565 495 L665 495 C665 595 575 615 535 585 Z" ${W}/>
          <rect x="700" y="460" width="210" height="220" rx="24" ${W}/>
          <rect x="730" y="495" width="145" height="95" rx="14" ${W}/>
          <polygon points="890,410 1120,450 1085,630 890,630" ${W}/>
          <circle cx="775" cy="705" r="64" ${W}/>
          <circle cx="1015" cy="705" r="64" ${W}/>
          <circle cx="980" cy="180" r="68" ${W}/>
        </svg>`;

      case 'fire_truck':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <line x1="40" y1="770" x2="1160" y2="770" ${N}/>
          <rect x="170" y="430" width="320" height="270" rx="22" ${W}/>
          <rect x="490" y="365" width="340" height="335" rx="34" ${W}/>
          <rect x="545" y="410" width="230" height="145" rx="18" ${W}/>
          <rect x="200" y="330" width="380" height="44" rx="14" transform="rotate(-10 390 352)" ${W}/>
          <path d="M625 365 L625 315 A35 35 0 0 1 695 315 L695 365 Z" ${W}/>
          <circle cx="295" cy="715" r="76" ${W}/>
          <circle cx="675" cy="715" r="76" ${W}/>
          <rect x="945" y="545" width="110" height="225" rx="26" ${W}/>
          <circle cx="1000" cy="655" r="32" ${W}/>
        </svg>`;

      case 'robot_friend':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M40 780 Q600 725 1160 780 L1160 870 L40 870 Z" ${W}/>
          <rect x="330" y="185" width="290" height="220" rx="46" ${W}/>
          <rect x="375" y="230" width="200" height="130" rx="26" ${W}/>
          <circle cx="430" cy="285" r="22" ${B}/>
          <circle cx="520" cy="285" r="22" ${B}/>
          <rect x="350" y="420" width="250" height="215" rx="36" ${W}/>
          <rect x="380" y="635" width="80" height="145" rx="24" ${W}/>
          <rect x="490" y="635" width="80" height="145" rx="24" ${W}/>
          <circle cx="475" cy="115" r="28" ${W}/>
          <rect x="750" y="575" width="175" height="125" rx="34" ${W}/>
          <circle cx="775" cy="545" r="75" ${W}/>
        </svg>`;

      case 'princess_carriage':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <path d="M40 760 Q600 690 1160 760 L1160 870 L40 870 Z" ${W}/>
          <ellipse cx="420" cy="480" rx="245" ry="195" ${W}/>
          <polygon points="355,295 385,220 420,275 455,220 485,295" ${W}/>
          <path d="M420 555 C340 485 335 405 385 405 C405 405 420 425 420 435 C420 425 435 405 455 405 C505 405 500 485 420 555 Z" ${W}/>
          <circle cx="255" cy="685" r="105" ${W}/>
          <circle cx="570" cy="705" r="82" ${W}/>
          <ellipse cx="890" cy="610" rx="130" ry="85" ${W}/>
          <circle cx="980" cy="480" r="88" ${W}/>
        </svg>`;

      case 'puppy_picnic':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <polygon points="90,695 600,520 1110,695 600,860" ${W}/>
          <ellipse cx="385" cy="520" rx="115" ry="135" ${W}/>
          <circle cx="385" cy="340" r="125" ${W}/>
          <ellipse cx="790" cy="520" rx="115" ry="135" ${W}/>
          <circle cx="790" cy="340" r="125" ${W}/>
          <rect x="220" y="645" width="210" height="140" rx="28" ${W}/>
          <path d="M520 660 L680 660 L660 775 L540 775 Z" ${W}/>
          <path d="M720 680 A120 120 0 0 0 940 680 Z" ${W}/>
        </svg>`;

      case 'unicorn_tea_party':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <ellipse cx="600" cy="620" rx="290" ry="105" ${W}/>
          <circle cx="600" cy="455" r="115" ${W}/>
          <circle cx="290" cy="410" r="115" ${W}/>
          <circle cx="910" cy="410" r="115" ${W}/>
          <ellipse cx="855" cy="230" rx="34" ry="115" ${W}/>
          <ellipse cx="965" cy="230" rx="34" ry="115" ${W}/>
          <rect x="740" y="705" width="180" height="135" rx="16" ${W}/>
        </svg>`;

      case 'police_car':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <line x1="40" y1="775" x2="1160" y2="775" ${N}/>
          <rect x="100" y="185" width="120" height="280" rx="28" ${W}/>
          <circle cx="160" cy="245" r="34" ${W}/>
          <circle cx="160" cy="325" r="34" ${W}/>
          <circle cx="160" cy="405" r="34" ${W}/>
          <path d="M260 665 L285 520 Q340 480 415 480 L470 335 Q510 295 660 295 L815 295 Q925 295 965 445 L1035 505 Q1075 545 1065 665 Z" ${W}/>
          <rect x="575" y="225" width="210" height="70" rx="24" ${W}/>
          <circle cx="495" cy="705" r="82" ${W}/>
          <circle cx="885" cy="705" r="82" ${W}/>
          <polygon points="695,515 715,565 768,568 726,600 738,650 695,622 652,650 664,600 622,568 675,565" ${W}/>
        </svg>`;

      case 'helicopter':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900">
          <ellipse cx="600" cy="215" rx="340" ry="34" ${W}/>
          <rect x="565" y="215" width="70" height="75" rx="14" ${W}/>
          <path d="M775 430 L1015 390 L1055 315 L1095 335 L1045 485 L775 540 Z" ${W}/>
          <ellipse cx="520" cy="485" rx="280" ry="205" ${W}/>
          <path d="M280 485 C280 345 420 315 535 325 L535 525 L280 485 Z" ${W}/>
          <rect x="575" y="365" width="135" height="225" rx="32" ${W}/>
          <path d="M285 735 Q540 765 795 725" ${N}/>
        </svg>`;

      default:
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"></svg>';
    }
  }

  YuhaApp.TEMPLATES = TEMPLATES;
  YuhaApp.TEMPLATE_CATEGORIES = TEMPLATE_CATEGORIES;
  YuhaApp.getFallbackSvgMarkup = getFallbackSvgMarkup;
})(window);
