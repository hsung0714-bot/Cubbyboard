import { UNSORTED_ID, type Group } from './model';
import type { Language } from './settings';

// 보드 화면 문구. 언어를 사용자가 고를 수 있어야 해서 브라우저 언어만 따르는 chrome.i18n 대신 직접 둔다.
// 언어를 추가할 때: 여기에 문구를 더하고 settings.ts의 LANGUAGES와 App.tsx의 LANGUAGE_NAME에 넣는다.

const ko = {
  lang: 'ko',

  // 공통
  cancel: '취소',
  close: '닫기',
  refresh: '새로고침',
  loadAll: '전체 불러오기',
  reportBug: '버그 제보',
  rename: '이름 바꾸기',
  unsorted: '미분류',
  newGroup: '새 그룹',
  emptyQuestion: '(빈 질문)',
  pinned: '고정됨',

  // 창·런처
  boardLabel: 'Cubby 보드',
  openTitle: 'Cubby 열기 (Alt+B)',
  openLabel: (n: number) => `Cubby 열기, 질문 ${n}개`,
  undockHint: '아래로 끌어내리면 떠 있는 창으로',
  dockHint: '화면 맨 위로 끌어 올리면 위쪽에 붙어요',
  expand: '펼치기',
  collapse: '접기',
  closeLabel: '닫기 (Alt+B로 다시 열기)',
  closeTitle: '닫기 (Alt+B)',

  // 헤더
  search: '검색 (/)',
  searchBlocks: '블록 검색',
  searchCount: (n: number) => `${n}개`,
  closeSearch: '검색 닫기',
  closeSearchTitle: '검색 닫기 (Esc)',
  loadAllTitle: '대화를 끝까지 훑어 모든 질문을 불러와요',
  loading: '불러오는 중',

  // 보드 메뉴
  boardMenu: '보드 메뉴',
  theme: '테마',
  themes: { auto: '자동', light: '라이트', dark: '다크' },
  language: '언어',
  languageAuto: '자동',
  resetBoard: '이 대화 보드 초기화',
  resetConfirm:
    '이 대화의 보드를 초기화할까요?\n그룹·이름·색·핀이 모두 지워져요. 질문은 전체 불러오기로 다시 모을 수 있어요.',

  // 빈 화면
  newChat: '새 대화',
  newChatText: '질문을 보내면 블록이 생겨요. 블록이 나타나지 않으면 새로고침해 주세요.',
  waitingLong: '블록을 기다리는 중…',
  waiting: '질문을 찾는 중…',
  waitingText: '대화가 로딩되면 블록이 나타나요.',
  needsScan: '아직 불러온 질문이 없어요',
  needsScanText: '전체 불러오기를 누르면 이 대화의 질문을 모두 블록으로 모아요.',
  notFound: '질문을 찾지 못했어요',
  notFoundText: '새로고침해도 그대로면 사이트 구조가 바뀐 것 같아요. 알려주시면 빠르게 고칠게요.',
  report: '제보하기',

  // 그룹
  groupName: '그룹 이름',
  groupMenu: (name: string) => `${name} 메뉴`,
  groupEmpty: '비어 있어요',
  sortByConversation: '대화 순서로 정렬',
  deleteGroup: '그룹 삭제',
  moves: {
    up: '↑ 위로',
    down: '↓ 아래로',
    left: '← 왼쪽 레인으로',
    right: '오른쪽 레인으로 →',
    split: '새 레인으로 분리',
  },

  // 블록
  blockName: '블록 이름',
  blockMenu: '블록 메뉴',
  missing: '사라짐',
  missingTitle: '대화에서 사라진 질문이에요',
  originalTitle: (preview: string) => `원래 질문: ${preview}`,
  renamedMark: '제목을 바꾼 블록',
  editTitle: '제목 수정',
  editTitleHint: '제목 수정 (더블클릭)',
  pin: '핀 고정',
  unpin: '핀 해제',
  showOriginal: '원래 질문 보기',

  // 색
  color: '색',
  noColor: '색 없음',
  none: '없음',
  colors: { red: '빨강', orange: '주황', yellow: '노랑', green: '초록', blue: '파랑', purple: '보라' },

  // 버그 제보
  reportSent: '제보를 보냈어요',
  reportThanks: '제보해주셔서 감사합니다. 빠르게 살펴보겠습니다.',
  reportPrivacy: '대화 내용은 개인 정보가 없는 부분만 적어 주세요.',
  reportWhat: '어떤 오류가 발생했나요? *',
  reportWhatHint: '기대한 동작과 실제 동작을 적어 주세요',
  reportSteps: '해당 오류가 발생하는 경로',
  reportStepsHint: '1. txt파일을 업로드했는데 인식하지 못함\n2. 맨 위 블록을 클릭했는데 이동하지 않음 \n 등등',
  reportReloadFixes: '새로고침하면 괜찮아집니다.',
  reportEmail: '답장 받을 이메일 (선택)',
  reportContext: (site: string, version: string) =>
    `함께 보내는 정보: 사이트(${site}), Cubby 버전(${version}), 브라우저 정보`,
  reportFailed: '보내지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.',
  reportNoKey: '아직 전송 설정(Web3Forms 키)이 안 돼 있어서 보낼 수 없어요.',
  sending: '보내는 중…',
  submit: '제출하기',

  // 알림
  toastUpdated: 'Cubby가 업데이트됐어요. 페이지를 새로고침해야 저장돼요',
  toastGone: '이 질문은 대화에서 사라진 것 같아요 (수정·재생성 등)',
  toastJumpTimeout: '질문을 찾지 못했어요. 대화를 조금 스크롤한 뒤 다시 눌러보세요',
  toastScanFailed: '전체 불러오기를 끝내지 못했어요',
  toastScanDone: (n: number) => `질문 ${n}개를 모두 불러왔어요`,
  toastReset: '보드를 초기화했어요. 전체 불러오기로 다시 모을 수 있어요',
};

