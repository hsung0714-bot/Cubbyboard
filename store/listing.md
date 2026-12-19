# Chrome 웹 스토어 등록 문구

개발자 대시보드에 그대로 붙여 넣을 문구 모음. 톤은 친근한 대화형.
정책 근거는 `docs/release-checklist.md` 맨 아래 "참고한 공식 문서" 참고.

- 확장 이름·짧은 설명은 패키지 안 `public/_locales/{ko,en}/messages.json`에서 오고, 스토어 요약으로 쓰인다(132자 이내).
  문구를 바꾸려면 그 파일을 고치고 새 버전으로 다시 올려야 한다.
- 언어: 기본 언어(default_locale)는 영어, 한국어 번역 포함. 대시보드의 스토어 등록정보에서 언어별로 자세한 설명을 따로 넣는다.
- 보드 화면(UI)은 한국어·영어를 지원한다. 브라우저 언어를 따르고, 보드 메뉴에서 직접 고를 수도 있다.

---

## 1. 이름

| | |
|---|---|
| 이름 | `Cubby` |

이름 뒤에 설명을 붙이는 방식(예: `Cubby – AI 질문 보드`)은 검색에 조금 유리할 수 있지만, 지금은 정한 이름 그대로 둔다.

## 2. 짧은 설명 (요약, 132자 이내)

**한국어** (79자)

> Claude·ChatGPT·Gemini에서 한 질문을 블록으로 모아 보여줘요. 그룹으로 칸칸이 정리하고, 클릭하면 그 질문으로 바로 이동해요.

**English** (127 chars)

> See every question in your Claude, ChatGPT or Gemini chat as a block. Sort them into groups, then click one to jump right back.

## 3. 자세한 설명

### 한국어

```
대화가 길어지면 "아까 그 질문 어디 있었지?" 하고 한참 스크롤하게 되죠.
Cubby는 내가 한 질문을 블록으로 모아서, 대화 옆에 작은 보드로 띄워 줘요.

블록은 내 마음대로 칸칸이 정리할 수 있어요. "설계", "버그", "나중에 볼 것"처럼 그룹을 만들고 끌어다 놓으면 끝. 블록을 클릭하면 그 질문으로 바로 이동해요.

■ 이런 걸 할 수 있어요
• 질문 모으기 — 이미 있던 대화는 처음 한 번 "전체 불러오기"를 누르면 모아요. 그 뒤 새 질문은 "미분류" 칸에 자동으로 들어가고, 내가 정리해 둔 배치는 건드리지 않아요
• 그룹으로 정리 — 그룹을 만들고 이름·색을 붙인 뒤, 블록과 그룹을 끌어서 순서를 바꿔요
• 클릭하면 이동 — 블록을 누르면 그 질문으로 스크롤하고 잠깐 강조해 줘요
• 블록 꾸미기 — 블록 이름 바꾸기, 색 태그, 핀 고정
• 검색 — / 키를 누르고 찾고 싶은 말을 입력하면 블록을 바로 찾아요
• 지금 위치 표시 — 대화를 스크롤하면 지금 보고 있는 질문의 블록이 표시돼요
• 떠 있는 창 — 위치와 크기를 자유롭게 바꾸고, 화면 맨 위로 끌어 올려 붙이거나 접을 수 있어요
• 긴 대화도 OK — "전체 불러오기"로 위쪽에 숨어 있던 질문까지 한 번에 모아요
• 다크 모드 — 사이트의 밝은/어두운 테마를 자동으로 따라가요
• 한국어·영어 — 브라우저 언어를 따르고, 보드 메뉴에서 바꿀 수도 있어요
• 단축키 — Alt+B로 보드를 열고 닫아요

■ 지원 사이트
• Claude (claude.ai)
• ChatGPT (chatgpt.com)
• Gemini (gemini.google.com)

■ 내 데이터는 내 브라우저에만
질문 미리보기와 보드 배치는 브라우저 안(chrome.storage.local)에만 저장되고, 어디로도 전송되지 않아요. 서버도, 분석 도구도, 광고도 없어요. (직접 작성해 제출한 버그 제보만 개발자에게 전송돼요.)
개인정보처리방침: https://github.com/hsung0714-bot/Cubbyboard/blob/main/docs/privacy.md

■ 오픈소스
코드는 GitHub에 공개되어 있어요. 버그 제보와 아이디어는 언제든 환영해요!
https://github.com/hsung0714-bot/Cubbyboard
```

### English

