import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Edit3,
  FileText,
  PackagePlus,
  Receipt,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  PurchaseLineItem,
  PurchaseRecord,
  StatsPeriod,
  computePurchaseStats,
  exportPurchasesToCsv,
  formatLocationPath,
  getPurchasePhotoIds,
} from '@memory-box/core';
import { useApp } from '../store';
import { BreakdownBarList, DonutChart, TrendBarChart } from '../components/Charts';
import { ConfirmSheet, LocationPickerModal, ModalSheet, PhotoThumb, PhotoViewer, TagPicker } from '../components/UiParts';
import { PurchaseEditModal } from '../components/PurchaseEditModal';

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const SOURCE_LABELS: Record<string, string> = {
  receipt: '小票',
  order: '订单',
  text: '文字',
  manual: '手动',
};

type BreakdownTab = 'location' | 'merchant' | 'tag' | 'top';

export const PurchasesView: React.FC = () => {
  const { data, addPurchaseLineToInventory, deletePurchase, toast } = useApp();
  const [period, setPeriod] = useState<StatsPeriod>('recent3');
  const [anchorMonth, setAnchorMonth] = useState(currentMonthKey);
  const [breakdownTab, setBreakdownTab] = useState<BreakdownTab>('location');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [assigningLine, setAssigningLine] = useState<{ purchase: PurchaseRecord; line: PurchaseLineItem } | null>(null);
  const [assignLocId, setAssignLocId] = useState('');
  const [assignTagIds, setAssignTagIds] = useState<string[]>([]);
  const [pickingLoc, setPickingLoc] = useState(false);
  const [deletingPur, setDeletingPur] = useState<PurchaseRecord | null>(null);
  const [editingPur, setEditingPur] = useState<PurchaseRecord | null>(null);
  const [previewPhotoIds, setPreviewPhotoIds] = useState<string[] | undefined>();

  const stats = useMemo(
    () => computePurchaseStats(data.purchases, data.items, data.locations, data.tags, period, anchorMonth),
    [data.purchases, data.items, data.locations, data.tags, period, anchorMonth]
  );

  const filteredPurchases = useMemo(() => {
    const [ay, am] = anchorMonth.split('-').map(Number);
    return [...data.purchases]
      .filter((p) => {
        if (p.deletedAt) return false;
        if (period === 'month') return p.purchasedAt.startsWith(anchorMonth);
        if (period === 'year') return p.purchasedAt.startsWith(String(ay));
        if (period === 'recent3') {
          const allowed = new Set<string>();
          for (let i = 0; i < 3; i++) {
            const d = new Date(ay, am - 1 - i, 1);
            allowed.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
          }
          return allowed.has(p.purchasedAt.slice(0, 7));
        }
        return true;
      })
      .sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt) || b.createdAt.localeCompare(a.createdAt));
  }, [data.purchases, period, anchorMonth]);

  const handleExportCsv = () => {
    const csv = exportPurchasesToCsv(filteredPurchases);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `记忆箱采购统计_${stats.periodLabel}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('已导出 CSV 账单', 'success');
  };

  const renderSourceIcon = (type: string) => {
    if (type === 'receipt') return <Receipt size={18} strokeWidth={1.7} />;
    if (type === 'order') return <Smartphone size={18} strokeWidth={1.7} />;
    return <FileText size={18} strokeWidth={1.7} />;
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">采购</h1>
          <div className="page-meta num">
            {stats.periodLabel} · {stats.orderCount} 笔
          </div>
        </div>
        {filteredPurchases.length > 0 && (
          <button type="button" className="btn-icon" aria-label="导出 CSV" onClick={handleExportCsv}>
            <Download size={17} />
          </button>
        )}
      </div>

      {/* Period control */}
      <div className="segmented mb-3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {([
          ['month', '按月'],
          ['recent3', '近3月'],
          ['year', '本年'],
          ['all', '全部'],
        ] as Array<[StatsPeriod, string]>).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={period === id ? 'active' : ''}
            onClick={() => setPeriod(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Unified Overview Card (Hero Spend + Trend) */}
      <div className="card mb-3">
        <div className="row-between mb-2">
          <div>
            <div className="muted-sm">{stats.periodLabel}总支出</div>
            <div className="spend-hero-val num">¥{stats.totalAmount.toFixed(2)}</div>
          </div>
          {period !== 'all' && (
            <div className="row-center" style={{ gap: 'var(--space-1)' }}>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setAnchorMonth((m) => shiftMonth(m, period === 'year' ? -12 : -1))}
                aria-label="上一时段"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setAnchorMonth((m) => shiftMonth(m, period === 'year' ? 12 : 1))}
                aria-label="下一时段"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
        <div className="usage-pill-row mt-3" style={{ marginBottom: 0 }}>
          <div className="usage-pill num">
            <span style={{ color: 'var(--ink-3)' }}>入库</span>
            <div className="usage-pill-track">
              <div
                className="usage-pill-fill"
                style={{
                  width: `${stats.lineItemCount > 0 ? Math.round((stats.inventoriedCount / stats.lineItemCount) * 100) : 0}%`,
                  background: 'var(--sage)',
                }}
              />
            </div>
            <span style={{ color: 'var(--sage)', fontWeight: 600 }}>
              {stats.lineItemCount > 0 ? `${Math.round((stats.inventoriedCount / stats.lineItemCount) * 100)}%` : '0%'}
            </span>
          </div>
          <div className="usage-pill num">
            <span style={{ color: 'var(--ink-3)' }}>均单</span>
            <span className="mono" style={{ color: 'var(--ink)', fontWeight: 600, marginLeft: 'auto' }}>
              ¥{stats.avgOrderAmount.toFixed(0)}
            </span>
          </div>
        </div>
        <div className="divider" />
        <TrendBarChart data={stats.trend} height={116} />
      </div>

      {/* Unified Insight Card (replaces 4 stacked repetitive cards!) */}
      <div className="card mb-4">
        <div className="segmented mb-3" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {([
            ['location', '按位置'],
            ['merchant', '按商家'],
            ['tag', '按标签'],
            ['top', '常购'],
          ] as Array<[BreakdownTab, string]>).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={breakdownTab === id ? 'active' : ''}
              onClick={() => setBreakdownTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {breakdownTab === 'location' && (
          stats.byLocation.length === 0 ? (
            <div className="muted-sm" style={{ textAlign: 'center', padding: '16px 0' }}>暂无分布数据</div>
          ) : (
            <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'center' }}>
              <DonutChart
                data={stats.byLocation}
                size={98}
                centerLabel="支出"
                centerValue={`¥${Math.round(stats.totalAmount)}`}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <BreakdownBarList
                  data={stats.byLocation.map((d) => ({
                    ...d,
                    label: d.label.replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/u, '') || d.label,
                  }))}
                  maxItems={5}
                />
              </div>
            </div>
          )
        )}

        {breakdownTab === 'merchant' && <BreakdownBarList data={stats.byMerchant} maxItems={5} />}

        {breakdownTab === 'tag' && (
          stats.byTag.length === 0 ? (
            <div className="muted-sm" style={{ textAlign: 'center', padding: '16px 0' }}>暂无标签统计</div>
          ) : (
            <BreakdownBarList data={stats.byTag} maxItems={5} />
          )
        )}

        {breakdownTab === 'top' && (
          stats.frequentItems.length === 0 ? (
            <div className="muted-sm" style={{ textAlign: 'center', padding: '16px 0' }}>暂无商品统计</div>
          ) : (
            <div className="stack-2">
              {stats.frequentItems.slice(0, 5).map((fi, idx) => (
                <div key={fi.name} className="row-between" style={{ fontSize: 13 }}>
                  <div className="row-center truncate">
                    <span
                      className="rank-badge num"
                      style={{
                        background: idx === 0 ? 'var(--primary-soft)' : 'var(--surface-soft)',
                        color: idx === 0 ? 'var(--primary)' : 'var(--ink-3)',
                      }}
                    >
                      {idx + 1}
                    </span>
                    <div className="truncate">
                      <div className="truncate" style={{ fontWeight: 500 }}>{fi.name}</div>
                      <div className="muted-sm num" style={{ fontSize: 11 }}>
                        {fi.totalQty} 件 · 均价 ¥{fi.avgPrice.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <span className="num" style={{ fontWeight: 600, flexShrink: 0 }}>
                    ¥{fi.totalAmount.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* Grouped Ledger */}
      <div className="group-label">账单明细（{filteredPurchases.length}）</div>

      {filteredPurchases.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon"><Receipt size={22} /></div>
          <p>该时段暂无采购记录<br />点右上角「速记」拍小票或粘贴订单自动统计</p>
        </div>
      ) : (
        <div className="group-card">
          {filteredPurchases.map((pur) => {
            const open = expandedId === pur.id;
            return (
              <div key={pur.id} style={{ borderBottom: '0.5px solid var(--line)' }}>
                <div
                  className="group-row"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setExpandedId(open ? null : pur.id)}
                >
                  <PhotoThumb
                    photoId={getPurchasePhotoIds(pur)[0]}
                    fallbackIcon={renderSourceIcon(pur.sourceType)}
                    onClick={
                      getPurchasePhotoIds(pur).length > 0
                        ? (e) => {
                            e.stopPropagation();
                            setPreviewPhotoIds(getPurchasePhotoIds(pur));
                          }
                        : undefined
                    }
                  />
                  <div className="item-body">
                    <div className="item-title-row">
                      <span className="item-name">{pur.merchant}</span>
                      <span className="num" style={{ fontSize: 15, fontWeight: 600, flexShrink: 0 }}>
                        ¥{pur.totalAmount.toFixed(2)}
                      </span>
                    </div>
                    <div className="row-between">
                      <span className="item-path num">
                        {pur.purchasedAt} · {pur.items.length} 种 · {SOURCE_LABELS[pur.sourceType] ?? pur.sourceType}
                      </span>
                      {open ? <ChevronUp size={14} color="var(--ink-3)" /> : <ChevronDown size={14} color="var(--ink-3)" />}
                    </div>
                  </div>
                </div>

                {open && (
                  <div style={{ padding: '0 var(--space-4) var(--space-3)' }}>
                    {pur.items.map((line) => (
                      <div key={line.id} className="purchase-line-row">
                        <div className="truncate" style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 500 }}>{line.name}</div>
                          <div className="muted-sm num" style={{ fontSize: 11 }}>
                            {line.quantity} {line.unit || '件'} × ¥{line.unitPrice.toFixed(2)}
                          </div>
                        </div>
                        <div className="row-center" style={{ flexShrink: 0 }}>
                          <span className="num" style={{ fontSize: 13, fontWeight: 600 }}>
                            ¥{line.subtotal.toFixed(2)}
                          </span>
                          {line.linkedItemId ? (
                            <span className="expiry-pill ok">已入库</span>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-soft btn-sm"
                              style={{ minHeight: 28, padding: '0 8px', fontSize: 11 }}
                              onClick={() => {
                                setAssigningLine({ purchase: pur, line });
                                setAssignLocId(line.suggestedLocationId || data.locations[0]?.id || '');
                                setAssignTagIds(line.suggestedTagIds ?? []);
                              }}
                            >
                              <PackagePlus size={12} />
                              入库
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {pur.note && <div className="muted-sm mt-2">备注：{pur.note}</div>}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }} className="mt-2">
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => setEditingPur(pur)}
                      >
                        <Edit3 size={13} />
                        编辑
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeletingPur(pur)}
                      >
                        <Trash2 size={13} />
                        移入回收站
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {assigningLine && (
        <ModalSheet
          title="收入存放位置"
          onClose={() => setAssigningLine(null)}
          maxHeight="66dvh"
          footer={
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => {
                if (!assignLocId) {
                  toast('请先选择存放位置', 'error');
                  return;
                }
                addPurchaseLineToInventory(
                  assigningLine.purchase.id,
                  assigningLine.line.id,
                  assignLocId,
                  assignTagIds
                );
                toast(`已将「${assigningLine.line.name}」放入位置`, 'success');
                setAssigningLine(null);
              }}
            >
              确认入库
            </button>
          }
        >
          <div className="card-soft mb-3">
            <div style={{ fontWeight: 600, fontSize: 14 }}>{assigningLine.line.name}</div>
            <div className="muted-sm num" style={{ marginTop: 2 }}>
              {assigningLine.line.quantity} {assigningLine.line.unit || '件'} · ¥{assigningLine.line.subtotal.toFixed(2)}
            </div>
          </div>
          <div className="field">
            <label>存放位置</label>
            <button
              type="button"
              className="input picker-trigger"
              onClick={() => setPickingLoc(true)}
            >
              <span className="truncate">
                {assignLocId ? formatLocationPath(data.locations, assignLocId) : '请选择位置'}
              </span>
              <span className="picker-action">选择</span>
            </button>
          </div>
          <div className="field">
            <label>标签</label>
            <TagPicker tags={data.tags} selectedIds={assignTagIds} onChange={setAssignTagIds} />
          </div>
        </ModalSheet>
      )}

      {pickingLoc && (
        <LocationPickerModal
          locations={data.locations}
          value={assignLocId || null}
          onSelect={(id) => id && setAssignLocId(id)}
          onClose={() => setPickingLoc(false)}
        />
      )}

      {deletingPur && (
        <ConfirmSheet
          title="移入回收站"
          description={`确定将「${deletingPur.merchant} ¥${deletingPur.totalAmount.toFixed(2)}」移入回收站吗？（已入库的物品会保留，随时可在回收站恢复）`}
          confirmLabel="移入回收站"
          danger
          onCancel={() => setDeletingPur(null)}
          onConfirm={async () => {
            await deletePurchase(deletingPur.id);
            setDeletingPur(null);
          }}
        />
      )}

      {editingPur && (
        <PurchaseEditModal purchase={editingPur} onClose={() => setEditingPur(null)} />
      )}

      {previewPhotoIds && (
        <PhotoViewer photoIds={previewPhotoIds} onClose={() => setPreviewPhotoIds(undefined)} />
      )}
    </div>
  );
};
