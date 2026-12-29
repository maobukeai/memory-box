const core = require('../../utils/core');
const ocr = require('../../utils/ocr');
const app = getApp();

Page({
  data: {
    presets: core.AI_PROVIDER_PRESETS,
    aiBaseUrl: '',
    aiApiKey: '',
    aiModel: '',
    customOcrEndpoint: '',
    tags: [],
    newTagName: '',
    importText: '',
    hasDemoData: false,
    // Storage & Recycle Bin
    storageInfo: { usedKB: 0, limitKB: 10240, photoCount: 0, orphanCount: 0, usedPct: 0 },
    trashCount: 0,
    showTrashModal: false,
    trashedItems: [],
    trashedPurchases: [],
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const data = app.getData();
    const info = app.getStorageReport();
    const usedPct = info.limitKB > 0 ? Math.min(100, Math.round((info.usedKB / info.limitKB) * 100)) : 0;
    const trashedItems = data.items
      .filter((i) => Boolean(i.deletedAt))
      .map((i) => Object.assign({}, i, { deletedDate: (i.deletedAt || '').slice(0, 10) }));
    const trashedPurchases = data.purchases
      .filter((p) => Boolean(p.deletedAt))
      .map((p) => Object.assign({}, p, { totalText: Number(p.totalAmount || 0).toFixed(2) }));

    this.setData({
      aiBaseUrl: data.settings.aiBaseUrl || '',
      aiApiKey: data.settings.aiApiKey || '',
      aiModel: data.settings.aiModel || '',
      customOcrEndpoint: data.settings.customOcrEndpoint || '',
      tags: data.tags,
      hasDemoData:
        data.items.some((i) => !i.deletedAt && i.isDemo) ||
        data.purchases.some((p) => !p.deletedAt && p.isDemo),
      storageInfo: Object.assign({}, info, { usedPct }),
      trashCount: trashedItems.length + trashedPurchases.length,
      trashedItems,
      trashedPurchases,
    });
  },

  noop() {},

  onField(e) {
    this.setData({ [e.currentTarget.dataset.field]: e.detail.value });
  },

  applyPreset(e) {
    const id = e.currentTarget.dataset.id;
    const p = this.data.presets.find((x) => x.id === id);
    if (!p) return;
    this.setData({ aiBaseUrl: p.baseUrl, aiModel: p.model });
    app.toast(`已填入 ${p.label}`);
  },

  saveAiSettings() {
    app.updateSettings({
      aiBaseUrl: this.data.aiBaseUrl.trim(),
      aiApiKey: this.data.aiApiKey.trim(),
      aiModel: this.data.aiModel.trim(),
      customOcrEndpoint: this.data.customOcrEndpoint.trim(),
    });
    app.toast('已保存识别设置', 'success');
  },

  async testAi() {
    this.saveAiSettings();
    try {
      const msg = await ocr.testAiConnection(app.getData().settings);
      app.toast(msg, 'success');
    } catch (err) {
      app.toast(err.message || '连接失败');
    }
  },

  addTag() {
    const name = (this.data.newTagName || '').trim();
    if (!name) return;
    app.addTag(name);
    this.setData({ newTagName: '' });
    this.refresh();
    app.toast('已添加标签', 'success');
  },

  deleteTag(e) {
    app.deleteTag(e.currentTarget.dataset.id);
    this.refresh();
  },

  prunePhotos() {
    const removed = app.pruneOrphanPhotos();
    this.refresh();
    app.toast(removed > 0 ? `已清理 ${removed} 张无引用照片` : '没有可清理的无引用照片', 'success');
  },

  openTrashModal() {
    this.refresh();
    this.setData({ showTrashModal: true });
  },

  closeTrashModal() {
    this.setData({ showTrashModal: false });
  },

  restoreItem(e) {
    app.restoreItem(e.currentTarget.dataset.id);
    this.refresh();
    app.toast('已恢复物品', 'success');
  },

  purgeItem(e) {
    app.purgeItem(e.currentTarget.dataset.id);
    this.refresh();
    app.toast('已彻底删除');
  },

  restorePurchase(e) {
    app.restorePurchase(e.currentTarget.dataset.id);
    this.refresh();
    app.toast('已恢复账单', 'success');
  },

  purgePurchase(e) {
    app.purgePurchase(e.currentTarget.dataset.id);
    this.refresh();
    app.toast('已彻底删除');
  },

  emptyTrash() {
    wx.showModal({
      title: '清空回收站',
      content: '永久删除回收站内所有物品、账单和对应照片，无法恢复。',
      confirmColor: '#c63636',
      success: (res) => {
        if (!res.confirm) return;
        app.emptyTrash();
        this.refresh();
        app.toast('已清空回收站');
      },
    });
  },

  copyBackup() {
    const json = app.exportBackupString();
    wx.setClipboardData({ data: json });
  },

  importFromClipboardOrText() {
    const raw = (this.data.importText || '').trim();
    const doImport = (str) => {
      try {
        const payload = app.importBackupString(str);
        this.setData({ importText: '' });
        this.refresh();
        wx.showModal({
          title: '导入成功',
          content: `已合并 ${payload.locations.length} 个位置、${payload.items.length} 件物品、${payload.purchases.length} 笔采购`,
          showCancel: false,
        });
      } catch (e) {
        app.toast(e.message || '备份 JSON 格式错误');
      }
    };
    if (raw) {
      doImport(raw);
    } else {
      wx.getClipboardData({
        success(res) { doImport(res.data || ''); },
      });
    }
  },

  copyLocationTree() {
    const data = app.getData();
    const flat = core.flattenLocationTree(data.locations, data.items);
    const text = flat
      .map((f) => `${'  '.repeat(f.depth)}${f.location.icon} ${f.location.name} (${f.totalItemCount}件)`)
      .join('\n');
    wx.setClipboardData({ data: text || '暂无位置' });
  },

  clearDemo() {
    app.clearDemos();
    this.refresh();
    app.toast('已清空示例', 'success');
  },

  loadDemo() {
    app.loadDemo();
    this.refresh();
    app.toast('已载入示例', 'success');
  },

  resetAll() {
    wx.showModal({
      title: '重置全部数据',
      content: '确认清空所有位置、物品和账单？建议先复制备份。',
      confirmColor: '#c63636',
      success: (res) => {
        if (res.confirm) {
          app.resetAll();
          this.refresh();
        }
      },
    });
  },
});
