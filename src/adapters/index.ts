import { claudeAdapter } from './claude';
import { chatgptAdapter } from './chatgpt';
import type { SiteAdapter } from './types';

const ADAPTERS: SiteAdapter[] = [claudeAdapter, chatgptAdapter];

export function pickAdapter(url: URL): SiteAdapter | null {
  return ADAPTERS.find((a) => a.matches(url)) ?? null;
}

export type { SiteAdapter, RenderedQuestionEl } from './types';