export type Messages = typeof ko;

const questions = (n: number) => `${n} question${n === 1 ? '' : 's'}`;

const en: Messages = {
  lang: 'en',

  cancel: 'Cancel',
  close: 'Close',
  refresh: 'Refresh',
  loadAll: 'Load all',
  reportBug: 'Report a bug',
  rename: 'Rename',
  unsorted: 'Unsorted',
  newGroup: 'New group',
  emptyQuestion: '(Empty question)',
  pinned: 'Pinned',

  boardLabel: 'Cubby board',
  openTitle: 'Open Cubby (Alt+B)',
  openLabel: (n) => `Open Cubby, ${questions(n)}`,
  undockHint: 'Drag down to turn into a floating window',
  dockHint: 'Drag to the top of the screen to dock',
  expand: 'Expand',
  collapse: 'Collapse',
  closeLabel: 'Close (Alt+B to reopen)',
  closeTitle: 'Close (Alt+B)',

  search: 'Search (/)',
  searchBlocks: 'Search blocks',
  searchCount: (n) => `${n} found`,
  closeSearch: 'Close search',
  closeSearchTitle: 'Close search (Esc)',
  loadAllTitle: 'Scan the whole chat and load every question',
  loading: 'Loading',

  boardMenu: 'Board menu',
  theme: 'Theme',
  themes: { auto: 'Auto', light: 'Light', dark: 'Dark' },
  language: 'Language',
  languageAuto: 'Auto',
  resetBoard: "Reset this chat's board",
  resetConfirm:
    "Reset this chat's board?\nAll groups, names, colors and pins will be deleted. You can collect the questions again with Load all.",

  newChat: 'New chat',
  newChatText: "Send a question and it will show up as a block. If it doesn't, refresh the page.",
  waitingLong: 'Waiting for blocks…',
  waiting: 'Looking for questions…',
  waitingText: 'Blocks will appear once the chat loads.',
  needsScan: 'No questions loaded yet',
  needsScanText: 'Click Load all to collect every question in this chat as blocks.',
  notFound: "Couldn't find any questions",
  notFoundText: "If refreshing doesn't help, the site's layout may have changed. Let me know and I'll fix it quickly.",
  report: 'Report it',

  groupName: 'Group name',
  groupMenu: (name) => `${name} menu`,
  groupEmpty: 'Empty',
  sortByConversation: 'Sort by chat order',
  deleteGroup: 'Delete group',
  moves: {
    up: '↑ Move up',
    down: '↓ Move down',
    left: '← Move to left lane',
    right: 'Move to right lane →',
    split: 'Split into new lane',
  },

  blockName: 'Block name',
  blockMenu: 'Block menu',
  missing: 'Missing',
  missingTitle: 'This question is no longer in the chat',
  originalTitle: (preview) => `Original question: ${preview}`,
  renamedMark: 'Renamed block',
  editTitle: 'Edit title',
  editTitleHint: 'Edit title (double-click)',
  pin: 'Pin',
  unpin: 'Unpin',
  showOriginal: 'Show original question',

  color: 'Color',
  noColor: 'No color',
  none: 'None',
  colors: { red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green', blue: 'Blue', purple: 'Purple' },

  reportSent: 'Report sent',
  reportThanks: "Thanks for the report! I'll look into it soon.",
  reportPrivacy: 'Please leave out any personal information from your chats.',
  reportWhat: 'What went wrong? *',
  reportWhatHint: 'What did you expect, and what happened instead?',
  reportSteps: 'Steps to reproduce',
  reportStepsHint: "1. Uploaded a txt file, but it wasn't recognized\n2. Clicked the top block, but it didn't jump\n etc.",
  reportReloadFixes: 'Refreshing the page fixes it.',
  reportEmail: 'Email for a reply (optional)',
  reportContext: (site, version) => `Also sent: site (${site}), Cubby version (${version}), browser info`,
  reportFailed: "Couldn't send the report. Check your internet connection and try again.",
  reportNoKey: "Reports can't be sent yet because the Web3Forms key isn't set up.",
  sending: 'Sending…',
  submit: 'Submit',

  toastUpdated: 'Cubby was updated. Refresh the page to keep saving your changes',
  toastGone: 'This question seems to be gone from the chat (edited, regenerated, etc.)',
  toastJumpTimeout: "Couldn't find the question. Scroll the chat a little and try again",
  toastScanFailed: "Couldn't finish loading all questions",
  toastScanDone: (n) => `Loaded ${questions(n)}`,
  toastReset: 'Board reset. Use Load all to collect the questions again',
};

const MESSAGES = { ko, en };

/** auto: 브라우저 언어가 한국어면 한국어, 그 밖에는 모두 영어 */
export function messagesFor(language: Language, browserLanguage: string): Messages {
  if (language !== 'auto') return MESSAGES[language];
  return /^ko\b/i.test(browserLanguage) ? ko : en;
}

/** 미분류는 저장된 이름(한국어) 대신 지금 언어로 보여준다. 사용자가 지은 이름은 그대로 */
export const groupLabel = (group: Group, m: Messages) => (group.id === UNSORTED_ID ? m.unsorted : group.name);
