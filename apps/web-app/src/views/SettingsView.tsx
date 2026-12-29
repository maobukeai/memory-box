import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Database,
  Download,
  HardDrive,
  Loader2,
  Plus,
  RotateCcw,
  ScanText,
  Tag as TagIcon,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AI_PROVIDER_PRESETS,
  OcrMode,
  TAG_COLORS,
  TESS_MIRROR_PRESETS,
  ThemeMode,
  ThemePalette,
  exportItemsToCsv,
  exportPurchasesToCsv,
  flattenLocationTree,
  parseBackupJson,
} from '@memory-box/core';
import { useApp } from '../store';
import { StorageReport } from '../db';
import { preloadOfflineOcr, testAiConnection } from '../ocr';
import { ConfirmSheet, ModalSheet } from '../components/UiParts';

const PALETTES: Array<{ id: ThemePalette; label: string; dot: string }> = [
  { id: 'aurora', label: '极光紫', dot: '#6C4BC0' },
  { id: 'sky', label: '晴空蓝', dot: '#1264D5' },
  { id: 'mint', label: '薄荷', dot: '#0F8A58' },
  { id: 'sakura', label: '樱花', dot: '#C2396D' },
  { id: 'linen', label: '亚麻', dot: '#B05629' },
];

type SettingsSheet = 'ocr' | 'tags' | 'backup' | 'trash' | null;

