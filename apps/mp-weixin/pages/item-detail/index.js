const core = require('../../utils/core');
const storage = require('../../utils/storage');
const app = getApp();

const STATUS_LIST = [
  { value: 'in_stock', label: '在库' },
  { value: 'lent', label: '借出' },
  { value: 'used_up', label: '用完' },
  { value: 'discarded', label: '丢弃' },
];

Page({
  data: {
    id: '',
    photoItems: [], // [{ id, path }]
    name: '',
    locationId: '',
    locationOptions: [],
    locationIdx: 0,
    tags: [],
    tagIds: [],
    quantity: '1',
    unit: '件',
    price: '',
    brand: '',
    spec: '',
    barcode: '',
    productionDate: '',
    expiryDate: '',
    statusList: STATUS_LIST,
    status: 'in_stock',
    note: '',
    ocrText: '',
  },

  onLoad(options) {
    const data = app.getData();
    const item = data.items.find((it) => it.id === options.id);
    if (!item) {
      app.toast('物品不存在');
      wx.navigateBack();
      return;
    }
    const flat = core.flattenLocationTree(data.locations);
    const locationOptions = flat.map((f) => ({ id: f.location.id, label: f.pathText }));
    const idx = Math.max(0, locationOptions.findIndex((o) => o.id === item.locationId));

    const tags = data.tags.map((t) =>
      Object.assign({}, t, { selected: (item.tagIds || []).includes(t.id) })
    );

    const photoItems = core.getItemPhotoIds(item)
      .map((id) => ({ id, path: storage.getPhotoPath(id) }))
      .filter((p) => p.path);

    this.setData({
      id: item.id,
      photoItems,
      name: item.name,
      locationId: item.locationId,
      locationOptions,
      locationIdx: idx,
      tags,
      tagIds: item.tagIds || [],
      quantity: String(item.quantity),
      unit: item.unit || '件',
      price: item.price !== undefined ? String(item.price) : '',
      brand: item.brand || '',
      spec: item.spec || '',
      barcode: item.barcode || '',
      productionDate: item.productionDate || '',
      expiryDate: item.expiryDate || '',
      status: item.status || 'in_stock',
      note: item.note || '',
      ocrText: item.ocrText || '',
    });
  },

  onField(e) {
    this.setData({ [e.currentTarget.dataset.field]: e.detail.value });
  },

  onPickLocation(e) {
    const idx = Number(e.detail.value);
    const opt = this.data.locationOptions[idx];
    this.setData({ locationIdx: idx, locationId: opt ? opt.id : '' });
  },

  onPickStatus(e) {
    this.setData({ status: e.currentTarget.dataset.status });
  },

  toggleTag(e) {
    const tid = e.currentTarget.dataset.id;
    let next = this.data.tagIds.slice();
    if (next.includes(tid)) next = next.filter((x) => x !== tid);
    else next.push(tid);
    const tags = this.data.tags.map((t) => Object.assign({}, t, { selected: next.includes(t.id) }));
    this.setData({ tagIds: next, tags });
  },

  adjustQty(e) {
    const delta = Number(e.currentTarget.dataset.delta);
    const next = Math.max(0, Math.round(((Number(this.data.quantity) || 0) + delta) * 100) / 100);
    this.setData({ quantity: String(next) });
  },

  choosePhotos() {
    const remain = Math.max(1, 6 - this.data.photoItems.length);
    wx.chooseMedia({
      count: remain,
      mediaType: ['image'],
      sourceType: ['camera', 'album'],
      success: async (res) => {
        const added = [];
        for (let i = 0; i < res.tempFiles.length; i++) {
          const saved = await storage.saveLocalPhoto(res.tempFiles[i].tempFilePath);
          added.push({ id: saved.photoId, path: saved.path });
        }
        this.setData({ photoItems: this.data.photoItems.concat(added).slice(0, 6) });
      },
    });
  },

  removePhoto(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ photoItems: this.data.photoItems.filter((p) => p.id !== id) });
  },

  previewPhoto(e) {
    const idx = Number(e.currentTarget.dataset.idx) || 0;
    const urls = this.data.photoItems.map((p) => p.path).filter(Boolean);
    if (urls.length === 0) return;
    wx.previewImage({ current: urls[idx] || urls[0], urls });
  },

  scanBarcode() {
    wx.scanCode({
      scanType: ['barCode', 'qrCode'],
      success: (res) => {
        const decoded = core.decodeScanPayload(res.result || '');
        const code = decoded.kind === 'barcode' ? decoded.barcode : (res.result || '').trim();
        this.setData({ barcode: code });
        app.toast('已填入条码', 'success');
      },
    });
  },

  save() {
    if (!this.data.name.trim()) {
      app.toast('请输入物品名称');
      return;
    }
    const photoIds = this.data.photoItems.map((p) => p.id);
    app.updateItem(this.data.id, {
      name: this.data.name.trim(),
      locationId: this.data.locationId,
      tagIds: this.data.tagIds,
      quantity: Number(this.data.quantity) >= 0 ? Number(this.data.quantity) : 1,
      unit: this.data.unit.trim() || '件',
      price: this.data.price !== '' ? Number(this.data.price) : undefined,
      brand: this.data.brand.trim() || undefined,
      spec: this.data.spec.trim() || undefined,
      barcode: this.data.barcode.trim() || undefined,
      productionDate: this.data.productionDate || undefined,
      expiryDate: this.data.expiryDate || undefined,
      status: this.data.status,
      note: this.data.note.trim() || undefined,
      photoIds,
    });
    app.toast('已保存', 'success');
    wx.navigateBack();
  },

  addToBuy() {
    const data = app.getData();
    const item = data.items.find((it) => it.id === this.data.id);
    if (!item) return;
    app.addItemToBuyPlan(item);
    app.toast('已加入待买计划单', 'success');
  },

  remove() {
    wx.showModal({
      title: '移入回收站',
      content: `确认将「${this.data.name}」移入回收站？（可在我的 → 回收站恢复）`,
      confirmColor: '#c63636',
      success: (res) => {
        if (res.confirm) {
          app.deleteItem(this.data.id);
          app.toast('已移入回收站');
          wx.navigateBack();
        }
      },
    });
  },
});
