# Cubby — 작업 안내

AI 채팅(Claude, ChatGPT, Gemini)의 질문을 블록으로 보여주고, 사용자가 그룹으로 정리하며, 블록을 클릭하면 해당 질문으로 이동하는 크롬 확장.
WXT + React 19 + TypeScript + zustand + dnd-kit. 데이터는 `chrome.storage.local`에만 저장(서버 없음).

## 꼭 지켜야 할 설계 원칙

1. 모든 블록은 사용자가 마음대로 분류하고 순서를 바꿀 수 있다(미분류 포함). 확장이 자동 정렬로 사용자 배치를 덮어쓰면 안 된다. 정렬은 사용자가 "대화 순서로 정렬"을 눌렀을 때만 한다. 핀·검색·스크롤 스파이처럼 블록을 강조하거나 따로 보여주는 기능도 그룹 안 순서는 바꾸지 않는다.
2. 미분류 그룹(id: `'unsorted'`)은 삭제·이름 변경할 수 없다. 배치(레인)는 다른 그룹처럼 자유롭게 옮길 수 있으므로, 미분류는 항상 인덱스(`groups[0]`)가 아니라 `UNSORTED_ID`로 찾는다.
3. 새로 발견된 질문은 미분류로 들어간다. 이 삽입 로직은 `src/core/merge.ts`에 있으며 함부로 바꾸지 않는다.
   단, 저장된 보드가 없는 대화는 자동으로 모으지 않는다(`needs-scan`). 사용자가 '전체 불러오기'를 눌러야 모으고, 새 대화에서 첫 질문을 보낸 경우만 바로 모은다(`controller.ts`의 `autoMerge`).
4. `src/core/`는 순수하게 유지한다. DOM, 크롬 API, React를 import하지 않는다.
5. 보드 UI는 Shadow DOM 안에서 렌더링되고 WXT가 `all: initial`로 초기화한다. CSS는 rem 대신 px만 쓴다. 포털·오버레이는 `document.body`가 아니라 Shadow root 안에 렌더링한다.

## 폴더 역할

- `src/adapters/`: 사이트별 DOM 지식(셀렉터, 스크롤 컨테이너, 대화 ID). 사이트 구조가 바뀌면 여기만 고친다.
- `src/core/`: 순수 함수(병합, 이동 계획, 배치 조작 `layout-ops.ts`, 읽기 전용 질의 `query.ts`). vitest로 테스트(`tests/core/`).
- `src/runtime/`: DOM·크롬 API와 core를 잇는 층(`controller`, `jumper`, `scanner`, `spy`, `storage`, `state`).
- `src/ui/`: React(떠 있는 창, 보드, 드래그). UI는 배치를 `controller.updateLayout(fn)`으로만 바꾼다.
  창 상태(`WindowState`)는 전역 저장: `mode`는 floating/docked, 접기는 별도 `collapsed`(도킹 중에도 접을 수 있음).
  창 위치·크기는 px가 아니라 화면 대비 비율(`rect: {x,y,w,h}`, `dockH`, `version: 2`)로 저장하고 그릴 때 px로 바꾼다(`core/window.ts`, 최소 280×200·화면 안 보정). 예전 px 값은 로드할 때 한 번 변환.
  테마(`Settings.theme`: auto/light/dark)는 `settings` 키에 전역 저장, `.bn-root`의 `data-theme`으로 적용. 색은 `style.css`의 CSS 변수만 쓴다.
  창을 닫으면 런처(미니 보드: 마크 + 그룹별 막대 + 총 개수)가 남는다. 브랜드 마크는 `ui/brand/CubbyMark.tsx`(원본 `design/mark.svg`).
  브랜드 주황은 마크·개수 배지에만 쓰고, 버튼·강조 등 조작 색은 `--bn-accent`(파랑)를 쓴다.
  그룹 배치의 원본은 `layout.lanes`(레인 왼→오, 레인 안 그룹 위→아래)이고 `groups` 순서는 항상 그 펼친 순서(`core/lanes.ts`의 `normalizeLanes`). 그룹 제목 드래그(위아래 쌓기·새 레인, 자리 계산은 `ui/board/lane-drop.ts`) 또는 그룹 ⋯ 메뉴로 옮긴다. 그룹 색(`Group.color`)은 열 띠·배경, 접힘 칩, 런처 막대에 쓰인다.
  언어(`Settings.language`: auto/ko/en)도 `settings` 키에 전역 저장. 화면 문구는 코드에 직접 쓰지 않고 `core/i18n.ts`의 ko·en 양쪽에 넣어 React에서는 `useMessages()`, runtime에서는 `currentMessages()`로 읽는다.
  미분류 이름은 저장값(`'미분류'`)을 바꾸지 않고 `groupLabel()`로 보여줄 때만 번역한다.
- `entrypoints/`: WXT 진입점. `content/style.css`가 보드 스타일.

## 개발 명령어

```bash
npm run dev      # 확장이 설치된 크롬이 열리고, 코드 수정 시 자동 반영
npm test         # core 단위 테스트
npm run compile  # 타입 검사
npm run build    # .output/chrome-mv3 에 빌드
```

설치 오류가 나면 `npm install --legacy-peer-deps`.

## 사이트 셀렉터

사이트별 질문 셀렉터·블록 ID·가상화 여부는 `README.md`의 "사이트 셀렉터" 표를 참고한다.

- Claude·ChatGPT·Gemini 모두 가상화된다고 보고 같은 코드 경로로 처리한다(ChatGPT도 긴 대화에서 가상화됨, 스크롤 컨테이너 `.thread-scroll-container` / Gemini는 `[data-chat-scrollport]`(예전 `infinite-scroller.chat-history`)). `virtualized` 플래그로 로직을 가르지 않는다.
- 새 사이트를 추가할 때: `adapters/<site>.ts` + `index.ts` 등록 + `entrypoints/content/index.tsx`의 matches. 문자열만 다루는 파싱(대화 ID, 질문 텍스트)은 `<site>-parse.ts` 순수 함수로 빼서 `tests/adapters/`에서 테스트한다. 권한은 추가하지 않는다.
- 질문·턴·스크롤 컨테이너는 **화면에 보이는 것만** 찾는다(`dom.ts`의 `allShown`/`firstShown`). ChatGPT는 전에 연 대화 화면을 숨긴 채 DOM에 남겨두므로 `document.querySelector`로 첫 요소를 집으면 숨겨진 다른 대화를 잡는다.
- 위쪽 턴이 나중에 끼워지면 저장 위치(approxPos)가 낡는다. 전체 불러오기는 맨 위 로딩이 끝나면 `forgetPositions`로 위치를 '아래 어딘가'로 돌린 뒤 위→아래로 다시 채운다.
- 연속 구간(run)은 어댑터가 질문·답변 단위 요소 사이의 DOM 빈틈으로 판단한다(`adapters/dom.ts`의 `turnRuns`).
- 대화 전환 중에는 다른 대화의 질문이 섞이지 않게 `core/switch.ts`의 `decideSync`로 병합 여부를 정한다.

## 작업 규칙

- 기능 브랜치에서 작업하고 PR로 올린다. main에 직접 push하지 않는다.
- 설계 원칙과 충돌하는 결정이 필요하면 임의로 정하지 말고 먼저 물어본다.
- 읽거나 저장하는 데이터, 권한, 접근 사이트가 바뀌면 `docs/privacy.md`와 `store/listing.md`(개인정보 탭 문구)를 같은 PR에서 함께 고친다.
- 확장 이름·설명은 `public/_locales/{ko,en}/messages.json`에 있다. 설명은 132자 이내.
