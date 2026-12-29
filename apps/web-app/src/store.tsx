import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  AppData,
  BackupPayload,
  Item,
  LOCATION_COLORS,
  LocationNode,
  OcrSettings,
  PhotoAsset,
  PlanItem,
  PurchaseLineItem,
  PurchaseRecord,
  PurchaseSourceType,
  TAG_COLORS,
  Tag,
  buildBackupPayload,
  canMoveLocation,
  clearDemoData,
  createEmptyData,
  createId,
  createStarterLocationsData,
  generateLocationCode,
  getDescendantLocationIds,
  getItemPhotoIds,
  getPurchasePhotoIds,
  mergeAppData,
  nowISO,
  roundMoney,
} from '@memory-box/core';
import {
  StorageReport,
  cleanupOrphanPhotos,
  computeStorageReport,
  deletePhoto,
  getAllPhotos,
  getPhoto,
  loadAppData,
  saveAppData,
  savePhoto,
} from './db';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

interface SavePurchaseInput {
  sourceType: PurchaseSourceType;
  merchant: string;
  platform?: string;
  purchasedAt: string;
  totalAmount: number;
  discountAmount?: number;
  items: PurchaseLineItem[];
  photo?: PhotoAsset;
  photos?: PhotoAsset[];
  ocrText?: string;
  note?: string;
  fallbackLocationId: string;
}

interface AppContextValue {
  data: AppData;
  ready: boolean;
  toasts: ToastMessage[];
  toast: (text: string, tone?: ToastMessage['tone'], action?: { label: string; onClick: () => void }) => void;
  dismissToast: (id: string) => void;
  hasDemoData: boolean;
  trashCount: number;
  // Locations
  addLocation: (input: { parentId: string | null; name: string; icon: string; color?: string; code?: string; note?: string }) => LocationNode;
  updateLocation: (id: string, patch: Partial<Pick<LocationNode, 'name' | 'icon' | 'color' | 'code' | 'note' | 'parentId'>>) => boolean;
  deleteLocation: (id: string, reassignToId?: string | null) => void;
  // Tags
  addTag: (name: string, color?: string) => Tag;
  updateTag: (id: string, patch: Partial<Pick<Tag, 'name' | 'color'>>) => void;
  deleteTag: (id: string) => void;
  // Items
  addItem: (input: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'photoId' | 'photoIds'>, photos?: PhotoAsset | PhotoAsset[]) => Promise<Item>;
  updateItem: (id: string, patch: Partial<Omit<Item, 'id' | 'createdAt'>>, addedPhotos?: PhotoAsset | PhotoAsset[], removedPhotoIds?: string[]) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  restoreItem: (id: string) => void;
  purgeItem: (id: string) => Promise<void>;
  batchMoveItems: (ids: string[], locationId: string) => void;
  batchTagItems: (ids: string[], tagId: string) => void;
  batchDeleteItems: (ids: string[]) => void;
  // Purchases
  savePurchase: (input: SavePurchaseInput) => Promise<{ record: PurchaseRecord; addedItemCount: number }>;
  updatePurchase: (id: string, patch: Partial<Omit<PurchaseRecord, 'id' | 'createdAt'>>, addedPhotos?: PhotoAsset[], removedPhotoIds?: string[]) => Promise<void>;
  addPurchaseLineToInventory: (purchaseId: string, lineId: string, locationId: string, tagIds: string[]) => void;
  deletePurchase: (id: string) => Promise<void>;
  restorePurchase: (id: string) => void;
  purgePurchase: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  // Plans
  addPlan: (input: Omit<PlanItem, 'id' | 'completed' | 'completedAt' | 'createdAt' | 'updatedAt'>) => PlanItem;
  updatePlan: (id: string, patch: Partial<Omit<PlanItem, 'id' | 'createdAt'>>) => void;
  togglePlan: (id: string) => void;
  deletePlan: (id: string) => void;
  clearCompletedPlans: () => void;
  addItemToBuyPlan: (item: Item) => PlanItem;
  // Photos & Storage
  loadPhotoUrl: (photoId?: string) => Promise<string | undefined>;
  getStorageReport: () => Promise<StorageReport>;
  pruneOrphanPhotos: () => Promise<number>;
  // Settings & Data
  updateSettings: (patch: Partial<OcrSettings>) => void;
  clearDemos: () => void;
  loadStarterDemo: () => void;
  resetAllData: () => void;
  exportBackupJson: (includePhotos: boolean) => Promise<string>;
  importBackupPayload: (payload: BackupPayload, mode: 'merge' | 'replace') => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function collectReferencedPhotoIds(d: AppData): Set<string> {
  const ids = new Set<string>();
  for (const it of d.items) {
    for (const pid of getItemPhotoIds(it)) ids.add(pid);
  }
  for (const p of d.purchases) {
    for (const pid of getPurchasePhotoIds(p)) ids.add(pid);
  }
  return ids;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(() => createEmptyData());
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const photoCacheRef = useRef<Map<string, string>>(new Map());
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    let mounted = true;
    loadAppData().then((loaded) => {
      if (!mounted) return;
      setData(loaded);
      setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback<AppContextValue['toast']>((text, tone = 'info', action) => {
    const id = createId('t');
    setToasts((prev) => [
      ...prev.slice(-2),
      { id, text, tone, actionLabel: action?.label, onAction: action?.onClick },
    ]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, action ? 4200 : 2600);
  }, []);

  const commit = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => {
      const next = updater(prev);
      const stamped = { ...next, updatedAt: nowISO() };
      saveAppData(stamped).catch(() => {});
      return stamped;
    });
  }, []);

