# 나노 바나나(Nano Banana) 유아용 색칠 도안 생성 가이드 (채우기 경계 보호 강화판)

5~8세 아이들이 크레파스나 색연필은 물론, **태블릿/웹 그림 앱의 '물감 채우기(Flood Fill)'와 '경계 보호' 기능**으로도 색이 선 밖으로 새어 나가지 않고 즐겁게 칠할 수 있는 **'중하 난이도' 색칠 도안** 생성 가이드입니다.

---

## 1. 난이도 조절 및 채우기 경계 보호 5가지 핵심 원칙

아이가 칠하기 어렵거나 디지털 채우기 시 색이 경계를 넘어 번지는 주된 이유는 **선이 가늘고 흐리거나, 외곽선이 중간에 끊어져 틈새가 있고, 배경 소품이 너무 많기 때문**입니다. 프롬프트에 아래 5가지 요소를 반드시 포함하세요.

1. **굵고 선명한 순수 검은색 외곽선 (`thick bold pure black outlines`, `crisp sharp edges`)**
   * 선이 두껍고 진해야 아이들이 선 밖으로 삐져나가는 것을 두려워하지 않고 편하게 칠할 수 있으며, 웹 캔버스 크기로 축소할 때도 경계선이 옅어지지 않습니다.
2. **틈새 없이 완전히 닫힌 외곽선 (`completely closed outlines`, `continuous unbroken lines`, `no gaps in lines`)**
   * 팔, 뿔, 무지개 아치, 드레스, 배경 소품 등 모든 칠할 영역의 테두리가 끊어짐 없이 완전히 닫혀 있어야 디지털 '채우기' 시 물감이 배경이나 다른 영역으로 새어 나가지 않습니다.
3. **큼직하고 단순한 형태 (`large simple shapes`, `big coloring areas`)**
   * 잔무늬(스프링클, 복잡한 꽃잎, 얇은 줄무늬 등)를 빼고, 크레파스나 손가락 터치가 넉넉하게 들어갈 수 있는 넓은 공간을 확보합니다.
4. **여백이 있는 깔끔한 배경 (`clean white background`, `minimal background elements`)**
   * 배경을 꽉 채우지 않고 주요 캐릭터 주변에 큰 소품 2~3개만 배치하여 집중도를 높입니다.
