const core = require('../../utils/core');
const storage = require('../../utils/storage');
const app = getApp();

const SOURCE_LABELS = {
  receipt: '纸质小票',
  order: '订单截图',
  text: '文字拆解',
  manual: '手动录入',
};

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(monthKey, delta) {
  const parts = monthKey.split('-').map(Number);
  const d = new Date(parts[0], parts[1] - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

Page({
  data: {
    period: 'recent3',
    anchorMonth: currentMonthKey(),
    insightTab: 'location', // location | merchant | tag | top
    stats: null,
    purchases: [],
    expandedId: '',
    locationOptions: [],
    // Edit Purchase Modal
    showEditPur: false,
    editPurId: '',
    editMerchant: '',
    editPlatform: '',
    editDate: '',
    editDiscount: '',
    editTotal: '',
    editNote: '',
    editLines: [],
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const data = app.getData();
    const statsRaw = core.computePurchaseStats(
      data.purchases,
      data.items,
      data.locations,
      data.tags,
      this.data.period,
      this.data.anchorMonth
    );

    const maxTrend = Math.max.apply(null, statsRaw.trend.map((t) => t.amount).concat([1]));
    const trend = statsRaw.trend.map((t) =>
      Object.assign({}, t, {
        barPct: t.amount > 0 ? Math.max(10, Math.round((t.amount / maxTrend) * 100)) : 3,
        amountInt: Math.round(t.amount),
      })
    );
    const byLocation = statsRaw.byLocation.slice(0, 6).map((d) =>
      Object.assign({}, d, { amountText: d.amount.toFixed(2) })
    );
    const byMerchant = statsRaw.byMerchant.slice(0, 6).map((d) =>
      Object.assign({}, d, { amountText: d.amount.toFixed(2) })
    );
    const byTag = (statsRaw.byTag || []).slice(0, 6).map((d) =>
      Object.assign({}, d, { amountText: d.amount.toFixed(2) })
    );
    const frequentItems = (statsRaw.frequentItems || []).slice(0, 6).map((fi, idx) =>
      Object.assign({}, fi, {
        rank: idx + 1,
        avgText: fi.avgPrice.toFixed(2),
        totalText: fi.totalAmount.toFixed(2),
      })
    );

    const { records } = core.filterPurchasesByPeriod(data.purchases, this.data.period, this.data.anchorMonth);
    const purchases = records
      .sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt))
      .map((p) => {
        const photoPaths = storage.getPhotoPaths(core.getPurchasePhotoIds(p));
        return Object.assign({}, p, {
          sourceLabel: SOURCE_LABELS[p.sourceType] || '手动',
          totalText: p.totalAmount.toFixed(2),
          photoCount: photoPaths.length,
          photoPaths,
          lines: (p.items || []).map((l) =>
            Object.assign({}, l, {
              unitPriceText: (Number(l.unitPrice) || 0).toFixed(2),
              subtotalText: (Number(l.subtotal) || 0).toFixed(2),
            })
          ),
        });
      });

    const flat = core.flattenLocationTree(data.locations);
    const locationOptions = flat.map((f) => ({ id: f.location.id, label: f.pathText }));
    const invPct = statsRaw.lineItemCount > 0
      ? Math.round((statsRaw.inventoriedCount / statsRaw.lineItemCount) * 100)
      : 0;

    this.setData({
      stats: {
        periodLabel: statsRaw.periodLabel,
        totalText: statsRaw.totalAmount.toFixed(2),
        discountText: statsRaw.totalDiscount.toFixed(2),
        orderCount: statsRaw.orderCount,
        lineItemCount: statsRaw.lineItemCount,
        totalUnits: statsRaw.totalUnits,
        avgText: statsRaw.avgOrderAmount.toFixed(0),
        inventoriedCount: statsRaw.inventoriedCount,
        invPct,
        trend,
        byLocation,
        byMerchant,
        byTag,
        frequentItems,
      },
      purchases,
      locationOptions,
    });
  },

  noop() {},

  setPeriod(e) {
    this.setData({ period: e.currentTarget.dataset.period });
    this.refresh();
  },

  shiftPeriod(e) {
    const dir = Number(e.currentTarget.dataset.dir) || 0;
    const step = this.data.period === 'year' ? dir * 12 : dir;
    this.setData({ anchorMonth: shiftMonth(this.data.anchorMonth, step) });
    this.refresh();
  },

  setInsightTab(e) {
    this.setData({ insightTab: e.currentTarget.dataset.tab });
  },

  toggleExpand(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ expandedId: this.data.expandedId === id ? '' : id });
  },

  previewReceiptPhotos(e) {
    const id = e.currentTarget.dataset.id;
    const pur = this.data.purchases.find((p) => p.id === id);
    if (!pur || !pur.photoPaths || pur.photoPaths.length === 0) return;
    wx.previewImage({ current: pur.photoPaths[0], urls: pur.photoPaths });
  },

  assignLineToLocation(e) {
    const purchaseId = e.currentTarget.dataset.pur;
    const lineId = e.currentTarget.dataset.line;
    const opt = this.data.locationOptions[Number(e.detail.value)];
    if (!opt) return;
    app.addPurchaseLineToInventory(purchaseId, lineId, opt.id);
    this.refresh();
    app.toast('已收入位置', 'success');
  },

  openEditPurchase(e) {
    const id = e.currentTarget.dataset.id;
    const pur = (app.getData().purchases || []).find((p) => p.id === id);
    if (!pur) return;
    this.setData({
      showEditPur: true,
      editPurId: pur.id,
      editMerchant: pur.merchant || '',
      editPlatform: pur.platform || '',
      editDate: pur.purchasedAt || core.todayISO(),
      editDiscount: pur.discountAmount ? String(pur.discountAmount) : '',
      editTotal: String(pur.totalAmount),
      editNote: pur.note || '',
      editLines: (pur.items || []).map((l) => Object.assign({}, l)),
    });
  },

  closeEditPur() {
    this.setData({ showEditPur: false });
  },

  onEditField(e) {
    this.setData({ [e.currentTarget.dataset.field]: e.detail.value });
  },

  onEditLineField(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const field = e.currentTarget.dataset.field;
    const val = e.detail.value;
    const lines = this.data.editLines.slice();
    const line = Object.assign({}, lines[idx]);
    if (field === 'quantity' || field === 'unitPrice') {
      line[field] = Number(val) || 0;
      line.subtotal = core.roundMoney((Number(line.quantity) || 0) * (Number(line.unitPrice) || 0));
    } else if (field === 'subtotal') {
      line.subtotal = Number(val) || 0;
    } else {
      line[field] = val;
    }
    lines[idx] = line;
    this.setData({ editLines: lines });
  },

  addEditLine() {
    this.setData({
      editLines: this.data.editLines.concat([{
        id: core.createId('pli'),
        name: '',
        quantity: 1,
        unit: '件',
        unitPrice: 0,
        subtotal: 0,
        checked: true,
      }]),
    });
  },

  removeEditLine(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    this.setData({ editLines: this.data.editLines.filter((_, i) => i !== idx) });
  },

  saveEditPurchase() {
    const merchant = (this.data.editMerchant || '').trim();
    if (!merchant) {
      app.toast('请填写商家名称');
      return;
    }
    const cleanLines = this.data.editLines.filter((l) => l.name && l.name.trim());
    const subSum = core.roundMoney(cleanLines.reduce((s, l) => s + (Number(l.subtotal) || 0), 0));
    const disc = Number(this.data.editDiscount) || 0;
    const total = this.data.editTotal !== '' ? Number(this.data.editTotal) : Math.max(0, subSum - disc);
    app.updatePurchase(this.data.editPurId, {
      merchant,
      platform: (this.data.editPlatform || '').trim() || undefined,
      purchasedAt: this.data.editDate,
      discountAmount: disc > 0 ? disc : undefined,
      totalAmount: total,
      note: (this.data.editNote || '').trim() || undefined,
      items: cleanLines,
    });
    this.setData({ showEditPur: false });
    this.refresh();
    app.toast('已更新账单', 'success');
  },

  deletePurchase(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '移入回收站',
      content: '确认将该笔采购账单移入回收站？（已入库物品会保留，可在我的 → 回收站恢复）',
      confirmColor: '#c63636',
      success: (res) => {
        if (res.confirm) {
          app.deletePurchase(id);
          this.refresh();
          app.toast('已移入回收站');
        }
      },
    });
  },

  copyCsv() {
    const csv = core.exportPurchasesToCsv(this.data.purchases);
    wx.setClipboardData({ data: csv });
  },
});