export const SettingsView: React.FC = () => {
  const {
    data,
    hasDemoData,
    trashCount,
    updateSettings,
    addTag,
    deleteTag,
    restoreItem,
    purgeItem,
    restorePurchase,
    purgePurchase,
    emptyTrash,
    getStorageReport,
    pruneOrphanPhotos,
    exportBackupJson,
    importBackupPayload,
    clearDemos,
    loadStarterDemo,
    resetAllData,
    toast,
  } = useApp();

  const [activeSheet, setActiveSheet] = useState<SettingsSheet>(null);
  const [testingAi, setTestingAi] = useState(false);
  const [preloadingOcr, setPreloadingOcr] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [includePhotos, setIncludePhotos] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState(TAG_COLORS[0]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmEmptyTrash, setConfirmEmptyTrash] = useState(false);
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof parseBackupJson> | null>(null);
  const [storageReport, setStorageReport] = useState<StorageReport | null>(null);
  const [pruning, setPruning] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const activeItemsCount = useMemo(() => data.items.filter((i) => !i.deletedAt).length, [data.items]);
  const activePurchasesCount = useMemo(() => data.purchases.filter((p) => !p.deletedAt).length, [data.purchases]);
  const trashedItems = useMemo(() => data.items.filter((i) => Boolean(i.deletedAt)), [data.items]);
  const trashedPurchases = useMemo(() => data.purchases.filter((p) => Boolean(p.deletedAt)), [data.purchases]);

  useEffect(() => {
    if (activeSheet === 'backup') {
      getStorageReport().then(setStorageReport).catch(() => {});
    }
  }, [activeSheet, getStorageReport]);

  const themeMode: ThemeMode = data.settings.themeMode ?? 'dark';
  const themePalette: ThemePalette = data.settings.themePalette ?? 'aurora';
  const pureBlack = Boolean(data.settings.pureBlack);
  const aiConfigured = Boolean(data.settings.aiApiKey.trim());

  const handleTestAi = async () => {
    setTestingAi(true);
    try {
      const msg = await testAiConnection(data.settings);
      toast(msg, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : '连接失败', 'error');
    } finally {
      setTestingAi(false);
    }
  };

  const handlePreloadOcr = async () => {
    setPreloadingOcr(true);
    try {
      await preloadOfflineOcr(data.settings, (p) => {
        setOcrStatus(`${p.stage} ${Math.round(p.progress * 100)}%`);
      });
      toast('离线中文 OCR 已缓存就绪', 'success');
    } catch (err) {
      setOcrStatus(`下载失败：${err instanceof Error ? err.message : '请检查网络'}`);
      toast('预下载失败，请稍后重试', 'error');
    } finally {
      setPreloadingOcr(false);
    }
  };

  const downloadText = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = async () => {
    const json = await exportBackupJson(includePhotos);
    downloadText(`记忆箱备份_${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json');
    toast(includePhotos ? '已导出完整备份（含原图）' : '已导出轻量 JSON 备份', 'success');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      setPendingImport(parseBackupJson(text));
    } catch (err) {
      toast(err instanceof Error ? err.message : '备份文件解析失败', 'error');
    }
  };

  const handleCopyLocationTree = () => {
    const flat = flattenLocationTree(data.locations, data.items);
    const text = flat
      .map(({ location, depth, totalItemCount }) =>
        `${'  '.repeat(depth)}${location.name}${location.code ? ` [${location.code}]` : ''} (${totalItemCount}件)`
      )
      .join('\n');
    navigator.clipboard?.writeText(text || '暂无位置').then(
      () => toast('已复制位置层级清单', 'success'),
      () => toast('复制失败', 'error')
    );
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">我的</h1>
          <div className="page-meta num">
            {data.locations.length} 位置 · {activeItemsCount} 物品 · {activePurchasesCount} 笔账单
          </div>
        </div>
      </div>

      {/* Appearance (AntiGem jarvis_settings.webp card heading + Eta palette pills) */}
      <div className="card mb-4">
        <div className="card-accent-title">外观与主题</div>
        <div className="segmented mb-3" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {([
            ['auto', '跟随系统'],
            ['light', '浅色'],
            ['dark', '深色'],
          ] as Array<[ThemeMode, string]>).map(([m, label]) => (
            <button
              key={m}
              type="button"
              className={themeMode === m ? 'active' : ''}
              onClick={() => updateSettings({ themeMode: m })}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="palette-pill-grid">
          {PALETTES.map((p) => {
            const active = themePalette === p.id;
            return (
              <button
                key={p.id}
                type="button"
                className={`palette-swatch-btn ${active ? 'active' : ''}`}
                onClick={() => updateSettings({ themePalette: p.id })}
              >
                <span className="palette-dot" style={{ background: p.dot }}>
                  {active && <Check size={12} strokeWidth={3} />}
                </span>
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {themeMode !== 'light' && (
          <>
            <div className="divider" />
            <div className="switch-row" style={{ padding: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 500 }}>纯黑背景（OLED）</span>
              <button
                type="button"
                className={`toggle ${pureBlack ? 'on' : ''}`}
                onClick={() => updateSettings({ pureBlack: !pureBlack })}
              />
            </div>
          </>
        )}
      </div>

      {/* AntiGem Eta SettingsRows (24px unboxed icon + 16px medium title + 56px inset hairline) */}
      <div className="group-label">功能与数据</div>
      <div className="group-card mb-4">
        <button type="button" className="group-row" onClick={() => setActiveSheet('ocr')}>
          <span className="row-icon-plain" style={{ color: 'var(--primary)' }}>
            <ScanText size={22} strokeWidth={1.75} />
          </span>
          <span className="row-title" style={{ flex: 1 }}>图片识别与 AI 视觉</span>
          <span className="status-inline">
            <span className={`status-dot ${aiConfigured ? 'green' : 'primary'}`} />
            {aiConfigured ? '已配置' : '离线'}
          </span>
          <ChevronRight size={17} color="var(--ink-3)" />
        </button>

        <button type="button" className="group-row" onClick={() => setActiveSheet('tags')}>
          <span className="row-icon-plain" style={{ color: 'var(--orange)' }}>
            <TagIcon size={22} strokeWidth={1.75} />
          </span>
          <span className="row-title" style={{ flex: 1 }}>标签管理</span>
          <span className="muted-sm num">{data.tags.length} 个</span>
          <ChevronRight size={17} color="var(--ink-3)" />
        </button>

        <button type="button" className="group-row" onClick={() => setActiveSheet('backup')}>
          <span className="row-icon-plain" style={{ color: 'var(--slate)' }}>
            <Database size={22} strokeWidth={1.75} />
          </span>
          <span className="row-title" style={{ flex: 1 }}>备份与存储空间</span>
          <span className="muted-sm">JSON / CSV</span>
          <ChevronRight size={17} color="var(--ink-3)" />
        </button>

        <button type="button" className="group-row" onClick={() => setActiveSheet('trash')}>
          <span className="row-icon-plain" style={{ color: trashCount > 0 ? 'var(--danger)' : 'var(--ink-3)' }}>
            <Trash2 size={22} strokeWidth={1.75} />
          </span>
          <span className="row-title" style={{ flex: 1 }}>回收站</span>
          <span className="muted-sm num">{trashCount > 0 ? `${trashCount} 项` : '空'}</span>
          <ChevronRight size={17} color="var(--ink-3)" />
        </button>
      </div>

      {/* Data maintenance */}
      <div className="group-label">数据维护</div>
      <div className="group-card mb-4">
        {hasDemoData ? (
          <button type="button" className="group-row plain" onClick={clearDemos}>
            <span className="row-title" style={{ flex: 1 }}>清空示例数据</span>
            <span className="muted-sm">保留个人物品</span>
            <ChevronRight size={17} color="var(--ink-3)" />
          </button>
        ) : (
          <button type="button" className="group-row plain" onClick={loadStarterDemo}>
            <span className="row-title" style={{ flex: 1 }}>载入示例数据</span>
            <RotateCcw size={16} color="var(--ink-3)" />
          </button>
        )}
        <button type="button" className="group-row plain" onClick={() => setConfirmReset(true)}>
          <span className="row-title" style={{ flex: 1, color: 'var(--danger)' }}>重置全部本地数据</span>
          <Trash2 size={16} color="var(--danger)" />
        </button>
      </div>

      {/* AntiGem SettingsDetailRow runtime info card */}
      <div className="group-label">运行信息</div>
      <div className="card stack-2">
        <div className="detail-kv">
          <span className="detail-kv-label">本地存储</span>
          <span className="detail-kv-val">IndexedDB · Offline-First</span>
        </div>
        <div className="detail-kv">
          <span className="detail-kv-label">识别引擎</span>
          <span className="detail-kv-val">{aiConfigured ? data.settings.aiModel : 'Tesseract.js (chi_sim)'}</span>
        </div>
        <div className="detail-kv">
          <span className="detail-kv-label">双端内核</span>
          <span className="detail-kv-val">@memory-box/core · PWA + MP</span>
        </div>
      </div>

      {/* Focused Sheet: OCR & AI Vision */}
      {activeSheet === 'ocr' && (
        <ModalSheet title="图片识别与 AI 视觉" onClose={() => setActiveSheet(null)}>
          <div className="field">
            <label>识别策略</label>
            <div className="segmented" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {([
                ['auto', '自动优先 AI'],
                ['offline', '仅离线 OCR'],
                ['ai', '仅 AI 视觉'],
              ] as Array<[OcrMode, string]>).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  className={data.settings.mode === m ? 'active' : ''}
                  onClick={() => updateSettings({ mode: m })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>常用视觉服务商预设（选填）</label>
            <div className="chip-scroll">
              {AI_PROVIDER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="chip"
                  onClick={() => {
                    updateSettings({ aiBaseUrl: p.baseUrl, aiModel: p.model });
                    toast(`已填入 ${p.label}`, 'info');
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Base URL（OpenAI 兼容格式）</label>
            <input
              className="input mono"
              value={data.settings.aiBaseUrl}
              onChange={(e) => updateSettings({ aiBaseUrl: e.target.value })}
            />
          </div>
          <div className="field">
            <label>API Key（仅存本机，不打入备份）</label>
            <input
              className="input mono"
              type="password"
              value={data.settings.aiApiKey}
              onChange={(e) => updateSettings({ aiApiKey: e.target.value })}
              placeholder="sk-..."
            />
          </div>
          <div className="field">
            <label>模型名</label>
            <input
              className="input mono"
              value={data.settings.aiModel}
              onChange={(e) => updateSettings({ aiModel: e.target.value })}
            />
          </div>
          <button type="button" className="btn btn-outline btn-block mb-3" onClick={handleTestAi} disabled={testingAi}>
            {testingAi ? <Loader2 size={15} className="spin" /> : <CheckCircle2 size={15} />}
            测试连接
          </button>

          <div className="divider" />

          <div className="field">
            <label>离线中文 OCR 语言包镜像（国内推荐 Fastly / Gcore）</label>
            <div className="chip-scroll mb-2">
              {TESS_MIRROR_PRESETS.map((m) => {
                const active = (data.settings.tessLangPath ?? '') === m.url;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`chip ${active ? 'active' : ''}`}
                    onClick={() => {
                      updateSettings({ tessLangPath: m.url });
                      toast(`已切换至 ${m.label}`, 'info');
                    }}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
            <input
              className="input mono"
              value={data.settings.tessLangPath ?? ''}
              onChange={(e) => updateSettings({ tessLangPath: e.target.value })}
              placeholder="留空使用官方默认源"
            />
          </div>
          <button
            type="button"
            className="btn btn-soft btn-block"
            onClick={handlePreloadOcr}
            disabled={preloadingOcr}
          >
            {preloadingOcr ? <Loader2 size={15} className="spin" /> : <Download size={15} />}
            预下载离线中文模型（约 15MB）
          </button>
          {ocrStatus && <div className="muted-sm mt-2" style={{ textAlign: 'center' }}>{ocrStatus}</div>}
        </ModalSheet>
      )}

      {/* Focused Sheet: Tag Manager */}
      {activeSheet === 'tags' && (
        <ModalSheet title="标签管理" onClose={() => setActiveSheet(null)}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }} className="mb-4">
            {data.tags.map((tag) => (
              <span
                key={tag.id}
                className="tag-badge"
                style={{ padding: '6px 10px', fontSize: 13 }}
              >
                <span className="chip-dot" style={{ background: tag.color, marginRight: 4 }} />
                {tag.name}
                <button
                  type="button"
                  style={{ marginLeft: 6, color: 'var(--ink-3)', fontWeight: 700 }}
                  onClick={() => {
                    deleteTag(tag.id);
                    toast(`已删除 ${tag.name}`, 'info');
                  }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="row-center mb-3">
            <input
              className="input"
              placeholder="输入新标签名…"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newTagName.trim()) {
                  addTag(newTagName, newTagColor);
                  setNewTagName('');
                  toast('已添加标签', 'success');
                }
              }}
            />
            <button
              type="button"
              className="btn btn-primary"
              style={{ flexShrink: 0 }}
              onClick={() => {
                if (!newTagName.trim()) return;
                addTag(newTagName, newTagColor);
                setNewTagName('');
                toast('已添加标签', 'success');
              }}
            >
              <Plus size={16} />
              添加
            </button>
          </div>
          <div className="swatch-row">
            {TAG_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch ${newTagColor === c ? 'active' : ''}`}
                style={{ background: c }}
                onClick={() => setNewTagColor(c)}
              />
            ))}
          </div>
        </ModalSheet>
      )}

      {/* Focused Sheet: Backup & Storage */}
      {activeSheet === 'backup' && (
        <ModalSheet title="备份与存储空间" onClose={() => setActiveSheet(null)}>
          {storageReport && (
            <div className="card-soft mb-3 stack-2">
              <div className="row-center" style={{ fontSize: 13, fontWeight: 600 }}>
                <HardDrive size={15} color="var(--primary)" />
                <span>本机存储诊断</span>
              </div>
              <div className="detail-kv">
                <span className="detail-kv-label">本地照片</span>
                <span className="detail-kv-val num">
                  {storageReport.photoCount} 张 · {(storageReport.photoBytes / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>
              <div className="detail-kv">
                <span className="detail-kv-label">结构化数据</span>
                <span className="detail-kv-val num">
                  {(storageReport.dataBytes / 1024).toFixed(1)} KB
                </span>
              </div>
              <div className="detail-kv">
                <span className="detail-kv-label">无引用照片</span>
                <span className="detail-kv-val num">{storageReport.orphanCount} 张</span>
              </div>
              {storageReport.orphanCount > 0 && (
                <button
                  type="button"
                  className="btn btn-soft btn-sm mt-2"
                  disabled={pruning}
                  onClick={async () => {
                    setPruning(true);
                    const removed = await pruneOrphanPhotos();
                    const next = await getStorageReport();
                    setStorageReport(next);
                    setPruning(false);
                    toast(`已清理 ${removed} 张无引用照片`, 'success');
                  }}
                >
                  清理 {storageReport.orphanCount} 张无引用照片
                </button>
              )}
            </div>
          )}

          <div className="muted-sm mb-3">
            App 与微信小程序采用完全一致的 JSON 结构。导出轻量备份（不含原图）即可直接复制到微信小程序「我的 → 导入备份」合并同步。
          </div>

          <div className="switch-row mb-3">
            <span style={{ fontSize: 14 }}>导出 JSON 时附带原图</span>
            <button
              type="button"
              className={`toggle ${includePhotos ? 'on' : ''}`}
              onClick={() => setIncludePhotos((v) => !v)}
            />
          </div>

          <div className="stack-2">
            <button type="button" className="btn btn-primary btn-block" onClick={handleExportJson}>
              <Download size={16} />
              导出 JSON 备份
            </button>
            <button type="button" className="btn btn-outline btn-block" onClick={() => importRef.current?.click()}>
              <Upload size={16} />
              导入 JSON 备份
            </button>
            <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={handleImportFile} />

            <div className="divider" />

            <div className="form-row">
              <button
                type="button"
                className="btn btn-soft"
                onClick={() => {
                  downloadText('记忆箱物品清单.csv', exportItemsToCsv(data.items, data.locations, data.tags), 'text/csv;charset=utf-8;');
                  toast('已导出物品 CSV', 'success');
                }}
              >
                物品 CSV
              </button>
              <button
                type="button"
                className="btn btn-soft"
                onClick={() => {
                  downloadText('记忆箱采购账单.csv', exportPurchasesToCsv(data.purchases), 'text/csv;charset=utf-8;');
                  toast('已导出采购 CSV', 'success');
                }}
              >
                采购 CSV
              </button>
            </div>
            <button type="button" className="btn btn-soft btn-block" onClick={handleCopyLocationTree}>
              <Copy size={15} />
              复制全部位置层级文字
            </button>
          </div>
        </ModalSheet>
      )}

      {/* Focused Sheet: Recycle Bin */}
      {activeSheet === 'trash' && (
        <ModalSheet
          title={`回收站（${trashCount}）`}
          onClose={() => setActiveSheet(null)}
          footer={
            trashCount > 0 ? (
              <button
                type="button"
                className="btn btn-danger btn-block"
                onClick={() => setConfirmEmptyTrash(true)}
              >
                <Trash2 size={15} />
                清空回收站
              </button>
            ) : undefined
          }
        >
          {trashCount === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Trash2 size={20} /></div>
              <p>回收站是空的<br />删除的物品与采购账单会先暂存于此</p>
            </div>
          ) : (
            <div className="stack-4">
              {trashedItems.length > 0 && (
                <div>
                  <div className="group-label">已删除物品（{trashedItems.length}）</div>
                  <div className="group-card">
                    {trashedItems.map((it) => (
                      <div key={it.id} className="group-row plain">
                        <div className="item-body">
                          <div className="item-name">{it.name}</div>
                          <div className="item-path num">
                            {it.quantity}{it.unit} · 删除于 {(it.deletedAt ?? '').slice(0, 10)}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => {
                            restoreItem(it.id);
                            toast(`已恢复「${it.name}」`, 'success');
                          }}
                        >
                          恢复
                        </button>
                        <button
                          type="button"
                          className="btn-icon"
                          style={{ color: 'var(--danger)' }}
                          aria-label="彻底删除"
                          onClick={async () => {
                            await purgeItem(it.id);
                            toast('已彻底删除', 'info');
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {trashedPurchases.length > 0 && (
                <div>
                  <div className="group-label">已删除账单（{trashedPurchases.length}）</div>
                  <div className="group-card">
                    {trashedPurchases.map((p) => (
                      <div key={p.id} className="group-row plain">
                        <div className="item-body">
                          <div className="item-name">{p.merchant}</div>
                          <div className="item-path num">
                            ¥{p.totalAmount.toFixed(2)} · {p.purchasedAt}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => {
                            restorePurchase(p.id);
                            toast(`已恢复「${p.merchant}」账单`, 'success');
                          }}
                        >
                          恢复
                        </button>
                        <button
                          type="button"
                          className="btn-icon"
                          style={{ color: 'var(--danger)' }}
                          aria-label="彻底删除"
                          onClick={async () => {
                            await purgePurchase(p.id);
                            toast('已彻底删除', 'info');
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </ModalSheet>
      )}

      {confirmEmptyTrash && (
        <ConfirmSheet
          title="清空回收站"
          description="将永久删除回收站中的所有物品、账单及对应照片，此操作不可恢复。"
          confirmLabel="永久清空"
          danger
          onCancel={() => setConfirmEmptyTrash(false)}
          onConfirm={async () => {
            await emptyTrash();
            toast('已清空回收站', 'info');
            setConfirmEmptyTrash(false);
          }}
        />
      )}

      {confirmReset && (
        <ConfirmSheet
          title="重置全部数据"
          description="将清空本机所有位置、物品、计划与采购记录，建议先导出 JSON 备份。"
          confirmLabel="确认重置"
          danger
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            resetAllData();
            setConfirmReset(false);
          }}
        />
      )}

      {pendingImport && (
        <ConfirmSheet
          title="合并导入备份"
          description={`检测到 ${pendingImport.locations.length} 个位置、${pendingImport.items.length} 件物品、${pendingImport.purchases.length} 笔采购与 ${(pendingImport.plans ?? []).length} 条计划。`}
          confirmLabel="确认合并"
          onCancel={() => setPendingImport(null)}
          onConfirm={async () => {
            await importBackupPayload(pendingImport, 'merge');
            setPendingImport(null);
            setActiveSheet(null);
          }}
        />
      )}
    </div>
  );
};
