---
title: Cubby 개인정보처리방침 / Privacy Policy
---

# Cubby 개인정보처리방침

최종 수정일: 2026년 12월 1일

Cubby는 AI 채팅(Claude, ChatGPT, Gemini)에서 내가 한 질문을 블록으로 보여 주고, 그룹으로 정리하고, 클릭하면 그 질문으로 이동하게 해 주는 크롬 확장 프로그램입니다. Cubby는 오픈소스이며 소스 코드는 [GitHub](https://github.com/hsung0714-bot/Cubbyboard)에서 누구나 확인할 수 있습니다.

**요약: Cubby가 읽은 정보는 내 브라우저 안에만 저장되고, 어디로도 전송되지 않습니다. 서버, 분석 도구, 광고가 없습니다. 유일한 예외는 내가 직접 작성해 제출하는 버그 제보입니다(3번).**

## 1. Cubby가 읽는 정보

Cubby는 아래 세 사이트의 대화 화면에서만 동작합니다.

- claude.ai
- chatgpt.com
- gemini.google.com

이 사이트들에서 Cubby가 화면(페이지 내용)에서 읽는 것은 다음뿐입니다.

| 읽는 정보 | 용도 |
|---|---|
| 내가 보낸 질문의 텍스트 (Gemini에서 파일만 보낸 질문은 첨부 파일 이름) | 블록에 질문 미리보기를 보여 주고, 블록을 검색하기 위해 |
| 사이트가 각 메시지(질문·답변 묶음)에 붙여 둔 ID | 블록과 실제 질문을 연결해 클릭하면 그 위치로 이동하기 위해 |
| 주소창에 있는 대화 ID | 대화마다 보드 배치를 따로 저장하기 위해 |
| 질문이 화면에서 놓인 위치 | 클릭 이동과 "지금 보고 있는 질문" 표시를 위해 |

Cubby는 **AI의 답변 내용, 로그인 정보, 이름·이메일 같은 계정 정보, 다른 웹사이트의 내용, 방문 기록을 읽지 않습니다.**

## 2. 저장하는 정보와 저장 위치

Cubby는 다음 정보를 **내 브라우저의 확장 프로그램 전용 저장소(`chrome.storage.local`)에만** 저장합니다.

- 대화별 보드: 질문 미리보기(질문 앞부분 최대 120자), 메시지 ID, 대략적인 위치, 내가 만든 그룹 이름·색, 내가 바꾼 블록 이름·색·핀 고정 여부, 마지막으로 바뀐 시각
- 보드 창 설정: 창 위치·크기(화면 대비 비율), 열림·접힘·도킹 상태, 테마(자동·라이트·다크)

이 정보는 Chrome 동기화(`chrome.storage.sync`)를 쓰지 않으므로 다른 기기로 넘어가지 않습니다.

## 3. 외부 전송 없음

- Cubby는 어떤 서버에도 데이터를 보내지 않습니다. Cubby에는 서버가 없습니다. 아래 버그 제보만 예외입니다.
- 분석 도구, 광고, 추적 코드가 없습니다.
- 정보를 판매하거나 제3자와 공유하지 않습니다.
- **버그 제보:** 질문을 찾지 못할 때 보이는 "제보하기"를 누르면 보드 안에 제보 양식이 열립니다. **내가 "제출하기"를 누를 때만** 다음 내용이 폼 전송 서비스 [Web3Forms](https://web3forms.com/privacy)를 거쳐 개발자의 이메일로 전송됩니다.
  - 내가 입력한 내용(무슨 일이 있었는지, 재현 방법, "새로고침하면 괜찮아져요" 체크 여부, 선택으로 적은 답장 받을 이메일)
  - 사이트 이름, Cubby 버전, 브라우저 정보(User-Agent)
  - Cubby는 내 질문, 대화 내용, 보드 배치를 제보에 자동으로 넣지 않습니다. 제보 내용은 버그를 고치고 답장하는 데만 씁니다.

## 4. 권한

| 권한 | 이유 |
|---|---|
| `storage` | 위 2번의 보드 배치와 창 설정을 브라우저 안에 저장하기 위해 |
| claude.ai, chatgpt.com, gemini.google.com 접근 | 이 세 사이트의 대화 화면에서 질문을 찾아 보드를 띄우기 위해 |

## 5. 삭제 방법

- **이 대화만 정리하기:** 보드의 메뉴에서 "이 대화 보드 초기화"를 누르면 그 대화의 그룹·블록 이름·색·핀이 모두 지워집니다. 그다음 화면에 보이는 질문을 다시 수집해 새 보드를 만듭니다.
- **모든 데이터 지우기:** `chrome://extensions`에서 Cubby를 삭제하면 Cubby가 저장한 모든 정보가 브라우저에서 함께 삭제됩니다.

## 6. 변경 안내

데이터를 다루는 방식이 바뀌면 이 문서를 먼저 수정하고, 바뀐 내용과 날짜를 [GitHub 저장소](https://github.com/hsung0714-bot/Cubbyboard)의 릴리스 노트에도 적습니다.

## 7. 문의

궁금한 점은 [GitHub 이슈](https://github.com/hsung0714-bot/Cubbyboard/issues)로 남겨 주세요.

---

# Cubby Privacy Policy

Last updated: December 1, 2026

Cubby is a Chrome extension that shows the questions you asked in AI chats (Claude, ChatGPT, Gemini) as blocks, lets you sort them into groups, and takes you back to a question when you click its block. Cubby is open source; anyone can read the code on [GitHub](https://github.com/hsung0714-bot/Cubbyboard).

**In short: what Cubby reads stays in your browser and is never sent anywhere. There is no server, no analytics and no advertising. The only exception is a bug report you write and submit yourself (section 3).**

## 1. What Cubby reads

Cubby runs only on the chat pages of these three sites:

- claude.ai
- chatgpt.com
- gemini.google.com

On those pages, Cubby reads only the following from the page content:

| What | Why |
|---|---|
| The text of the questions you sent (for a Gemini question that is only an attachment, the file name) | To show a preview on each block and to search blocks |
| The ID the site gives each message (question and answer turn) | To link each block to its question so a click can scroll there |
| The conversation ID in the address bar | To keep a separate board for each conversation |
| Where each question sits on the page | To scroll to it and to highlight the question you are currently viewing |

Cubby **does not read AI answers, sign-in data, account details such as your name or email, content of any other website, or your browsing history.**

## 2. What Cubby stores, and where

Cubby stores the following **only in your browser's extension storage (`chrome.storage.local`)**:

- A board for each conversation: question previews (up to the first 120 characters of each question), message IDs, approximate positions, the groups you create with their names and colors, the block titles, colors and pins you set, and the time the board last changed
- Board window settings: position and size (as a fraction of the screen), whether it is open, collapsed or docked, and the theme (auto, light or dark)

Cubby does not use Chrome sync (`chrome.storage.sync`), so this data does not move to your other devices.

## 3. No data leaves your browser

- Cubby does not send data to any server. Cubby has no server. Bug reports, below, are the only exception.
- Cubby has no analytics, advertising or tracking code.
- Cubby does not sell or share any data with third parties.
- **Bug reports:** The "제보하기" (Report) button, shown when Cubby cannot find questions on a page, opens a report form inside the board. **Only when you click "제출하기" (Submit)** is the following sent to the developer's email through the form service [Web3Forms](https://web3forms.com/privacy):
  - What you typed (what happened, steps to reproduce, whether reloading fixes it, and an optional reply-to email)
  - The site name, the Cubby version, and your browser's User-Agent
  - Cubby does not add your questions, conversation or board to the report. Reports are used only to fix bugs and to reply to you.

## 4. Permissions

| Permission | Why |
|---|---|
| `storage` | To save the boards and window settings described in section 2 in your browser |
| Access to claude.ai, chatgpt.com, gemini.google.com | To find questions on those chat pages and show the board there |

## 5. Deleting your data

- **One conversation:** "이 대화 보드 초기화" (reset this board) in the board menu removes that conversation's groups, block titles, colors and pins, then rebuilds the board from the questions currently on the page.
- **Everything:** Removing Cubby at `chrome://extensions` deletes everything Cubby stored from your browser.

## 6. Changes

If the way Cubby handles data changes, this page will be updated first, and the change and its date will be noted in the release notes on the [GitHub repository](https://github.com/hsung0714-bot/Cubbyboard).

## 7. Contact

Please open a [GitHub issue](https://github.com/hsung0714-bot/Cubbyboard/issues).
