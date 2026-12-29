const core = require('../../utils/core');
const app = getApp();

const TYPE_META = {
  buy: { label: '待买', bg: 'rgba(118,81,199,0.12)', color: '#7651c7' },
  todo: { label: '待办', bg: 'rgba(9,131,64,0.12)', color: '#098340' },
  note: { label: '备忘', bg: 'rgba(153,98,0,0.12)', color: '#996200' },
};

Page({
  data: {
    summary: { pendingBuy: 0, pendingTodo: 0, pendingNote: 0, pendingTotal: 0, completedCount: 0, estimatedText: '0' },
    filterType: 'all',
    newType: 'buy',
    newTitle: '',
    showMore: false,
    newQty: '1',
    newUnit: '件',
    newPrice: '',
    newDue: '',
    newPriority: 'normal',
    newLocIdx: 0,
    newNote: '',
    locationOptions: [],
    pendingList: [],
    doneList: [],
    completedBuyCount: 0,
    completedBuyEstimate: '0.00',
    showDone: true,
    // Edit Modal
    showEditModal: false,
    editId: '',
    editType: 'buy',
    editTitle: '',
    editQty: '1',
    editUnit: '件',
    editPrice: '',
    editDue: '',
    editPriority: 'normal',
    editLocIdx: 0,
    editNote: '',
    // Convert Modal
    showConvertModal: false,
    convertMerchant: '计划单采买',
    convertAddToInv: true,
    completedBuyItems: [],
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const data = app.getData();
    const plans = data.plans || [];
    const summaryRaw = core.summarizePlans(plans);
    const today = core.todayISO();
    const flat = core.flattenLocationTree(data.locations);
    const locationOptions = [{ id: '', label: '不关联位置' }].concat(
      flat.map((f) => ({ id: f.location.id, label: f.pathText }))
    );

    const decorate = (p) => {
      const meta = TYPE_META[p.type] || TYPE_META.note;
      const qty = p.quantity && p.quantity > 0 ? p.quantity : 1;
      const subText =
        p.type === 'buy' && p.quantity
          ? `${p.quantity}${p.unit || '件'}${p.estimatedPrice ? ` · 约¥${core.roundMoney(p.estimatedPrice * qty).toFixed(1)}` : ''}`
          : '';
      return Object.assign({}, p, {
        typeLabel: meta.label,
        typeBg: meta.bg,
        typeColor: meta.color,
        subText,
        pathText: p.locationId ? core.formatLocationPath(data.locations, p.locationId) : '',
        dueLabel: !p.dueDate ? '' : p.dueDate < today && !p.completed ? `逾期 ${p.dueDate.slice(5)}` : p.dueDate === today ? '今天' : p.dueDate.slice(5),
        dueClass: !p.dueDate ? '' : p.dueDate < today && !p.completed ? 'pill-expired' : p.dueDate === today ? 'pill-soon' : 'pill-ok',
      });
    };

    const ft = this.data.filterType;
    const pendingList = plans
      .filter((p) => !p.completed && (ft === 'all' || p.type === ft))
      .sort((a, b) => {
        if ((a.priority === 'high') !== (b.priority === 'high')) return a.priority === 'high' ? -1 : 1;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      })
      .map(decorate);

    const doneList = plans
      .filter((p) => p.completed && (ft === 'all' || p.type === ft))
      .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''))
      .map(decorate);

    const completedBuys = plans.filter((p) => p.completed && p.type === 'buy');
    const buyEst = completedBuys.reduce(
      (s, p) => s + (Number(p.estimatedPrice) || 0) * (p.quantity && p.quantity > 0 ? p.quantity : 1),
      0
    );

    this.setData({
      summary: Object.assign({}, summaryRaw, { estimatedText: String(Math.round(summaryRaw.estimatedBuyTotal)) }),
      locationOptions,
      pendingList,
      doneList,
      completedBuyCount: completedBuys.length,
      completedBuyEstimate: core.roundMoney(buyEst).toFixed(2),
      completedBuyItems: completedBuys.map((p) => ({
        id: p.id,
        title: p.title,
        qty: p.quantity && p.quantity > 0 ? p.quantity : 1,
        priceText: p.estimatedPrice ? `¥${core.roundMoney(p.estimatedPrice * (p.quantity || 1)).toFixed(2)}` : '未填价',
      })),
    });
  },

  noop() {},

  setNewType(e) {
    this.setData({ newType: e.currentTarget.dataset.type });
  },

  setFilter(e) {
    this.setData({ filterType: e.currentTarget.dataset.filter });
    this.refresh();
  },

  onField(e) {
    this.setData({ [e.currentTarget.dataset.field]: e.detail.value });
  },

  toggleMore() {
    this.setData({ showMore: !this.data.showMore });
  },

  togglePriority() {
    this.setData({ newPriority: this.data.newPriority === 'high' ? 'normal' : 'high' });
  },

  pickLoc(e) {
    this.setData({ newLocIdx: Number(e.detail.value) });
  },

  addPlan() {
    const title = (this.data.newTitle || '').trim();
    if (!title) {
      app.toast('先输入要买什么或做什么');
      return;
    }
    const locOpt = this.data.locationOptions[this.data.newLocIdx];
    const t = this.data.newType;
    app.addPlan({
      type: t,
      title,
      priority: this.data.newPriority,
      dueDate: this.data.newDue || undefined,
      quantity: t === 'buy' && Number(this.data.newQty) > 0 ? Number(this.data.newQty) : undefined,
      unit: t === 'buy' ? this.data.newUnit || '件' : undefined,
      estimatedPrice: t === 'buy' && this.data.newPrice !== '' ? Number(this.data.newPrice) : undefined,
      locationId: (locOpt && locOpt.id) || undefined,
      note: (this.data.newNote || '').trim() || undefined,
    });
    this.setData({
      newTitle: '',
      newQty: '1',
      newPrice: '',
      newDue: '',
      newPriority: 'normal',
      newLocIdx: 0,
      newNote: '',
      showMore: false,
    });
    this.refresh();
    app.toast('已加入计划单', 'success');
  },

  toggleItem(e) {
    app.togglePlan(e.currentTarget.dataset.id);
    this.refresh();
  },

  openEditPlan(e) {
    const id = e.currentTarget.dataset.id;
    const plan = (app.getData().plans || []).find((p) => p.id === id);
    if (!plan) return;
    const locIdx = Math.max(
      0,
      this.data.locationOptions.findIndex((o) => o.id === (plan.locationId || ''))
    );
    this.setData({
      showEditModal: true,
      editId: plan.id,
      editType: plan.type || 'buy',
      editTitle: plan.title || '',
      editQty: String(plan.quantity || 1),
      editUnit: plan.unit || '件',
      editPrice: plan.estimatedPrice !== undefined ? String(plan.estimatedPrice) : '',
      editDue: plan.dueDate || '',
      editPriority: plan.priority || 'normal',
      editLocIdx: locIdx,
      editNote: plan.note || '',
    });
  },

  closeEditModal() {
    this.setData({ showEditModal: false });
  },

  setEditType(e) {
    this.setData({ editType: e.currentTarget.dataset.type });
  },

  toggleEditPriority() {
    this.setData({ editPriority: this.data.editPriority === 'high' ? 'normal' : 'high' });
  },

  pickEditLoc(e) {
    this.setData({ editLocIdx: Number(e.detail.value) });
  },

  saveEditPlan() {
    const title = (this.data.editTitle || '').trim();
    if (!title) {
      app.toast('内容不能为空');
      return;
    }
    const locOpt = this.data.locationOptions[this.data.editLocIdx];
    const t = this.data.editType;
    app.updatePlan(this.data.editId, {
      type: t,
      title,
      priority: this.data.editPriority,
      dueDate: this.data.editDue || undefined,
      quantity: t === 'buy' && Number(this.data.editQty) > 0 ? Number(this.data.editQty) : undefined,
      unit: t === 'buy' ? this.data.editUnit || '件' : undefined,
      estimatedPrice: t === 'buy' && this.data.editPrice !== '' ? Number(this.data.editPrice) : undefined,
      locationId: (locOpt && locOpt.id) || undefined,
      note: (this.data.editNote || '').trim() || undefined,
    });
    this.setData({ showEditModal: false });
    this.refresh();
    app.toast('已更新计划', 'success');
  },

  deleteEditingPlan() {
    const id = this.data.editId;
    if (!id) return;
    app.deletePlan(id);
    this.setData({ showEditModal: false });
    this.refresh();
    app.toast('已删除');
  },

  removeItem(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除计划',
      content: '确认删除这条计划记录？',
      confirmColor: '#c63636',
      success: (res) => {
        if (res.confirm) {
          app.deletePlan(id);
          this.refresh();
        }
      },
    });
  },

  toggleDoneFold() {
    this.setData({ showDone: !this.data.showDone });
  },

  clearDone() {
    app.clearCompletedPlans();
    this.refresh();
    app.toast('已清空已完成');
  },

  openConvertModal() {
    if (this.data.completedBuyCount === 0) return;
    this.setData({ showConvertModal: true, convertMerchant: '计划单采买', convertAddToInv: true });
  },

  closeConvertModal() {
    this.setData({ showConvertModal: false });
  },

  toggleConvertInv(e) {
    this.setData({ convertAddToInv: Boolean(e.detail.value) });
  },

  confirmConvertBuys() {
    const data = app.getData();
    const buys = (data.plans || []).filter((p) => p.completed && p.type === 'buy');
    if (buys.length === 0) return;
    const lines = buys.map((p) => {
      const qty = p.quantity && p.quantity > 0 ? p.quantity : 1;
      const up = p.estimatedPrice && p.estimatedPrice > 0 ? p.estimatedPrice : 0;
      return {
        id: core.createId('pli'),
        name: p.title,
        quantity: qty,
        unit: p.unit || '件',
        unitPrice: up,
        subtotal: core.roundMoney(qty * up),
        suggestedLocationId: p.locationId,
        suggestedTagIds: p.tagIds || [],
        addToInventory: this.data.convertAddToInv,
        checked: true,
      };
    });
    const total = core.roundMoney(lines.reduce((s, l) => s + l.subtotal, 0));
    const { addedItemCount } = app.savePurchase({
      sourceType: 'manual',
      merchant: (this.data.convertMerchant || '').trim() || '计划单采买',
      purchasedAt: core.todayISO(),
      totalAmount: total,
      items: lines,
      note: '由计划单已买清单转入',
      fallbackLocationId: (data.locations[0] && data.locations[0].id) || '',
    });
    buys.forEach((p) => app.deletePlan(p.id));
    this.setData({ showConvertModal: false });
    this.refresh();
    app.toast(addedItemCount > 0 ? `已入账并入库 ${addedItemCount} 件` : '已转入采购统计', 'success');
    wx.switchTab({ url: '/pages/purchases/index' });
  },
});