```
Long AI chats turn into a scroll hunt: "where was that question I asked earlier?"
Cubby collects your questions as blocks and shows them on a small board right next to the chat.

Sort the blocks however you like. Make groups such as "Design", "Bugs" or "Read later", drag blocks in, and you're done. Click a block to jump straight to that question.

■ What you can do
• Collect your questions — in an existing chat, click "Load all" once. After that, new questions land in "Unsorted" automatically, and your arrangement is never reshuffled
• Groups — create groups, name and color them, and drag blocks and groups into any order
• Click to jump — clicking a block scrolls to that question and briefly highlights it
• Make blocks your own — rename, color-tag and pin blocks
• Search — press / and type to find a block
• Where am I — as you scroll the chat, the block for the question on screen is marked
• Floating window — move and resize it freely, drag it to the top of the screen to dock it, or collapse it
• Long chats too — "load all" gathers questions that the site hasn't rendered yet
• Dark mode — follows the site's light or dark theme
• English and Korean — follows your browser language, or pick one in the board menu
• Shortcut — Alt+B opens and closes the board

■ Works on
• Claude (claude.ai)
• ChatGPT (chatgpt.com)
• Gemini (gemini.google.com)

■ Your data stays in your browser
Question previews and board layouts are stored only in your browser (chrome.storage.local) and never sent anywhere. No server, no analytics, no ads. (Only a bug report you write and submit yourself is sent to the developer.)
Privacy policy: https://github.com/hsung0714-bot/Cubbyboard/blob/main/docs/privacy.md

■ Open source
The code is on GitHub. Bug reports and ideas are always welcome!
https://github.com/hsung0714-bot/Cubbyboard
```

## 4. 카테고리

- 추천: **생산성(Productivity) → 워크플로 및 계획(Workflow & Planning)** — 확인 필요(대시보드 드롭다운에서 실제 항목명 확인)
- 대안: 생산성 → 도구(Tools)

## 5. 개인정보 탭 (Privacy practices)

### 5-1. 한 가지 목적 (Single purpose)

**한국어**

> Cubby는 Claude, ChatGPT, Gemini 대화 화면에서 사용자가 보낸 질문을 블록으로 보여 주고, 사용자가 그 블록을 그룹으로 정리하며, 블록을 클릭하면 해당 질문으로 이동하게 해 주는 대화 탐색 도구입니다.

**English**

> Cubby is a navigation aid for AI chat pages on Claude, ChatGPT and Gemini: it shows the questions the user has sent as blocks, lets the user organize those blocks into groups, and scrolls to a question when its block is clicked.

### 5-2. 권한별 사용 이유 (Permission justification)

**`storage`**

> 한국어: 대화별 보드 배치(질문 미리보기, 메시지 ID, 사용자가 만든 그룹·블록 이름·색·핀)와 보드 창의 위치·크기·테마·언어 설정을 chrome.storage.local에 저장해, 페이지를 새로 열어도 사용자가 정리한 배치를 유지하기 위해 사용합니다. 저장한 데이터는 외부로 전송하지 않습니다.
>
> English: Saves each conversation's board (question previews, message IDs, and the groups, block titles, colors and pins the user sets) and the board window's position, size, theme and language settings in chrome.storage.local, so the user's arrangement is kept when the page is reopened. The data is never sent off the device.

**호스트 권한: `https://claude.ai/*`, `https://chatgpt.com/*`, `https://gemini.google.com/*`** (content script)

> 한국어: 이 세 AI 채팅 사이트의 대화 화면에서만 콘텐츠 스크립트를 실행해, 사용자가 보낸 질문의 텍스트와 사이트가 붙인 메시지 ID를 읽어 블록을 만들고, 블록을 클릭하면 해당 질문 위치로 스크롤하기 위해 필요합니다. 다른 사이트에는 접근하지 않으며 AI 답변 내용은 읽지 않습니다.
>
> English: The content script runs only on the chat pages of these three AI chat sites. It reads the text of the questions the user sent and the message IDs the site assigns, to build the blocks and to scroll to a question when its block is clicked. Cubby accesses no other sites and does not read AI answers.

### 5-3. 원격 코드 (Remote code)

> **"아니요, 원격 코드를 사용하지 않습니다 (No, I am not using remote code)"** 선택.
> 근거: 모든 코드가 패키지 안에 번들되어 있고, 외부 스크립트 로드·`eval`·`new Function`이 없다(빌드 결과 점검 완료).

### 5-4. 데이터 사용 신고 (Data usage)

