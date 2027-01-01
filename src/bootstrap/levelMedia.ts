import { resolveContactAvatar } from '../shared/ui/ContactAvatar';
import { confrontationAudioDirs, introAudioDirs } from '../shared/audio/voicePacks';
import type { AppId } from '../shared/contracts/app-contracts';
import type { CaseConfig } from '../shared/contracts/case-schema';
import gatherMore from '../shared/content/gatherMore.json';
import { createAppContext } from './appContext';
import { getAppDefinition } from './appRegistry';

const BATCH = 4;
const NAME_KEYS = ['name', 'contactName', 'senderTitle', 'displayName', 'author'] as const;
const requested = new Set<string>();

/** Case data must never make the game call another host. Built asset URLs are absolute on our own origin. */
export const isOwnFile = (url: string, origin = globalThis.location?.origin) =>
  !url.startsWith('data:') && (!/^(https?:)?\/\//.test(url) || Boolean(origin && url.startsWith(`${origin}/`)));

/** Contact photos behind every name in the value. Initials and icons need no file. */
function avatarUrls(value: unknown): string[] {
  if (!value || typeof value !== 'object') return [];
  const row = value as Record<string, unknown>;
  const own = NAME_KEYS.flatMap(key => {
    const name = row[key];
    if (typeof name !== 'string') return [];
    const avatar = resolveContactAvatar(name, typeof row.avatarIndex === 'number' ? row.avatarIndex : undefined);
    return 'src' in avatar ? [avatar.src] : [];
  });
  return [...own, ...Object.values(row).flatMap(avatarUrls)];
}

async function voiceUrls(dir: string | undefined, load: typeof fetch): Promise<string[]> {
  if (!dir) return [];
  try {
    const response = await load(`${dir}/manifest.json`);
    const { items = [] } = (await response.json()) as { items?: Array<{ file?: string; preSfxUrl?: string }> };
    return items.flatMap(item => [item.file && `${dir}/${item.file}`, item.preSfxUrl]).filter((url): url is string => Boolean(url));
  } catch {
    return [];
  }
}

/** Every picture, voice clip and video that one level shows, derived from its case data and voice manifests. */
export async function levelMediaUrls(config: CaseConfig, appIds: Iterable<string>, load: typeof fetch = fetch): Promise<string[]> {
  const apps = ([...appIds] as AppId[]).map(appId => ({ app: getAppDefinition(appId), data: createAppContext(config, appId) }));
  const found = await Promise.all([
    // The list order is the download order: pictures of the apps come before voices, which are many.
    ...apps.map(({ app, data }) => app?.media?.(data).catch(() => []) ?? []),
    import('../features/wife-notebook').then(notebook => notebook.NOTEBOOK_MEDIA).catch(() => []),
    voiceUrls(introAudioDirs[config.caseId], load),
    voiceUrls(confrontationAudioDirs[config.caseId], load),
    voiceUrls(confrontationAudioDirs[gatherMore.audioKey], load),
  ]);
  const voiceStart = found.length - 3;
  const urls = [
    ...found.slice(0, voiceStart).flat(),
    ...avatarUrls([config.suspectPool, apps.map(({ data }) => data.appsData)]),
    ...found.slice(voiceStart).flat(),
  ];
  return [...new Set(urls.filter((url): url is string => Boolean(url) && isOwnFile(url!)))];
}

/** Fills the browser cache in small batches. Failures are silent: the screen that needs a file asks again. */
export async function prefetchLevelMedia(config: CaseConfig, appIds: Iterable<string>, load: typeof fetch = fetch): Promise<void> {
  const queue = (await levelMediaUrls(config, appIds, load)).filter(url => !requested.has(url));
  queue.forEach(url => requested.add(url));
  for (let i = 0; i < queue.length; i += BATCH) {
    await Promise.all(queue.slice(i, i + BATCH).map(async url => {
      try {
        const response = await load(url, { priority: 'low' });
        if (!response.ok) throw new Error(response.statusText);
        await response.arrayBuffer(); // The browser caches a file only after its body is read.
      } catch {
        requested.delete(url);
      }
    }));
  }
}
