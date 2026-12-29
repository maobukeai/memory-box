import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ClipboardPaste,
  ImagePlus,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  PhotoAsset,
  PurchaseLineItem,
  createId,
  formatLocationPath,
  parseReceiptOrOrderText,
  roundMoney,
  todayISO,
} from '@memory-box/core';
import { useApp } from '../store';
import {
  OcrProgress,
  compressImageFile,
  createPhotoAsset,
  recognizePackageSmart,
  recognizeReceiptSmart,
} from '../ocr';
import { LocationPickerModal, ModalSheet, PhotoGalleryStrip, PhotoViewer, TagPicker } from '../components/UiParts';

export type CaptureMode = 'package' | 'receipt' | 'order' | 'manual';

const SAMPLE_ORDER_TEXT = `【盒马鲜生】2026-12-28
蒙牛纯牛奶 250ml×12
1 x 39.90 39.90
维达棉韧抽纸 6包提
2 x 19.90 39.80
海天生抽酱油 500ml  15.80
满减优惠 -10.00
实付款 ¥85.50`;

export const CaptureSheet: React.FC<{
  defaultLocationId?: string;
  defaultBarcode?: string;
  initialMode?: CaptureMode;
  onClose: () => void;
  onSavedPurchase?: () => void;
}> = ({ defaultLocationId, defaultBarcode, initialMode, onClose, onSavedPurchase }) => {
  const { data, addItem, savePurchase, addTag, toast } = useApp();
  const [mode, setMode] = useState<CaptureMode>(initialMode ?? (defaultBarcode ? 'package' : 'receipt'));

  const initialLocId = defaultLocationId || data.locations[0]?.id || '';

  // Shared OCR status
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [ocrEngineUsed, setOcrEngineUsed] = useState<'ai' | 'offline' | 'text' | null>(null);
  const [ocrWarning, setOcrWarning] = useState<string | undefined>();
  const [enhanceReceipt, setEnhanceReceipt] = useState(data.settings.preprocessReceipt);

  // Item / Package form
  const [pkgPhotos, setPkgPhotos] = useState<PhotoAsset[]>([]);
  const [itemName, setItemName] = useState('');
  const [itemLocId, setItemLocId] = useState(initialLocId);
  const [itemTagIds, setItemTagIds] = useState<string[]>([]);
  const [itemQty, setItemQty] = useState('1');
  const [itemUnit, setItemUnit] = useState('件');
  const [itemPrice, setItemPrice] = useState('');
  const [itemBrand, setItemBrand] = useState('');
  const [itemSpec, setItemSpec] = useState('');
  const [itemBarcode, setItemBarcode] = useState(defaultBarcode ?? '');
  const [itemProdDate, setItemProdDate] = useState('');
  const [itemExpDate, setItemExpDate] = useState('');
  const [itemNote, setItemNote] = useState('');
  const [itemOcrText, setItemOcrText] = useState('');

  // Receipt / Order / Text form
  const [purPhotos, setPurPhotos] = useState<PhotoAsset[]>([]);
  const [previewUrls, setPreviewUrls] = useState<{ urls: string[]; index: number } | null>(null);
  const [merchant, setMerchant] = useState('');
  const [platform, setPlatform] = useState<string | undefined>();
  const [purchasedAt, setPurchasedAt] = useState(todayISO());
  const [discountAmount, setDiscountAmount] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [lines, setLines] = useState<PurchaseLineItem[]>([]);
  const [rawOrderText, setRawOrderText] = useState('');
  const [purNote, setPurNote] = useState('');
  const [purOcrText, setPurOcrText] = useState('');

  // Manual toggle
  const [manualType, setManualType] = useState<'item' | 'purchase'>('item');

  // Location picker modal state
  const [pickingLocFor, setPickingLocFor] = useState<'item' | string | null>(null);

  const pkgCamRef = useRef<HTMLInputElement>(null);
  const pkgAlbRef = useRef<HTMLInputElement>(null);
  const recCamRef = useRef<HTMLInputElement>(null);
  const recAlbRef = useRef<HTMLInputElement>(null);

  const aiActive = data.settings.mode === 'ai' || (data.settings.mode === 'auto' && Boolean(data.settings.aiApiKey.trim()));

  const checkedSubtotal = useMemo(
    () =>
      roundMoney(
        lines
          .filter((l) => l.checked !== false)
          .reduce((s, l) => s + (Number(l.subtotal) || 0), 0)
      ),
    [lines]
  );

  const handlePackageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setBusy(true);
    setOcrWarning(undefined);
    setProgress({ stage: '正在压缩图片…', progress: 0.05 });
    try {
      const firstFile = files[0];
      const newAssets: PhotoAsset[] = [];
      for (const f of files.slice(0, 6)) {
        const thumbImg = await compressImageFile(f, { maxDim: 960, quality: 0.78 });
        newAssets.push(createPhotoAsset(thumbImg));
      }
      setPkgPhotos((prev) => [...prev, ...newAssets].slice(0, 6));

      const ocrImg = await compressImageFile(firstFile, { maxDim: 1280, quality: 0.86, enhanceReceipt: false });
      const { result, engine, warning } = await recognizePackageSmart(
        ocrImg.dataUrl,
        data.settings,
        data.locations,
        data.tags,
        setProgress
      );
      setOcrEngineUsed(engine);
      setOcrWarning(warning);
      if (result.name && result.name !== '未识别物品') setItemName(result.name);
      if (result.brand) setItemBrand(result.brand);
      if (result.spec) setItemSpec(result.spec);
      if (result.barcode) setItemBarcode(result.barcode);
      if (result.price) setItemPrice(String(result.price));
      if (result.productionDate) setItemProdDate(result.productionDate);
      if (result.expiryDate) setItemExpDate(result.expiryDate);
      if (result.suggestedLocationId) setItemLocId(result.suggestedLocationId);
      if (result.suggestedTagIds.length > 0) setItemTagIds(result.suggestedTagIds);
      setItemOcrText(result.rawText);
      toast(engine === 'ai' ? 'AI 视觉已识别包装信息' : '离线 OCR 已提取包装文字，请核对', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : '识别失败，请检查网络或手动录入', 'error');
      setOcrWarning(err instanceof Error ? err.message : '识别失败');
    } finally {
      setBusy(false);
    }
  };

  const handleReceiptFiles = async (e: React.ChangeEvent<HTMLInputElement>, task: 'receipt' | 'order') => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setBusy(true);
    setOcrWarning(undefined);
    try {
      const mergedItems: PurchaseLineItem[] = [...lines];
      const textParts: string[] = purOcrText ? [purOcrText] : [];
      let latestMerchant = merchant;
      let latestPlatform = platform;
      let latestDate = purchasedAt;
      let totalAcc = 0;
      let discountAcc = Number(discountAmount) || 0;
      let lastEngine: 'ai' | 'offline' = 'offline';
      const warnings: string[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProgress({
          stage: `正在处理第 ${i + 1}/${files.length} 张图片…`,
          progress: 0.05 + (i / files.length) * 0.1,
        });
        const thumb = await compressImageFile(file, { maxDim: 960, quality: 0.78 });
        const ocrImg = await compressImageFile(file, {
          maxDim: 1400,
          quality: 0.88,
          enhanceReceipt: task === 'receipt' ? enhanceReceipt : false,
        });
        const asset = createPhotoAsset(thumb);
        setPurPhotos((prev) => [...prev, asset].slice(0, 6));

        const { result, engine, warning } = await recognizeReceiptSmart(
          ocrImg.dataUrl,
          task,
          data.settings,
          data.locations,
          data.tags,
          (p) =>
            setProgress({
              stage: files.length > 1 ? `[${i + 1}/${files.length}] ${p.stage}` : p.stage,
              progress: (i + p.progress) / files.length,
            })
        );
        lastEngine = engine;
        if (warning) warnings.push(warning);
        if (result.warnings.length > 0) warnings.push(...result.warnings);
        if ((!latestMerchant || latestMerchant === '未识别商家') && result.merchant) {
          latestMerchant = result.merchant;
        }
        if (result.platform) latestPlatform = result.platform;
        if (result.purchasedAt) latestDate = result.purchasedAt;
        if (result.discountAmount) discountAcc = roundMoney(discountAcc + result.discountAmount);
        totalAcc = roundMoney(totalAcc + result.totalAmount);
        mergedItems.push(...result.items);
        if (result.rawText) textParts.push(result.rawText);
      }

      setMerchant(latestMerchant || '未识别商家');
      setPlatform(latestPlatform);
      setPurchasedAt(latestDate);
      setLines(mergedItems);
      setDiscountAmount(discountAcc > 0 ? String(discountAcc) : '');
      const prevTotal = Number(totalAmount) || 0;
      setTotalAmount(String(roundMoney(prevTotal + totalAcc)));
      setPurOcrText(textParts.join('\n---\n'));
      setOcrEngineUsed(lastEngine);
      setOcrWarning(warnings.length > 0 ? warnings.join('；') : undefined);
      toast(`已识别 ${mergedItems.length - lines.length} 条商品明细`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : '识别失败', 'error');
      setOcrWarning(err instanceof Error ? err.message : '识别失败');
    } finally {
      setBusy(false);
    }
  };

  const handleParseText = (textOverride?: string) => {
    const src = textOverride ?? rawOrderText;
    if (!src.trim()) {
      toast('请先粘贴订单文字或购物清单', 'error');
      return;
    }
    const res = parseReceiptOrOrderText(src, data.locations, data.tags);
    setMerchant(res.merchant);
    setPlatform(res.platform);
    setPurchasedAt(res.purchasedAt);
    setLines(res.items);
    setDiscountAmount(res.discountAmount ? String(res.discountAmount) : '');
    setTotalAmount(res.totalAmount > 0 ? String(res.totalAmount) : '');
    setPurOcrText(res.rawText);
    setOcrEngineUsed('text');
    setOcrWarning(res.warnings.length > 0 ? res.warnings.join('；') : undefined);
    toast(`已拆解出 ${res.items.length} 条商品`, res.items.length > 0 ? 'success' : 'info');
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

  const addEmptyLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: createId('pli'),
        name: '',
        quantity: 1,
        unit: '件',
        unitPrice: 0,
        subtotal: 0,
        suggestedLocationId: initialLocId,
        suggestedTagIds: [],
        addToInventory: true,
        checked: true,
      },
    ]);
  };

  const handleSaveItem = async () => {
    if (!itemName.trim()) {
      toast('请填写物品名称', 'error');
      return;
    }
    await addItem(
      {
        name: itemName,
        locationId: itemLocId,
        tagIds: itemTagIds,
        quantity: Number(itemQty) > 0 ? Number(itemQty) : 1,
        unit: itemUnit.trim() || '件',
        price: itemPrice.trim() ? Number(itemPrice) : undefined,
        brand: itemBrand.trim() || undefined,
        spec: itemSpec.trim() || undefined,
        barcode: itemBarcode.trim() || undefined,
        productionDate: itemProdDate || undefined,
        expiryDate: itemExpDate || undefined,
        purchaseDate: todayISO(),
        ocrText: itemOcrText || undefined,
        note: itemNote.trim() || undefined,
        status: 'in_stock',
      },
      pkgPhotos
    );
    toast(`已存入「${itemName}」`, 'success');
    onClose();
  };

  const handleSavePurchase = async () => {
    const valid = lines.filter((l) => l.checked !== false && l.name.trim());
    const finalTotal =
      totalAmount.trim() && Number(totalAmount) > 0
        ? Number(totalAmount)
        : roundMoney(Math.max(0, checkedSubtotal - (Number(discountAmount) || 0)));

    if (valid.length === 0 && finalTotal <= 0) {
      toast('请至少识别或填写一条商品明细或总金额', 'error');
      return;
    }
    const sourceType =
      mode === 'receipt' ? 'receipt' : mode === 'order' ? (purPhotos.length > 0 ? 'order' : 'text') : 'manual';

    const { addedItemCount } = await savePurchase({
      sourceType,
      merchant: merchant.trim() || (sourceType === 'receipt' ? '商超购物' : '日常采购'),
      platform,
      purchasedAt,
      totalAmount: finalTotal,
      discountAmount: discountAmount ? Number(discountAmount) : undefined,
      items: valid,
      photos: purPhotos,
      ocrText: purOcrText || undefined,
      note: purNote || undefined,
      fallbackLocationId: initialLocId,
    });
    toast(
      addedItemCount > 0
        ? `已入账 ¥${finalTotal.toFixed(2)}，并同步放入 ${addedItemCount} 件物品！`
        : `已入账 ¥${finalTotal.toFixed(2)} 并更新统计！`,
      'success'
    );
    onSavedPurchase?.();
    onClose();
  };

  const isPurchaseMode = mode === 'receipt' || mode === 'order' || (mode === 'manual' && manualType === 'purchase');

  const renderItemForm = () => (
    <div>
      <div className="field">
        <label>物品名称 *</label>
        <input
          className="input"
          value={itemName}
          onChange={(e) => setItemName(e.target.value)}
          placeholder="如：维达棉韧抽纸、布洛芬胶囊"
        />
      </div>

      <div className="field">
        <label>存放位置（大位置 › 子位置）</label>
        <button
          type="button"
          className="input"
          style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          onClick={() => setPickingLocFor('item')}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <MapPin size={14} color="var(--primary)" />
            {itemLocId ? formatLocationPath(data.locations, itemLocId) : '暂未分配位置'}
          </span>
          <span style={{ color: 'var(--primary)', fontSize: 12, fontWeight: 600 }}>选择</span>
        </button>
      </div>

      <div className="field">
        <label>标签</label>
        <TagPicker
          tags={data.tags}
          selectedIds={itemTagIds}
          onChange={setItemTagIds}
          onCreateTag={(n) => addTag(n)}
        />
      </div>

      <div className="form-row-3">
        <div className="field">
          <label>数量</label>
          <input className="input num" type="number" step="any" value={itemQty} onChange={(e) => setItemQty(e.target.value)} />
        </div>
        <div className="field">
          <label>单位</label>
          <input className="input" value={itemUnit} onChange={(e) => setItemUnit(e.target.value)} placeholder="件/瓶/盒" />
        </div>
        <div className="field">
          <label>单价(元)</label>
          <input className="input num" type="number" step="0.01" value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} placeholder="选填" />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label>品牌</label>
          <input className="input" value={itemBrand} onChange={(e) => setItemBrand(e.target.value)} placeholder="自动识别或手填" />
        </div>
        <div className="field">
          <label>规格 / 净含量</label>
          <input className="input" value={itemSpec} onChange={(e) => setItemSpec(e.target.value)} placeholder="如 500ml" />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label>生产日期</label>
          <input className="input num" type="date" value={itemProdDate} onChange={(e) => setItemProdDate(e.target.value)} />
        </div>
        <div className="field">
          <label>过期日期</label>
          <input className="input num" type="date" value={itemExpDate} onChange={(e) => setItemExpDate(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label>商品条形码（选填）</label>
        <input
          className="input mono"
          value={itemBarcode}
          onChange={(e) => setItemBarcode(e.target.value)}
          placeholder="扫码自动填入，支持 69 开头零售条码"
        />
      </div>

      <div className="field">
        <label>备注</label>
        <input className="input" value={itemNote} onChange={(e) => setItemNote(e.target.value)} placeholder="选填：保修信息、存放提醒" />
      </div>

      {itemOcrText && (
        <div className="card-soft">
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-3)', marginBottom: 4 }}>识别原文</div>
          <div className="mono" style={{ whiteSpace: 'pre-wrap', color: 'var(--ink-2)', maxHeight: 110, overflowY: 'auto' }}>
            {itemOcrText}
          </div>
        </div>
      )}
    </div>
  );

  const renderPurchaseReview = () => (
    <div>
      <div className="card-soft" style={{ marginBottom: 12 }}>
        <div className="form-row">
          <div className="field" style={{ marginBottom: 8 }}>
            <label>商家 / 平台</label>
            <input className="input" value={merchant} onChange={(e) => setMerchant(e.target.value)} placeholder="盒马 / 山姆 / 京东" />
          </div>
          <div className="field" style={{ marginBottom: 8 }}>
            <label>购买日期</label>
            <input className="input num" type="date" value={purchasedAt} onChange={(e) => setPurchasedAt(e.target.value)} />
          </div>
        </div>
        <div className="form-row">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>实付总价(元)</label>
            <input
              className="input num"
              type="number"
              step="0.01"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              placeholder={String(roundMoney(Math.max(0, checkedSubtotal - (Number(discountAmount) || 0))))}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>优惠/立减(元)</label>
            <input
              className="input num"
              type="number"
              step="0.01"
              value={discountAmount}
              onChange={(e) => setDiscountAmount(e.target.value)}
              placeholder="0"
            />
          </div>
        </div>
      </div>

      <div className="section-head" style={{ marginTop: 4 }}>
        <h3 className="section-title" style={{ fontSize: 14 }}>
          识别商品明细 <span className="section-count">{lines.length} 条 · 小计 ¥{checkedSubtotal.toFixed(2)}</span>
        </h3>
        <button type="button" className="btn btn-outline btn-sm" onClick={addEmptyLine}>
          <Plus size={13} />
          加一行
        </button>
      </div>

      {lines.length === 0 ? (
        <div className="card-soft" style={{ textAlign: 'center', fontSize: 12, color: 'var(--ink-3)', padding: '16px 12px', marginBottom: 10 }}>
          拍照识别、粘贴文字或点击「加一行」录入商品明细
        </div>
      ) : (
        lines.map((line) => (
          <div key={line.id} className={`line-card ${line.checked === false ? 'unchecked' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <input
                type="checkbox"
                checked={line.checked !== false}
                onChange={(e) => updateLine(line.id, { checked: e.target.checked })}
                style={{ width: 17, height: 17, accentColor: 'var(--primary)' }}
              />
              <input
                className="input"
                style={{ padding: '6px 9px', fontSize: 13, fontWeight: 600 }}
                value={line.name}
                placeholder="商品名称"
                onChange={(e) => updateLine(line.id, { name: e.target.value })}
              />
              <button
                type="button"
                className="btn-icon"
                style={{ width: 30, height: 30, color: 'var(--danger)' }}
                onClick={() => setLines((prev) => prev.filter((x) => x.id !== line.id))}
                aria-label="删除"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div className="form-row-3" style={{ gap: 6 }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--ink-3)', marginBottom: 2 }}>数量</div>
                <input
                  className="input num"
                  style={{ padding: '5px 7px', fontSize: 12 }}
                  type="number"
                  step="any"
                  value={line.quantity}
                  onChange={(e) => updateLine(line.id, { quantity: Number(e.target.value) })}
                />
              </div>
              <div>
                <div style={{ fontSize: 10, color: 'var(--ink-3)', marginBottom: 2 }}>单价</div>
                <input
                  className="input num"
                  style={{ padding: '5px 7px', fontSize: 12 }}
                  type="number"
                  step="0.01"
                  value={line.unitPrice}
                  onChange={(e) => updateLine(line.id, { unitPrice: Number(e.target.value) })}
                />
              </div>
              <div>
                <div style={{ fontSize: 10, color: 'var(--ink-3)', marginBottom: 2 }}>小计</div>
                <input
                  className="input num"
                  style={{ padding: '5px 7px', fontSize: 12, fontWeight: 700 }}
                  type="number"
                  step="0.01"
                  value={line.subtotal}
                  onChange={(e) => updateLine(line.id, { subtotal: Number(e.target.value) })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 7 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--ink-2)', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={Boolean(line.addToInventory)}
                  onChange={(e) => updateLine(line.id, { addToInventory: e.target.checked })}
                  style={{ accentColor: 'var(--sage)' }}
                />
                同时存入物品库
              </label>
              {line.addToInventory && (
                <button
                  type="button"
                  className="mini-chip"
                  style={{
                    background: 'var(--sage-soft)',
                    color: 'var(--sage)',
                    fontWeight: 600,
                    padding: '4px 8px',
                    maxWidth: '62%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                  onClick={() => setPickingLocFor(line.id)}
                >
                  <MapPin size={11} />
                  <span className="truncate">
                    {line.suggestedLocationId ? formatLocationPath(data.locations, line.suggestedLocationId) : '选位置'}
                  </span>
                </button>
              )}
            </div>
          </div>
        ))
      )}

      <div className="field" style={{ marginTop: 8 }}>
        <label>订单备注</label>
        <input className="input" value={purNote} onChange={(e) => setPurNote(e.target.value)} placeholder="选填" />
      </div>
    </div>
  );

  return (
    <>
      <ModalSheet
        title="速记 · 拍照与识别"
        onClose={onClose}
        maxHeight="94dvh"
        footer={
          isPurchaseMode ? (
            <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={handleSavePurchase}>
              <CheckCircle2 size={17} />
              入账并统计
              {checkedSubtotal > 0 || Number(totalAmount) > 0
                ? `（¥${(Number(totalAmount) > 0 ? Number(totalAmount) : checkedSubtotal).toFixed(2)}）`
                : ''}
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={handleSaveItem}>
              <CheckCircle2 size={17} />
              存入位置
            </button>
          )
        }
      >
        {/* Mode Switcher */}
        <div className="segmented" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 10 }}>
          {([
            ['receipt', '拍小票'],
            ['order', '订单/文字'],
            ['package', '拍物品'],
            ['manual', '手动'],
          ] as Array<[CaptureMode, string]>).map(([m, label]) => (
            <button
              key={m}
              type="button"
              className={mode === m ? 'active' : ''}
              onClick={() => {
                setMode(m);
                setOcrWarning(undefined);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Engine hint pill */}
        {mode !== 'manual' && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: 'var(--ink-3)', marginBottom: 10, padding: '0 2px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Sparkles size={12} color={aiActive ? 'var(--primary)' : 'var(--sage)'} />
              {aiActive
                ? `优先 AI 视觉（${data.settings.aiModel}）${data.settings.mode === 'auto' ? ' · 失败回退离线 OCR' : ''}`
                : '当前使用离线中文 OCR（Tesseract.js，免 Key）'}
            </span>
            {ocrEngineUsed && (
              <span className="mini-chip">
                {ocrEngineUsed === 'ai' ? 'AI 已识别' : ocrEngineUsed === 'offline' ? '离线已识别' : '已拆解'}
              </span>
            )}
          </div>
        )}

        {/* Progress Bar */}
        {busy && progress && (
          <div className="progress-wrap">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
              <Loader2 size={15} className="spin" color="var(--primary)" />
              <span style={{ flex: 1 }}>{progress.stage}</span>
              <span className="num" style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                {Math.round(progress.progress * 100)}%
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${Math.round(progress.progress * 100)}%` }} />
            </div>
          </div>
        )}

        {/* Warning Box */}
        {ocrWarning && !busy && (
          <div className="warn-box">
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{ocrWarning}</span>
          </div>
        )}

        {/* MODE 1: Receipt Photo OCR */}
        {mode === 'receipt' && (
          <>
            <div className="upload-row">
              <button type="button" className="upload-tile primary-tile" onClick={() => recCamRef.current?.click()} disabled={busy}>
                <Camera size={24} />
                <span>拍照识小票</span>
              </button>
              <button type="button" className="upload-tile" onClick={() => recAlbRef.current?.click()} disabled={busy}>
                <ImagePlus size={24} />
                <span>相册选多张</span>
              </button>
              <input ref={recCamRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => handleReceiptFiles(e, 'receipt')} />
              <input ref={recAlbRef} type="file" accept="image/*" multiple hidden onChange={(e) => handleReceiptFiles(e, 'receipt')} />
            </div>
            <div className="switch-row" style={{ paddingTop: 0, marginBottom: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--ink-2)' }}>热敏小票黑白增强（推荐离线 OCR 开启）</span>
              <button
                type="button"
                className={`toggle ${enhanceReceipt ? 'on' : ''}`}
                onClick={() => setEnhanceReceipt((v) => !v)}
                aria-label="开关小票增强"
              />
            </div>
            {purPhotos.length > 0 && (
              <div className="mb-3">
                <PhotoGalleryStrip
                  existingPhotoIds={[]}
                  pendingDataUrls={purPhotos}
                  onAddClick={() => recAlbRef.current?.click()}
                  onRemoveExisting={() => {}}
                  onRemovePending={(id) => setPurPhotos((prev) => prev.filter((p) => p.id !== id))}
                  onPreview={(idx) => setPreviewUrls({ urls: purPhotos.map((p) => p.dataUrl), index: idx })}
                />
              </div>
            )}
            {renderPurchaseReview()}
          </>
        )}

        {/* MODE 2: Order Screenshot + Paste Text */}
        {mode === 'order' && (
          <>
            <div className="upload-row">
              <button type="button" className="upload-tile primary-tile" onClick={() => recAlbRef.current?.click()} disabled={busy}>
                <ImagePlus size={24} />
                <span>选订单截图</span>
              </button>
              <button
                type="button"
                className="upload-tile"
                onClick={() => {
                  setRawOrderText(SAMPLE_ORDER_TEXT);
                  handleParseText(SAMPLE_ORDER_TEXT);
                }}
              >
                <ClipboardPaste size={24} />
                <span>填入示例体验</span>
              </button>
              <input ref={recAlbRef} type="file" accept="image/*" multiple hidden onChange={(e) => handleReceiptFiles(e, 'order')} />
            </div>

            <div className="field">
              <label>或直接粘贴淘宝 / 京东 / 拼多多 / 美团订单文字</label>
              <textarea
                className="textarea"
                value={rawOrderText}
                onChange={(e) => setRawOrderText(e.target.value)}
                placeholder={'例如：\n【京东】\n罗技无线鼠标 x1 ¥149.00\n维达抽纸 19.90 x2\n实付 ¥188.80'}
              />
              <button type="button" className="btn btn-sage btn-sm" style={{ alignSelf: 'flex-end', marginTop: 4 }} onClick={() => handleParseText()}>
                一键识别拆解
              </button>
            </div>
            <div className="divider" />
            {renderPurchaseReview()}
          </>
        )}

        {/* MODE 3: Package / Item Photo OCR */}
        {mode === 'package' && (
          <>
            <div className="upload-row">
              <button type="button" className="upload-tile primary-tile" onClick={() => pkgCamRef.current?.click()} disabled={busy}>
                <Camera size={24} />
                <span>拍物品 / 包装</span>
              </button>
              <button type="button" className="upload-tile" onClick={() => pkgAlbRef.current?.click()} disabled={busy}>
                <ImagePlus size={24} />
                <span>从相册选择</span>
              </button>
              <input ref={pkgCamRef} type="file" accept="image/*" capture="environment" hidden onChange={handlePackageFile} />
              <input ref={pkgAlbRef} type="file" accept="image/*" multiple hidden onChange={handlePackageFile} />
            </div>
            {pkgPhotos.length > 0 && (
              <div className="mb-3">
                <PhotoGalleryStrip
                  existingPhotoIds={[]}
                  pendingDataUrls={pkgPhotos}
                  onAddClick={() => pkgAlbRef.current?.click()}
                  onRemoveExisting={() => {}}
                  onRemovePending={(id) => setPkgPhotos((prev) => prev.filter((p) => p.id !== id))}
                  onPreview={(idx) => setPreviewUrls({ urls: pkgPhotos.map((p) => p.dataUrl), index: idx })}
                />
              </div>
            )}
            {renderItemForm()}
          </>
        )}

        {/* MODE 4: Manual */}
        {mode === 'manual' && (
          <>
            <div className="segmented" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 12 }}>
              <button type="button" className={manualType === 'item' ? 'active' : ''} onClick={() => setManualType('item')}>
                记录物品
              </button>
              <button type="button" className={manualType === 'purchase' ? 'active' : ''} onClick={() => setManualType('purchase')}>
                记录购买账单
              </button>
            </div>
            {manualType === 'item' ? renderItemForm() : renderPurchaseReview()}
          </>
        )}
      </ModalSheet>

      {pickingLocFor && (
        <LocationPickerModal
          locations={data.locations}
          value={
            pickingLocFor === 'item'
              ? itemLocId || null
              : lines.find((l) => l.id === pickingLocFor)?.suggestedLocationId ?? null
          }
          onSelect={(id) => {
            if (!id) return;
            if (pickingLocFor === 'item') setItemLocId(id);
            else updateLine(pickingLocFor, { suggestedLocationId: id });
          }}
          onClose={() => setPickingLocFor(null)}
        />
      )}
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
