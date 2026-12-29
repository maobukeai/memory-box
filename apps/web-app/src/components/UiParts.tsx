import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Box,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FolderTree,
  Home,
  PackageSearch,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { LocationNode, Tag, flattenLocationTree } from '@memory-box/core';
import { ToastMessage, useApp } from '../store';
import { LocIcon } from './LocIcon';

export type TabKey = 'locations' | 'items' | 'plans' | 'purchases' | 'settings';

export const BottomNav: React.FC<{
  active: TabKey;
  onSelect: (tab: TabKey) => void;
  pendingPlansCount?: number;
}> = ({ active, onSelect, pendingPlansCount = 0 }) => {
  return (
    <nav className="bottom-nav" aria-label="主导航">
      <button
        type="button"
        className={`nav-item ${active === 'locations' ? 'active' : ''}`}
        onClick={() => onSelect('locations')}
      >
        <FolderTree size={20} strokeWidth={active === 'locations' ? 2.2 : 1.75} />
        <span>位置</span>
      </button>
      <button
        type="button"
        className={`nav-item ${active === 'items' ? 'active' : ''}`}
        onClick={() => onSelect('items')}
      >
        <PackageSearch size={20} strokeWidth={active === 'items' ? 2.2 : 1.75} />
        <span>物品</span>
      </button>
      <button
        type="button"
        className={`nav-item ${active === 'plans' ? 'active' : ''}`}
        onClick={() => onSelect('plans')}
      >
        <ClipboardList size={20} strokeWidth={active === 'plans' ? 2.2 : 1.75} />
        <span>计划</span>
        {pendingPlansCount > 0 && (
          <span className="nav-badge">{pendingPlansCount > 99 ? '99+' : pendingPlansCount}</span>
        )}
      </button>
      <button
        type="button"
        className={`nav-item ${active === 'purchases' ? 'active' : ''}`}
        onClick={() => onSelect('purchases')}
      >
        <BarChart3 size={20} strokeWidth={active === 'purchases' ? 2.2 : 1.75} />
        <span>采购</span>
      </button>
      <button
        type="button"
        className={`nav-item ${active === 'settings' ? 'active' : ''}`}
        onClick={() => onSelect('settings')}
      >
        <Settings size={20} strokeWidth={active === 'settings' ? 2.2 : 1.75} />
        <span>我的</span>
      </button>
    </nav>
  );
};

