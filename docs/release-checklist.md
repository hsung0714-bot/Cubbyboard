---
title: Cubby 출시 체크리스트
---

# Cubby 출시 체크리스트

순서: ① zip으로 친구 베타 → ② 스토어 링크 공개(Unlisted) 베타 → ③ 공개 출시.
같은 스토어 항목 하나를 링크 공개로 올렸다가 공개로 바꾼다(별도 BETA 항목 없음).

- 🗂 = 저장소에 준비됨 / 저장소에서 할 일
- 🙋 = 직접 해야 함 (계정·결제·대시보드·촬영·제출)
- ❓ = 공식 문서로 확인하지 못함, 직접 확인 필요

---

## 0. 저장소 준비

이미 끝난 것 (chore/release-prep):

- [x] 🗂 버전 `0.9.0` (`package.json`) — 공개 출시 때 `1.0.0`
- [x] 🗂 이름·설명을 `public/_locales/{ko,en}/messages.json`으로 분리, 설명 132자 이내 (ko 79자, en 127자)
- [x] 🗂 권한 최소화: `storage` + 콘텐츠 스크립트 호스트 3곳(claude.ai, chatgpt.com, gemini.google.com). `chat.openai.com`은 chatgpt.com으로 리디렉션되므로 제거
- [x] 🗂 디버그 로그 정리: 남은 `console.warn` 1개(Gemini 턴 id 누락)는 개발 빌드에서만 출력
- [x] 🗂 원격 코드 없음: 빌드 결과에 외부 스크립트 로드·`eval`·`new Function` 없음, 네트워크 요청 없음
- [x] 🗂 `npm run zip` → `.output/cubby-0.9.0-chrome.zip` (약 104KB) 생성 확인, 헤드리스 크롬에서 로드·로캘 문구 확인
- [x] 🗂 `docs/privacy.md` 개인정보처리방침(한/영)
- [x] 🗂 `store/listing.md` 스토어 문구(한/영, 개인정보 탭, 베타 문단)
- [x] 🗂 `docs/store-assets.md` 스크린샷·홍보 이미지 계획
- [x] 🗂 `docs/beta-install.md` 친구용 설치 안내문
- [x] 🗂 `.github/ISSUE_TEMPLATE` 버그 제보·기능 제안. 보드의 "제보하기"는 보드 안 양식 → Web3Forms → 개발자 이메일
- [ ] 🙋 [Web3Forms](https://web3forms.com)에서 받을 이메일로 접근 키 발급 → 프로젝트 루트 `.env`에 `WXT_REPORT_KEY=<키>`로 넣기(저장소에 올리지 않음) (비어 있으면 제출이 실패로 표시됨), 실제로 한 번 제출해서 메일 도착 확인

아직 남은 것:

- [ ] 🗂 **열린 브랜치 먼저 머지**: `feat/gemini` → 이 PR. `feat/ux-improvements`, `fix/jump-spy`도 출시 전에 머지 (스토어 문구의 "창 크기 조절" 등은 이 기능들까지 포함한 기준)
- [ ] 🗂 **아이콘 확정** → `public/icon/16.png`, `32.png`, `48.png`, `128.png` 추가 (WXT가 manifest에 자동 등록). 후보는 `design/icon-candidates/`
  - 128px은 그림 96×96 + 사방 16px 투명 여백, 16~48px은 여백 없이
  - **128px 아이콘은 zip 안에 있어야 스토어에 제출 가능**
- [ ] 🗂 아이콘 넣은 뒤 `npm run compile && npm test && npm run zip`
- [ ] 🗂 (선택) 보드 메뉴에 "모든 데이터 지우기" 추가 — 지금은 전체 삭제가 확장 제거로만 가능
- [ ] 🗂 (선택) 보드 UI 영어 지원 — 영어 등록정보에는 "UI는 아직 한국어"라고 적어 둠

---

## ① zip으로 친구 베타

- [ ] 🙋 내 크롬에 `.output/chrome-mv3`를 압축해제 로드해서 세 사이트 점검
  - [ ] 대화를 열면 보드가 뜨고 질문 블록이 생김
  - [ ] 새 질문을 보내면 "미분류"에 추가되고, 정리해 둔 배치는 그대로
  - [ ] 블록·그룹 드래그, 이름·색·핀, `/` 검색
  - [ ] 블록 클릭 → 해당 질문으로 이동·강조 (긴 대화의 위쪽 질문 포함)
  - [ ] 긴 대화에서 "전체 불러오기"
  - [ ] 새로고침해도 배치 유지, 다른 대화로 옮겨도 블록이 섞이지 않음
  - [ ] 다크 모드, `Alt+B`, 툴바 아이콘으로 열기/닫기, 창 도킹·접기
- [ ] 🙋 `npm run zip` 결과와 `docs/beta-install.md`의 메시지를 친구들에게 보내기
- [ ] 🙋 피드백을 GitHub 이슈로 모으기 → 고친 버전은 `0.9.1`, `0.9.2` …로 다시 배포

## ② 스토어 링크 공개(Unlisted) 베타

준비

- [ ] 🙋 **GitHub Pages 켜기** (개인정보처리방침 URL용)
  1. 저장소 Settings → Pages
  2. Build and deployment → Source: **Deploy from a branch**
  3. Branch: **main**, 폴더: **/docs** → Save
  4. 몇 분 뒤 `https://hsung0714-bot.github.io/Cubbyboard/privacy.html` 열리는지 확인
  - Pages를 쓰지 않으려면 `https://github.com/hsung0714-bot/Cubbyboard/blob/main/docs/privacy.md`를 URL로 써도 된다
- [ ] 🙋 출시용 Google 계정 정하기 — **개발자 계정의 이메일은 만든 뒤 바꿀 수 없다.** 공식 문서도 스토어 게시 전용 새 이메일을 권장
- [ ] 🙋 스크린샷 촬영: 최소 1장, 권장 5장(1280×800) — `docs/store-assets.md`
- [ ] 🙋 작은 홍보 타일 440×280 만들기 (선택이지만 없으면 노출 순서가 밀림)

등록·결제

- [ ] 🙋 [개발자 대시보드](https://chrome.google.com/webstore/devconsole) 접속 → 개발자 동의·정책 동의 → **일회성 등록비 5달러** 결제 (한국은 등록 가능 국가)
- [ ] 🙋 계정 기본 확장 슬롯은 **2개** (2026-08-20 변경). 대시보드에서 현재 한도 확인. 부족하면 대시보드에서 상향 요청 가능

대시보드 입력

- [ ] 🙋 새 항목 → `cubby-0.9.x-chrome.zip` 업로드
- [ ] 🙋 **스토어 등록정보** 탭: `store/listing.md` 1~4·6번. 자세한 설명 맨 앞에 7번 "베타 기간" 문단 추가. 한국어·영어 각각 입력
- [ ] 🙋 스크린샷·홍보 타일 업로드
- [ ] 🙋 **개인정보** 탭: `store/listing.md` 5번 (한 가지 목적, 권한별 이유, 원격 코드 "아니요", 데이터 사용 체크, 인증 3개, 개인정보처리방침 URL)
- [ ] 🙋 **배포** 탭: 무료, 공개 범위 **링크 공개(Unlisted)**, 모든 지역
- [ ] 🙋 제출(심사 요청). 공개 범위와 상관없이 같은 정책·같은 심사를 거친다
  - 심사 기간은 문서에 정해진 기간이 없다("항목의 성격에 따라 다름"). 2주 넘게 대기면 개발자 지원에 문의
  - "심사 후 바로 게시"를 끄면, 심사 통과 뒤 **30일 안에** 직접 게시해야 한다
- [ ] 🙋 게시되면 스토어 링크를 베타 사용자에게 공유 (zip 베타 사용자는 스토어 버전을 새로 설치 — 보드는 이어지지 않음)

## ③ 공개 출시

- [ ] 🗂 `package.json` 버전 `1.0.0` → `npm run zip` (스토어에 올릴 때마다 버전이 이전보다 커야 함)
- [ ] 🙋 새 zip 업로드
- [ ] 🙋 등록정보에서 "베타 기간" 문단 삭제
- [ ] 🙋 배포 탭에서 공개 범위를 **공개(Public)**로 변경 → 제출
- [ ] 🗂 README에 스토어 링크·설치 방법 추가, GitHub 릴리스 `v1.0.0` 작성

## 출시 뒤 유지보수

- [ ] 🗂 사이트 구조가 바뀌면 `src/adapters/`만 수정 → 패치 버전 올려 업로드
- [ ] 🗂 데이터를 다루는 방식이 바뀌면 `docs/privacy.md`·대시보드 개인정보 탭을 **함께** 수정하고 사용자에게 알림 (2026-08-01부터 시행된 공개 요건)

---

## ❓ 확인 필요

| 항목 | 상황 |
|---|---|
| 데이터 사용 체크박스 정의 | 공식 문서 본문에 목록이 없음(스크린샷에만 있음). 대시보드에서 "웹사이트 콘텐츠"·"개인 커뮤니케이션"·"웹 기록" 정의를 보고 확정 |
| 저장 데이터 암호화 | 사용자 데이터 FAQ 9는 사용자 데이터를 "저장 시 강력한 암호화(RSA·AES 등)"로 보관하라고 적고 있다. Cubby는 `chrome.storage.local`에 평문 저장. 로컬 전용 저장에도 이 요구가 적용되는지 문서로 확인되지 않음 — 심사 피드백이 오면 대응 |
| 링크 공개·비공개 항목의 슬롯 계산 | 확장 슬롯 2개 제한에 링크 공개 항목이 포함되는지 문서에 명시 없음 |
| 공개 범위만 바꿀 때 재심사 | Unlisted → Public 전환 시 다시 심사하는지 문서에 명시 없음 |
| 카테고리 이름 | "생산성 → 워크플로 및 계획" 추천, 대시보드 드롭다운에서 실제 항목 확인 |
| 스크린샷 파일 형식 | 문서에 명시 없음(예시는 JPG) |
| 등록비 금액 | 현재 등록 문서는 "일회성 등록비"라고만 하고 금액은 없음. 5달러는 Chromium 블로그(2020-03) 기준 — 결제 화면에서 확인 |

## 참고한 공식 문서 (2026-12-01 확인)

- [Register your developer account](https://developer.chrome.com/docs/webstore/register) — 일회성 등록비, 이메일 변경 불가, 등록 가능 국가(South Korea 포함)
- [Chrome Web Store updates (2026-08-20)](https://developer.chrome.com/blog/cws-review-updates-2026) — 기본 확장 슬롯 2개, 대시보드에서 상향 요청
- [Publish in the Chrome Web Store](https://developer.chrome.com/docs/webstore/publish) — 새 게시자 최대 2개, 심사 후 30일 내 게시
- [Set up distribution](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution) — 공개/링크 공개/비공개, 모든 공개 범위가 같은 심사, BETA·DEVELOPMENT BUILD 표시 요건
- [Publish your extension (MV3)](https://developer.chrome.com/docs/extensions/develop/migrate/publish-mv3) — 베타 이름 "BETA", 설명 "THIS EXTENSION IS FOR BETA TESTING"
- [Fill out the privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) — 한 가지 목적, 권한 이유, 원격 코드, 데이터 사용, 인증, 개인정보처리방침
- [User Data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) — 로컬 저장만 해도 공개·개인정보처리방침 필요
- [Policy updates (2026-07-01)](https://developer.chrome.com/blog/cws-policy-updates-2026) — 한 가지 목적에 꼭 필요한 데이터만, 변경 시 사용자 고지, 2026-08-01 시행
- [Supplying images](https://developer.chrome.com/docs/webstore/images) — 아이콘·스크린샷·홍보 타일 규격
- [Creating a great listing page](https://developer.chrome.com/docs/webstore/best-listing) — 요약 132자, 키워드 스팸 금지
- [Manifest: description](https://developer.chrome.com/docs/extensions/reference/manifest/description) — 132자 이내
- [Remotely hosted code](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code) — 모든 코드를 패키지에 포함
