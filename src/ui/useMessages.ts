import { useStore } from 'zustand';
import { appStore, currentMessages } from '../runtime/state';

/** 지금 언어의 문구. 언어를 바꾸면 바로 다시 그린다 */
export const useMessages = () => useStore(appStore, currentMessages);
