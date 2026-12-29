import {
  AppData,
  BackupPayload,
  DEFAULT_OCR_SETTINGS,
  PhotoAsset,
  SCHEMA_VERSION,
  nowISO,
} from './types.js';

export function buildBackupPayload(
  data: AppData,
  photos?: Record<string, PhotoAsset>
): BackupPayload {
  return {
    app: 'memory-box',
    version: SCHEMA_VERSION,
    exportedAt: nowISO(),
    updatedAt: data.updatedAt,
    locations: data.locations,
    tags: data.tags,
    items: data.items,
    purchases: data.purchases,
    plans: data.plans ?? [],
    settings: {
      ...data.settings,
      // Do not silently leak API keys in exported backups unless user wants,
      // preserve baseUrl/model/mode cleanly
      aiApiKey: '',
    },
    ...(photos ? { photos } : {}),
  };
}

export function parseBackupJson(raw: string): BackupPayload {
  const parsed = JSON.parse(raw) as Partial<BackupPayload>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('备份文件格式无效');
  }
  if (!Array.isArray(parsed.locations) || !Array.isArray(parsed.items)) {
    throw new Error('备份缺少位置或物品数据');
  }
  return {
    app: 'memory-box',
    version: typeof parsed.version === 'number' ? parsed.version : SCHEMA_VERSION,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : nowISO(),
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : nowISO(),
    locations: parsed.locations,
    tags: Array.isArray(parsed.tags) ? parsed.tags : [],
    items: parsed.items,
    purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
    plans: Array.isArray(parsed.plans) ? parsed.plans : [],
    settings: {
      ...DEFAULT_OCR_SETTINGS,
      ...(parsed.settings ?? {}),
    },
    photos: parsed.photos && typeof parsed.photos === 'object' ? parsed.photos : undefined,
  };
}

export function mergeAppData(current: AppData, incoming: BackupPayload): AppData {
  const mergeById = <T extends { id: string; updatedAt?: string }>(a: T[], b: T[]): T[] => {
    const map = new Map<string, T>();
    for (const row of a) map.set(row.id, row);
    for (const row of b) {
      const prev = map.get(row.id);
      if (!prev) {
        map.set(row.id, row);
      } else if (row.updatedAt && (!prev.updatedAt || row.updatedAt >= prev.updatedAt)) {
        map.set(row.id, row);
      }
    }
    return Array.from(map.values());
  };

  return {
    version: SCHEMA_VERSION,
    updatedAt: nowISO(),
    locations: mergeById(current.locations, incoming.locations),
    tags: mergeById(current.tags, incoming.tags),
    items: mergeById(current.items, incoming.items),
    purchases: mergeById(current.purchases, incoming.purchases),
    plans: mergeById(current.plans ?? [], incoming.plans ?? []),
    settings: {
      ...incoming.settings,
      ...current.settings,
      aiApiKey: current.settings.aiApiKey || incoming.settings.aiApiKey || '',
    },
  };
}

export function clearDemoData(data: AppData): AppData {
  const demoLocIds = new Set(data.locations.filter((l) => l.isDemo).map((l) => l.id));
  const nonDemoItems = data.items.filter((it) => !it.isDemo);
  const usedLocIds = new Set(nonDemoItems.map((it) => it.locationId));

  // Keep demo locations only if a real user item lives inside them (or is an ancestor of one)
  const locMap = new Map(data.locations.map((l) => [l.id, l]));
  const keepDemoLocIds = new Set<string>();
  for (const locId of usedLocIds) {
    let curr = locMap.get(locId);
    while (curr) {
      if (demoLocIds.has(curr.id)) keepDemoLocIds.add(curr.id);
      curr = curr.parentId ? locMap.get(curr.parentId) : undefined;
    }
  }

  return {
    ...data,
    updatedAt: nowISO(),
    locations: data.locations.filter((l) => !l.isDemo || keepDemoLocIds.has(l.id)),
    items: nonDemoItems,
    purchases: data.purchases.filter((p) => !p.isDemo),
    plans: (data.plans ?? []).filter((p) => !p.isDemo),
  };
}
