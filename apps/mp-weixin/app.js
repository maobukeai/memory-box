const core = require('./utils/core');
const storage = require('./utils/storage');

function collectReferencedPhotoIds(data) {
  const set = new Set();
  (data.items || []).forEach((it) => {
    core.getItemPhotoIds(it).forEach((id) => set.add(id));
  });
  (data.purchases || []).forEach((p) => {
    core.getPurchasePhotoIds(p).forEach((id) => set.add(id));
  });
  return set;
}

App({
  globalData: {
    data: null,
    pendingItemsFilter: '',
    pendingCaptureLocId: '',
    pendingCaptureBarcode: '',
    pendingCaptureMode: '',
    pendingLocationId: '',
  },

  onLaunch() {
    this.globalData.data = storage.loadData();
  },

  getData() {
    if (!this.globalData.data) {
      this.globalData.data = storage.loadData();
    }
    if (!Array.isArray(this.globalData.data.plans)) {
      this.globalData.data.plans = [];
    }
    return this.globalData.data;
  },

  save(nextData) {
    nextData.updatedAt = core.nowISO();
    this.globalData.data = nextData;
    storage.saveData(nextData);
  },

  toast(title, icon = 'none') {
    wx.showToast({ title, icon, duration: 1800 });
  },

  // ---- Locations ----
  addLocation({ parentId, name, icon, color, code, note }) {
    const data = this.getData();
    const siblings = data.locations.filter((l) => (l.parentId || null) === (parentId || null));
    const parent = parentId ? data.locations.find((l) => l.id === parentId) : null;
    const now = core.nowISO();
    const node = {
      id: core.createId('loc'),
      parentId: parentId || null,
      name: name.trim(),
      icon: icon || '📦',
      color: color || (parent && parent.color) || core.LOCATION_COLORS[siblings.length % core.LOCATION_COLORS.length],
      code: (code && code.trim()) || core.generateLocationCode(parent && parent.code, name, siblings.length),
      note: (note && note.trim()) || undefined,
      sortOrder: siblings.length + 1,
      createdAt: now,
      updatedAt: now,
    };
    data.locations.push(node);
    this.save(data);
    return node;
  },

  updateLocation(id, patch) {
    const data = this.getData();
    if (patch.parentId !== undefined && !core.canMoveLocation(data.locations, id, patch.parentId)) {
      this.toast('不能移动到子位置内');
      return false;
    }
    data.locations = data.locations.map((l) =>
      l.id === id ? Object.assign({}, l, patch, { updatedAt: core.nowISO() }) : l
    );
    this.save(data);
    return true;
  },

  deleteLocation(id) {
    const data = this.getData();
    const target = data.locations.find((l) => l.id === id);
    if (!target) return;
    const fallbackId = target.parentId || '';
    data.locations = data.locations
      .filter((l) => l.id !== id)
      .map((l) => (l.parentId === id ? Object.assign({}, l, { parentId: target.parentId || null }) : l));
    data.items = data.items.map((it) =>
      it.locationId === id ? Object.assign({}, it, { locationId: fallbackId }) : it
    );
    this.save(data);
  },

  // ---- Tags ----
  addTag(name, color) {
    const data = this.getData();
    const clean = name.trim().replace(/^#+/, '');
    const existing = data.tags.find((t) => t.name === clean);
    if (existing) return existing;
    const tag = {
      id: core.createId('tag'),
      name: clean,
      color: color || core.TAG_COLORS[data.tags.length % core.TAG_COLORS.length],
      createdAt: core.nowISO(),
    };
    data.tags.push(tag);
    this.save(data);
    return tag;
  },

  deleteTag(id) {
    const data = this.getData();
    data.tags = data.tags.filter((t) => t.id !== id);
    data.items = data.items.map((it) =>
      Object.assign({}, it, { tagIds: (it.tagIds || []).filter((tid) => tid !== id) })
    );
    this.save(data);
  },

  // ---- Items ----
  addItem(itemInput) {
    const data = this.getData();
    const now = core.nowISO();
    const photoIds = Array.isArray(itemInput.photoIds) && itemInput.photoIds.length > 0
      ? itemInput.photoIds.filter(Boolean)
      : itemInput.photoId
        ? [itemInput.photoId]
        : [];
    const item = Object.assign({}, itemInput, {
      id: core.createId('item'),
      name: itemInput.name.trim(),
      photoId: photoIds[0] || undefined,
      photoIds: photoIds.length > 0 ? photoIds : undefined,
      status: itemInput.status || 'in_stock',
      createdAt: now,
      updatedAt: now,
    });
    data.items.unshift(item);
    this.save(data);
    return item;
  },

  updateItem(id, patch) {
    const data = this.getData();
    data.items = data.items.map((it) => {
      if (it.id !== id) return it;
      const merged = Object.assign({}, it, patch, { updatedAt: core.nowISO() });
      if (patch.photoIds !== undefined) {
        const clean = (patch.photoIds || []).filter(Boolean);
        merged.photoId = clean[0] || undefined;
        merged.photoIds = clean.length > 0 ? clean : undefined;
      } else if (patch.photoId !== undefined && !merged.photoIds) {
        merged.photoIds = patch.photoId ? [patch.photoId] : undefined;
      }
      return merged;
    });
    this.save(data);
  },

  deleteItem(id) {
    const data = this.getData();
    const now = core.nowISO();
    data.items = data.items.map((it) =>
      it.id === id ? Object.assign({}, it, { deletedAt: now, updatedAt: now }) : it
    );
    this.save(data);
  },

  restoreItem(id) {
    const data = this.getData();
    data.items = data.items.map((it) =>
      it.id === id ? Object.assign({}, it, { deletedAt: undefined, updatedAt: core.nowISO() }) : it
    );
    this.save(data);
  },

  purgeItem(id) {
    const data = this.getData();
    const target = data.items.find((it) => it.id === id);
    data.items = data.items.filter((it) => it.id !== id);
    this.save(data);
    if (target) {
      const refs = collectReferencedPhotoIds(data);
      core.getItemPhotoIds(target).forEach((pid) => {
        if (!refs.has(pid)) storage.removeLocalPhoto(pid);
      });
    }
  },

  batchMoveItems(ids, locationId) {
    const data = this.getData();
    const set = new Set(ids || []);
    const now = core.nowISO();
    data.items = data.items.map((it) =>
      set.has(it.id) ? Object.assign({}, it, { locationId, updatedAt: now }) : it
    );
    this.save(data);
  },

  batchTagItems(ids, tagId) {
    const data = this.getData();
    const set = new Set(ids || []);
    const now = core.nowISO();
    data.items = data.items.map((it) => {
      if (!set.has(it.id)) return it;
      const prev = it.tagIds || [];
      return Object.assign({}, it, {
        tagIds: prev.includes(tagId) ? prev : prev.concat([tagId]),
        updatedAt: now,
      });
    });
    this.save(data);
  },

  batchDeleteItems(ids) {
    const data = this.getData();
    const set = new Set(ids || []);
    const now = core.nowISO();
    data.items = data.items.map((it) =>
      set.has(it.id) ? Object.assign({}, it, { deletedAt: now, updatedAt: now }) : it
    );
    this.save(data);
  },

  // ---- Purchases ----
  savePurchase(input) {
    const data = this.getData();
    const now = core.nowISO();
    const purchaseId = core.createId('pur');
    const selectedLines = (input.items || []).filter((l) => l.checked !== false && l.name && l.name.trim());
    const newItems = [];

    const finalLines = selectedLines.map((line) => {
      if (line.addToInventory) {
        const itemId = core.createId('item');
        const qty = Number(line.quantity) || 1;
        newItems.push({
          id: itemId,
          name: line.name.trim(),
          locationId: line.suggestedLocationId || input.fallbackLocationId || '',
          tagIds: line.suggestedTagIds || [],
          quantity: qty,
          unit: line.unit || '件',
          price: Number(line.unitPrice) > 0 ? Number(line.unitPrice) : core.roundMoney((Number(line.subtotal) || 0) / qty),
          spec: line.spec,
          brand: line.brand,
          expiryDate: line.expiryDate,
          purchaseDate: input.purchasedAt,
          purchaseRecordId: purchaseId,
          status: 'in_stock',
          note: `来自${input.merchant}采购记录`,
          createdAt: now,
          updatedAt: now,
        });
        return Object.assign({}, line, { linkedItemId: itemId });
      }
      return line;
    });

    const photoIds = Array.isArray(input.photoIds) && input.photoIds.length > 0
      ? input.photoIds.filter(Boolean)
      : input.photoId
        ? [input.photoId]
        : [];

    const record = {
      id: purchaseId,
      sourceType: input.sourceType,
      merchant: (input.merchant || '').trim() || '日常采购',
      platform: input.platform,
      purchasedAt: input.purchasedAt || core.todayISO(),
      totalAmount: core.roundMoney(Number(input.totalAmount) || 0),
      discountAmount: Number(input.discountAmount) > 0 ? core.roundMoney(Number(input.discountAmount)) : undefined,
      items: finalLines,
      photoId: photoIds[0] || undefined,
      photoIds: photoIds.length > 0 ? photoIds : undefined,
      ocrText: input.ocrText,
      note: input.note,
      createdAt: now,
      updatedAt: now,
    };

    data.items = newItems.concat(data.items);
    data.purchases.unshift(record);
    this.save(data);
    return { record, addedItemCount: newItems.length };
  },

  updatePurchase(id, patch) {
    const data = this.getData();
    data.purchases = data.purchases.map((p) => {
      if (p.id !== id) return p;
      const merged = Object.assign({}, p, patch, { updatedAt: core.nowISO() });
      if (patch.merchant !== undefined) merged.merchant = (patch.merchant || '').trim() || p.merchant;
      if (patch.totalAmount !== undefined) merged.totalAmount = core.roundMoney(Number(patch.totalAmount) || 0);
      if (patch.photoIds !== undefined) {
        const clean = (patch.photoIds || []).filter(Boolean);
        merged.photoId = clean[0] || undefined;
        merged.photoIds = clean.length > 0 ? clean : undefined;
      }
      return merged;
    });
    this.save(data);
  },

  addPurchaseLineToInventory(purchaseId, lineId, locationId) {
    const data = this.getData();
    const pur = data.purchases.find((p) => p.id === purchaseId);
    const line = pur && pur.items.find((l) => l.id === lineId);
    if (!pur || !line || line.linkedItemId) return;
    const now = core.nowISO();
    const qty = Number(line.quantity) || 1;
    const newItem = {
      id: core.createId('item'),
      name: line.name,
      locationId: locationId || '',
      tagIds: line.suggestedTagIds || [],
      quantity: qty,
      unit: line.unit || '件',
      price: Number(line.unitPrice) > 0 ? Number(line.unitPrice) : core.roundMoney((Number(line.subtotal) || 0) / qty),
      spec: line.spec,
      purchaseDate: pur.purchasedAt,
      purchaseRecordId: pur.id,
      status: 'in_stock',
      note: `来自${pur.merchant}采购记录`,
      createdAt: now,
      updatedAt: now,
    };
    data.items.unshift(newItem);
    line.linkedItemId = newItem.id;
    line.addToInventory = true;
    line.suggestedLocationId = locationId;
    this.save(data);
  },

  deletePurchase(id) {
    const data = this.getData();
    const now = core.nowISO();
    data.purchases = data.purchases.map((p) =>
      p.id === id ? Object.assign({}, p, { deletedAt: now, updatedAt: now }) : p
    );
    this.save(data);
  },

  restorePurchase(id) {
    const data = this.getData();
    data.purchases = data.purchases.map((p) =>
      p.id === id ? Object.assign({}, p, { deletedAt: undefined, updatedAt: core.nowISO() }) : p
    );
    this.save(data);
  },

  purgePurchase(id) {
    const data = this.getData();
    const target = data.purchases.find((p) => p.id === id);
    data.purchases = data.purchases.filter((p) => p.id !== id);
    this.save(data);
    if (target) {
      const refs = collectReferencedPhotoIds(data);
      core.getPurchasePhotoIds(target).forEach((pid) => {
        if (!refs.has(pid)) storage.removeLocalPhoto(pid);
      });
    }
  },

  emptyTrash() {
    const data = this.getData();
    data.items = data.items.filter((i) => !i.deletedAt);
    data.purchases = data.purchases.filter((p) => !p.deletedAt);
    this.save(data);
    storage.cleanupOrphanPhotos(collectReferencedPhotoIds(data));
  },

  getTrashCount() {
    const data = this.getData();
    return (
      data.items.filter((i) => Boolean(i.deletedAt)).length +
      data.purchases.filter((p) => Boolean(p.deletedAt)).length
    );
  },

  // ---- Plans ----
  addPlan(input) {
    const data = this.getData();
    const now = core.nowISO();
    const plan = Object.assign({}, input, {
      id: core.createId('plan'),
      title: (input.title || '').trim(),
      completed: false,
      createdAt: now,
      updatedAt: now,
    });
    data.plans = [plan].concat(data.plans || []);
    this.save(data);
    return plan;
  },

  updatePlan(id, patch) {
    const data = this.getData();
    data.plans = (data.plans || []).map((p) =>
      p.id === id ? Object.assign({}, p, patch, { updatedAt: core.nowISO() }) : p
    );
    this.save(data);
  },

  togglePlan(id) {
    const data = this.getData();
    const now = core.nowISO();
    data.plans = (data.plans || []).map((p) =>
      p.id === id
        ? Object.assign({}, p, {
            completed: !p.completed,
            completedAt: !p.completed ? now : undefined,
            updatedAt: now,
          })
        : p
    );
    this.save(data);
  },

  deletePlan(id) {
    const data = this.getData();
    data.plans = (data.plans || []).filter((p) => p.id !== id);
    this.save(data);
  },

  clearCompletedPlans() {
    const data = this.getData();
    data.plans = (data.plans || []).filter((p) => !p.completed);
    this.save(data);
  },

  addItemToBuyPlan(item) {
    const data = this.getData();
    const existing = (data.plans || []).find(
      (p) => p.type === 'buy' && !p.completed && p.title.trim() === item.name.trim()
    );
    if (existing) return existing;
    return this.addPlan({
      type: 'buy',
      title: item.name,
      priority: 'high',
      quantity: 1,
      unit: item.unit || '件',
      estimatedPrice: item.price,
      locationId: item.locationId || undefined,
      tagIds: item.tagIds || [],
      note: item.spec ? `规格参考：${item.spec}` : '从物品库一键补货加入',
    });
  },

  // ---- Scanner ----
  scanAndRoute(onLocationFound) {
    wx.scanCode({
      scanType: ['qrCode', 'barCode'],
      success: (res) => {
        const decoded = core.decodeScanPayload(res.result || '');
        const data = this.getData();
        if (decoded.kind === 'location') {
          const target = data.locations.find((l) => l.id === decoded.locationId);
          if (target) {
            if (typeof onLocationFound === 'function') {
              onLocationFound(target.id);
            } else {
              this.globalData.pendingLocationId = target.id;
              wx.switchTab({ url: '/pages/locations/index' });
            }
            this.toast(`已定位到「${target.name}」`, 'success');
          } else {
            this.toast('未找到该箱贴对应的位置');
          }
          return;
        }
        if (decoded.kind === 'barcode') {
          const hit = data.items.find((i) => !i.deletedAt && i.barcode === decoded.barcode);
          if (hit) {
            this.toast(`已找到「${hit.name}」`, 'success');
            wx.navigateTo({ url: `/pages/item-detail/index?id=${hit.id}` });
          } else {
            this.globalData.pendingCaptureBarcode = decoded.barcode;
            this.globalData.pendingCaptureMode = 'package';
            this.toast(`未查到条码 ${decoded.barcode}，已预填录入`);
            wx.navigateTo({ url: '/pages/capture/index' });
          }
          return;
        }
        wx.showModal({
          title: '扫码结果',
          content: decoded.text || '未识别到有效内容',
          showCancel: false,
        });
      },
    });
  },

  // ---- Storage & Backup ----
  getStorageReport() {
    const data = this.getData();
    return storage.getStorageInfo(collectReferencedPhotoIds(data));
  },

  pruneOrphanPhotos() {
    const data = this.getData();
    return storage.cleanupOrphanPhotos(collectReferencedPhotoIds(data));
  },

  clearDemos() {
    this.save(core.clearDemoData(this.getData()));
  },

  loadDemo() {
    const starter = core.createStarterLocationsData();
    const current = this.getData();
    const merged = core.mergeAppData(current, Object.assign({ app: 'memory-box', exportedAt: core.nowISO() }, starter));
    merged.settings = current.settings;
    this.save(merged);
  },

  resetAll() {
    this.save(core.createEmptyData());
    storage.cleanupOrphanPhotos(new Set());
  },

  updateSettings(patch) {
    const data = this.getData();
    data.settings = Object.assign({}, data.settings, patch);
    this.save(data);
  },

  exportBackupString() {
    return JSON.stringify(core.buildBackupPayload(this.getData()), null, 2);
  },

  importBackupString(raw) {
    const payload = core.parseBackupJson(raw);
    const merged = core.mergeAppData(this.getData(), payload);
    this.save(merged);
    return payload;
  },
});
