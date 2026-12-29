import React, { useEffect, useMemo, useState } from 'react';
import { Camera, Moon, ScanLine, Sun } from 'lucide-react';
import { DecodedScanPayload, Item, summarizePlans } from '@memory-box/core';
import { AppProvider, useApp } from './store';
import { BottomNav, TabKey, ToastHost } from './components/UiParts';
import { LocationsView } from './views/LocationsView';
import { ItemsQuickFilter, ItemsView } from './views/ItemsView';
import { PlansView } from './views/PlansView';
import { CaptureMode, CaptureSheet } from './views/CaptureSheet';
import { PurchasesView } from './views/PurchasesView';
import { SettingsView } from './views/SettingsView';
import { ScannerModal } from './components/ScannerModal';
import { ItemDetailModal } from './components/ItemDetailModal';

function useResolvedThemeMode() {
  const { data } = useApp();
  const mode = data.settings.themeMode ?? 'dark';
  const palette = data.settings.themePalette ?? 'aurora';
  const pureBlack = Boolean(data.settings.pureBlack);

  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  const resolved: 'light' | 'dark' = mode === 'auto' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.mode = resolved;
    root.dataset.palette = palette;
    root.dataset.pureBlack = pureBlack ? 'true' : 'false';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolved === 'dark' ? (pureBlack ? '#000000' : '#131219') : '#F3F4F6');
    }
  }, [resolved, palette, pureBlack]);

  return resolved;
}

const MainShell: React.FC = () => {
  const { data, ready, toasts, dismissToast, updateSettings, toast } = useApp();
  const resolvedMode = useResolvedThemeMode();
  const pendingPlansCount = useMemo(() => summarizePlans(data.plans ?? []).pendingTotal, [data.plans]);
  const inStockCount = useMemo(
    () => data.items.filter((i) => !i.deletedAt && (i.status === 'in_stock' || i.status === 'lent')).length,
    [data.items]
  );

  const [tab, setTab] = useState<TabKey>('locations');
  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureDefaultLoc, setCaptureDefaultLoc] = useState<string | undefined>();
  const [captureDefaultBarcode, setCaptureDefaultBarcode] = useState<string | undefined>();
  const [captureInitialMode, setCaptureInitialMode] = useState<CaptureMode | undefined>();
  const [itemsFilter, setItemsFilter] = useState<ItemsQuickFilter | undefined>();
  const [externalLocId, setExternalLocId] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedItem, setScannedItem] = useState<Item | null>(null);

  const handleScanDetected = (payload: DecodedScanPayload) => {
    setScannerOpen(false);
    if (payload.kind === 'location') {
      const target = data.locations.find((l) => l.id === payload.locationId);
      if (target) {
        setExternalLocId(target.id);
        setTab('locations');
        toast(`已定位到「${target.name}」`, 'success');
      } else {
        toast('未在当前数据中找到该箱贴对应的位置', 'error');
      }
      return;
    }
    if (payload.kind === 'barcode') {
      const hit = data.items.find((i) => !i.deletedAt && i.barcode === payload.barcode);
      if (hit) {
        setScannedItem(hit);
        toast(`已找到在库物品「${hit.name}」`, 'success');
      } else {
        setCaptureDefaultLoc(undefined);
        setCaptureDefaultBarcode(payload.barcode);
        setCaptureInitialMode('package');
        setCaptureOpen(true);
        toast(`库中暂无条码 ${payload.barcode}，已预填录入`, 'info');
      }
      return;
    }
    toast(`扫码内容：${payload.text.slice(0, 42)}`, 'info');
  };

  if (!ready) {
    return (
      <div className="app-shell" style={{ alignItems: 'center', justifyContent: 'center', color: 'var(--ink-3)' }}>
        <div style={{ fontSize: 14, fontWeight: 500 }}>正在加载…</div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <span className="topbar-brand">记忆箱</span>
        <button
          type="button"
          className="topbar-status-pill num"
          onClick={() => setTab(tab === 'items' ? 'locations' : 'items')}
        >
          <span className="status-dot green" />
          <span>{inStockCount} 件在库</span>
        </button>
        <div className="header-actions">
          <button
            type="button"
            className="btn-icon"
            aria-label="扫码查位置或条码"
            onClick={() => setScannerOpen(true)}
          >
            <ScanLine size={17} />
          </button>
          <button
            type="button"
            className="btn-icon"
            aria-label="切换浅色或深色主题"
            onClick={() => updateSettings({ themeMode: resolvedMode === 'dark' ? 'light' : 'dark' })}
          >
            {resolvedMode === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            type="button"
            className="topbar-action-btn"
            onClick={() => {
              setCaptureDefaultLoc(undefined);
              setCaptureDefaultBarcode(undefined);
              setCaptureInitialMode(undefined);
              setCaptureOpen(true);
            }}
          >
            <Camera size={15} strokeWidth={2} />
            速记
          </button>
        </div>
      </header>

      <main className="page-main">
        {tab === 'locations' && (
          <LocationsView
            externalLocId={externalLocId}
            onClearExternalLoc={() => setExternalLocId(null)}
            onJumpToItemsFilter={(f) => {
              setItemsFilter(f);
              setTab('items');
            }}
            onOpenCaptureForLocation={(locId) => {
              setCaptureDefaultLoc(locId);
              setCaptureDefaultBarcode(undefined);
              setCaptureInitialMode('package');
              setCaptureOpen(true);
            }}
          />
        )}
        {tab === 'items' && (
          <ItemsView
            initialFilter={itemsFilter}
            onClearInitialFilter={() => setItemsFilter(undefined)}
          />
        )}
        {tab === 'plans' && <PlansView onGoPurchases={() => setTab('purchases')} />}
        {tab === 'purchases' && <PurchasesView />}
        {tab === 'settings' && <SettingsView />}
      </main>

      <BottomNav
        active={tab}
        onSelect={setTab}
        pendingPlansCount={pendingPlansCount}
      />

      {captureOpen && (
        <CaptureSheet
          defaultLocationId={captureDefaultLoc}
          defaultBarcode={captureDefaultBarcode}
          initialMode={captureInitialMode}
          onClose={() => {
            setCaptureOpen(false);
            setCaptureDefaultBarcode(undefined);
            setCaptureInitialMode(undefined);
          }}
          onSavedPurchase={() => setTab('purchases')}
        />
      )}

      {scannerOpen && (
        <ScannerModal
          onDetected={handleScanDetected}
          onClose={() => setScannerOpen(false)}
        />
      )}

      {scannedItem && (
        <ItemDetailModal item={scannedItem} onClose={() => setScannedItem(null)} />
      )}

      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <MainShell />
  </AppProvider>
);

export default App;