  const loadPhotoUrl = useCallback(async (photoId?: string) => {
    if (!photoId) return undefined;
    const hit = photoCacheRef.current.get(photoId);
    if (hit) return hit;
    const asset = await getPhoto(photoId);
    if (asset?.dataUrl) {
      photoCacheRef.current.set(photoId, asset.dataUrl);
      return asset.dataUrl;
    }
    return undefined;
  }, []);

  const persistPhotos = useCallback(async (photos?: PhotoAsset | PhotoAsset[]): Promise<string[]> => {
    if (!photos) return [];
    const list = Array.isArray(photos) ? photos : [photos];
    const ids: string[] = [];
    for (const ph of list) {
      await savePhoto(ph);
      photoCacheRef.current.set(ph.id, ph.dataUrl);
      ids.push(ph.id);
    }
    return ids;
  }, []);

  const addLocation = useCallback<AppContextValue['addLocation']>(
    (input) => {
      const siblings = dataRef.current.locations.filter((l) => (l.parentId ?? null) === input.parentId);
      const parent = input.parentId ? dataRef.current.locations.find((l) => l.id === input.parentId) : undefined;
      const now = nowISO();
      const node: LocationNode = {
        id: createId('loc'),
        parentId: input.parentId,
        name: input.name.trim(),
        icon: input.icon || '📦',
        color: input.color || parent?.color || LOCATION_COLORS[siblings.length % LOCATION_COLORS.length],
        code: input.code?.trim() || generateLocationCode(parent?.code, input.name, siblings.length),
        note: input.note?.trim() || undefined,
        sortOrder: siblings.length + 1,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({ ...prev, locations: [...prev.locations, node] }));
      return node;
    },
    [commit]
  );

  const updateLocation = useCallback<AppContextValue['updateLocation']>(
    (id, patch) => {
      if (patch.parentId !== undefined && !canMoveLocation(dataRef.current.locations, id, patch.parentId)) {
        toast('不能把位置移动到它自己的子位置里', 'error');
        return false;
      }
      commit((prev) => ({
        ...prev,
        locations: prev.locations.map((l) =>
          l.id === id ? { ...l, ...patch, name: patch.name !== undefined ? patch.name.trim() : l.name, updatedAt: nowISO() } : l
        ),
      }));
      return true;
    },
    [commit, toast]
  );

  const deleteLocation = useCallback<AppContextValue['deleteLocation']>(
    (id, reassignToId) => {
      commit((prev) => {
        const target = prev.locations.find((l) => l.id === id);
        if (!target) return prev;
        const removeIds = new Set(reassignToId ? [id] : getDescendantLocationIds(prev.locations, id, true));
        const fallbackId = reassignToId === '__unassigned__' ? '' : (reassignToId ?? target.parentId ?? '');

        const nextLocations = reassignToId
          ? prev.locations
              .filter((l) => l.id !== id)
              .map((l) => (l.parentId === id ? { ...l, parentId: target.parentId, updatedAt: nowISO() } : l))
          : prev.locations.filter((l) => !removeIds.has(l.id));

        const nextItems = reassignToId
          ? prev.items.map((it) => (it.locationId === id ? { ...it, locationId: fallbackId, updatedAt: nowISO() } : it))
          : prev.items.map((it) => (removeIds.has(it.locationId) ? { ...it, locationId: '', updatedAt: nowISO() } : it));

        return { ...prev, locations: nextLocations, items: nextItems };
      });
    },
    [commit]
  );

