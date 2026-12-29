const core = require('../../utils/core');
const storage = require('../../utils/storage');
const app = getApp();

Page({
  data: {
    kw: '',
    quickFilter: 'all',
    selectedTagIds: [],
    viewMode: 'list', // list | grid | grouped
    batchMode: false,
    selectedIds: [],
    allSelected: false,
    tags: [],
    items: [],
    groupedItems: [],
    locationOptions: [],
  },

  onShow() {
    if (app.globalData.pendingItemsFilter) {
      this.setData({ quickFilter: app.globalData.pendingItemsFilter });
      app.globalData.pendingItemsFilter = '';
    }
    this.refresh();
  },

  refresh() {
    const data = app.getData();
    const tagMap = {};
    data.tags.forEach((t) => { tagMap[t.id] = t; });
    const q = (this.data.kw || '').trim().toLowerCase();
    const f = this.data.quickFilter;
    const selectedTagIds = this.data.selectedTagIds || [];
    const selectedIdSet = new Set(this.data.selectedIds || []);

    const list = data.items
      .filter((it) => {
        if (it.deletedAt) return false;
        if (f === 'inactive') {
          if (it.status === 'in_stock' || it.status === 'lent') return false;
        } else if (it.status !== 'in_stock' && it.status !== 'lent') {
          return false;
        }
        const days = core.getDaysUntilExpiry(it.expiryDate);
        if (f === 'expired' && (days === undefined || days >= 0)) return false;
        if (f === 'soon' && (days === undefined || days < 0 || days > 30)) return false;
        if (f === 'lowStock' && (it.lowStockThreshold === undefined || it.quantity > it.lowStockThreshold)) return false;
        if (f === 'untagged' && (it.tagIds || []).length > 0) return false;
        if (selectedTagIds.length > 0) {
          const itTags = it.tagIds || [];
          if (!selectedTagIds.every((tid) => itTags.includes(tid))) return false;
        }
        if (q) {
          const path = core.formatLocationPath(data.locations, it.locationId).toLowerCase();
          const tagNames = (it.tagIds || []).map((id) => (tagMap[id] && tagMap[id].name) || '').join(' ').toLowerCase();
          return (
            it.name.toLowerCase().includes(q) ||
            (it.brand || '').toLowerCase().includes(q) ||
            (it.spec || '').toLowerCase().includes(q) ||
            (it.barcode || '').toLowerCase().includes(q) ||
            (it.note || '').toLowerCase().includes(q) ||
            (it.ocrText || '').toLowerCase().includes(q) ||
            path.includes(q) ||
            tagNames.includes(q)
          );
        }
        return true;
      })
      .map((it) => {
        const days = core.getDaysUntilExpiry(it.expiryDate);
        const photoIds = core.getItemPhotoIds(it);
        return Object.assign({}, it, {
          thumbPath: storage.getPhotoPath(photoIds[0]),
          pathText: core.formatLocationPath(data.locations, it.locationId),
          tags: (it.tagIds || []).map((id) => tagMap[id]).filter(Boolean).slice(0, 3),
          expiryBadge: days === undefined ? '' : days < 0 ? '已过期' : days <= 30 ? `${days}天临期` : '',
          expiryType: days === undefined ? '' : days < 0 ? 'expired' : 'soon',
          batchSelected: selectedIdSet.has(it.id),
        });
      });

    // Build top-level location groups
    const groupMap = {};
    const groupOrder = [];
    list.forEach((it) => {
      const top = core.getTopLevelLocation(data.locations, it.locationId);
      const key = top ? top.id : '__unassigned__';
      if (!groupMap[key]) {
        groupMap[key] = { key, label: top ? `${top.icon} ${top.name}` : '未分配位置', items: [] };
        groupOrder.push(key);
      }
      groupMap[key].items.push(it);
    });
    const groupedItems = groupOrder.map((k) => groupMap[k]);

    const tags = data.tags.map((t) =>
      Object.assign({}, t, { active: selectedTagIds.includes(t.id) })
    );
    const flat = core.flattenLocationTree(data.locations);
    const locationOptions = flat.map((fNode) => ({ id: fNode.location.id, label: fNode.pathText }));
    const allSelected = list.length > 0 && list.every((it) => selectedIdSet.has(it.id));

    this.setData({ tags, items: list, groupedItems, locationOptions, allSelected });
  },

  onSearch(e) {
    this.setData({ kw: e.detail.value || '' });
    this.refresh();
  },

  setFilter(e) {
    this.setData({ quickFilter: e.currentTarget.dataset.filter });
    this.refresh();
  },

  setViewMode(e) {
    this.setData({ viewMode: e.currentTarget.dataset.mode });
  },

  toggleTag(e) {
    const id = e.currentTarget.dataset.id;
    let next = (this.data.selectedTagIds || []).slice();
    if (next.includes(id)) next = next.filter((x) => x !== id);
    else next.push(id);
    this.setData({ selectedTagIds: next });
    this.refresh();
  },

  clearTags() {
    this.setData({ selectedTagIds: [] });
    this.refresh();
  },

  toggleBatchMode() {
    this.setData({ batchMode: !this.data.batchMode, selectedIds: [] });
    this.refresh();
  },

  toggleSelectAll() {
    const next = this.data.allSelected ? [] : this.data.items.map((it) => it.id);
    this.setData({ selectedIds: next });
    this.refresh();
  },

  onItemTap(e) {
    const id = e.currentTarget.dataset.id;
    if (this.data.batchMode) {
      let next = (this.data.selectedIds || []).slice();
      if (next.includes(id)) next = next.filter((x) => x !== id);
      else next.push(id);
      this.setData({ selectedIds: next });
      this.refresh();
      return;
    }
    wx.navigateTo({ url: `/pages/item-detail/index?id=${id}` });
  },

  onBatchMovePick(e) {
    const ids = this.data.selectedIds || [];
    if (ids.length === 0) {
      app.toast('请先勾选物品');
      return;
    }
    const opt = this.data.locationOptions[Number(e.detail.value)];
    if (!opt) return;
    app.batchMoveItems(ids, opt.id);
    this.setData({ batchMode: false, selectedIds: [] });
    this.refresh();
    app.toast(`已移动 ${ids.length} 件物品`, 'success');
  },

  onBatchTagPick(e) {
    const ids = this.data.selectedIds || [];
    if (ids.length === 0) {
      app.toast('请先勾选物品');
      return;
    }
    const tag = this.data.tags[Number(e.detail.value)];
    if (!tag) return;
    app.batchTagItems(ids, tag.id);
    this.setData({ batchMode: false, selectedIds: [] });
    this.refresh();
    app.toast(`已批量打标 #${tag.name}`, 'success');
  },

  onBatchDelete() {
    const ids = this.data.selectedIds || [];
    if (ids.length === 0) {
      app.toast('请先勾选物品');
      return;
    }
    wx.showModal({
      title: '批量移入回收站',
      content: `确定将已选 ${ids.length} 件物品移入回收站？（可在我的 → 回收站恢复）`,
      confirmColor: '#c63636',
      success: (res) => {
        if (!res.confirm) return;
        app.batchDeleteItems(ids);
        this.setData({ batchMode: false, selectedIds: [] });
        this.refresh();
        app.toast(`已移入回收站 (${ids.length}件)`);
      },
    });
  },
});
