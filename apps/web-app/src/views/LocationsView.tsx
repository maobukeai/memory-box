import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Box,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  FolderPlus,
  Inbox,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Item,
  LocationNode,
  buildQrMatrix,
  computeInventoryAlerts,
  computeLocationAggregates,
  encodeLocationQr,
  formatLocationPath,
  getDaysUntilExpiry,
  getDescendantLocationIds,
  getLocationChildren,
  getLocationPath,
  roundMoney,
} from '@memory-box/core';
import { useApp } from '../store';
import { ConfirmSheet, ModalSheet, PhotoThumb } from '../components/UiParts';
import { LocationFormModal } from '../components/LocationFormModal';
import { ItemDetailModal } from '../components/ItemDetailModal';
import { LocIcon } from '../components/LocIcon';

export const LocationsView: React.FC<{
  externalLocId?: string | null;
  onClearExternalLoc?: () => void;
  onJumpToItemsFilter: (filter: 'expired' | 'soon' | 'lowStock' | 'untagged') => void;
  onOpenCaptureForLocation: (locationId: string) => void;
}> = ({ externalLocId, onClearExternalLoc, onJumpToItemsFilter, onOpenCaptureForLocation }) => {
  const { data, hasDemoData, clearDemos, deleteLocation, toast } = useApp();
  const [currentLocId, setCurrentLocId] = useState<string | null>(null);

  useEffect(() => {
    if (externalLocId) {
      setCurrentLocId(externalLocId);
      setSearchKw('');
      onClearExternalLoc?.();
    }
  }, [externalLocId, onClearExternalLoc]);
  const [searchKw, setSearchKw] = useState('');
  const [includeSubItems, setIncludeSubItems] = useState(true);
  const [showLocForm, setShowLocForm] = useState<{ editing?: LocationNode; parentId: string | null } | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [deletingLoc, setDeletingLoc] = useState<LocationNode | null>(null);
  const [labelCardLoc, setLabelCardLoc] = useState<LocationNode | null>(null);

  const aggMap = useMemo(
    () => computeLocationAggregates(data.locations, data.items),
    [data.locations, data.items]
  );

  const alerts = useMemo(() => computeInventoryAlerts(data.items, 30), [data.items]);
  const tagMap = useMemo(() => new Map(data.tags.map((t) => [t.id, t])), [data.tags]);

  const currentLoc = useMemo(
    () => (currentLocId ? data.locations.find((l) => l.id === currentLocId) : undefined),
    [data.locations, currentLocId]
  );

  const breadcrumbs = useMemo(
    () => getLocationPath(data.locations, currentLocId),
    [data.locations, currentLocId]
  );

  const subLocations = useMemo(
    () => getLocationChildren(data.locations, currentLocId),
    [data.locations, currentLocId]
  );

  const activeItems = useMemo(
    () => data.items.filter((it) => !it.deletedAt && (it.status === 'in_stock' || it.status === 'lent')),
    [data.items]
  );

  const totalInventoryValue = useMemo(
    () => roundMoney(activeItems.reduce((s, it) => s + (it.price ?? 0) * (it.quantity || 1), 0)),
    [activeItems]
  );

  const currentItems = useMemo(() => {
    if (!currentLocId) return [];
    const allowedIds = new Set(
      includeSubItems
        ? getDescendantLocationIds(data.locations, currentLocId, true)
        : [currentLocId]
    );
    return activeItems.filter((it) => allowedIds.has(it.locationId));
  }, [activeItems, currentLocId, data.locations, includeSubItems]);

  const unassignedItems = useMemo(
    () => activeItems.filter((it) => !it.locationId || !data.locations.some((l) => l.id === it.locationId)),
    [activeItems, data.locations]
  );

  const searchResults = useMemo(() => {
    const q = searchKw.trim().toLowerCase();
    if (!q) return null;
    const matchedLocs = data.locations.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        (l.code ?? '').toLowerCase().includes(q) ||
        (l.note ?? '').toLowerCase().includes(q)
    );
    const matchedItems = activeItems.filter((it) => {
      const pathText = formatLocationPath(data.locations, it.locationId).toLowerCase();
      const tagNames = it.tagIds.map((id) => tagMap.get(id)?.name ?? '').join(' ').toLowerCase();
      return (
        it.name.toLowerCase().includes(q) ||
        (it.brand ?? '').toLowerCase().includes(q) ||
        pathText.includes(q) ||
        tagNames.includes(q)
      );
    });
    return { matchedLocs, matchedItems };
  }, [searchKw, data.locations, activeItems, tagMap]);

  const copyLabelText = (loc: LocationNode) => {
    const path = formatLocationPath(data.locations, loc.id);
    const agg = aggMap.get(loc.id);
    const lines = [
      `【记忆箱位置标签】`,
      `位置：${path}`,
      loc.code ? `编号：${loc.code}` : '',
      `二维码：${encodeLocationQr(loc.id)}`,
      `存放物品：${agg?.totalItemCount ?? 0} 件`,
      loc.note ? `备注：${loc.note}` : '',
    ].filter(Boolean);
    navigator.clipboard?.writeText(lines.join('\n')).then(
      () => toast('已复制位置标签内容', 'success'),
      () => toast('当前环境不支持自动复制', 'info')
    );
  };

  const downloadLabelPng = (loc: LocationNode) => {
    try {
      const qr = buildQrMatrix(encodeLocationQr(loc.id), 'M');
      const W = 540;
      const H = 680;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clean high-contrast printable card
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#E4E4E7';
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, W - 40, H - 40);

      // Brand header
      ctx.fillStyle = '#71717A';
      ctx.font = '600 18px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('记忆箱 · 位置箱贴', W / 2, 68);

      // Location Name
      ctx.fillStyle = '#18181B';
      ctx.font = '700 34px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(loc.name.slice(0, 14), W / 2, 118);

      // Code badge
      if (loc.code) {
        ctx.fillStyle = '#52525B';
        ctx.font = '600 20px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(loc.code, W / 2, 152);
      }

      // Draw crisp QR matrix
      const qrSizePx = 310;
      const quiet = 2;
      const totalModules = qr.size + quiet * 2;
      const cell = qrSizePx / totalModules;
      const ox = (W - qrSizePx) / 2;
      const oy = 182;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ox, oy, qrSizePx, qrSizePx);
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

      // Path & count footer
      const path = formatLocationPath(data.locations, loc.id);
      ctx.fillStyle = '#3F3F46';
      ctx.font = '500 20px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(path.slice(0, 26), W / 2, 540);

      const agg = aggMap.get(loc.id);
      ctx.fillStyle = '#71717A';
      ctx.font = '500 17px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(
        `扫码直达此位置 · 当前 ${agg?.totalItemCount ?? 0} 件物品`,
        W / 2,
        580
      );
      if (loc.note) {
        ctx.fillText(loc.note.slice(0, 28), W / 2, 612);
      }

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `记忆箱箱贴_${loc.name}${loc.code ? `_${loc.code}` : ''}.png`;
      a.click();
      toast('已保存高清可打印箱贴图片', 'success');
    } catch {
      toast('生成图片失败', 'error');
    }
  };

  const alertSummaryParts: string[] = [];
  if (alerts.expired.length > 0) alertSummaryParts.push(`${alerts.expired.length} 件已过期`);
  if (alerts.expiringSoon.length > 0) alertSummaryParts.push(`${alerts.expiringSoon.length} 件临期`);
  if (alerts.lowStock.length > 0) alertSummaryParts.push(`${alerts.lowStock.length} 件待补货`);
  const firstAlertTarget =
    alerts.expired.length > 0 ? 'expired' : alerts.expiringSoon.length > 0 ? 'soon' : 'lowStock';

  return (
    <div>
      {!currentLoc && (
        <div className="page-head">
          <div>
            <h1 className="page-title">位置</h1>
            <div className="page-meta num">
              {data.locations.length} 个空间 · {activeItems.length} 件在库 · 估值 ¥{Math.round(totalInventoryValue)}
            </div>
          </div>
          <button
            type="button"
            className="btn-icon"
            aria-label="新建大位置"
            onClick={() => setShowLocForm({ parentId: null })}
          >
            <Plus size={20} />
          </button>
        </div>
      )}

      {hasDemoData && !currentLocId && (
        <div className="demo-banner">
          <span>当前含示例收纳数据</span>
          <button type="button" className="demo-banner-btn" onClick={clearDemos}>
            清空示例
          </button>
        </div>
      )}

      <div className="search-box mb-3">
        <Search size={16} color="var(--ink-3)" />
        <input
          value={searchKw}
          onChange={(e) => setSearchKw(e.target.value)}
          placeholder="搜索房间、抽屉、编号或物品…"
        />
        {searchKw && (
          <button type="button" onClick={() => setSearchKw('')}>
            <X size={16} color="var(--ink-3)" />
          </button>
        )}
      </div>

      {/* Search Results */}
      {searchResults ? (
        <div>
          <div className="group-label">位置（{searchResults.matchedLocs.length}）</div>
          {searchResults.matchedLocs.length === 0 ? (
            <div className="card-soft muted-sm mb-3" style={{ textAlign: 'center' }}>无匹配位置</div>
          ) : (
            <div className="group-card mb-4">
              {searchResults.matchedLocs.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  className="group-row"
                  onClick={() => {
                    setCurrentLocId(loc.id);
                    setSearchKw('');
                  }}
                >
                  <span className="row-icon-plain" style={{ color: loc.color }}>
                    <LocIcon icon={loc.icon} size={21} />
                  </span>
                  <div className="item-body">
                    <div className="row-title truncate">{loc.name}</div>
                    <div className="item-path">{formatLocationPath(data.locations, loc.id)}</div>
                  </div>
                  <span className="loc-count-quiet num">{aggMap.get(loc.id)?.totalItemCount ?? 0}</span>
                  <ChevronRight size={16} color="var(--ink-3)" />
                </button>
              ))}
            </div>
          )}

          <div className="group-label">物品（{searchResults.matchedItems.length}）</div>
          {searchResults.matchedItems.length === 0 ? (
            <div className="card-soft muted-sm" style={{ textAlign: 'center' }}>无匹配物品</div>
          ) : (
            <div className="group-card">
              {searchResults.matchedItems.map((it) => (
                <ItemListRow
                  key={it.id}
                  item={it}
                  locationPath={formatLocationPath(data.locations, it.locationId)}
                  tagMap={tagMap}
                  onClick={() => setEditingItem(it)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Single quiet alert strip at root */}
          {!currentLoc && alertSummaryParts.length > 0 && (
            <button
              type="button"
              className="alert-strip"
              onClick={() => onJumpToItemsFilter(firstAlertTarget)}
            >
              <span className="row-center">
                <AlertCircle
                  size={15}
                  color={alerts.expired.length > 0 ? 'var(--danger)' : 'var(--amber)'}
                />
                <span>{alertSummaryParts.join(' · ')}</span>
              </span>
              <ChevronRight size={15} color="var(--ink-3)" />
            </button>
          )}

          {/* Drilled-in breadcrumb & header */}
          {currentLoc && (
            <>
              <div className="breadcrumbs">
                <button type="button" className="crumb-btn" onClick={() => setCurrentLocId(null)}>
                  全部位置
                </button>
                {breadcrumbs.map((b, idx) => (
                  <React.Fragment key={b.id}>
                    <ChevronRight size={13} color="var(--ink-3)" />
                    <button
                      type="button"
                      className={`crumb-btn ${idx === breadcrumbs.length - 1 ? 'active' : ''}`}
                      onClick={() => setCurrentLocId(b.id)}
                    >
                      {b.name}
                    </button>
                  </React.Fragment>
                ))}
              </div>

              <div className="loc-hero">
                <div className="loc-hero-top">
                  <div
                    className="loc-icon-tile"
                    style={{
                      width: 44,
                      height: 44,
                      background: `${currentLoc.color}1A`,
                      color: currentLoc.color,
                    }}
                  >
                    <LocIcon icon={currentLoc.icon} size={22} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row-center">
                      <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
                        {currentLoc.name}
                      </h2>
                      {currentLoc.code && <span className="loc-code">{currentLoc.code}</span>}
                    </div>
                    <div className="muted-sm num" style={{ marginTop: 2 }}>
                      {aggMap.get(currentLoc.id)?.totalItemCount ?? 0} 件物品 · {subLocations.length} 个子位置 · ¥
                      {(aggMap.get(currentLoc.id)?.totalValue ?? 0).toFixed(0)}
                    </div>
                    {currentLoc.note && (
                      <div className="muted-sm" style={{ marginTop: 2 }}>{currentLoc.note}</div>
                    )}
                  </div>
                </div>
                <div className="loc-hero-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenCaptureForLocation(currentLoc.id)}
                  >
                    <PackagePlus size={14} />
                    放入物品
                  </button>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => setShowLocForm({ parentId: currentLoc.id })}
                  >
                    <FolderPlus size={14} />
                    子位置
                  </button>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => setLabelCardLoc(currentLoc)}
                  >
                    箱贴
                  </button>
                  <button
                    type="button"
                    className="btn-icon"
                    aria-label="编辑位置"
                    onClick={() => setShowLocForm({ editing: currentLoc, parentId: currentLoc.parentId })}
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-icon"
                    style={{ color: 'var(--danger)' }}
                    aria-label="删除位置"
                    onClick={() => setDeletingLoc(currentLoc)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Root view: clean 2-col spatial cards | Nested view: sleek grouped list */}
          {!currentLoc ? (
            subLocations.length === 0 ? (
              <div className="empty-state card">
                <div className="empty-icon"><Inbox size={22} /></div>
                <p>还没有建立收纳空间<br />点右上角 + 创建客厅、厨房或书房</p>
              </div>
            ) : (
              <div className="loc-grid">
                {subLocations.map((loc) => {
                  const agg = aggMap.get(loc.id);
                  const kids = getLocationChildren(data.locations, loc.id);
                  const subPreview = kids.length > 0
                    ? kids.slice(0, 2).map((k) => k.name).join(' · ')
                    : loc.note || '直属收纳';
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      className="loc-card"
                      onClick={() => setCurrentLocId(loc.id)}
                    >
                      <div
                        className="loc-icon-tile"
                        style={{ background: `${loc.color}1A`, color: loc.color }}
                      >
                        <LocIcon icon={loc.icon} size={19} />
                      </div>
                      <div className="loc-card-content">
                        <div className="loc-card-head">
                          <span className="loc-name">{loc.name}</span>
                          <span className="loc-count-quiet num">{agg?.totalItemCount ?? 0}</span>
                        </div>
                        <div className="loc-subline">{subPreview}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            <>
              {subLocations.length > 0 && (
                <>
                  <div className="group-label">子位置（{subLocations.length}）</div>
                  <div className="group-card mb-4">
                    {subLocations.map((loc) => {
                      const agg = aggMap.get(loc.id);
                      const kidCount = getLocationChildren(data.locations, loc.id).length;
                      return (
                        <button
                          key={loc.id}
                          type="button"
                          className="group-row"
                          onClick={() => setCurrentLocId(loc.id)}
                        >
                          <span className="row-icon-plain" style={{ color: loc.color }}>
                            <LocIcon icon={loc.icon} size={21} />
                          </span>
                          <div className="item-body">
                            <div className="row-center">
                              <span className="row-title truncate">{loc.name}</span>
                              {loc.code && <span className="loc-code">{loc.code}</span>}
                            </div>
                            <div className="item-path num">
                              {agg?.totalItemCount ?? 0} 件物品{kidCount > 0 ? ` · ${kidCount} 个下级位置` : ''}
                            </div>
                          </div>
                          <ChevronRight size={16} color="var(--ink-3)" />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="section-head">
                <h2 className="section-title">
                  存放物品 <span className="section-count">{currentItems.length}</span>
                </h2>
                {subLocations.length > 0 && (
                  <button
                    type="button"
                    className="picker-action"
                    onClick={() => setIncludeSubItems((v) => !v)}
                  >
                    {includeSubItems ? '含子位置' : '仅当前层'}
                  </button>
                )}
              </div>

              {currentItems.length === 0 ? (
                <div className="empty-state card">
                  <div className="empty-icon"><Inbox size={22} /></div>
                  <p>这里暂时空着</p>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm mt-2"
                    onClick={() => onOpenCaptureForLocation(currentLoc.id)}
                  >
                    放入第一件物品
                  </button>
                </div>
              ) : (
                <div className="group-card">
                  {currentItems.map((it) => (
                    <ItemListRow
                      key={it.id}
                      item={it}
                      locationPath={
                        it.locationId === currentLoc.id
                          ? '当前位置'
                          : formatLocationPath(data.locations, it.locationId)
                      }
                      tagMap={tagMap}
                      onClick={() => setEditingItem(it)}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {!currentLoc && unassignedItems.length > 0 && (
            <>
              <div className="group-label mt-4">待分配位置（{unassignedItems.length}）</div>
              <div className="group-card">
                {unassignedItems.map((it) => (
                  <ItemListRow
                    key={it.id}
                    item={it}
                    locationPath="点击分配具体位置"
                    tagMap={tagMap}
                    onClick={() => setEditingItem(it)}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}

      {showLocForm && (
        <LocationFormModal
          editing={showLocForm.editing}
          defaultParentId={showLocForm.parentId}
          onClose={() => setShowLocForm(null)}
        />
      )}

      {editingItem && <ItemDetailModal item={editingItem} onClose={() => setEditingItem(null)} />}

      {deletingLoc && (
        <ConfirmSheet
          title={`删除位置「${deletingLoc.name}」`}
          description="删除后，该位置内的物品和子位置将自动上移到上级位置，不会丢失物品数据。"
          confirmLabel="确认删除"
          danger
          onCancel={() => setDeletingLoc(null)}
          onConfirm={() => {
            const parent = deletingLoc.parentId;
            deleteLocation(deletingLoc.id, parent ?? '__unassigned__');
            toast(`已删除「${deletingLoc.name}」`, 'info');
            setDeletingLoc(null);
            setCurrentLocId(parent);
          }}
        />
      )}

      {labelCardLoc && (() => {
        const qr = buildQrMatrix(encodeLocationQr(labelCardLoc.id), 'M');
        const quiet = 2;
        const totalModules = qr.size + quiet * 2;
        return (
          <ModalSheet
            title="位置二维码箱贴"
            onClose={() => setLabelCardLoc(null)}
            maxHeight="78dvh"
            footer={
              <>
                <button
                  type="button"
                  className="btn btn-soft btn-block"
                  onClick={() => copyLabelText(labelCardLoc)}
                >
                  <Copy size={15} />
                  复制文字
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-block"
                  onClick={() => downloadLabelPng(labelCardLoc)}
                >
                  <Download size={15} />
                  保存箱贴图片
                </button>
              </>
            }
          >
            <div className="label-card-preview" style={{ border: '1px dashed var(--line-strong)' }}>
              <div style={{ fontSize: 19, fontWeight: 700, color: 'var(--ink)' }}>{labelCardLoc.name}</div>
              {labelCardLoc.code && (
                <div
                  className="num mt-2"
                  style={{
                    display: 'inline-block',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-xs)',
                    background: 'var(--surface-soft)',
                    color: 'var(--ink-2)',
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                  }}
                >
                  {labelCardLoc.code}
                </div>
              )}

              <div className="mt-3">
                <div className="qr-box">
                  <svg
                    width={168}
                    height={168}
                    viewBox={`0 0 ${totalModules} ${totalModules}`}
                    shapeRendering="crispEdges"
                    aria-label="位置二维码"
                  >
                    <rect width={totalModules} height={totalModules} fill="#FFFFFF" />
                    {qr.rows.map((row, r) =>
                      row.map((cell, c) =>
                        cell ? (
                          <rect key={`${r}-${c}`} x={c + quiet} y={r + quiet} width={1} height={1} fill="#18181B" />
                        ) : null
                      )
                    )}
                  </svg>
                </div>
              </div>

              <div className="muted-sm mt-3">
                {formatLocationPath(data.locations, labelCardLoc.id)}
              </div>
              <div className="muted-sm num mt-2">
                {aggMap.get(labelCardLoc.id)?.totalItemCount ?? 0} 件物品 · 扫码直达此收纳位置
              </div>
            </div>
          </ModalSheet>
        );
      })()}
    </div>
  );
};

export const ItemListRow: React.FC<{
  item: Item;
  locationPath: string;
  tagMap: Map<string, { id: string; name: string; color: string }>;
  onClick: () => void;
}> = ({ item, locationPath, tagMap, onClick }) => {
  const days = getDaysUntilExpiry(item.expiryDate);
  const isLow = item.lowStockThreshold !== undefined && item.quantity <= item.lowStockThreshold;
  const tagNames = item.tagIds
    .slice(0, 2)
    .map((tid) => tagMap.get(tid)?.name)
    .filter(Boolean);

  return (
    <button type="button" className="group-row thumb-sep" onClick={onClick}>
      <PhotoThumb photoId={item.photoId} fallbackIcon={<Box size={18} strokeWidth={1.7} />} />
      <div className="item-body">
        <div className="item-title-row">
          <div className="item-name">{item.name}</div>
          <span className="item-qty num">
            {item.quantity}
            {item.unit}
          </span>
        </div>
        <div className="item-path">
          {locationPath}
          {tagNames.length > 0 ? ` · ${tagNames.map((n) => `#${n}`).join(' ')}` : ''}
        </div>
        {(days !== undefined && days <= 30) || isLow || item.status === 'lent' ? (
          <div className="item-tags">
            {days !== undefined && days < 0 && <span className="expiry-pill expired">已过期</span>}
            {days !== undefined && days >= 0 && days <= 30 && <span className="expiry-pill soon">{days}天后过期</span>}
            {isLow && <span className="expiry-pill soon">待补货</span>}
            {item.status === 'lent' && <span className="expiry-pill ok">借出{item.lentTo ? `·${item.lentTo}` : ''}</span>}
          </div>
        ) : null}
      </div>
    </button>
  );
};

export const ItemGridCard: React.FC<{
  item: Item;
  locationPath: string;
  tagMap: Map<string, { id: string; name: string; color: string }>;
  onClick: () => void;
}> = ({ item, locationPath, onClick }) => {
  const days = getDaysUntilExpiry(item.expiryDate);
  return (
    <button type="button" className="item-card-grid" onClick={onClick}>
      <PhotoThumb photoId={item.photoId} fallbackIcon={<Box size={22} strokeWidth={1.6} />} />
      <div className="item-body">
        <div className="item-title-row">
          <div className="item-name">{item.name}</div>
          <span className="item-qty num">
            {item.quantity}
            {item.unit}
          </span>
        </div>
        <div className="item-path">{locationPath}</div>
        {days !== undefined && days <= 30 && (
          <div className="item-tags">
            <span className={`expiry-pill ${days < 0 ? 'expired' : 'soon'}`}>
              {days < 0 ? '已过期' : `${days}天临期`}
            </span>
          </div>
        )}
      </div>
    </button>
  );
};