export const ModalSheet: React.FC<{
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxHeight?: string;
}> = ({ title, onClose, children, footer, maxHeight }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet"
        style={maxHeight ? { maxHeight } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-handle" />
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

export const ConfirmSheet: React.FC<{
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ title, description, confirmLabel = '确认', danger, onConfirm, onCancel }) => (
  <ModalSheet
    title={title}
    onClose={onCancel}
    maxHeight="45dvh"
    footer={
      <>
        <button type="button" className="btn btn-soft btn-block" onClick={onCancel}>
          取消
        </button>
        <button
          type="button"
          className={`btn btn-block ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </>
    }
  >
    <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--ink-2)' }}>{description}</p>
  </ModalSheet>
);

export const ToastHost: React.FC<{ toasts: ToastMessage[]; onDismiss?: (id: string) => void }> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-host">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone}`}>
          <span>{t.text}</span>
          {t.actionLabel && t.onAction && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                t.onAction?.();
                onDismiss?.(t.id);
              }}
            >
              {t.actionLabel}
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export const PhotoThumb: React.FC<{
  photoId?: string;
  fallbackIcon?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent) => void;
}> = ({ photoId, fallbackIcon, className = 'item-thumb', style, onClick }) => {
  const { loadPhotoUrl } = useApp();
  const [url, setUrl] = useState<string | undefined>();

  useEffect(() => {
    let active = true;
    if (!photoId) {
      setUrl(undefined);
      return;
    }
    loadPhotoUrl(photoId).then((res) => {
      if (active) setUrl(res);
    });
    return () => {
      active = false;
    };
  }, [photoId, loadPhotoUrl]);

  return (
    <div
      className={className}
      onClick={onClick}
      style={{ ...(style ?? {}), ...(onClick ? { cursor: 'pointer' } : {}) }}
    >
      {url ? <img src={url} alt="" /> : (fallbackIcon ?? <Box size={20} strokeWidth={1.7} />)}
    </div>
  );
};

export const PhotoViewer: React.FC<{
  photoId?: string;
  photoIds?: string[];
  dataUrl?: string;
  dataUrls?: string[];
  initialIndex?: number;
  onClose: () => void;
}> = ({ photoId, photoIds, dataUrl, dataUrls, initialIndex = 0, onClose }) => {
  const { loadPhotoUrl } = useApp();
  const [urls, setUrls] = useState<string[]>([]);
  const [index, setIndex] = useState(initialIndex);

  useEffect(() => {
    let active = true;
    const direct = dataUrls && dataUrls.length > 0 ? dataUrls : dataUrl ? [dataUrl] : [];
    if (direct.length > 0) {
      setUrls(direct);
      setIndex(Math.min(initialIndex, direct.length - 1));
      return;
    }
    const ids = photoIds && photoIds.length > 0 ? photoIds : photoId ? [photoId] : [];
    if (ids.length === 0) {
      setUrls([]);
      return;
    }
    Promise.all(ids.map((id) => loadPhotoUrl(id))).then((loaded) => {
      if (!active) return;
      const valid = loaded.filter((u): u is string => Boolean(u));
      setUrls(valid);
      setIndex(Math.min(initialIndex, Math.max(0, valid.length - 1)));
    });
    return () => {
      active = false;
    };
  }, [photoId, photoIds, dataUrl, dataUrls, initialIndex, loadPhotoUrl]);

  const current = urls[index];
  if (!current) return null;
  return (
    <div className="photo-viewer" onClick={onClose}>
      <img src={current} alt="预览" onClick={(e) => e.stopPropagation()} />
      {urls.length > 1 && (
        <div className="row-center mt-3" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            disabled={index <= 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            aria-label="上一张"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="num" style={{ color: '#fff', fontSize: 13 }}>
            {index + 1} / {urls.length}
          </span>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            disabled={index >= urls.length - 1}
            onClick={() => setIndex((i) => Math.min(urls.length - 1, i + 1))}
            aria-label="下一张"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      <button
        type="button"
        className="btn btn-soft mt-4"
        style={{ borderRadius: 'var(--radius-pill)', padding: '0 var(--space-6)' }}
        onClick={onClose}
      >
        关闭预览
      </button>
    </div>
  );
};

export const PhotoGalleryStrip: React.FC<{
  existingPhotoIds: string[];
  pendingDataUrls: Array<{ id: string; dataUrl: string }>;
  onAddClick: () => void;
  onRemoveExisting: (id: string) => void;
  onRemovePending: (id: string) => void;
  onPreview: (index: number) => void;
  maxPhotos?: number;
}> = ({
  existingPhotoIds,
  pendingDataUrls,
  onAddClick,
  onRemoveExisting,
  onRemovePending,
  onPreview,
  maxPhotos = 6,
}) => {
  const { loadPhotoUrl } = useApp();
  const [loadedMap, setLoadedMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    for (const id of existingPhotoIds) {
      if (loadedMap[id]) continue;
      loadPhotoUrl(id).then((url) => {
        if (active && url) setLoadedMap((prev) => ({ ...prev, [id]: url }));
      });
    }
    return () => {
      active = false;
    };
  }, [existingPhotoIds, loadPhotoUrl, loadedMap]);

  const total = existingPhotoIds.length + pendingDataUrls.length;

  return (
    <div className="photo-strip">
      {existingPhotoIds.map((id, idx) => (
        <div key={id} className="photo-strip-item">
          {loadedMap[id] ? (
            <img src={loadedMap[id]} alt="" onClick={() => onPreview(idx)} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Box size={18} color="var(--ink-3)" />
            </div>
          )}
          <button
            type="button"
            className="photo-strip-del"
            aria-label="移除照片"
            onClick={() => onRemoveExisting(id)}
          >
            <X size={12} />
          </button>
        </div>
      ))}
      {pendingDataUrls.map((p, idx) => (
        <div key={p.id} className="photo-strip-item">
          <img src={p.dataUrl} alt="" onClick={() => onPreview(existingPhotoIds.length + idx)} />
          <button
            type="button"
            className="photo-strip-del"
            aria-label="移除照片"
            onClick={() => onRemovePending(p.id)}
          >
            <X size={12} />
          </button>
        </div>
      ))}
      {total < maxPhotos && (
        <button type="button" className="photo-strip-add" onClick={onAddClick}>
          <Camera size={18} />
          <span>加照片</span>
        </button>
      )}
    </div>
  );
};

export const LocationPickerModal: React.FC<{
  title?: string;
  locations: LocationNode[];
  value: string | null;
  allowRoot?: boolean;
  rootLabel?: string;
  disabledIds?: Set<string>;
  onSelect: (id: string | null) => void;
  onClose: () => void;
}> = ({
  title = '选择存放位置',
  locations,
  value,
  allowRoot = false,
  rootLabel = '设为顶层大位置',
  disabledIds,
  onSelect,
  onClose,
}) => {
  const [kw, setKw] = useState('');
  const flat = useMemo(() => flattenLocationTree(locations), [locations]);
  const filtered = useMemo(() => {
    const q = kw.trim().toLowerCase();
    if (!q) return flat;
    return flat.filter(
      (row) =>
        row.location.name.toLowerCase().includes(q) ||
        row.pathText.toLowerCase().includes(q) ||
        (row.location.code ?? '').toLowerCase().includes(q)
    );
  }, [flat, kw]);

  return (
    <ModalSheet title={title} onClose={onClose} maxHeight="78dvh">
      <div className="search-box mb-3">
        <Search size={16} color="var(--ink-3)" />
        <input
          value={kw}
          onChange={(e) => setKw(e.target.value)}
          placeholder="搜索房间、柜子、抽屉或编号…"
        />
        {kw && (
          <button type="button" onClick={() => setKw('')}>
            <X size={15} color="var(--ink-3)" />
          </button>
        )}
      </div>

      {allowRoot && (
        <button
          type="button"
          className={`tree-row ${value === null ? 'selected' : ''}`}
          onClick={() => {
            onSelect(null);
            onClose();
          }}
        >
          <span className="row-icon-plain" style={{ color: 'var(--ink-2)' }}>
            <Home size={19} />
          </span>
          <span style={{ flex: 1, fontSize: 14 }}>{rootLabel}</span>
          {value === null && <Check size={16} />}
        </button>
      )}

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><Search size={20} /></div>
          <p>没有找到匹配的位置</p>
        </div>
      ) : (
        filtered.map(({ location, depth, pathText }) => {
          const disabled = disabledIds?.has(location.id);
          const selected = value === location.id;
          return (
            <button
              key={location.id}
              type="button"
              disabled={disabled}
              className={`tree-row ${selected ? 'selected' : ''}`}
              style={{
                paddingLeft: kw ? 12 : 12 + depth * 18,
                opacity: disabled ? 0.35 : 1,
              }}
              onClick={() => {
                if (disabled) return;
                onSelect(location.id);
                onClose();
              }}
            >
              <span className="row-icon-plain" style={{ color: location.color }}>
                <LocIcon icon={location.icon} size={19} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row-center" style={{ fontSize: 14, fontWeight: selected ? 600 : 500 }}>
                  <span className="truncate">{location.name}</span>
                  {location.code ? <span className="loc-code">{location.code}</span> : null}
                </div>
                {depth > 0 && (
                  <div className="muted-sm truncate" style={{ fontSize: 11 }}>
                    {pathText}
                  </div>
                )}
              </div>
              {selected && <Check size={16} />}
            </button>
          );
        })
      )}
    </ModalSheet>
  );
};

export const TagPicker: React.FC<{
  tags: Tag[];
  selectedIds: string[];
  onChange: (next: string[]) => void;
  onCreateTag?: (name: string) => Tag;
}> = ({ tags, selectedIds, onChange, onCreateTag }) => {
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const handleAdd = () => {
    const clean = newName.trim();
    if (!clean || !onCreateTag) return;
    const tag = onCreateTag(clean);
    if (!selectedIds.includes(tag.id)) onChange([...selectedIds, tag.id]);
    setNewName('');
    setAdding(false);
  };

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
      {tags.map((tag) => {
        const active = selectedIds.includes(tag.id);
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
            onClick={() => toggle(tag.id)}
          >
            <span className="chip-dot" style={{ background: tag.color }} />
            {tag.name}
          </button>
        );
      })}
      {onCreateTag && !adding && (
        <button
          type="button"
          className="chip"
          style={{ borderStyle: 'dashed', color: 'var(--ink-2)' }}
          onClick={() => setAdding(true)}
        >
          <Plus size={13} />
          新标签
        </button>
      )}
      {onCreateTag && adding && (
        <div className="row-center">
          <input
            className="input"
            style={{ width: 108, minHeight: 34, padding: '4px 10px', fontSize: 12, borderRadius: 'var(--radius-pill)' }}
            placeholder="标签名"
            value={newName}
            autoFocus
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
          />
          <button type="button" className="btn btn-primary btn-sm" onClick={handleAdd}>
            加
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={() => setAdding(false)}>
            取消
          </button>
        </div>
      )}
    </div>
  );
};
