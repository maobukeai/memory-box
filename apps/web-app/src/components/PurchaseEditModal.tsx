import React, { useMemo, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  PhotoAsset,
  PurchaseLineItem,
  PurchaseRecord,
  createId,
  getPurchasePhotoIds,
  roundMoney,
} from '@memory-box/core';
import { useApp } from '../store';
import { compressImageFile, createPhotoAsset } from '../ocr';
import { ModalSheet, PhotoGalleryStrip, PhotoViewer } from './UiParts';

export const PurchaseEditModal: React.FC<{
  purchase: PurchaseRecord;
  onClose: () => void;
}> = ({ purchase, onClose }) => {
  const { updatePurchase, loadPhotoUrl, toast } = useApp();
  const [merchant, setMerchant] = useState(purchase.merchant);
  const [platform, setPlatform] = useState(purchase.platform ?? '');
  const [purchasedAt, setPurchasedAt] = useState(purchase.purchasedAt);
  const [discountAmount, setDiscountAmount] = useState(
    purchase.discountAmount ? String(purchase.discountAmount) : ''
  );
  const [totalAmount, setTotalAmount] = useState(String(purchase.totalAmount));
  const [note, setNote] = useState(purchase.note ?? '');
  const [lines, setLines] = useState<PurchaseLineItem[]>(() => purchase.items.map((l) => ({ ...l })));

  const [existingPhotoIds, setExistingPhotoIds] = useState<string[]>(() => getPurchasePhotoIds(purchase));
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([]);
  const [addedPhotos, setAddedPhotos] = useState<PhotoAsset[]>([]);
  const [previewUrls, setPreviewUrls] = useState<{ urls: string[]; index: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const linesSubtotal = useMemo(
    () => roundMoney(lines.reduce((s, l) => s + (Number(l.subtotal) || 0), 0)),
    [lines]
  );

  const handleAddPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    try {
      const remain = Math.max(0, 6 - existingPhotoIds.length - addedPhotos.length);
      if (remain === 0) {
        toast('最多添加 6 张凭证照片', 'info');
        return;
      }
      const assets: PhotoAsset[] = [];
      for (const f of files.slice(0, remain)) {
        const compressed = await compressImageFile(f, { maxDim: 1080, quality: 0.78 });
        assets.push(createPhotoAsset(compressed));
      }
      setAddedPhotos((prev) => [...prev, ...assets]);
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

  const updateLine = (id: string, patch: Partial<PurchaseLineItem>) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const next = { ...l, ...patch };
        if (patch.quantity !== undefined || patch.unitPrice !== undefined) {
          next.subtotal = roundMoney((Number(next.quantity) || 0) * (Number(next.unitPrice) || 0));
        }
        return next;
      })
    );
  };

  const handleSave = async () => {
    if (!merchant.trim()) {
      toast('请填写商家名称', 'error');
      return;
    }
    const cleanLines = lines.filter((l) => l.name.trim());
    const finalTotal =
      totalAmount.trim() !== '' && Number(totalAmount) >= 0
        ? Number(totalAmount)
        : roundMoney(Math.max(0, linesSubtotal - (Number(discountAmount) || 0)));

    await updatePurchase(
      purchase.id,
      {
        merchant,
        platform: platform.trim() || undefined,
        purchasedAt,
        discountAmount: discountAmount.trim() && Number(discountAmount) > 0 ? Number(discountAmount) : undefined,
        totalAmount: finalTotal,
        items: cleanLines,
        note: note.trim() || undefined,
      },
      addedPhotos,
      removedPhotoIds
    );
    toast('已更新采购账单', 'success');
    onClose();
  };

  return (
    <>
      <ModalSheet
        title="编辑采购账单"
        onClose={onClose}
        maxHeight="92dvh"
        footer={
          <>
            <button type="button" className="btn btn-soft btn-block" onClick={onClose}>
              取消
            </button>
            <button type="button" className="btn btn-primary btn-block" onClick={handleSave}>
              保存修改
            </button>
          </>
        }
      >
        <div className="field">
          <label>凭证照片（小票 / 订单截图，支持多张）</label>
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
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={handleAddPhotos} />
        </div>

        <div className="form-row">
          <div className="field">
            <label>商家名称 *</label>
            <input className="input" value={merchant} onChange={(e) => setMerchant(e.target.value)} />
          </div>
          <div className="field">
            <label>平台（选填）</label>
            <input className="input" value={platform} onChange={(e) => setPlatform(e.target.value)} placeholder="京东 / 淘宝 / 盒马" />
          </div>
        </div>

        <div className="form-row-3">
          <div className="field">
            <label>购买日期</label>
            <input className="input num" type="date" value={purchasedAt} onChange={(e) => setPurchasedAt(e.target.value)} />
          </div>
          <div className="field">
            <label>优惠(元)</label>
            <input className="input num" type="number" step="0.01" value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value)} />
          </div>
          <div className="field">
            <label>实付总价</label>
            <input className="input num" type="number" step="0.01" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} />
          </div>
        </div>

        <div className="section-head">
          <h4 className="section-title">
            商品明细 <span className="section-count num">{lines.length} 条 · 小计 ¥{linesSubtotal.toFixed(2)}</span>
          </h4>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() =>
              setLines((prev) => [
                ...prev,
                { id: createId('pli'), name: '', quantity: 1, unit: '件', unitPrice: 0, subtotal: 0, checked: true },
              ])
            }
          >
            <Plus size={13} />
            加一行
          </button>
        </div>

        {lines.map((line) => (
          <div key={line.id} className="line-card">
            <div className="row-center mb-2">
              <input
                className="input"
                style={{ minHeight: 36, padding: '6px 10px', fontSize: 13 }}
                value={line.name}
                placeholder="商品名称"
                onChange={(e) => updateLine(line.id, { name: e.target.value })}
              />
              <button
                type="button"
                className="btn-icon"
                style={{ color: 'var(--danger)' }}
                onClick={() => setLines((prev) => prev.filter((x) => x.id !== line.id))}
                aria-label="删除行"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div className="form-row-3">
              <input
                className="input num"
                style={{ minHeight: 34, padding: '5px 8px', fontSize: 12 }}
                type="number"
                step="any"
                value={line.quantity}
                onChange={(e) => updateLine(line.id, { quantity: Number(e.target.value) })}
                placeholder="数量"
              />
              <input
                className="input num"
                style={{ minHeight: 34, padding: '5px 8px', fontSize: 12 }}
                type="number"
                step="0.01"
                value={line.unitPrice}
                onChange={(e) => updateLine(line.id, { unitPrice: Number(e.target.value) })}
                placeholder="单价"
              />
              <input
                className="input num"
                style={{ minHeight: 34, padding: '5px 8px', fontSize: 12, fontWeight: 600 }}
                type="number"
                step="0.01"
                value={line.subtotal}
                onChange={(e) => updateLine(line.id, { subtotal: Number(e.target.value) })}
                placeholder="小计"
              />
            </div>
          </div>
        ))}

        <div className="field mt-3">
          <label>备注</label>
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="选填" />
        </div>
      </ModalSheet>

      {previewUrls && (
        <PhotoViewer
          dataUrls={previewUrls.urls}
          initialIndex={previewUrls.index}
          onClose={() => setPreviewUrls(null)}
        />
      )}
    </>
  );
};
