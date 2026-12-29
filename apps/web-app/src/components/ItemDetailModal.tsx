import React, { useRef, useState } from 'react';
import { MapPin, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import {
  Item,
  ItemStatus,
  PhotoAsset,
  formatLocationPath,
  getDaysUntilExpiry,
  getItemPhotoIds,
} from '@memory-box/core';
import { useApp } from '../store';
import { compressImageFile, createPhotoAsset } from '../ocr';
import {
  ConfirmSheet,
  LocationPickerModal,
  ModalSheet,
  PhotoGalleryStrip,
  PhotoViewer,
  TagPicker,
} from './UiParts';

const STATUS_OPTIONS: Array<{ value: ItemStatus; label: string }> = [
  { value: 'in_stock', label: '在库' },
  { value: 'lent', label: '借出' },
  { value: 'used_up', label: '用完' },
  { value: 'discarded', label: '丢弃' },
];

export const ItemDetailModal: React.FC<{
  item: Item;
  onClose: () => void;
}> = ({ item, onClose }) => {
  const { data, updateItem, deleteItem, addTag, addItemToBuyPlan, loadPhotoUrl, toast } = useApp();
  const [name, setName] = useState(item.name);
  const [locationId, setLocationId] = useState(item.locationId);
  const [tagIds, setTagIds] = useState<string[]>(item.tagIds);
  const [quantity, setQuantity] = useState(String(item.quantity));
  const [unit, setUnit] = useState(item.unit);
  const [price, setPrice] = useState(item.price !== undefined ? String(item.price) : '');
  const [brand, setBrand] = useState(item.brand ?? '');
  const [spec, setSpec] = useState(item.spec ?? '');
  const [barcode, setBarcode] = useState(item.barcode ?? '');
  const [productionDate, setProductionDate] = useState(item.productionDate ?? '');
  const [expiryDate, setExpiryDate] = useState(item.expiryDate ?? '');
  const [purchaseDate, setPurchaseDate] = useState(item.purchaseDate ?? '');
  const [lowStockThreshold, setLowStockThreshold] = useState(
    item.lowStockThreshold !== undefined ? String(item.lowStockThreshold) : ''
  );
  const [status, setStatus] = useState<ItemStatus>(item.status);
  const [lentTo, setLentTo] = useState(item.lentTo ?? '');
  const [note, setNote] = useState(item.note ?? '');

  const [existingPhotoIds, setExistingPhotoIds] = useState<string[]>(() => getItemPhotoIds(item));
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([]);
  const [addedPhotos, setAddedPhotos] = useState<PhotoAsset[]>([]);
  const [pickingLoc, setPickingLoc] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<{ urls: string[]; index: number } | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const daysLeft = getDaysUntilExpiry(expiryDate || undefined);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    try {
      const remain = Math.max(0, 6 - existingPhotoIds.length - addedPhotos.length);
      if (remain === 0) {
        toast('最多添加 6 张照片', 'info');
        return;
      }
      const assets: PhotoAsset[] = [];
      for (const file of files.slice(0, remain)) {
        const compressed = await compressImageFile(file, { maxDim: 960, quality: 0.78 });
        assets.push(createPhotoAsset(compressed));
      }
      setAddedPhotos((prev) => [...prev, ...assets]);
      toast(`已添加 ${assets.length} 张照片，点击保存生效`, 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : '读取图片失败', 'error');
    }
  };

  const openPreview = async (idx: number) => {
    const loadedExisting = (
      await Promise.all(existingPhotoIds.map((id) => loadPhotoUrl(id)))
    ).filter((u): u is string => Boolean(u));
    const all = [...loadedExisting, ...addedPhotos.map((p) => p.dataUrl)];
    if (all.length > 0) setPreviewUrls({ urls: all, index: idx });
  };

  const adjustQty = (delta: number) => {
    const curr = Number(quantity) || 0;
    const next = Math.max(0, Math.round((curr + delta) * 100) / 100);
    setQuantity(String(next));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast('物品名称不能为空', 'error');
      return;
    }
    await updateItem(
      item.id,
      {
        name,
        locationId,
        tagIds,
        quantity: Number(quantity) >= 0 ? Number(quantity) : 1,
        unit: unit.trim() || '件',
        price: price.trim() !== '' && !Number.isNaN(Number(price)) ? Number(price) : undefined,
        brand: brand.trim() || undefined,
        spec: spec.trim() || undefined,
        barcode: barcode.trim() || undefined,
        productionDate: productionDate || undefined,
        expiryDate: expiryDate || undefined,
        purchaseDate: purchaseDate || undefined,
        lowStockThreshold:
          lowStockThreshold.trim() !== '' && !Number.isNaN(Number(lowStockThreshold))
            ? Number(lowStockThreshold)
            : undefined,
        status,
        lentTo: status === 'lent' ? lentTo.trim() || undefined : undefined,
        note: note.trim() || undefined,
      },
      addedPhotos,
      removedPhotoIds
    );
    toast('已保存修改', 'success');
    onClose();
  };

  return (
    <>
      <ModalSheet
        title="物品详情"
        onClose={onClose}
        footer={
          <>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setConfirmDel(true)}
              aria-label="移入回收站"
            >
              <Trash2 size={17} />
            </button>
            <button
              type="button"
              className="btn btn-soft"
              style={{ flexShrink: 0 }}
              onClick={() => {
                addItemToBuyPlan(item);
                toast(`已将「${item.name}」加入待买计划单`, 'success');
              }}
            >
              <ShoppingCart size={15} />
              待买
            </button>
            <button type="button" className="btn btn-primary btn-block" onClick={handleSave}>
              保存修改
            </button>
          </>
        }
      >
        <div className="mb-3">
          <div className="row-between mb-2">
            <span className="muted-sm">照片（可拍正面、保质期与保修卡，最多 6 张）</span>
            {daysLeft !== undefined && (
              <span className={`expiry-pill ${daysLeft < 0 ? 'expired' : daysLeft <= 30 ? 'soon' : 'ok'}`}>
                {daysLeft < 0 ? `已过期 ${Math.abs(daysLeft)} 天` : daysLeft === 0 ? '今天到期' : `余 ${daysLeft} 天`}
              </span>
            )}
          </div>
          <PhotoGalleryStrip
            existingPhotoIds={existingPhotoIds}
            pendingDataUrls={addedPhotos}
            onAddClick={() => fileRef.current?.click()}
            onRemoveExisting={(id) => {
              setExistingPhotoIds((prev) => prev.filter((x) => x !== id));
              setRemovedPhotoIds((prev) => [...prev, id]);
            }}
            onRemovePending={(id) => setAddedPhotos((prev) => prev.filter((p) => p.id !== id))}
            onPreview={openPreview}
          />
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={handlePhotoChange} />
        </div>

        <div className="field">
          <label>物品名称 *</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="field">
          <label>存放位置</label>
          <button
            type="button"
            className="input picker-trigger"
            onClick={() => setPickingLoc(true)}
          >
            <span className="row-center truncate">
              <MapPin size={14} color="var(--primary)" />
              <span className="truncate">{formatLocationPath(data.locations, locationId)}</span>
            </span>
            <span className="picker-action">移动</span>
          </button>
        </div>

        <div className="field">
          <label>标签</label>
          <TagPicker
            tags={data.tags}
            selectedIds={tagIds}
            onChange={setTagIds}
            onCreateTag={(n) => addTag(n)}
          />
        </div>

        <div className="form-row-3">
          <div className="field">
            <label>数量</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button type="button" className="btn-icon" style={{ width: 32, height: 40 }} onClick={() => adjustQty(-1)}>
                <Minus size={14} />
              </button>
              <input
                className="input num"
                style={{ textAlign: 'center', padding: '8px 4px' }}
                type="number"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
              <button type="button" className="btn-icon" style={{ width: 32, height: 40 }} onClick={() => adjustQty(1)}>
                <Plus size={14} />
              </button>
            </div>
          </div>
          <div className="field">
            <label>单位</label>
            <input className="input" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="件/瓶/盒" />
          </div>
          <div className="field">
            <label>单价(元)</label>
            <input className="input num" type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="选填" />
          </div>
        </div>

        <div className="field">
          <label>状态</label>
          <div className="segmented" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={status === opt.value ? 'active' : ''}
                onClick={() => setStatus(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {status === 'lent' && (
          <div className="field">
            <label>借给了谁</label>
            <input className="input" value={lentTo} onChange={(e) => setLentTo(e.target.value)} placeholder="姓名 / 联系方式" />
          </div>
        )}

        <div className="form-row">
          <div className="field">
            <label>品牌</label>
            <input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="选填" />
          </div>
          <div className="field">
            <label>规格 / 净含量</label>
            <input className="input" value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="500ml×2" />
          </div>
        </div>

        <div className="form-row">
          <div className="field">
            <label>商品条形码</label>
            <input className="input mono" value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="69xxxxxxxxxxx" />
          </div>
          <div className="field">
            <label>购买日期</label>
            <input className="input num" type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
          </div>
        </div>

        <div className="form-row-3">
          <div className="field">
            <label>生产日期</label>
            <input className="input num" type="date" value={productionDate} onChange={(e) => setProductionDate(e.target.value)} />
          </div>
          <div className="field">
            <label>过期日期</label>
            <input className="input num" type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
          </div>
          <div className="field">
            <label>低库存提醒</label>
            <input
              className="input num"
              type="number"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
              placeholder="≤ 此数"
            />
          </div>
        </div>

        <div className="field">
          <label>备注</label>
          <textarea className="textarea" style={{ minHeight: 68 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="购买渠道、保修说明、使用心得…" />
        </div>

        {item.ocrText && (
          <div className="card-soft">
            <div className="muted-sm mb-2" style={{ fontWeight: 600 }}>拍照识别原文</div>
            <div className="mono" style={{ whiteSpace: 'pre-wrap', color: 'var(--ink-2)' }}>{item.ocrText}</div>
          </div>
        )}
      </ModalSheet>

      {pickingLoc && (
        <LocationPickerModal
          title="移动物品到…"
          locations={data.locations}
          value={locationId || null}
          onSelect={(id) => id && setLocationId(id)}
          onClose={() => setPickingLoc(false)}
        />
      )}

      {previewUrls && (
        <PhotoViewer
          dataUrls={previewUrls.urls}
          initialIndex={previewUrls.index}
          onClose={() => setPreviewUrls(null)}
        />
      )}

      {confirmDel && (
        <ConfirmSheet
          title="移入回收站"
          description={`将「${item.name}」移入回收站？随时可在「我的 → 回收站」恢复。`}
          confirmLabel="移入回收站"
          danger
          onCancel={() => setConfirmDel(false)}
          onConfirm={async () => {
            await deleteItem(item.id);
            onClose();
          }}
        />
      )}
    </>
  );
};
