---
title: Cubby 개인정보처리방침 / Privacy Policy
---

# Cubby 개인정보처리방침 / Privacy Policy

시행일 / Effective date: 2026-12-16

[한국어](#한국어) · [English](#english)

---

## 한국어

Cubby(이하 "확장 프로그램")는 AI 채팅 화면의 질문을 블록으로 정리하는 크롬 확장 프로그램입니다. 이 방침은 확장 프로그램이 어떤 정보를 다루는지 설명합니다.

### 1. 다루는 정보

확장 프로그램은 대화 화면에서 사용자가 보낸 질문의 텍스트(Gemini에서 파일만 보낸 질문은 파일 이름), 사이트가 붙인 메시지 ID, 질문의 화면 위치, 주소의 대화 ID를 읽습니다. 그중 보드를 쓰는 데 필요한 다음 정보만 사용자의 브라우저 안(`chrome.storage.local`)에 저장합니다.

- 대화별 보드 배치: 사이트 이름, 대화 ID, 메시지 ID, 질문의 순서와 대략적인 위치, 그룹 이름·색·순서, 블록 순서, 핀·색·직접 바꾼 블록 이름, 마지막으로 바뀌거나 전체를 불러온 시각
- 질문 미리보기: 사용자가 보낸 질문의 앞부분(최대 120자)
- 보드 창 설정: 위치, 크기, 열림·접힘·도킹 상태, 테마

확장 프로그램은 계정 정보(이름, 이메일 등), AI의 답변 내용, 다른 웹사이트의 방문 기록을 수집하지 않습니다. 이메일 주소는 사용자가 버그 제보에 직접 적은 경우에만 받습니다(3번).

### 2. 정보가 쓰이는 곳

저장한 정보는 보드를 다시 그리고, 블록을 검색하고, 블록을 눌렀을 때 해당 질문으로 이동하는 데에만 씁니다.

### 3. 외부 전송과 제3자 제공

확장 프로그램에는 자체 서버가 없습니다. 저장한 정보는 사용자의 기기 밖으로 보내지 않으며, 판매하거나 제3자에게 제공하지 않습니다. 분석 도구나 광고도 사용하지 않습니다.

유일한 외부 전송은 버그 제보입니다. 보드의 '버그 제보' 또는 '제보하기'를 누르면 보드 안에 빈 양식이 열리고, 사용자가 '제출하기'를 누를 때만 다음 내용이 폼 전송 서비스 [Web3Forms](https://web3forms.com/privacy)를 거쳐 개발자의 이메일로 전송됩니다.

- 사용자가 직접 입력한 내용: 오류 설명, 발생 경로, 새로고침으로 해결되는지 여부, 답장 받을 이메일(선택)
- 사이트 이름, 확장 프로그램 버전, 브라우저 정보(User-Agent)

질문, 대화 내용, 보드 배치는 제보에 자동으로 넣지 않습니다. 제보 내용은 버그를 고치고 답장하는 데에만 씁니다.

### 4. 동작하는 사이트

확장 프로그램은 claude.ai, chatgpt.com, gemini.google.com에서만 동작합니다.

### 5. 삭제 방법

- 보드 메뉴의 '이 대화 보드 초기화'로 대화 하나의 보드를 지울 수 있습니다. 그 뒤에는 '전체 불러오기'를 눌러야 질문을 다시 모읍니다.
- 확장 프로그램을 삭제하면 브라우저에 저장된 모든 정보가 함께 지워집니다.

### 6. 방침 변경

방침이 바뀌면 이 페이지에 시행일과 함께 올립니다.

### 7. 문의

GitHub 이슈: <https://github.com/hsung0714-bot/Cubbyboard/issues>

---

## English

Cubby ("the extension") is a Chrome extension that organizes the questions in an AI chat into blocks. This policy explains what information the extension handles.

### 1. Information handled

On chat pages, the extension reads the text of the questions you sent (for a Gemini question that is only an attachment, the file name), the message IDs the site assigns, where questions sit on the page, and the conversation ID in the address. Of that, it stores only what the board needs, and only inside your browser (`chrome.storage.local`).

- Board layout for each conversation: site name, conversation ID, message IDs, the order and approximate position of questions, group names, colors and order, block order, pins, colors and renamed block titles, and when the board last changed or was last fully loaded
- Question previews: the first part (up to 120 characters) of questions you sent
- Board window settings: position, size, open, collapsed or docked state, theme

The extension does not collect account details (such as your name or email), the AI's answers, or your browsing history on other websites. It receives an email address only if you type one into a bug report (section 3).

### 2. How it is used

The stored information is used only to draw your board again, to search blocks, and to scroll to a question when you click its block.

### 3. Sharing and transfer

The extension has no server of its own. Stored information never leaves your device, and it is never sold or shared with third parties. The extension uses no analytics and no ads.

The only external transfer is a bug report. "버그 제보" or "제보하기" (Report a bug) opens an empty form inside the board. Only when you click "제출하기" (Submit) is the following sent to the developer's email through the form service [Web3Forms](https://web3forms.com/privacy):

- What you typed: a description of the problem, steps to reproduce it, whether reloading fixes it, and an optional reply-to email
- The site name, the extension version, and your browser information (User-Agent)

Your questions, conversation and board are never added to a report automatically. Reports are used only to fix bugs and to reply to you.

### 4. Where it runs

The extension runs only on claude.ai, chatgpt.com and gemini.google.com.

### 5. Deleting your data

- "이 대화 보드 초기화" (Reset this board) in the board menu deletes the board for one conversation. Questions are collected again only after you click "전체 불러오기" (Load all).
- Uninstalling the extension deletes all information stored in your browser.

### 6. Changes

Any change to this policy will be posted on this page with a new effective date.

### 7. Contact

GitHub issues: <https://github.com/hsung0714-bot/Cubbyboard/issues>
