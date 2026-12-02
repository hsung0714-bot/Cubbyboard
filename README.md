# Cubby

> AI 대화 질문을 블록으로 정리하는 보드

AI 채팅(Claude, ChatGPT, Gemini)의 질문들을 블록으로 보여주고, 사용자가 직접 그룹으로 정리하며, 블록을 클릭하면 해당 질문으로 이동하는 크롬 확장입니다. 데이터는 브라우저 안(`chrome.storage.local`)에만 저장합니다.

현재 상태: **3단계** — 떠 있는 보드 창, 질문 자동 수집, 클릭 이동(Claude 가상화 대응), 사라진 질문 감지,
그룹 만들기·이름 바꾸기·삭제, 블록·열 드래그 분류, 대화 순서로 정렬, 전체 질문 불러오기,
블록 이름·색·핀, 그룹 색, 그룹 배치(레인: 그룹을 가로로 늘어놓거나 위아래로 쌓기, 미분류 포함, 드래그 또는 그룹 메뉴), 검색(`/`), 스크롤 스파이,
창 도킹(화면 맨 위로 끌어 올리기)·접기, 창을 닫으면 그룹 구성을 막대로 보여 주는 미니 보드 런처.

## 지원 사이트 (스토어 설명용)

- Claude — claude.ai
- ChatGPT — chatgpt.com
- Gemini — gemini.google.com

## 출시 문서

- [개인정보처리방침](docs/privacy.md)
- [출시 체크리스트](docs/release-checklist.md)
- [베타 설치 안내 (zip)](docs/beta-install.md)
- [스토어 등록 문구](store/listing.md) · [스토어 이미지 계획](docs/store-assets.md)

## 개발

```bash
npm install
npm run dev      # 확장이 설치된 크롬이 열리고, 코드 수정 시 자동 반영
npm test         # core 순수 함수 단위 테스트
npm run compile  # 타입 검사
npm run build    # .output/chrome-mv3 에 빌드
npm run zip      # 배포용 zip
```

## 직접 설치해서 써보기

1. `npm run build`
2. 크롬에서 `chrome://extensions` → 오른쪽 위 **개발자 모드** 켜기
3. **압축해제된 확장 프로그램 로드** → `.output/chrome-mv3` 폴더 선택
4. claude.ai 또는 chatgpt.com 대화를 열면 오른쪽 위에 보드 창이 뜸
   - `Alt+B` 또는 툴바 아이콘으로 열기/닫기 (단축키는 `chrome://extensions/shortcuts`에서 변경)

## 구조

```
entrypoints/
  background.ts         단축키·아이콘 → 현재 탭에 창 토글 메시지
  content/index.tsx     어댑터 선택 → 컨트롤러 시작 → Shadow DOM UI 마운트
src/
  adapters/             사이트별 DOM 지식 (사이트 구조가 바뀌면 여기만 수정)
  core/                 순수 함수 (DOM 없음, 단위 테스트 대상) — 병합, 이동 계획, 배치 조작, 검색
  runtime/              DOM·크롬 API와 core를 잇는 층 (동기화, 이동 루프, 전체 스캔, 스크롤 스파이, 저장)
  ui/                   React (떠 있는 창, 보드, dnd-kit 드래그)
tests/core/             vitest
```

## 사이트 셀렉터 (2026-12-01 확인)

| | 질문 | 블록 ID | 가상화 | 스크롤 컨테이너 | 연속 구간(turn) 요소 |
|---|---|---|---|---|---|
| Claude | `[data-testid="user-message"]` | 조상의 `data-turn-key` | 있음 | 질문의 스크롤 조상 | `[data-turn-key]` |
| ChatGPT | `[data-chatgpt-search-unit-key$=":user"]` (대체: `[data-conversation-role="user"]`) | `data-chatgpt-search-message-ids` | 긴 대화에서 있음 (짧은 대화는 전부 렌더링) | **보이는** `div.thread-scroll-container` (전에 연 대화 화면이 숨겨진 채 여러 개 남아 있음, 없으면 스크롤 조상) | `[data-chatgpt-search-unit-key]` (질문·답변) |
| Gemini | `user-query` (텍스트: `.query-text-line`, `.cdk-visually-hidden` 제외 / 파일만: `user-query-file-preview [data-test-id="filename-label"]`) | 턴 `div.conversation-container`의 `id` (16자리 hex, 순번 id `#user-query-content-N`은 쓰지 않음) | 있음 (위로 가면 예전 턴을 더 불러옴) | `infinite-scroller.chat-history` | `.conversation-container` (질문+답변) |

ChatGPT는 전에 열었던 대화 화면을 숨긴 채(크기 0) DOM에 남겨둔다. 질문·스크롤 컨테이너는 반드시 보이는 스레드 안에서만 찾는다(문서 전체에서 찾으면 다른 대화의 질문이 섞임). 모든 어댑터는 `dom.ts`의 `isShown`/`allShown`/`firstShown`으로 숨겨진 요소를 거른다.

Gemini 대화 ID는 경로의 마지막 hex 세그먼트(`/app/<id>`, `/u/1/app/<id>`, `/gem/<gem>/<id>`). Angular 자동 생성 속성(`_ngcontent-*`, `ng-star-inserted`)은 셀렉터에 쓰지 않는다.
