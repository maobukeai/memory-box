const core = require('../../utils/core');
const storage = require('../../utils/storage');
const ocr = require('../../utils/ocr');
const app = getApp();

const SAMPLE_TEXT = '【盒马鲜生】2026-12-28\n蒙牛纯牛奶 250ml×12\n1 x 39.90 39.90\n维达棉韧抽纸 6包提\n2 x 19.90 39.80\n海天生抽酱油 500ml 15.80\n满减优惠 -10.00\n实付款 ¥85.50';

Page({
  data: {
    mode: 'receipt', // receipt | order | package | manual
    manualType: 'item',
    busy: false,
    tipText: '',
    locationOptions: [],
    locationIdx: 0,
    tags: [],
    // Package / Item (multi-photo)
    itemPhotos: [], // [{ id, path }]
    itemName: '',
    itemLocId: '',
    itemTagIds: [],
    itemQty: '1',
    itemUnit: '件',
    itemPrice: '',
    itemBrand: '',
    itemSpec: '',
    itemBarcode: '',
    itemProdDate: '',
    itemExpDate: '',
    itemNote: '',
    itemOcrText: '',
    // Receipt / Order (multi-photo)
    purPhotos: [], // [{ id, path }]
    merchant: '',
    platform: '',
    purchasedAt: core.todayISO(),
    totalAmount: '',
    discountAmount: '',
    lines: [],
    checkedSubtotal: '0.00',
    rawOrderText: '',
    purOcrText: '',
    purNote: '',
    aiReady: false,
  },

  onShow() {
    const data = app.getData();
    const flat = core.flattenLocationTree(data.locations);
    const locationOptions = flat.map((f) => ({ id: f.location.id, label: f.pathText }));
    let targetLocId = app.globalData.pendingCaptureLocId || this.data.itemLocId || (locationOptions[0] && locationOptions[0].id) || '';
    if (app.globalData.pendingCaptureLocId) app.globalData.pendingCaptureLocId = '';

    const patch = {};
    if (app.globalData.pendingCaptureMode) {
      patch.mode = app.globalData.pendingCaptureMode;
      app.globalData.pendingCaptureMode = '';
    }
    if (app.globalData.pendingCaptureBarcode) {
      patch.itemBarcode = app.globalData.pendingCaptureBarcode;
      app.globalData.pendingCaptureBarcode = '';
    }

    const idx = Math.max(0, locationOptions.findIndex((o) => o.id === targetLocId));
    const tags = data.tags.map((t) => Object.assign({}, t, { selected: this.data.itemTagIds.includes(t.id) }));
    const aiReady = Boolean((data.settings.aiApiKey || '').trim() || (data.settings.customOcrEndpoint || '').trim());

    this.setData(Object.assign({
      locationOptions,
      locationIdx: idx,
      itemLocId: targetLocId,
      tags,
      aiReady,
    }, patch));
  },

  setMode(e) {
    this.setData({ mode: e.currentTarget.dataset.mode, tipText: '' });
  },

  setManualType(e) {
    this.setData({ manualType: e.currentTarget.dataset.type });
  },

  onField(e) {
    this.setData({ [e.currentTarget.dataset.field]: e.detail.value });
  },

  onPickItemLoc(e) {
    const idx = Number(e.detail.value);
    const opt = this.data.locationOptions[idx];
    this.setData({ locationIdx: idx, itemLocId: opt ? opt.id : '' });
  },

  toggleTag(e) {
    const tid = e.currentTarget.dataset.id;
    let next = this.data.itemTagIds.slice();
    if (next.includes(tid)) next = next.filter((x) => x !== tid);
    else next.push(tid);
    const tags = this.data.tags.map((t) => Object.assign({}, t, { selected: next.includes(t.id) }));
    this.setData({ itemTagIds: next, tags });
  },

  scanBarcode() {
    wx.scanCode({
      scanType: ['barCode', 'qrCode'],
      success: (res) => {
        const decoded = core.decodeScanPayload(res.result || '');
        const code = decoded.kind === 'barcode' ? decoded.barcode : (res.result || '').trim();
        this.setData({ itemBarcode: code });
        app.toast('已填入条码', 'success');
      },
    });
  },

  recalcSubtotal(lines) {
    const data = app.getData();
    const locMap = {};
    this.data.locationOptions.forEach((o, i) => { locMap[o.id] = { label: o.label, idx: i }; });
    const normalized = lines.map((l) => {
      const locInfo = l.suggestedLocationId && locMap[l.suggestedLocationId];
      return Object.assign({}, l, {
        checked: l.checked !== false,
        addToInventory: Boolean(l.addToInventory),
        locLabel: locInfo ? locInfo.label : core.formatLocationPath(data.locations, l.suggestedLocationId),
        locIdx: locInfo ? locInfo.idx : 0,
      });
    });
    const sum = normalized
      .filter((l) => l.checked)
      .reduce((s, l) => s + (Number(l.subtotal) || 0), 0);
    return { lines: normalized, checkedSubtotal: core.roundMoney(sum).toFixed(2) };
  },

  choosePackageImage() {
    const remain = Math.max(1, 6 - this.data.itemPhotos.length);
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
        const firstPath = res.tempFiles[0].tempFilePath;
        this.setData({
          itemPhotos: this.data.itemPhotos.concat(added).slice(0, 6),
          busy: true,
          tipText: '正在识别物品包装…',
        });
        const data = app.getData();
        try {
          const { result } = await ocr.recognizeImage(firstPath, 'package', data.settings, data.locations, data.tags);
          const idx = result.suggestedLocationId
            ? Math.max(0, this.data.locationOptions.findIndex((o) => o.id === result.suggestedLocationId))
            : this.data.locationIdx;
          const nextTags = result.suggestedTagIds || [];
          this.setData({
            itemName: result.name !== '未识别物品' ? result.name : this.data.itemName,
            itemBrand: result.brand || this.data.itemBrand,
            itemSpec: result.spec || this.data.itemSpec,
            itemBarcode: result.barcode || this.data.itemBarcode,
            itemPrice: result.price ? String(result.price) : this.data.itemPrice,
            itemProdDate: result.productionDate || this.data.itemProdDate,
            itemExpDate: result.expiryDate || this.data.itemExpDate,
            itemLocId: result.suggestedLocationId || this.data.itemLocId,
            locationIdx: idx,
            itemTagIds: nextTags,
            tags: this.data.tags.map((t) => Object.assign({}, t, { selected: nextTags.includes(t.id) })),
            itemOcrText: result.rawText || '',
            tipText: '识别完成，请核对后存入位置',
          });
        } catch (err) {
          this.setData({ tipText: err.message });
        } finally {
          this.setData({ busy: false });
        }
      },
    });
  },

  removeItemPhoto(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ itemPhotos: this.data.itemPhotos.filter((p) => p.id !== id) });
  },

  previewItemPhoto(e) {
    const idx = Number(e.currentTarget.dataset.idx) || 0;
    const urls = this.data.itemPhotos.map((p) => p.path).filter(Boolean);
    if (urls.length > 0) wx.previewImage({ current: urls[idx] || urls[0], urls });
  },

  chooseReceiptImage(e) {
    const task = e.currentTarget.dataset.task || 'receipt';
    const remain = Math.max(1, 6 - this.data.purPhotos.length);
    wx.chooseMedia({
      count: remain,
      mediaType: ['image'],
      sourceType: task === 'order' ? ['album', 'camera'] : ['camera', 'album'],
      success: async (res) => {
        const files = res.tempFiles || [];
        if (files.length === 0) return;
        this.setData({ busy: true, tipText: `正在保存并识别 ${files.length} 张凭证…` });
        const data = app.getData();
        const addedPhotos = [];
        const mergedLines = this.data.lines.slice();
        const rawParts = this.data.purOcrText ? [this.data.purOcrText] : [];
        let latestMerchant = this.data.merchant;
        let latestPlatform = this.data.platform;
        let latestDate = this.data.purchasedAt;
        let totalAcc = Number(this.data.totalAmount) || 0;
        let discountAcc = Number(this.data.discountAmount) || 0;
        const warnings = [];

        try {
          for (let i = 0; i < files.length; i++) {
            const tempPath = files[i].tempFilePath;
            const saved = await storage.saveLocalPhoto(tempPath);
            addedPhotos.push({ id: saved.photoId, path: saved.path });
            this.setData({ tipText: `正在识别第 ${i + 1}/${files.length} 张凭证…` });
            try {
              const { result } = await ocr.recognizeImage(tempPath, task, data.settings, data.locations, data.tags);
              if ((!latestMerchant || latestMerchant === '未识别商家') && result.merchant) latestMerchant = result.merchant;
              if (result.platform) latestPlatform = result.platform;
              if (result.purchasedAt) latestDate = result.purchasedAt;
              if (result.discountAmount) discountAcc = core.roundMoney(discountAcc + result.discountAmount);
              totalAcc = core.roundMoney(totalAcc + (result.totalAmount || 0));
              if (result.items) mergedLines.push.apply(mergedLines, result.items);
              if (result.rawText) rawParts.push(result.rawText);
              if (result.warnings && result.warnings.length > 0) warnings.push.apply(warnings, result.warnings);
            } catch (err) {
              warnings.push(err.message);
            }
          }
          const calc = this.recalcSubtotal(mergedLines);
          this.setData({
            purPhotos: this.data.purPhotos.concat(addedPhotos).slice(0, 6),
            merchant: latestMerchant || '未识别商家',
            platform: latestPlatform || '',
            purchasedAt: latestDate || core.todayISO(),
            discountAmount: discountAcc > 0 ? String(discountAcc) : '',
            totalAmount: totalAcc > 0 ? String(totalAcc) : '',
            purOcrText: rawParts.join('\n---\n'),
            lines: calc.lines,
            checkedSubtotal: calc.checkedSubtotal,
            tipText: warnings.length > 0 ? warnings.join('；') : `已识别共 ${calc.lines.length} 条商品`,
          });
        } finally {
          this.setData({ busy: false });
        }
      },
    });
  },

  removePurPhoto(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ purPhotos: this.data.purPhotos.filter((p) => p.id !== id) });
  },

  previewPurPhoto(e) {
    const idx = Number(e.currentTarget.dataset.idx) || 0;
    const urls = this.data.purPhotos.map((p) => p.path).filter(Boolean);
    if (urls.length > 0) wx.previewImage({ current: urls[idx] || urls[0], urls });
  },

  fillSampleText() {
    this.setData({ rawOrderText: SAMPLE_TEXT });
    this.parseText(SAMPLE_TEXT);
  },

  onParseTextBtn() {
    this.parseText(this.data.rawOrderText);
  },

  parseText(src) {
    if (!src || !src.trim()) {
      app.toast('请先粘贴订单文字');
      return;
    }
    const data = app.getData();
    const result = core.parseReceiptOrOrderText(src, data.locations, data.tags);
    const calc = this.recalcSubtotal(result.items || []);
    this.setData({
      merchant: result.merchant,
      platform: result.platform || '',
      purchasedAt: result.purchasedAt,
      discountAmount: result.discountAmount ? String(result.discountAmount) : '',
      totalAmount: result.totalAmount ? String(result.totalAmount) : '',
      purOcrText: result.rawText,
      lines: calc.lines,
      checkedSubtotal: calc.checkedSubtotal,
      tipText: (result.warnings && result.warnings.join('；')) || `已拆解 ${calc.lines.length} 条商品`,
    });
    app.toast(`拆解出 ${calc.lines.length} 条`, 'success');
  },

  addLine() {
    const next = this.data.lines.concat([{
      id: core.createId('pli'),
      name: '',
      quantity: 1,
      unit: '件',
      unitPrice: 0,
      subtotal: 0,
      suggestedLocationId: this.data.itemLocId,
      suggestedTagIds: [],
      addToInventory: true,
      checked: true,
    }]);
    this.setData(this.recalcSubtotal(next));
  },

  onLineField(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const field = e.currentTarget.dataset.field;
    const val = e.detail.value;
    const next = this.data.lines.slice();
    const line = Object.assign({}, next[idx]);
    if (field === 'quantity' || field === 'unitPrice') {
      line[field] = Number(val) || 0;
      line.subtotal = core.roundMoney((Number(line.quantity) || 0) * (Number(line.unitPrice) || 0));
    } else if (field === 'subtotal') {
      line.subtotal = Number(val) || 0;
    } else {
      line[field] = val;
    }
    next[idx] = line;
    this.setData(this.recalcSubtotal(next));
  },

  toggleLineCheck(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const next = this.data.lines.slice();
    next[idx] = Object.assign({}, next[idx], { checked: !next[idx].checked });
    this.setData(this.recalcSubtotal(next));
  },

  toggleLineInv(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const next = this.data.lines.slice();
    next[idx] = Object.assign({}, next[idx], { addToInventory: !next[idx].addToInventory });
    this.setData(this.recalcSubtotal(next));
  },

  onLineLocPick(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const opt = this.data.locationOptions[Number(e.detail.value)];
    if (!opt) return;
    const next = this.data.lines.slice();
    next[idx] = Object.assign({}, next[idx], { suggestedLocationId: opt.id });
    this.setData(this.recalcSubtotal(next));
  },

  removeLine(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const next = this.data.lines.filter((_, i) => i !== idx);
    this.setData(this.recalcSubtotal(next));
  },

  saveItem() {
    if (!this.data.itemName.trim()) {
      app.toast('请填写物品名称');
      return;
    }
    const photoIds = this.data.itemPhotos.map((p) => p.id);
    app.addItem({
      name: this.data.itemName,
      locationId: this.data.itemLocId,
      tagIds: this.data.itemTagIds,
      quantity: Number(this.data.itemQty) > 0 ? Number(this.data.itemQty) : 1,
      unit: this.data.itemUnit || '件',
      price: this.data.itemPrice !== '' ? Number(this.data.itemPrice) : undefined,
      brand: this.data.itemBrand || undefined,
      spec: this.data.itemSpec || undefined,
      barcode: (this.data.itemBarcode || '').trim() || undefined,
      productionDate: this.data.itemProdDate || undefined,
      expiryDate: this.data.itemExpDate || undefined,
      purchaseDate: core.todayISO(),
      photoIds,
      ocrText: this.data.itemOcrText || undefined,
      note: this.data.itemNote || undefined,
      status: 'in_stock',
    });
    this.setData({
      itemPhotos: [],
      itemName: '',
      itemPrice: '',
      itemBrand: '',
      itemSpec: '',
      itemBarcode: '',
      itemProdDate: '',
      itemExpDate: '',
      itemNote: '',
      itemOcrText: '',
      tipText: '',
    });
    app.toast('已存入位置', 'success');
    wx.switchTab({ url: '/pages/locations/index' });
  },

  savePurchase() {
    const valid = this.data.lines.filter((l) => l.checked && l.name && l.name.trim());
    const finalTotal =
      this.data.totalAmount !== '' && Number(this.data.totalAmount) > 0
        ? Number(this.data.totalAmount)
        : Math.max(0, Number(this.data.checkedSubtotal) - (Number(this.data.discountAmount) || 0));

    if (valid.length === 0 && finalTotal <= 0) {
      app.toast('请至少识别或录入一条商品');
      return;
    }
    const photoIds = this.data.purPhotos.map((p) => p.id);
    const sourceType =
      this.data.mode === 'receipt' ? 'receipt' : this.data.mode === 'order' ? (photoIds.length > 0 ? 'order' : 'text') : 'manual';

    const { addedItemCount } = app.savePurchase({
      sourceType,
      merchant: this.data.merchant || '日常采购',
      platform: this.data.platform || undefined,
      purchasedAt: this.data.purchasedAt,
      totalAmount: finalTotal,
      discountAmount: Number(this.data.discountAmount) || 0,
      items: valid,
      photoIds,
      ocrText: this.data.purOcrText || undefined,
      note: this.data.purNote || undefined,
      fallbackLocationId: this.data.itemLocId,
    });
    this.setData({
      purPhotos: [],
      merchant: '',
      totalAmount: '',
      discountAmount: '',
      lines: [],
      checkedSubtotal: '0.00',
      rawOrderText: '',
      purOcrText: '',
      purNote: '',
      tipText: '',
    });
    app.toast(addedItemCount > 0 ? `已入账并入库${addedItemCount}件` : '已入账统计', 'success');
    wx.switchTab({ url: '/pages/purchases/index' });
  },
});