  const addTag = useCallback<AppContextValue['addTag']>(
    (name, color) => {
      const clean = name.trim().replace(/^#+/, '');
      const existing = dataRef.current.tags.find((t) => t.name === clean);
      if (existing) return existing;
      const tag: Tag = {
        id: createId('tag'),
        name: clean,
        color: color || TAG_COLORS[dataRef.current.tags.length % TAG_COLORS.length],
        createdAt: nowISO(),
      };
      commit((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
      return tag;
    },
    [commit]
  );

  const updateTag = useCallback<AppContextValue['updateTag']>(
    (id, patch) => {
      commit((prev) => ({
        ...prev,
        tags: prev.tags.map((t) => (t.id === id ? { ...t, ...patch, name: patch.name !== undefined ? patch.name.trim() : t.name } : t)),
      }));
    },
    [commit]
  );

  const deleteTag = useCallback<AppContextValue['deleteTag']>(
    (id) => {
      commit((prev) => ({
        ...prev,
        tags: prev.tags.filter((t) => t.id !== id),
        items: prev.items.map((it) => ({ ...it, tagIds: it.tagIds.filter((tid) => tid !== id) })),
      }));
    },
    [commit]
  );

  const addItem = useCallback<AppContextValue['addItem']>(
    async (input, photos) => {
      const photoIds = await persistPhotos(photos);
      const now = nowISO();
      const item: Item = {
        ...input,
        id: createId('item'),
        name: input.name.trim(),
        photoId: photoIds[0],
        photoIds: photoIds.length > 0 ? photoIds : undefined,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({ ...prev, items: [item, ...prev.items] }));
      return item;
    },
    [commit, persistPhotos]
  );

  const updateItem = useCallback<AppContextValue['updateItem']>(
    async (id, patch, addedPhotos, removedPhotoIds = []) => {
      const newIds = await persistPhotos(addedPhotos);
      const removeSet = new Set(removedPhotoIds);
      commit((prev) => ({
        ...prev,
        items: prev.items.map((it) => {
          if (it.id !== id) return it;
          const prevIds = getItemPhotoIds(it).filter((pid) => !removeSet.has(pid));
          const mergedIds = [...prevIds, ...newIds];
          return {
            ...it,
            ...patch,
            photoId: mergedIds[0],
            photoIds: mergedIds.length > 0 ? mergedIds : undefined,
            name: patch.name !== undefined ? patch.name.trim() : it.name,
            updatedAt: nowISO(),
          };
        }),
      }));
    },
    [commit, persistPhotos]
  );

  const restoreItem = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        items: prev.items.map((it) => (it.id === id ? { ...it, deletedAt: undefined, updatedAt: nowISO() } : it)),
      }));
    },
    [commit]
  );

  const deleteItem = useCallback<AppContextValue['deleteItem']>(
    async (id) => {
      const now = nowISO();
      commit((prev) => ({
        ...prev,
        items: prev.items.map((it) => (it.id === id ? { ...it, deletedAt: now, updatedAt: now } : it)),
      }));
      toast('已移入回收站', 'info', {
        label: '撤销',
        onClick: () => restoreItem(id),
      });
    },
    [commit, restoreItem, toast]
  );

  const purgeItem = useCallback(
    async (id: string) => {
      const target = dataRef.current.items.find((it) => it.id === id);
      commit((prev) => ({ ...prev, items: prev.items.filter((it) => it.id !== id) }));
      if (target) {
        for (const pid of getItemPhotoIds(target)) {
          photoCacheRef.current.delete(pid);
          await deletePhoto(pid);
        }
      }
    },
    [commit]
  );

  const batchMoveItems = useCallback(
    (ids: string[], locationId: string) => {
      const set = new Set(ids);
      const now = nowISO();
      commit((prev) => ({
        ...prev,
        items: prev.items.map((it) => (set.has(it.id) ? { ...it, locationId, updatedAt: now } : it)),
      }));
    },
    [commit]
  );

  const batchTagItems = useCallback(
    (ids: string[], tagId: string) => {
      const set = new Set(ids);
      const now = nowISO();
      commit((prev) => ({
        ...prev,
        items: prev.items.map((it) =>
          set.has(it.id)
            ? { ...it, tagIds: it.tagIds.includes(tagId) ? it.tagIds : [...it.tagIds, tagId], updatedAt: now }
            : it
        ),
      }));
    },
    [commit]
  );

  const batchDeleteItems = useCallback(
    (ids: string[]) => {
      const set = new Set(ids);
      const now = nowISO();
      commit((prev) => ({
        ...prev,
        items: prev.items.map((it) => (set.has(it.id) ? { ...it, deletedAt: now, updatedAt: now } : it)),
      }));
      toast(`已将 ${ids.length} 件物品移入回收站`, 'info', {
        label: '撤销',
        onClick: () => {
          commit((prev) => ({
            ...prev,
            items: prev.items.map((it) => (set.has(it.id) ? { ...it, deletedAt: undefined, updatedAt: nowISO() } : it)),
          }));
        },
      });
    },
    [commit, toast]
  );

  const savePurchase = useCallback<AppContextValue['savePurchase']>(
    async (input) => {
      const photoList = input.photos ?? (input.photo ? [input.photo] : []);
      const photoIds = await persistPhotos(photoList);
      const now = nowISO();
      const purchaseId = createId('pur');
      const selectedLines = input.items.filter((line) => line.checked !== false && line.name.trim());
      const newItems: Item[] = [];
      const finalLines: PurchaseLineItem[] = selectedLines.map((line) => {
        if (line.addToInventory) {
          const itemId = createId('item');
          const locId = line.suggestedLocationId || input.fallbackLocationId || '';
          newItems.push({
            id: itemId,
            name: line.name.trim(),
            locationId: locId,
            tagIds: line.suggestedTagIds ?? [],
            quantity: line.quantity || 1,
            unit: line.unit || '件',
            price: line.unitPrice > 0 ? line.unitPrice : roundMoney(line.subtotal / (line.quantity || 1)),
            brand: line.brand,
            spec: line.spec,
            expiryDate: line.expiryDate,
            purchaseDate: input.purchasedAt,
            purchaseRecordId: purchaseId,
            status: 'in_stock',
            note: `来自${input.merchant}采购记录`,
            createdAt: now,
            updatedAt: now,
          });
          return { ...line, linkedItemId: itemId };
        }
        return line;
      });

      const record: PurchaseRecord = {
        id: purchaseId,
        sourceType: input.sourceType,
        merchant: input.merchant.trim() || '未命名商家',
        platform: input.platform,
        purchasedAt: input.purchasedAt,
        totalAmount: roundMoney(input.totalAmount),
        discountAmount: input.discountAmount && input.discountAmount > 0 ? roundMoney(input.discountAmount) : undefined,
        items: finalLines,
        photoId: photoIds[0],
        photoIds: photoIds.length > 0 ? photoIds : undefined,
        ocrText: input.ocrText,
        note: input.note?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };

      commit((prev) => ({
        ...prev,
        items: [...newItems, ...prev.items],
        purchases: [record, ...prev.purchases],
      }));
      return { record, addedItemCount: newItems.length };
    },
    [commit, persistPhotos]
  );

  const updatePurchase = useCallback<AppContextValue['updatePurchase']>(
    async (id, patch, addedPhotos = [], removedPhotoIds = []) => {
      const newIds = await persistPhotos(addedPhotos);
      const removeSet = new Set(removedPhotoIds);
      commit((prev) => ({
        ...prev,
        purchases: prev.purchases.map((p) => {
          if (p.id !== id) return p;
          const prevIds = getPurchasePhotoIds(p).filter((pid) => !removeSet.has(pid));
          const mergedIds = [...prevIds, ...newIds];
          return {
            ...p,
            ...patch,
            merchant: patch.merchant !== undefined ? patch.merchant.trim() || p.merchant : p.merchant,
            totalAmount: patch.totalAmount !== undefined ? roundMoney(patch.totalAmount) : p.totalAmount,
            photoId: mergedIds[0],
            photoIds: mergedIds.length > 0 ? mergedIds : undefined,
            updatedAt: nowISO(),
          };
        }),
      }));
    },
    [commit, persistPhotos]
  );

  const addPurchaseLineToInventory = useCallback<AppContextValue['addPurchaseLineToInventory']>(
    (purchaseId, lineId, locationId, tagIds) => {
      const now = nowISO();
      commit((prev) => {
        const pur = prev.purchases.find((p) => p.id === purchaseId);
        const line = pur?.items.find((l) => l.id === lineId);
        if (!pur || !line || line.linkedItemId) return prev;
        const newItem: Item = {
          id: createId('item'),
          name: line.name,
          locationId,
          tagIds,
          quantity: line.quantity || 1,
          unit: line.unit || '件',
          price: line.unitPrice > 0 ? line.unitPrice : roundMoney(line.subtotal / (line.quantity || 1)),
          spec: line.spec,
          brand: line.brand,
          expiryDate: line.expiryDate,
          purchaseDate: pur.purchasedAt,
          purchaseRecordId: pur.id,
          status: 'in_stock',
          note: `来自${pur.merchant}采购记录`,
          createdAt: now,
          updatedAt: now,
        };
        return {
          ...prev,
          items: [newItem, ...prev.items],
          purchases: prev.purchases.map((p) =>
            p.id === purchaseId
              ? {
                  ...p,
                  updatedAt: now,
                  items: p.items.map((l) =>
                    l.id === lineId ? { ...l, linkedItemId: newItem.id, addToInventory: true, suggestedLocationId: locationId, suggestedTagIds: tagIds } : l
                  ),
                }
              : p
          ),
        };
      });
    },
    [commit]
  );

  const restorePurchase = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        purchases: prev.purchases.map((p) => (p.id === id ? { ...p, deletedAt: undefined, updatedAt: nowISO() } : p)),
      }));
    },
    [commit]
  );

  const deletePurchase = useCallback<AppContextValue['deletePurchase']>(
    async (id) => {
      const now = nowISO();
      commit((prev) => ({
        ...prev,
        purchases: prev.purchases.map((p) => (p.id === id ? { ...p, deletedAt: now, updatedAt: now } : p)),
      }));
      toast('账单已移入回收站', 'info', {
        label: '撤销',
        onClick: () => restorePurchase(id),
      });
    },
    [commit, restorePurchase, toast]
  );

  const purgePurchase = useCallback(
    async (id: string) => {
      const target = dataRef.current.purchases.find((p) => p.id === id);
      commit((prev) => ({ ...prev, purchases: prev.purchases.filter((p) => p.id !== id) }));
      if (target) {
        for (const pid of getPurchasePhotoIds(target)) {
          photoCacheRef.current.delete(pid);
          await deletePhoto(pid);
        }
      }
    },
    [commit]
  );

  const emptyTrash = useCallback(async () => {
    const nextItems = dataRef.current.items.filter((i) => !i.deletedAt);
    const nextPurchases = dataRef.current.purchases.filter((p) => !p.deletedAt);
    const nextData = { ...dataRef.current, items: nextItems, purchases: nextPurchases };
    commit(() => nextData);
    const refs = collectReferencedPhotoIds(nextData);
    await cleanupOrphanPhotos(refs);
  }, [commit]);

  const addPlan = useCallback<AppContextValue['addPlan']>(
    (input) => {
      const now = nowISO();
      const plan: PlanItem = {
        ...input,
        id: createId('plan'),
        title: input.title.trim(),
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({ ...prev, plans: [plan, ...(prev.plans ?? [])] }));
      return plan;
    },
    [commit]
  );

  const updatePlan = useCallback<AppContextValue['updatePlan']>(
    (id, patch) => {
      commit((prev) => ({
        ...prev,
        plans: (prev.plans ?? []).map((p) =>
          p.id === id
            ? { ...p, ...patch, title: patch.title !== undefined ? patch.title.trim() : p.title, updatedAt: nowISO() }
            : p
        ),
      }));
    },
    [commit]
  );

  const togglePlan = useCallback<AppContextValue['togglePlan']>(
    (id) => {
      const now = nowISO();
      commit((prev) => ({
        ...prev,
        plans: (prev.plans ?? []).map((p) =>
          p.id === id
            ? { ...p, completed: !p.completed, completedAt: !p.completed ? now : undefined, updatedAt: now }
            : p
        ),
      }));
    },
    [commit]
  );

  const deletePlan = useCallback<AppContextValue['deletePlan']>(
    (id) => {
      commit((prev) => ({ ...prev, plans: (prev.plans ?? []).filter((p) => p.id !== id) }));
    },
    [commit]
  );

  const clearCompletedPlans = useCallback(() => {
    commit((prev) => ({ ...prev, plans: (prev.plans ?? []).filter((p) => !p.completed) }));
  }, [commit]);

  const addItemToBuyPlan = useCallback<AppContextValue['addItemToBuyPlan']>(
    (item) => {
      const now = nowISO();
      const existing = (dataRef.current.plans ?? []).find(
        (p) => p.type === 'buy' && !p.completed && p.title.trim() === item.name.trim()
      );
      if (existing) return existing;
      const plan: PlanItem = {
        id: createId('plan'),
        type: 'buy',
        title: item.name.trim(),
        completed: false,
        priority: 'high',
        quantity: 1,
        unit: item.unit || '件',
        estimatedPrice: item.price,
        locationId: item.locationId || undefined,
        tagIds: item.tagIds,
        note: item.spec ? `规格参考：${item.spec}` : '从物品库一键补货加入',
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({ ...prev, plans: [plan, ...(prev.plans ?? [])] }));
      return plan;
    },
    [commit]
  );

  const getStorageReport = useCallback(async () => {
    return computeStorageReport(dataRef.current, collectReferencedPhotoIds(dataRef.current));
  }, []);

  const pruneOrphanPhotos = useCallback(async () => {
    const removed = await cleanupOrphanPhotos(collectReferencedPhotoIds(dataRef.current));
    return removed;
  }, []);

  const updateSettings = useCallback<AppContextValue['updateSettings']>(
    (patch) => {
      commit((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    },
    [commit]
  );

  const clearDemos = useCallback(() => {
    commit((prev) => clearDemoData(prev));
    toast('已清空示例物品与示例账单', 'success');
  }, [commit, toast]);

  const loadStarterDemo = useCallback(() => {
    const starter = createStarterLocationsData();
    commit((prev) => ({
      ...mergeAppData(prev, { app: 'memory-box', exportedAt: nowISO(), ...starter }),
      settings: prev.settings,
    }));
    toast('已载入示例位置、物品与账单', 'success');
  }, [commit, toast]);

  const resetAllData = useCallback(() => {
    photoCacheRef.current.clear();
    commit(() => createEmptyData());
    cleanupOrphanPhotos(new Set()).catch(() => {});
    toast('已重置全部数据', 'info');
  }, [commit, toast]);

  const exportBackupJson = useCallback(async (includePhotos: boolean) => {
    const photos = includePhotos ? await getAllPhotos() : undefined;
    return JSON.stringify(buildBackupPayload(dataRef.current, photos), null, 2);
  }, []);

  const importBackupPayload = useCallback<AppContextValue['importBackupPayload']>(
    async (payload, mode) => {
      if (payload.photos) {
        for (const asset of Object.values(payload.photos)) {
          if (asset?.id && asset?.dataUrl) {
            await savePhoto(asset);
            photoCacheRef.current.set(asset.id, asset.dataUrl);
          }
        }
      }
      commit((prev) =>
        mode === 'replace'
          ? {
              version: payload.version,
              updatedAt: nowISO(),
              locations: payload.locations,
              tags: payload.tags,
              items: payload.items,
              purchases: payload.purchases,
              plans: payload.plans ?? [],
              settings: { ...payload.settings, aiApiKey: prev.settings.aiApiKey || payload.settings.aiApiKey || '' },
            }
          : mergeAppData(prev, payload)
      );
      toast(mode === 'replace' ? '已恢复备份数据' : '已合并导入备份数据', 'success');
    },
    [commit, toast]
  );

  const hasDemoData =
    data.items.some((i) => !i.deletedAt && i.isDemo) ||
    data.purchases.some((p) => !p.deletedAt && p.isDemo) ||
    (data.plans ?? []).some((p) => p.isDemo);

  const trashCount =
    data.items.filter((i) => Boolean(i.deletedAt)).length +
    data.purchases.filter((p) => Boolean(p.deletedAt)).length;

  return (
    <AppContext.Provider
      value={{
        data,
        ready,
        toasts,
        toast,
        dismissToast,
        hasDemoData,
        trashCount,
        addLocation,
        updateLocation,
        deleteLocation,
        addTag,
        updateTag,
        deleteTag,
        addItem,
        updateItem,
        deleteItem,
        restoreItem,
        purgeItem,
        batchMoveItems,
        batchTagItems,
        batchDeleteItems,
        savePurchase,
        updatePurchase,
        addPurchaseLineToInventory,
        deletePurchase,
        restorePurchase,
        purgePurchase,
        emptyTrash,
        addPlan,
        updatePlan,
        togglePlan,
        deletePlan,
        clearCompletedPlans,
        addItemToBuyPlan,
        loadPhotoUrl,
        getStorageReport,
        pruneOrphanPhotos,
        updateSettings,
        clearDemos,
        loadStarterDemo,
        resetAllData,
        exportBackupJson,
        importBackupPayload,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