5. **명암·질감·회색 스케치선 배제 (`pure black and white line art`, `no shading`, `no grayscale`, `no sketchy or faint gray lines`)**
   * 회색 톤, 그라데이션, 연필 스케치 느낌의 흐릿한 선이 들어가면 디지털 채우기 시 경계 판별이 불안정해집니다. 순수한 흰색(#FFFFFF) 바탕과 진한 검은색(#000000) 선만 나오도록 지시합니다.

---

## 2. 기본 프롬프트 구조 (복사해서 사용)

### 영문 프롬프트 템플릿 (추천)
> 나노 바나나 모델은 영문 키워드를 조합할 때 선의 굵기와 닫힌 경계 구조를 훨씬 정확하게 제어합니다.

```text
Children's coloring book page for ages 5-8, [주제 및 캐릭터], [배경 소품 2~3개].
Easy to color, medium-low difficulty, thick bold pure black outlines, completely closed unbroken lines, no gaps in outlines, large simple shapes, big open spaces for coloring.
Clean pure white background, minimal details, cute kawaii style, friendly expression.
Pure black and white vector-style line art, crisp sharp edges, no shading, no grayscale, no gradients, no sketchy lines, no faint gray lines, no tiny intricate patterns, high contrast, 4:3 landscape layout.
```
*(인쇄용 세로 도안이 필요할 때는 마지막을 `printable A4 vertical layout`으로 바꿔 사용하세요.)*

### 국문 프롬프트 템플릿
```text
5~8세 아이를 위한 쉬운 난이도의 색칠공부 도안. [주제 및 캐릭터]와 [배경 소품 2~3개].
굵고 진한 순수 검은색 외곽선, 틈새나 끊어짐 없이 완전히 닫힌 테두리, 큼직하고 단순한 형태, 크레파스와 디지털 채우기에 편한 넓은 여백.
깔끔한 순백색 배경, 복잡한 잔무늬·명암·스케치선 없음, 회색 톤 없는 고대비 순수 흑백 라인아트.
```

---

## 3. 바로 쓰는 테마별 예시 프롬프트

### ① 버섯 위 꼬마 요정
```text
Children's coloring book page for ages 5-8, a cute little fairy sitting on a giant spotted mushroom, with one big friendly snail, two large simple flowers, one butterfly, and two fluffy clouds.
Easy to color, thick bold pure black outlines, completely closed unbroken lines, no gaps in outlines, large simple shapes, big open spaces.
Clean pure white background, no tiny details, no shading, no grayscale, no sketchy lines, pure black and white line art, cute cartoon style.
```

### ② 무지개 유니콘
```text
Children's coloring book page for ages 5-8, a happy baby unicorn walking on a wide rainbow arc, with smiling fluffy clouds, a few big simple stars, and one big cupcake.
Easy to color, thick bold pure black outlines, completely closed unbroken lines, no gaps in outlines, large simple shapes, big open spaces.
Clean pure white background, no sprinkles, no tiny patterns, no shading, no grayscale, no sketchy lines, pure black and white line art.
```

### ③ 고양이 제빵사
```text
Children's coloring book page for ages 5-8, a cute cat baker wearing a chef hat holding a tray with 4 large treats (a star cookie, a heart cookie, a round cookie, and a cupcake). Simple bakery background with one window, a mixing bowl, a rolling pin, and a jar on a shelf.
Easy to color, thick bold pure black outlines, completely closed unbroken lines, no gaps in outlines, large simple shapes, minimal background clutter.
Clean pure white background, no shading, no grayscale, no sketchy lines, pure black and white line art.
```

---

## 4. 난이도 및 채우기 경계 미세 조정 팁

* **채우기 시 색이 선 밖으로 새어 나갈 때 (경계 누수 해결):**
  * 프롬프트에 `completely closed shapes`, `solid thick black border`, `no broken lines`, `vector coloring book style`을 추가합니다.
  * 이미 생성된 이미지에서 특정 부위(예: 무지개 끝부분, 머리카락, 팔 연결부)의 선이 옅거나 끊겼다면, 이미지를 넣고 *"끊어지거나 옅은 회색 외곽선을 모두 굵고 진한 순수 검은색 선으로 빈틈없이 연결해 줘"*라고 편집 요청을 하세요.
  * 웹 앱(800x600 등)에 올리기 전, 이미지의 대비를 높여 회색빛 경계 픽셀을 선명한 검은색으로 정제하면 채우기 누수를 더욱 확실하게 막을 수 있습니다.
* **여전히 너무 복잡하고 자잘한 소품이 많을 때:**
  * 프롬프트에 `simplify`, `fewer objects`, `remove tiny details`, `for toddlers and young kids`를 추가해 보세요.
  * 이미 생성된 이미지를 넣고 *"이 그림에서 작은 소품들을 지우고 선을 더 굵고 단순하게 바꿔줘"*라고 편집 요청을 하면 매우 효과적입니다.
* **반대로 너무 밋밋해서 심심해 보일 때:**
  * `add 2-3 medium-sized simple accessories like flowers or stars`처럼 **개수와 크기를 지정**해서 소품을 조금씩 추가하세요.
* **피해야 할 단어:**
  * `intricate`(복잡한), `detailed`(디테일한), `realistic`(사실적인), `sketch`(스케치풍), `hand-drawn pencil`(연필 손그림), `mandala`(만다라), `zentangle` 같은 단어는 선이 얇아지거나 끊어져 채우기 누수가 발생하므로 빼는 것이 좋습니다.

---

## 5. 유하 최애 스타일 가이드 (v3.3 확정 — 일본 애니메이션 감성 + 화려한 악세사리)

실제 반응이 가장 좋았던 **일본 소녀만화·마법소녀 애니메이션 스타일 + 화려한 보석/리본 악세사리** 도안 생성 공식입니다. 앞으로 공주·동물 도안을 추가할 때 이 스타일을 기본값으로 사용합니다.

### 핵심 포인트
1. **일본 애니메이션 스타일:** 반짝이는 큰 눈(`big expressive sparkling anime eyes`), 부드러운 머리카락/털 실루엣(`smooth flowing hair`, 자잘한 잔선 금지).
2. **화려하지만 채우기 쉬운 악세사리:** 보석 티아라·왕관(`ornate jeweled tiara`), 하트·다이아 보석 목걸이/귀걸이, 큰 리본, 물결 프릴 드레스(`large scalloped ruffles`), 별 마법봉, 떠다니는 다이아/수정 보석.
3. **채우기 경계 보호 유지:** 화려하더라도 모든 보석·리본·프릴 칸을 **중대형 닫힌 면(`clean medium-large colorable shapes, completely closed unbroken lines`)**으로 유지하고, 명암·스크린톤·회색 선(`NO shading, NO grayscale, NO screentones`)을 배제합니다.

### 바로 쓰는 영문 템플릿 (v3.3 기본형)
```text
Japanese shojo / magical-girl anime-style children's coloring book page, [주제: 공주 또는 토끼/고양이/유니콘] with big expressive sparkling anime eyes, wearing an ornate jeweled tiara, heart or diamond gem necklace, big ribbon bows, and a glamorous ruffled outfit, surrounded by floating crystal gems, hearts, and stars.
Thick bold pure black outlines, completely closed unbroken lines, no gaps in outlines, clean medium-large colorable shapes for every gem, ribbon, and ruffle (avoid overly microscopic hair lines) so a 5-year-old can easily tap-fill each accessory.
Clean pure white background, pure black and white vector-style line art, crisp sharp edges, NO shading, NO grayscale, NO screentones, NO gradients, NO sketchy lines, NO faint gray lines, NO text or watermark, high contrast, 4:3 landscape layout.
```