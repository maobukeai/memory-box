import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ListChecks,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  PlanItem,
  PlanPriority,
  PlanType,
  createId,
  formatLocationPath,
  roundMoney,
  summarizePlans,
  todayISO,
} from '@memory-box/core';
import { useApp } from '../store';
import { LocationPickerModal, ModalSheet, TagPicker } from '../components/UiParts';

const TYPE_LABELS: Record<PlanType, string> = {
  buy: '待买',
  todo: '待办',
  note: '备忘',
};

export const PlansView: React.FC<{ onGoPurchases?: () => void }> = ({ onGoPurchases }) => {
  const {
    data,
    addPlan,
    updatePlan,
    togglePlan,
    deletePlan,
    clearCompletedPlans,
    savePurchase,
    addTag,
    toast,
  } = useApp();

  const plans = data.plans ?? [];
  const summary = useMemo(() => summarizePlans(plans), [plans]);

  const [filterType, setFilterType] = useState<'all' | PlanType>('all');
  const [newType, setNewType] = useState<PlanType>('buy');
  const [newTitle, setNewTitle] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [newQty, setNewQty] = useState('1');
  const [newUnit, setNewUnit] = useState('件');
  const [newPrice, setNewPrice] = useState('');
  const [newDue, setNewDue] = useState('');
  const [newPriority, setNewPriority] = useState<PlanPriority>('normal');
  const [newLocId, setNewLocId] = useState('');
  const [newTagIds, setNewTagIds] = useState<string[]>([]);
  const [newNote, setNewNote] = useState('');
  const [showCompleted, setShowCompleted] = useState(true);

  const [editing, setEditing] = useState<PlanItem | null>(null);
  const [pickingLocFor, setPickingLocFor] = useState<'new' | 'edit' | null>(null);
  const [showConvert, setShowConvert] = useState(false);
  const [convertMerchant, setConvertMerchant] = useState('计划单采买');
  const [convertAddToInv, setConvertAddToInv] = useState(true);

  const today = todayISO();

  const visiblePending = useMemo(() => {
    return plans
      .filter((p) => !p.completed && (filterType === 'all' || p.type === filterType))
      .sort((a, b) => {
        if ((a.priority === 'high') !== (b.priority === 'high')) return a.priority === 'high' ? -1 : 1;
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [plans, filterType]);

  const visibleDone = useMemo(() => {
    return plans
      .filter((p) => p.completed && (filterType === 'all' || p.type === filterType))
      .sort((a, b) => (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt));
  }, [plans, filterType]);

  const completedBuyPlans = useMemo(
    () => plans.filter((p) => p.completed && p.type === 'buy'),
    [plans]
  );

  const completedBuyEstimate = useMemo(
    () =>
      roundMoney(
        completedBuyPlans.reduce(
          (s, p) => s + (p.estimatedPrice ?? 0) * (p.quantity && p.quantity > 0 ? p.quantity : 1),
          0
        )
      ),
    [completedBuyPlans]
  );

  const handleQuickAdd = () => {
    const title = newTitle.trim();
    if (!title) {
      toast('先写下要买什么或做什么吧', 'error');
      return;
    }
    addPlan({
      type: newType,
      title,
      priority: newPriority,
      dueDate: newDue || undefined,
      quantity: newType === 'buy' && Number(newQty) > 0 ? Number(newQty) : undefined,
      unit: newType === 'buy' ? newUnit.trim() || '件' : undefined,
      estimatedPrice:
        newType === 'buy' && newPrice.trim() !== '' && Number(newPrice) >= 0 ? Number(newPrice) : undefined,
      locationId: newLocId || undefined,
      tagIds: newTagIds.length > 0 ? newTagIds : undefined,
      note: newNote.trim() || undefined,
    });
    setNewTitle('');
    setNewQty('1');
    setNewPrice('');
    setNewDue('');
    setNewPriority('normal');
    setNewLocId('');
    setNewTagIds([]);
    setNewNote('');
    setShowMore(false);
    toast(`已加入${TYPE_LABELS[newType]}`, 'success');
  };

  const handleConvertBuyToPurchase = async () => {
    if (completedBuyPlans.length === 0) return;
    const lines = completedBuyPlans.map((p) => {
      const qty = p.quantity && p.quantity > 0 ? p.quantity : 1;
      const up = p.estimatedPrice && p.estimatedPrice > 0 ? p.estimatedPrice : 0;
      return {
        id: createId('pli'),
        name: p.title,
        quantity: qty,
        unit: p.unit || '件',
        unitPrice: up,
        subtotal: roundMoney(qty * up),
        suggestedLocationId: p.locationId,
        suggestedTagIds: p.tagIds ?? [],
        addToInventory: convertAddToInv,
        checked: true,
      };
    });
    const total = roundMoney(lines.reduce((s, l) => s + l.subtotal, 0));
    const { addedItemCount } = await savePurchase({
      sourceType: 'manual',
      merchant: convertMerchant.trim() || '计划单采买',
      purchasedAt: todayISO(),
      totalAmount: total,
      items: lines,
      note: '由计划单「已买清单」转入',
      fallbackLocationId: data.locations[0]?.id || '',
    });
    for (const p of completedBuyPlans) deletePlan(p.id);
    setShowConvert(false);
    toast(
      addedItemCount > 0 ? `已入账并同步放入 ${addedItemCount} 件物品` : '已转入采购统计',
      'success'
    );
    onGoPurchases?.();
  };

  const renderPlanRow = (p: PlanItem) => {
    const overdue = !p.completed && p.dueDate && p.dueDate < today;
    const dueToday = !p.completed && p.dueDate === today;
    const parts: string[] = [TYPE_LABELS[p.type]];
    if (p.type === 'buy' && p.quantity) {
      parts.push(
        `${p.quantity}${p.unit || '件'}${p.estimatedPrice ? ` · 约¥${roundMoney(p.estimatedPrice * p.quantity).toFixed(1)}` : ''}`
      );
    }
    if (p.locationId) {
      parts.push(formatLocationPath(data.locations, p.locationId));
    }

    return (
      <div key={p.id} className="plan-row">
        <button
          type="button"
          className={`plan-check ${p.completed ? 'checked' : ''} ${!p.completed && p.priority === 'high' ? 'high' : ''}`}
          onClick={() => togglePlan(p.id)}
          aria-label={p.completed ? '取消完成' : '标记完成'}
        >
          {p.completed && <Check size={12} strokeWidth={3} />}
        </button>
        <button
          type="button"
          style={{ flex: 1, minWidth: 0, textAlign: 'left', padding: 0 }}
          onClick={() => setEditing(p)}
        >
          <div className={`plan-title ${p.completed ? 'done' : ''}`}>{p.title}</div>
          <div className="plan-meta num">
            <span className="truncate">{parts.join(' · ')}</span>
            {p.dueDate && (
              <span
                style={{
                  color: overdue ? 'var(--danger)' : dueToday ? 'var(--amber)' : 'var(--ink-3)',
                  fontWeight: overdue || dueToday ? 600 : 400,
                }}
              >
                {overdue ? `逾期 ${p.dueDate.slice(5)}` : dueToday ? '今天' : p.dueDate.slice(5)}
              </span>
            )}
          </div>
          {p.note && <div className="muted-sm" style={{ fontSize: 11, marginTop: 2 }}>{p.note}</div>}
        </button>
      </div>
    );
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">计划</h1>
          <div className="page-meta num">
            {summary.pendingBuy} 待买{summary.estimatedBuyTotal > 0 ? `（约 ¥${Math.round(summary.estimatedBuyTotal)}）` : ''} · {summary.pendingTodo} 待办 · {summary.pendingNote} 备忘
          </div>
        </div>
      </div>

      {/* Quick-add composer */}
      <div className="card mb-3">
        <div className="segmented mb-2" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {(['buy', 'todo', 'note'] as PlanType[]).map((t) => (
            <button
              key={t}
              type="button"
              className={newType === t ? 'active' : ''}
              onClick={() => setNewType(t)}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="row-center">
          <input
            className="input"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={
              newType === 'buy'
                ? '添加待买，如：抽纸、橄榄油…'
                : newType === 'todo'
                  ? '添加待办，如：整理衣柜换季箱…'
                  : '随手记一条备忘或尺寸参数…'
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleQuickAdd();
              }
            }}
          />
          <button
            type="button"
            className={`btn-icon ${showMore ? 'active' : ''}`}
            style={{ width: 'var(--hit-min)', height: 'var(--hit-min)', flexShrink: 0 }}
            onClick={() => setShowMore((v) => !v)}
            aria-label="更多字段"
          >
            <SlidersHorizontal size={16} />
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: 'var(--hit-min)', padding: 0, flexShrink: 0 }}
            onClick={handleQuickAdd}
            aria-label="添加"
          >
            <Plus size={19} />
          </button>
        </div>

        {showMore && (
          <div className="mt-3" style={{ paddingTop: 'var(--space-3)', borderTop: '0.5px solid var(--line)' }}>
            {newType === 'buy' && (
              <div className="form-row-3">
                <div className="field">
                  <label>数量</label>
                  <input className="input num" type="number" step="any" value={newQty} onChange={(e) => setNewQty(e.target.value)} />
                </div>
                <div className="field">
                  <label>单位</label>
                  <input className="input" value={newUnit} onChange={(e) => setNewUnit(e.target.value)} placeholder="件/瓶" />
                </div>
                <div className="field">
                  <label>预计单价</label>
                  <input className="input num" type="number" step="0.01" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="元" />
                </div>
              </div>
            )}

            <div className="form-row">
              <div className="field">
                <label>日期（选填）</label>
                <input className="input num" type="date" value={newDue} onChange={(e) => setNewDue(e.target.value)} />
              </div>
              <div className="field">
                <label>优先级</label>
                <div className="segmented" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <button type="button" className={newPriority === 'normal' ? 'active' : ''} onClick={() => setNewPriority('normal')}>
                    普通
                  </button>
                  <button type="button" className={newPriority === 'high' ? 'active' : ''} onClick={() => setNewPriority('high')}>
                    重要
                  </button>
                </div>
              </div>
            </div>

            <div className="field">
              <label>{newType === 'buy' ? '预计存放位置' : '关联位置（选填）'}</label>
              <button
                type="button"
                className="input picker-trigger"
                onClick={() => setPickingLocFor('new')}
              >
                <span className="truncate">
                  {newLocId ? formatLocationPath(data.locations, newLocId) : '不关联位置'}
                </span>
                <span className="picker-action">选择</span>
              </button>
            </div>

            <div className="field">
              <label>标签</label>
              <TagPicker
                tags={data.tags}
                selectedIds={newTagIds}
                onChange={setNewTagIds}
                onCreateTag={(n) => addTag(n)}
              />
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label>备注</label>
              <input className="input" value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="规格、购买渠道或注意事项" />
            </div>
          </div>
        )}
      </div>

      {/* Filter segmented */}
      <div className="segmented mb-4" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {([
          ['all', `全部 ${summary.pendingTotal}`],
          ['buy', `待买 ${summary.pendingBuy}`],
          ['todo', `待办 ${summary.pendingTodo}`],
          ['note', `备忘 ${summary.pendingNote}`],
        ] as Array<['all' | PlanType, string]>).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`num ${filterType === id ? 'active' : ''}`}
            onClick={() => setFilterType(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {completedBuyPlans.length > 0 && (
        <button type="button" className="plan-convert-bar" style={{ width: '100%' }} onClick={() => setShowConvert(true)}>
          <span className="row-center">
            <span className="status-dot green" />
            <span>
              已勾选 {completedBuyPlans.length} 项待买
              {completedBuyEstimate > 0 ? `（约 ¥${completedBuyEstimate.toFixed(0)}）` : ''}
            </span>
          </span>
          <span className="row-center picker-action">
            转入采购
            <ChevronRight size={14} />
          </span>
        </button>
      )}

      {/* Pending list */}
      {visiblePending.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon"><ListChecks size={22} /></div>
          <p>暂无待处理项<br />在上方输入即可快速记录</p>
        </div>
      ) : (
        <div className="group-card">
          {visiblePending.map(renderPlanRow)}
        </div>
      )}

      {/* Completed */}
      {visibleDone.length > 0 && (
        <div className="mt-4">
          <div className="row-between" style={{ padding: '0 var(--space-2) var(--space-2)' }}>
            <button
              type="button"
              className="row-center muted-sm"
              style={{ fontWeight: 500 }}
              onClick={() => setShowCompleted((v) => !v)}
            >
              已完成（{visibleDone.length}）
              {showCompleted ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <button
              type="button"
              style={{ fontSize: 12, color: 'var(--ink-3)', fontWeight: 500 }}
              onClick={() => {
                clearCompletedPlans();
                toast('已清空已完成项', 'info');
              }}
            >
              清空
            </button>
          </div>
          {showCompleted && (
            <div className="group-card" style={{ opacity: 0.72 }}>
              {visibleDone.map(renderPlanRow)}
            </div>
          )}
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <ModalSheet
          title="编辑计划"
          onClose={() => setEditing(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  deletePlan(editing.id);
                  setEditing(null);
                  toast('已删除', 'info');
                }}
                aria-label="删除"
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => {
                  if (!editing.title.trim()) {
                    toast('内容不能为空', 'error');
                    return;
                  }
                  updatePlan(editing.id, editing);
                  setEditing(null);
                  toast('已保存', 'success');
                }}
              >
                保存
              </button>
            </>
          }
        >
          <div className="segmented mb-3" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            {(['buy', 'todo', 'note'] as PlanType[]).map((t) => (
              <button
                key={t}
                type="button"
                className={editing.type === t ? 'active' : ''}
                onClick={() => setEditing({ ...editing, type: t })}
              >
                {TYPE_LABELS[t]}
              </button>
            ))}
          </div>

          <div className="field">
            <label>内容 *</label>
            <input
              className="input"
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
            />
          </div>

          {editing.type === 'buy' && (
            <div className="form-row-3">
              <div className="field">
                <label>数量</label>
                <input
                  className="input num"
                  type="number"
                  step="any"
                  value={editing.quantity ?? 1}
                  onChange={(e) => setEditing({ ...editing, quantity: Number(e.target.value) || 1 })}
                />
              </div>
              <div className="field">
                <label>单位</label>
                <input
                  className="input"
                  value={editing.unit ?? '件'}
                  onChange={(e) => setEditing({ ...editing, unit: e.target.value })}
                />
              </div>
              <div className="field">
                <label>预计单价</label>
                <input
                  className="input num"
                  type="number"
                  step="0.01"
                  value={editing.estimatedPrice ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      estimatedPrice: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="field">
              <label>日期</label>
              <input
                className="input num"
                type="date"
                value={editing.dueDate ?? ''}
                onChange={(e) => setEditing({ ...editing, dueDate: e.target.value || undefined })}
              />
            </div>
            <div className="field">
              <label>优先级</label>
              <div className="segmented" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <button
                  type="button"
                  className={(editing.priority ?? 'normal') === 'normal' ? 'active' : ''}
                  onClick={() => setEditing({ ...editing, priority: 'normal' })}
                >
                  普通
                </button>
                <button
                  type="button"
                  className={editing.priority === 'high' ? 'active' : ''}
                  onClick={() => setEditing({ ...editing, priority: 'high' })}
                >
                  重要
                </button>
              </div>
            </div>
          </div>

          <div className="field">
            <label>关联位置</label>
            <button
              type="button"
              className="input picker-trigger"
              onClick={() => setPickingLocFor('edit')}
            >
              <span className="truncate">
                {editing.locationId ? formatLocationPath(data.locations, editing.locationId) : '未关联位置'}
              </span>
              <span className="picker-action">更改</span>
            </button>
          </div>

          <div className="field">
            <label>标签</label>
            <TagPicker
              tags={data.tags}
              selectedIds={editing.tagIds ?? []}
              onChange={(next) => setEditing({ ...editing, tagIds: next })}
              onCreateTag={(n) => addTag(n)}
            />
          </div>

          <div className="field">
            <label>备注</label>
            <textarea
              className="textarea"
              style={{ minHeight: 72 }}
              value={editing.note ?? ''}
              onChange={(e) => setEditing({ ...editing, note: e.target.value || undefined })}
            />
          </div>
        </ModalSheet>
      )}

      {showConvert && (
        <ModalSheet
          title="已买项转入采购统计"
          onClose={() => setShowConvert(false)}
          maxHeight="62dvh"
          footer={
            <button type="button" className="btn btn-primary btn-block" onClick={handleConvertBuyToPurchase}>
              <CheckCircle2 size={17} />
              确认入账（{completedBuyPlans.length} 项）
            </button>
          }
        >
          <div className="card-soft mb-3" style={{ fontSize: 13 }}>
            {completedBuyPlans.map((p) => (
              <div key={p.id} className="row-between num" style={{ padding: '4px 0', color: 'var(--ink-2)' }}>
                <span className="truncate">{p.title} ×{p.quantity ?? 1}</span>
                <span>{p.estimatedPrice ? `¥${roundMoney(p.estimatedPrice * (p.quantity ?? 1)).toFixed(2)}` : '未填价'}</span>
              </div>
            ))}
          </div>
          <div className="field">
            <label>商家 / 来源</label>
            <input
              className="input"
              value={convertMerchant}
              onChange={(e) => setConvertMerchant(e.target.value)}
              placeholder="超市 / 盒马 / 京东"
            />
          </div>
          <div className="switch-row">
            <span style={{ fontSize: 13 }}>同时放入对应的存放位置</span>
            <button
              type="button"
              className={`toggle ${convertAddToInv ? 'on' : ''}`}
              onClick={() => setConvertAddToInv((v) => !v)}
            />
          </div>
        </ModalSheet>
      )}

      {pickingLocFor && (
        <LocationPickerModal
          locations={data.locations}
          value={pickingLocFor === 'new' ? newLocId || null : editing?.locationId ?? null}
          allowRoot
          rootLabel="不关联位置"
          onSelect={(id) => {
            if (pickingLocFor === 'new') setNewLocId(id ?? '');
            else if (editing) setEditing({ ...editing, locationId: id ?? undefined });
          }}
          onClose={() => setPickingLocFor(null)}
        />
      )}
    </div>
  );
};
