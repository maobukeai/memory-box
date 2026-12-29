const core = require('../../utils/core');
const storage = require('../../utils/storage');
const app = getApp();

Page({
  data: {
    currentLocId: null,
    currentLoc: null,
    breadcrumbs: [],
    subLocations: [],
    currentItems: [],
    unassignedItems: [],
    includeSubItems: true,
    hasDemoData: false,
    rootStats: { bigCount: 0, allCount: 0, itemCount: 0, valueText: '¥0' },
    alerts: { expired: 0, soon: 0, lowStock: 0 },
    searchKw: '',
    searchMatchedLocs: [],
    searchMatchedItems: [],
    // Location form modal
    showLocModal: false,
    editingLocId: '',
    formName: '',
    formCode: '',
    formIcon: '📦',
    formColor: '#7651C7',
    formNote: '',
    parentOptions: [],
    parentIdx: 0,
    iconOptions: core.LOCATION_ICONS,
    colorOptions: core.LOCATION_COLORS,
    // Box QR Label Modal
    showQrModal: false,
    qrPathText: '',
  },

  onShow() {
    if (app.globalData.pendingLocationId) {
      const targetId = app.globalData.pendingLocationId;
      app.globalData.pendingLocationId = '';
      this.setData({ currentLocId: targetId, searchKw: '' });
    }
    this.refresh();
  },

  refresh() {
    const data = app.getData();
    const aggMap = core.computeLocationAggregates(data.locations, data.items);
    const alerts = core.computeInventoryAlerts(data.items, 30);
    const tagMap = {};
    data.tags.forEach((t) => { tagMap[t.id] = t; });

    const activeItems = data.items.filter(
      (it) => !it.deletedAt && (it.status === 'in_stock' || it.status === 'lent')
    );
    const totalVal = activeItems.reduce(
      (s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1),
      0
    );

    const currentLocId = this.data.currentLocId;
    const currentLocRaw = currentLocId ? data.locations.find((l) => l.id === currentLocId) : null;
    const currentLoc = currentLocRaw
      ? Object.assign({}, currentLocRaw, {
          totalItemCount: (aggMap.get(currentLocRaw.id) || {}).totalItemCount || 0,
          totalValueText: ((aggMap.get(currentLocRaw.id) || {}).totalValue || 0).toFixed(2),
        })
      : null;

    const breadcrumbs = currentLocId ? core.getLocationPath(data.locations, currentLocId) : [];

    const subLocations = core.getLocationChildren(data.locations, currentLocId).map((loc) => {
      const agg = aggMap.get(loc.id) || { totalItemCount: 0, totalValue: 0 };
      const kids = core.getLocationChildren(data.locations, loc.id);
      const subPreview = kids.length > 0
        ? kids.slice(0, 2).map((k) => k.name).join(' · ')
        : loc.note || '直属收纳';
      return Object.assign({}, loc, {
        totalItemCount: agg.totalItemCount,
        kidCount: kids.length,
        subPreview,
      });
    });

    const decorateItem = (it, customPath) => {
      const days = core.getDaysUntilExpiry(it.expiryDate);
      const photoIds = core.getItemPhotoIds(it);
      return Object.assign({}, it, {
        thumbPath: storage.getPhotoPath(photoIds[0]),
        pathText: customPath || core.formatLocationPath(data.locations, it.locationId),
        tags: (it.tagIds || []).map((id) => tagMap[id]).filter(Boolean).slice(0, 3),
        expiryBadge: days === undefined ? '' : days < 0 ? '已过期' : days <= 30 ? `${days}天临期` : '',
        expiryType: days === undefined ? '' : days < 0 ? 'expired' : 'soon',
      });
    };

    let currentItems = [];
    if (currentLocId) {
      const ids = this.data.includeSubItems
        ? core.getDescendantLocationIds(data.locations, currentLocId, true)
        : [currentLocId];
      const idSet = new Set(ids);
      currentItems = activeItems
        .filter((it) => idSet.has(it.locationId))
        .map((it) => decorateItem(it, it.locationId === currentLocId ? '当前位置' : undefined));
    }

    const locIdSet = new Set(data.locations.map((l) => l.id));
    const unassignedItems = !currentLocId
      ? activeItems
          .filter((it) => !it.locationId || !locIdSet.has(it.locationId))
          .map((it) => decorateItem(it, '待分配位置'))
      : [];

    this.setData({
      currentLoc,
      breadcrumbs,
      subLocations,
      currentItems,
      unassignedItems,
      hasDemoData:
        data.items.some((i) => !i.deletedAt && i.isDemo) ||
        data.purchases.some((p) => !p.deletedAt && p.isDemo),
      rootStats: {
        bigCount: data.locations.filter((l) => !l.parentId).length,
        allCount: data.locations.length,
        itemCount: activeItems.length,
        valueText: totalVal >= 1000 ? `¥${(totalVal / 1000).toFixed(1)}k` : `¥${Math.round(totalVal)}`,
      },
      alerts: {
        expired: alerts.expired.length,
        soon: alerts.expiringSoon.length,
        lowStock: alerts.lowStock.length,
      },
    });
    if (this.data.searchKw) this.runSearch(this.data.searchKw);
  },

  onScanTap() {
    app.scanAndRoute((locId) => {
      this.setData({ currentLocId: locId, searchKw: '' });
      this.refresh();
    });
  },

  onSearchInput(e) {
    const kw = e.detail.value || '';
    this.setData({ searchKw: kw });
    this.runSearch(kw);
  },

  clearSearch() {
    this.setData({ searchKw: '', searchMatchedLocs: [], searchMatchedItems: [] });
  },

  runSearch(raw) {
    const q = raw.trim().toLowerCase();
    if (!q) {
      this.setData({ searchMatchedLocs: [], searchMatchedItems: [] });
      return;
    }
    const data = app.getData();
    const aggMap = core.computeLocationAggregates(data.locations, data.items);
    const tagMap = {};
    data.tags.forEach((t) => { tagMap[t.id] = t; });

    const matchedLocs = data.locations
      .filter((l) => l.name.toLowerCase().includes(q) || (l.code || '').toLowerCase().includes(q))
      .map((l) =>
        Object.assign({}, l, {
          pathText: core.formatLocationPath(data.locations, l.id),
          totalItemCount: (aggMap.get(l.id) || {}).totalItemCount || 0,
        })
      );
    const matchedItems = data.items
      .filter((it) => !it.deletedAt && (it.status === 'in_stock' || it.status === 'lent'))
      .filter((it) => {
        const path = core.formatLocationPath(data.locations, it.locationId).toLowerCase();
        const tagStr = (it.tagIds || []).map((id) => (tagMap[id] && tagMap[id].name) || '').join(' ').toLowerCase();
        return (
          it.name.toLowerCase().includes(q) ||
          (it.barcode || '').toLowerCase().includes(q) ||
          path.includes(q) ||
          tagStr.includes(q)
        );
      })
      .map((it) =>
        Object.assign({}, it, {
          thumbPath: storage.getPhotoPath(core.getItemPhotoIds(it)[0]),
          pathText: core.formatLocationPath(data.locations, it.locationId),
          tags: (it.tagIds || []).map((id) => tagMap[id]).filter(Boolean).slice(0, 3),
        })
      );
    this.setData({ searchMatchedLocs: matchedLocs, searchMatchedItems: matchedItems });
  },

  enterLocation(e) {
    const id = e.currentTarget.dataset.id || null;
    this.setData({ currentLocId: id, searchKw: '' });
    this.refresh();
  },

  goParent() {
    const parentId = (this.data.currentLoc && this.data.currentLoc.parentId) || null;
    this.setData({ currentLocId: parentId });
    this.refresh();
  },

  toggleIncludeSub() {
    this.setData({ includeSubItems: !this.data.includeSubItems });
    this.refresh();
  },

  buildParentOptions(editingId, currentParentId) {
    const data = app.getData();
    const blocked = editingId
      ? new Set(core.getDescendantLocationIds(data.locations, editingId, true))
      : new Set();
    const flat = core.flattenLocationTree(data.locations).filter((f) => !blocked.has(f.location.id));
    const options = [{ id: '', label: '设为顶层大位置' }].concat(
      flat.map((f) => ({ id: f.location.id, label: f.pathText }))
    );
    const idx = Math.max(0, options.findIndex((o) => o.id === (currentParentId || '')));
    return { parentOptions: options, parentIdx: idx };
  },

  openAddLoc() {
    const p = this.buildParentOptions('', this.data.currentLocId);
    this.setData({
      showLocModal: true,
      editingLocId: '',
      formName: '',
      formCode: '',
      formIcon: this.data.currentLocId ? '📦' : '🏠',
      formColor: (this.data.currentLoc && this.data.currentLoc.color) || '#7651C7',
      formNote: '',
      parentOptions: p.parentOptions,
      parentIdx: p.parentIdx,
    });
  },

  openEditLoc() {
    const loc = this.data.currentLoc;
    if (!loc) return;
    const p = this.buildParentOptions(loc.id, loc.parentId);
    this.setData({
      showLocModal: true,
      editingLocId: loc.id,
      formName: loc.name,
      formCode: loc.code || '',
      formIcon: loc.icon || '📦',
      formColor: loc.color || '#7651C7',
      formNote: loc.note || '',
      parentOptions: p.parentOptions,
      parentIdx: p.parentIdx,
    });
  },

  closeLocModal() {
    this.setData({ showLocModal: false });
  },

  noop() {},

  onFormField(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [field]: e.detail.value });
  },

  onPickParent(e) {
    this.setData({ parentIdx: Number(e.detail.value) });
  },

  pickIcon(e) {
    this.setData({ formIcon: e.currentTarget.dataset.icon });
  },

  pickColor(e) {
    this.setData({ formColor: e.currentTarget.dataset.color });
  },

  saveLocation() {
    const name = (this.data.formName || '').trim();
    if (!name) {
      app.toast('请输入位置名称');
      return;
    }
    const parentOpt = this.data.parentOptions[this.data.parentIdx];
    const parentId = (parentOpt && parentOpt.id) || null;
    if (this.data.editingLocId) {
      const ok = app.updateLocation(this.data.editingLocId, {
        parentId,
        name,
        code: this.data.formCode.trim() || undefined,
        icon: this.data.formIcon,
        color: this.data.formColor,
        note: this.data.formNote.trim() || undefined,
      });
      if (!ok) return;
      app.toast('已更新位置', 'success');
    } else {
      app.addLocation({
        parentId,
        name,
        code: this.data.formCode,
        icon: this.data.formIcon,
        color: this.data.formColor,
        note: this.data.formNote,
      });
      app.toast(`已创建「${name}」`, 'success');
    }
    this.setData({ showLocModal: false });
    this.refresh();
  },

  deleteCurrentLoc() {
    const loc = this.data.currentLoc;
    if (!loc) return;
    wx.showModal({
      title: `删除位置「${loc.name}」`,
      content: '子位置和物品会自动上移到上级位置，不会丢失数据。',
      confirmColor: '#c63636',
      success: (res) => {
        if (res.confirm) {
          const parent = loc.parentId || null;
          app.deleteLocation(loc.id);
          this.setData({ currentLocId: parent });
          this.refresh();
          app.toast('已删除位置');
        }
      },
    });
  },

  openQrModal() {
    const loc = this.data.currentLoc;
    if (!loc) return;
    const data = app.getData();
    this.setData({
      showQrModal: true,
      qrPathText: core.formatLocationPath(data.locations, loc.id),
    }, () => {
      setTimeout(() => this.drawQrCanvas(loc), 60);
    });
  },

  closeQrModal() {
    this.setData({ showQrModal: false });
  },

  drawQrCanvas(loc) {
    const query = wx.createSelectorQuery().in(this);
    query.select('#qrCanvas').fields({ node: true, size: true }).exec((res) => {
      const item = res && res[0];
      if (!item || !item.node) return;
      const canvas = item.node;
      const dpr = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2;
      const w = item.width || 220;
      const h = item.height || 260;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);

      const qr = core.buildQrMatrix(core.encodeLocationQr(loc.id), 'M');
      const quiet = 2;
      const total = qr.size + quiet * 2;
      const qrBox = Math.min(w - 24, 188);
      const cell = qrBox / total;
      const ox = (w - qrBox) / 2;
      const oy = 12;

      ctx.fillStyle = '#18181B';
      for (let r = 0; r < qr.size; r++) {
        for (let c = 0; c < qr.size; c++) {
          if (qr.rows[r][c]) {
            ctx.fillRect(
              Math.floor(ox + (c + quiet) * cell),
              Math.floor(oy + (r + quiet) * cell),
              Math.ceil(cell),
              Math.ceil(cell)
            );
          }
        }
      }

      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(loc.name.slice(0, 14), w / 2, oy + qrBox + 24);
      ctx.fillStyle = '#71717A';
      ctx.font = '11px sans-serif';
      ctx.fillText(loc.code || '记忆箱 · 扫码直达', w / 2, oy + qrBox + 44);
      this._qrCanvas = canvas;
    });
  },

  saveQrToAlbum() {
    if (!this._qrCanvas) {
      app.toast('二维码绘制中，请稍候');
      return;
    }
    wx.canvasToTempFilePath({
      canvas: this._qrCanvas,
      success(res) {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success() {
            app.toast('已保存到相册，可直接打印贴箱', 'success');
          },
          fail() {
            app.toast('请授权相册权限后重试');
          },
        });
      },
      fail() {
        app.toast('导出二维码图片失败');
      },
    });
  },

  copyLabelCard() {
    const loc = this.data.currentLoc;
    if (!loc) return;
    const data = app.getData();
    const text = [
      '【记忆箱位置标签】',
      `位置：${loc.icon} ${core.formatLocationPath(data.locations, loc.id)}`,
      loc.code ? `编号：${loc.code}` : '',
      `二维码：${core.encodeLocationQr(loc.id)}`,
      `存放物品：${loc.totalItemCount} 件`,
      loc.note ? `备注：${loc.note}` : '',
    ].filter(Boolean).join('\n');
    wx.setClipboardData({ data: text });
  },

  addItemHere() {
    app.globalData.pendingCaptureLocId = this.data.currentLocId || '';
    wx.navigateTo({ url: '/pages/capture/index' });
  },

  openItemDetail(e) {
    wx.navigateTo({ url: `/pages/item-detail/index?id=${e.currentTarget.dataset.id}` });
  },

  jumpAlert(e) {
    app.globalData.pendingItemsFilter = e.currentTarget.dataset.filter;
    wx.switchTab({ url: '/pages/items/index' });
  },

  clearDemo() {
    app.clearDemos();
    this.refresh();
    app.toast('已清空示例', 'success');
  },
});
