# Cubby 아이콘

최종안: 검정 테마 보드 창 + 주황 블록.

| 파일 | 쓰는 크기 | 메모 |
|---|---|---|
| `icon.svg` | 128px (스토어·설치 화면) | 그림 96×96 + 사방 16px 투명 여백 |
| `icon-48.svg` | 48px (확장 관리 페이지) | `icon.svg`에서 여백만 뺀 것 |
| `icon-small.svg` | 16·32px (툴바) | 창 머리·열 배경을 빼고 블록만 남긴 단순판 |

PNG 다시 만들기 (`librsvg` 필요):

```bash
rsvg-convert -w 128 -h 128 design/icon/icon.svg       -o public/icon/128.png
rsvg-convert -w 48  -h 48  design/icon/icon-48.svg    -o public/icon/48.png
rsvg-convert -w 32  -h 32  design/icon/icon-small.svg -o public/icon/32.png
rsvg-convert -w 16  -h 16  design/icon/icon-small.svg -o public/icon/16.png
```

`public/icon/<크기>.png`는 WXT가 manifest의 `icons`에 자동으로 등록한다.