대시보드의 체크박스 항목과 정의는 공식 문서 본문에 나와 있지 않아(스크린샷에만 있음) **대시보드에서 정의를 보고 최종 확인 필요**. 아래는 실제 코드 동작 기준 추천.

| 항목 (대시보드 표기 추정) | 체크 | 이유 |
|---|---|---|
| 웹사이트 콘텐츠 (Website content) | ✅ 체크 | 사이트 화면에서 질문 텍스트를 읽어 미리보기(최대 120자)를 저장 |
| 개인 커뮤니케이션 (Personal communications) | ✅ 체크 권장 | 질문은 사용자가 AI에게 보낸 채팅 메시지라서, 정의에 "채팅 메시지"가 포함돼 있으면 해당. 덜 신고하는 것보다 더 신고하는 쪽이 안전 |
| 웹 기록 (Web history) | 검토 | 방문한 대화의 ID와 마지막 수정 시각을 저장. 일반적인 방문 기록(URL 목록·페이지 제목)은 저장하지 않으므로 정의를 보고 판단 |
| 사용자 활동 (User activity) | ❌ | 클릭·키 입력·스크롤을 기록하지 않음(질문의 위치만 저장) |
| 개인 식별 정보 중 이메일 주소 | 검토 | 버그 제보 양식에서 사용자가 **선택으로** 답장 받을 이메일을 적으면 제보와 함께 Web3Forms를 거쳐 개발자에게 전송. 정의를 보고 판단(체크하는 쪽이 안전) |
| 건강, 금융·결제, 인증 정보, 위치 | ❌ | 읽지 않음 |

인증(Certifications) — 세 가지 모두 체크:

- [x] 승인된 사용 사례 외에 제3자에게 사용자 데이터를 판매하거나 전송하지 않음
- [x] 항목의 핵심 기능과 관계없는 목적으로 사용자 데이터를 사용하거나 전송하지 않음
- [x] 신용도 판단이나 대출 목적으로 사용자 데이터를 사용하거나 전송하지 않음

(체크박스 문구는 대시보드 표기를 따른다. 위는 내용 요약.)

### 5-5. 개인정보처리방침 URL

> `https://github.com/hsung0714-bot/Cubbyboard/blob/main/docs/privacy.md`

## 6. 기타 등록정보

| 항목 | 값 |
|---|---|
| 홈페이지 URL | `https://github.com/hsung0714-bot/Cubbyboard` |
| 지원 URL | `https://github.com/hsung0714-bot/Cubbyboard/issues` |
| 결제 | 무료 |
| 공개 범위 | 베타: 링크 공개(Unlisted) → 공식 출시: 공개(Public). 항목 하나를 그대로 전환 |
| 지역 | 모든 지역 |

---

## 7. 베타 기간용 문구 (링크 공개)

항목 하나를 링크 공개로 올렸다가 공개로 전환하는 방식이라, 공식 문서의 "BETA" 이름·"THIS EXTENSION IS FOR BETA TESTING" 표시는 필요 없다(정식판과 베타판을 **나란히** 올릴 때의 요건). 대신 베타 기간에는 자세한 설명 맨 앞에 아래 문단을 붙이고, 공개 전환 때 지운다.

**한국어 (자세한 설명 맨 앞)**

```
🧪 지금은 베타 기간이에요
링크를 받은 분들과 먼저 써 보면서 다듬고 있어요. 이상한 점이나 바라는 기능이 있으면 GitHub 이슈로 알려 주세요. 하나하나 다 읽어요!
→ https://github.com/hsung0714-bot/Cubbyboard/issues

```

**English (top of the detailed description)**

```
🧪 Cubby is in beta
I'm polishing it with early users who got the link. If something looks off or you have an idea, please open a GitHub issue. I read every one!
→ https://github.com/hsung0714-bot/Cubbyboard/issues

```

### (참고) 나중에 정식판과 별도로 베타판을 나란히 운영한다면

공식 문서 요건대로 패키지의 이름·설명을 바꿔야 한다. 표시하지 않으면 반복 콘텐츠로 거절되거나 두 항목이 모두 내려갈 수 있다. 계정의 기본 확장 슬롯이 2개라 슬롯 하나를 더 쓴다는 점도 고려.

- 이름: `Cubby BETA`
- 짧은 설명(ko): `THIS EXTENSION IS FOR BETA TESTING. Cubby 베타 — AI 채팅 질문을 블록으로 정리하고 클릭하면 이동해요.`
- 짧은 설명(en): `THIS EXTENSION IS FOR BETA TESTING. Cubby beta: organize your AI chat questions as blocks and click to jump back.`
