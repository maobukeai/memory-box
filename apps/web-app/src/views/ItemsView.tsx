import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  FolderInput,
  Layers,
  LayoutGrid,
  List,
  PackageSearch,
  Search,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-react';
import {
  Item,
  formatLocationPath,
  getDaysUntilExpiry,
  getTopLevelLocation,
} from '@memory-box/core';
import { useApp } from '../store';
import { ItemGridCard, ItemListRow } from './LocationsView';
import { ItemDetailModal } from '../components/ItemDetailModal';
import { LocationPickerModal, ModalSheet } from '../components/UiParts';

export type ItemsQuickFilter = 'all' | 'expired' | 'soon' | 'lowStock' | 'untagged' | 'inactive';

export const ItemsView: React.FC<{
  initialFilter?: ItemsQuickFilter;
  onClearInitialFilter?: () => void;
}> = ({ initialFilter, onClearInitialFilter }) => {
  const { data, batchMoveItems, batchTagItems, batchDeleteItems, toast } = useApp();
  const [kw, setKw] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [quickFilter, setQuickFilter] = useState<ItemsQuickFilter>(initialFilter ?? 'all');
  const [viewMode, setViewMode] = useState<'list' | 'grid' | 'grouped'>('list');
  const [editingItem, setEditingItem] = useState<Item | null>(null);

  // Batch organization mode
  const [batchMode, setBatchMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchPickingLoc, setBatchPickingLoc] = useState(false);
  const [batchPickingTag, setBatchPickingTag] = useState(false);

  React.useEffect(() => {
    if (initialFilter) {
      setQuickFilter(initialFilter);
      onClearInitialFilter?.();
    }
  }, [initialFilter, onClearInitialFilter]);

  const tagMap = useMemo(() => new Map(data.tags.map((t) => [t.id, t])), [data.tags]);

  const toggleTag = (id: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const filtered = useMemo(() => {
    const q = kw.trim().toLowerCase();
    return data.items.filter((it) => {
      if (it.deletedAt) return false;
      if (quickFilter === 'inactive') {
        if (it.status === 'in_stock' || it.status === 'lent') return false;
      } else {
        if (it.status !== 'in_stock' && it.status !== 'lent') return false;
      }

      if (quickFilter === 'expired') {
        const d = getDaysUntilExpiry(it.expiryDate);
        if (d === undefined || d >= 0) return false;
      } else if (quickFilter === 'soon') {
        const d = getDaysUntilExpiry(it.expiryDate);
        if (d === undefined || d < 0 || d > 30) return false;
      } else if (quickFilter === 'lowStock') {
        if (it.lowStockThreshold === undefined || it.quantity > it.lowStockThreshold) return false;
      } else if (quickFilter === 'untagged') {
        if (it.tagIds.length > 0) return false;
      }

      if (selectedTagIds.length > 0) {
        if (!selectedTagIds.every((tid) => it.tagIds.includes(tid))) return false;
      }

      if (q) {
        const pathText = formatLocationPath(data.locations, it.locationId).toLowerCase();
        const tagText = it.tagIds.map((id) => tagMap.get(id)?.name ?? '').join(' ').toLowerCase();
        return (
          it.name.toLowerCase().includes(q) ||
          (it.brand ?? '').toLowerCase().includes(q) ||
          (it.spec ?? '').toLowerCase().includes(q) ||
          (it.barcode ?? '').toLowerCase().includes(q) ||
          (it.note ?? '').toLowerCase().includes(q) ||
          (it.ocrText ?? '').toLowerCase().includes(q) ||
          pathText.includes(q) ||
          tagText.includes(q)
        );
      }
      return true;
    });
  }, [data.items, data.locations, kw, quickFilter, selectedTagIds, tagMap]);

  const groupedByTopLoc = useMemo(() => {
    const groups = new Map<string, { label: string; items: Item[] }>();
    for (const it of filtered) {
      const top = getTopLevelLocation(data.locations, it.locationId);
      const key = top?.id ?? '__unassigned__';
      const entry = groups.get(key) ?? {
        label: top ? top.name : '未分配位置',
        items: [],
      };
      entry.items.push(it);
      groups.set(key, entry);
    }
    return Array.from(groups.entries());
  }, [filtered, data.locations]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const exitBatchMode = () => {
    setBatchMode(false);
    setSelectedIds([]);
  };

  const handleRowClick = (it: Item) => {
    if (batchMode) toggleSelect(it.id);
    else setEditingItem(it);
  };

  const renderSelectableRow = (it: Item) => {
    const selected = selectedSet.has(it.id);
    if (!batchMode) {
      return (
        <ItemListRow
          key={it.id}
          item={it}
          locationPath={formatLocationPath(data.locations, it.locationId)}
          tagMap={tagMap}
          onClick={() => handleRowClick(it)}
        />
      );
    }
    return (
      <div
        key={it.id}
        className="group-row"
        style={{
          cursor: 'pointer',
          background: selected ? 'var(--primary-soft)' : undefined,
        }}
        onClick={() => toggleSelect(it.id)}
      >
        <span
          className={`plan-check ${selected ? 'checked' : ''}`}
          style={{ marginTop: 0, background: selected ? 'var(--primary)' : undefined, borderColor: selected ? 'var(--primary)' : undefined }}
        >
          {selected && <Check size={12} strokeWidth={3} />}
        </span>
        <div className="item-body">
          <div className="item-title-row">
            <div className="item-name">{it.name}</div>
            <span className="item-qty num">
              {it.quantity}
              {it.unit}
            </span>
          </div>
          <div className="item-path">{formatLocationPath(data.locations, it.locationId)}</div>
        </div>
      </div>
    );
  };

  const statusChips: Array<{ id: ItemsQuickFilter; label: string }> = [
    { id: 'all', label: '在库' },
    { id: 'soon', label: '临期' },
    { id: 'expired', label: '已过期' },
    { id: 'lowStock', label: '待补货' },
    { id: 'untagged', label: '无标签' },
    { id: 'inactive', label: '已用完' },
  ];

  const allSelected = filtered.length > 0 && filtered.every((it) => selectedSet.has(it.id));

  return (
    <div style={{ paddingBottom: batchMode ? 72 : 0 }}>
      <div className="page-head">
        <div>
          <h1 className="page-title">物品</h1>
          <div className="page-meta num">
            {batchMode ? `已选择 ${selectedIds.length} / ${filtered.length} 件` : `共 ${filtered.length} 件`}
          </div>
        </div>
        <div className="row-center" style={{ gap: 'var(--space-1)' }}>
          <button
            type="button"
            className={`btn-icon ${batchMode ? 'active' : ''}`}
            onClick={() => (batchMode ? exitBatchMode() : setBatchMode(true))}
            aria-label="批量整理"
            title="批量整理"
          >
            <CheckSquare size={17} />
          </button>
          {!batchMode && (
            <>
              <button
                type="button"
                className={`btn-icon ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
                aria-label="列表视图"
              >
                <List size={17} />
              </button>
              <button
                type="button"
                className={`btn-icon ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
                aria-label="网格视图"
              >
                <LayoutGrid size={17} />
              </button>
              <button
                type="button"
                className={`btn-icon ${viewMode === 'grouped' ? 'active' : ''}`}
                onClick={() => setViewMode('grouped')}
                aria-label="按位置分组"
              >
                <Layers size={17} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="search-box mb-3">
        <Search size={16} color="var(--ink-3)" />
        <input
          value={kw}
          onChange={(e) => setKw(e.target.value)}
          placeholder="搜索名称、品牌、条码、标签、位置或识别原文…"
        />
        {kw && (
          <button type="button" onClick={() => setKw('')}>
            <X size={16} color="var(--ink-3)" />
          </button>
        )}
      </div>

      <div className="chip-scroll">
        {statusChips.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`chip ${quickFilter === c.id ? 'active' : ''}`}
            onClick={() => setQuickFilter(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {data.tags.length > 0 && (
        <div className="chip-scroll mb-3">
          {selectedTagIds.length > 0 && (
            <button
              type="button"
              className="chip clear-danger"
              onClick={() => setSelectedTagIds([])}
            >
              清空标签 ({selectedTagIds.length})
            </button>
          )}
          {data.tags.map((tag) => {
            const active = selectedTagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                className="chip"
                style={
                  active
                    ? {
                        background: 'var(--primary-soft)',
                        borderColor: 'var(--primary-border)',
                        color: 'var(--primary)',
                        fontWeight: 600,
                      }
                    : undefined
                }
                onClick={() => toggleTag(tag.id)}
              >
                <span className="chip-dot" style={{ background: tag.color }} />
                {tag.name}
              </button>
            );
          })}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon"><PackageSearch size={22} /></div>
          <p>当前筛选下没有物品<br />点击右上角「速记」拍照或录入</p>
        </div>
      ) : !batchMode && viewMode === 'grid' ? (
        <div className="item-grid">
          {filtered.map((it) => (
            <ItemGridCard
              key={it.id}
              item={it}
              locationPath={formatLocationPath(data.locations, it.locationId)}
              tagMap={tagMap}
              onClick={() => handleRowClick(it)}
            />
          ))}
        </div>
      ) : !batchMode && viewMode === 'grouped' ? (
        <div className="stack-4">
          {groupedByTopLoc.map(([key, group]) => (
            <div key={key}>
              <div className="group-label">{group.label}（{group.items.length}）</div>
              <div className="group-card">
                {group.items.map(renderSelectableRow)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="group-card">
          {filtered.map(renderSelectableRow)}
        </div>
      )}

      {batchMode && (
        <div className="batch-bar">
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => setSelectedIds(allSelected ? [] : filtered.map((it) => it.id))}
          >
            {allSelected ? '取消全选' : '全选'}
          </button>
          <div className="row-center" style={{ gap: 'var(--space-1)' }}>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              disabled={selectedIds.length === 0}
              onClick={() => setBatchPickingLoc(true)}
            >
              <FolderInput size={14} />
              移动
            </button>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              disabled={selectedIds.length === 0 || data.tags.length === 0}
              onClick={() => setBatchPickingTag(true)}
            >
              <TagIcon size={14} />
              标签
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={selectedIds.length === 0}
              onClick={() => {
                batchDeleteItems(selectedIds);
                exitBatchMode();
              }}
            >
              <Trash2 size={14} />
              删除
            </button>
          </div>
        </div>
      )}

      {batchPickingLoc && (
        <LocationPickerModal
          title={`批量移动 ${selectedIds.length} 件物品到`}
          locations={data.locations}
          value={null}
          onSelect={(locId) => {
            if (!locId) return;
            batchMoveItems(selectedIds, locId);
            toast(`已移动 ${selectedIds.length} 件物品到「${formatLocationPath(data.locations, locId)}」`, 'success');
            exitBatchMode();
          }}
          onClose={() => setBatchPickingLoc(false)}
        />
      )}

      {batchPickingTag && (
        <ModalSheet
          title={`为 ${selectedIds.length} 件物品批量打标签`}
          onClose={() => setBatchPickingTag(false)}
          maxHeight="52dvh"
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            {data.tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                className="chip"
                onClick={() => {
                  batchTagItems(selectedIds, tag.id);
                  toast(`已为 ${selectedIds.length} 件物品添加「#${tag.name}」`, 'success');
                  setBatchPickingTag(false);
                  exitBatchMode();
                }}
              >
                <span className="chip-dot" style={{ background: tag.color }} />
                {tag.name}
              </button>
            ))}
          </div>
        </ModalSheet>
      )}

      {editingItem && <ItemDetailModal item={editingItem} onClose={() => setEditingItem(null)} />}
    </div>
  );
};
