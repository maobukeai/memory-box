import { Item, LocationNode, PlanItem, PurchaseRecord, Tag } from './types.js';
import { formatLocationPath, getTopLevelLocation, roundMoney } from './locationTree.js';

export type StatsPeriod = 'month' | 'recent3' | 'year' | 'all';

export interface BucketDatum {
  key: string;
  label: string;
  amount: number;
  count: number;
  color?: string;
  percent?: number;
}

export interface FrequentItemDatum {
  name: string;
  count: number;
  totalQty: number;
  totalAmount: number;
  lastPurchasedAt: string;
  avgPrice: number;
}

export interface PurchaseStats {
  periodLabel: string;
  totalAmount: number;
  totalDiscount: number;
  orderCount: number;
  lineItemCount: number;
  totalUnits: number;
  avgOrderAmount: number;
  inventoriedCount: number;
  trend: BucketDatum[];
  byMerchant: BucketDatum[];
  byLocation: BucketDatum[];
  byTag: BucketDatum[];
  bySource: BucketDatum[];
  frequentItems: FrequentItemDatum[];
}

export function filterPurchasesByPeriod(
  purchases: PurchaseRecord[],
  period: StatsPeriod,
  anchorMonth?: string // YYYY-MM
): { records: PurchaseRecord[]; label: string; monthKey: string } {
  const live = purchases.filter((p) => !p.deletedAt);
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthKey = anchorMonth && /^\d{4}-\d{2}$/.test(anchorMonth) ? anchorMonth : defaultMonth;
  const [ay, am] = monthKey.split('-').map(Number);

  if (period === 'month') {
    const records = live.filter((p) => p.purchasedAt.startsWith(monthKey));
    return { records, label: `${ay}年${am}月`, monthKey };
  }
  if (period === 'recent3') {
    const allowed = new Set<string>();
    for (let i = 0; i < 3; i++) {
      const d = new Date(ay, am - 1 - i, 1);
      allowed.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    const records = live.filter((p) => allowed.has(p.purchasedAt.slice(0, 7)));
    return { records, label: '近3个月', monthKey };
  }
  if (period === 'year') {
    const yearStr = String(ay);
    const records = live.filter((p) => p.purchasedAt.startsWith(yearStr));
    return { records, label: `${yearStr}年`, monthKey };
  }
  return { records: [...live], label: '全部记录', monthKey };
}

export function computePurchaseStats(
  purchases: PurchaseRecord[],
  items: Item[],
  locations: LocationNode[],
  tags: Tag[],
  period: StatsPeriod,
  anchorMonth?: string
): PurchaseStats {
  const { records, label, monthKey } = filterPurchasesByPeriod(purchases, period, anchorMonth);
  const tagMap = new Map(tags.map((t) => [t.id, t]));
  const itemById = new Map(items.map((it) => [it.id, it]));

  let totalAmount = 0;
  let totalDiscount = 0;
  let lineItemCount = 0;
  let totalUnits = 0;
  let inventoriedCount = 0;

  const merchantMap = new Map<string, { amount: number; count: number }>();
  const locationMap = new Map<string, { label: string; amount: number; count: number; color: string }>();
  const tagAggMap = new Map<string, { label: string; amount: number; count: number; color: string }>();
  const sourceMap = new Map<string, { amount: number; count: number }>();
  const trendMap = new Map<string, { label: string; amount: number; count: number }>();
  const freqMap = new Map<string, FrequentItemDatum>();

  const sourceNames: Record<string, string> = {
    receipt: '纸质小票',
    order: '订单截图',
    text: '文字拆解',
    manual: '手动录入',
  };

  for (const p of records) {
    totalAmount += p.totalAmount || 0;
    totalDiscount += p.discountAmount || 0;

    const mKey = (p.platform || p.merchant || '其他').trim();
    const mEntry = merchantMap.get(mKey) ?? { amount: 0, count: 0 };
    mEntry.amount += p.totalAmount || 0;
    mEntry.count += 1;
    merchantMap.set(mKey, mEntry);

    const sKey = p.sourceType || 'manual';
    const sEntry = sourceMap.get(sKey) ?? { amount: 0, count: 0 };
    sEntry.amount += p.totalAmount || 0;
    sEntry.count += 1;
    sourceMap.set(sKey, sEntry);

    // Trend bucket: by week/day for month, by month otherwise
    let tKey: string;
    let tLabel: string;
    if (period === 'month') {
      const day = Number(p.purchasedAt.slice(8, 10)) || 1;
      tKey = p.purchasedAt.slice(0, 10);
      tLabel = `${day}日`;
    } else {
      tKey = p.purchasedAt.slice(0, 7);
      const mo = Number(tKey.slice(5, 7));
      tLabel = `${mo}月`;
    }
    const tEntry = trendMap.get(tKey) ?? { label: tLabel, amount: 0, count: 0 };
    tEntry.amount += p.totalAmount || 0;
    tEntry.count += 1;
    trendMap.set(tKey, tEntry);

    for (const line of p.items) {
      lineItemCount += 1;
      totalUnits += line.quantity || 1;
      const linked = line.linkedItemId ? itemById.get(line.linkedItemId) : undefined;
      if (linked) inventoriedCount += 1;

      const targetLocId = linked?.locationId ?? line.suggestedLocationId;
      const topLoc = getTopLevelLocation(locations, targetLocId);
      const locKey = topLoc?.id ?? '__unassigned__';
      const locEntry = locationMap.get(locKey) ?? {
        label: topLoc ? `${topLoc.icon} ${topLoc.name}` : '未入库/消耗',
        amount: 0,
        count: 0,
        color: topLoc?.color ?? '#9C968B',
      };
      locEntry.amount += line.subtotal || 0;
      locEntry.count += 1;
      locationMap.set(locKey, locEntry);

      const lineTagIds = linked?.tagIds ?? line.suggestedTagIds ?? [];
      for (const tid of lineTagIds) {
        const tag = tagMap.get(tid);
        if (!tag) continue;
        const ta = tagAggMap.get(tid) ?? { label: tag.name, amount: 0, count: 0, color: tag.color };
        ta.amount += line.subtotal || 0;
        ta.count += 1;
        tagAggMap.set(tid, ta);
      }

      const normName = line.name.replace(/\s+/g, '').replace(/\d+(?:ml|g|kg|l|抽|片|包|瓶|袋|粒)/gi, '').slice(0, 20) || line.name;
      const prevFreq = freqMap.get(normName) ?? {
        name: line.name,
        count: 0,
        totalQty: 0,
        totalAmount: 0,
        lastPurchasedAt: p.purchasedAt,
        avgPrice: 0,
      };
      prevFreq.count += 1;
      prevFreq.totalQty = roundMoney(prevFreq.totalQty + (line.quantity || 1));
      prevFreq.totalAmount = roundMoney(prevFreq.totalAmount + (line.subtotal || 0));
      if (p.purchasedAt > prevFreq.lastPurchasedAt) {
        prevFreq.lastPurchasedAt = p.purchasedAt;
        prevFreq.name = line.name;
      }
      prevFreq.avgPrice = prevFreq.totalQty > 0 ? roundMoney(prevFreq.totalAmount / prevFreq.totalQty) : 0;
      freqMap.set(normName, prevFreq);
    }
  }

  // Ensure continuous trend buckets for recent3 / year
  const trend: BucketDatum[] = [];
  const [ay, am] = monthKey.split('-').map(Number);
  if (period === 'recent3') {
    for (let i = 2; i >= 0; i--) {
      const d = new Date(ay, am - 1 - i, 1);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const e = trendMap.get(k);
      trend.push({
        key: k,
        label: `${d.getMonth() + 1}月`,
        amount: roundMoney(e?.amount ?? 0),
        count: e?.count ?? 0,
      });
    }
  } else if (period === 'year') {
    for (let m = 1; m <= 12; m++) {
      const k = `${ay}-${String(m).padStart(2, '0')}`;
      const e = trendMap.get(k);
      trend.push({
        key: k,
        label: `${m}月`,
        amount: roundMoney(e?.amount ?? 0),
        count: e?.count ?? 0,
      });
    }
  } else {
    Array.from(trendMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([k, v]) => {
        trend.push({ key: k, label: v.label, amount: roundMoney(v.amount), count: v.count });
      });
  }

  const withPercent = (arr: BucketDatum[], denom: number): BucketDatum[] =>
    arr
      .sort((a, b) => b.amount - a.amount)
      .map((item) => ({
        ...item,
        amount: roundMoney(item.amount),
        percent: denom > 0 ? Math.round((item.amount / denom) * 100) : 0,
      }));

  const palette = ['#7651C7', '#1264D5', '#098340', '#C45300', '#0F7D8C', '#CC3B72'];

  const byMerchant = withPercent(
    Array.from(merchantMap.entries()).map(([k, v], i) => ({
      key: k,
      label: k,
      amount: v.amount,
      count: v.count,
      color: palette[i % palette.length],
    })),
    totalAmount
  );

  const locSum = Array.from(locationMap.values()).reduce((s, v) => s + v.amount, 0);
  const byLocation = withPercent(
    Array.from(locationMap.entries()).map(([k, v]) => ({
      key: k,
      label: v.label,
      amount: v.amount,
      count: v.count,
      color: v.color,
    })),
    locSum
  );

  const tagSum = Array.from(tagAggMap.values()).reduce((s, v) => s + v.amount, 0);
  const byTag = withPercent(
    Array.from(tagAggMap.entries()).map(([k, v]) => ({
      key: k,
      label: v.label,
      amount: v.amount,
      count: v.count,
      color: v.color,
    })),
    tagSum
  );

  const bySource = withPercent(
    Array.from(sourceMap.entries()).map(([k, v], i) => ({
      key: k,
      label: sourceNames[k] ?? k,
      amount: v.amount,
      count: v.count,
      color: palette[i % palette.length],
    })),
    totalAmount
  );

  const frequentItems = Array.from(freqMap.values())
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, 10);

  return {
    periodLabel: label,
    totalAmount: roundMoney(totalAmount),
    totalDiscount: roundMoney(totalDiscount),
    orderCount: records.length,
    lineItemCount,
    totalUnits: roundMoney(totalUnits),
    avgOrderAmount: records.length > 0 ? roundMoney(totalAmount / records.length) : 0,
    inventoriedCount,
    trend,
    byMerchant,
    byLocation,
    byTag,
    bySource,
    frequentItems,
  };
}

export function getDaysUntilExpiry(expiryDate?: string): number | undefined {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) return undefined;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [y, m, d] = expiryDate.split('-').map(Number);
  const exp = new Date(y, m - 1, d).getTime();
  return Math.round((exp - today) / (1000 * 60 * 60 * 24));
}

export interface InventoryAlerts {
  expired: Item[];
  expiringSoon: Item[]; // <= 30 days
  lowStock: Item[];
  untagged: Item[];
}

export function computeInventoryAlerts(items: Item[], soonDays = 30): InventoryAlerts {
  const active = items.filter((it) => !it.deletedAt && (it.status === 'in_stock' || it.status === 'lent'));
  const expired: Item[] = [];
  const expiringSoon: Item[] = [];
  const lowStock: Item[] = [];
  const untagged: Item[] = [];

  for (const item of active) {
    const days = getDaysUntilExpiry(item.expiryDate);
    if (days !== undefined) {
      if (days < 0) expired.push(item);
      else if (days <= soonDays) expiringSoon.push(item);
    }
    if (item.lowStockThreshold !== undefined && item.quantity <= item.lowStockThreshold) {
      lowStock.push(item);
    }
    if (item.tagIds.length === 0) {
      untagged.push(item);
    }
  }

  return { expired, expiringSoon, lowStock, untagged };
}

function csvCell(val: unknown): string {
  const s = val === undefined || val === null ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportItemsToCsv(
  items: Item[],
  locations: LocationNode[],
  tags: Tag[]
): string {
  const tagMap = new Map(tags.map((t) => [t.id, t.name]));
  const statusMap: Record<string, string> = {
    in_stock: '在库',
    used_up: '已用完',
    discarded: '已丢弃',
    lent: '已借出',
  };
  const header = ['名称', '位置路径', '标签', '数量', '单位', '单价(元)', '小计(元)', '品牌', '规格', '生产日期', '过期日期', '购买日期', '状态', '备注'];
  const rows = items
    .filter((it) => !it.deletedAt)
    .map((it) => [
    it.name,
    formatLocationPath(locations, it.locationId),
    it.tagIds.map((id) => tagMap.get(id)).filter(Boolean).join(' / '),
    it.quantity,
    it.unit,
    it.price ?? '',
    it.price !== undefined ? roundMoney(it.price * (it.quantity || 1)) : '',
    it.brand ?? '',
    it.spec ?? '',
    it.productionDate ?? '',
    it.expiryDate ?? '',
    it.purchaseDate ?? '',
    statusMap[it.status] ?? it.status,
    it.note ?? '',
  ]);
  return '\uFEFF' + [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
}

export interface PlanSummary {
  pendingBuy: number;
  pendingTodo: number;
  pendingNote: number;
  pendingTotal: number;
  completedCount: number;
  estimatedBuyTotal: number;
  overdueCount: number;
}

export function summarizePlans(plans: PlanItem[] = []): PlanSummary {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  let pendingBuy = 0;
  let pendingTodo = 0;
  let pendingNote = 0;
  let completedCount = 0;
  let estimatedBuyTotal = 0;
  let overdueCount = 0;

  for (const p of plans) {
    if (p.completed) {
      completedCount += 1;
      continue;
    }
    if (p.type === 'buy') {
      pendingBuy += 1;
      if (p.estimatedPrice && p.estimatedPrice > 0) {
        estimatedBuyTotal += p.estimatedPrice * (p.quantity && p.quantity > 0 ? p.quantity : 1);
      }
    } else if (p.type === 'todo') {
      pendingTodo += 1;
    } else {
      pendingNote += 1;
    }
    if (p.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(p.dueDate) && p.dueDate < today) {
      overdueCount += 1;
    }
  }

  return {
    pendingBuy,
    pendingTodo,
    pendingNote,
    pendingTotal: pendingBuy + pendingTodo + pendingNote,
    completedCount,
    estimatedBuyTotal: roundMoney(estimatedBuyTotal),
    overdueCount,
  };
}

export function exportPurchasesToCsv(purchases: PurchaseRecord[]): string {
  const sourceNames: Record<string, string> = {
    receipt: '纸质小票',
    order: '订单截图',
    text: '文字拆解',
    manual: '手动录入',
  };
  const header = ['日期', '商家', '平台', '来源', '订单总价(元)', '优惠(元)', '商品名称', '数量', '单价(元)', '小计(元)', '规格', '备注'];
  const rows: unknown[][] = [];
  for (const p of purchases.filter((row) => !row.deletedAt)) {
    if (p.items.length === 0) {
      rows.push([p.purchasedAt, p.merchant, p.platform ?? '', sourceNames[p.sourceType] ?? p.sourceType, p.totalAmount, p.discountAmount ?? '', '', '', '', '', '', p.note ?? '']);
      continue;
    }
    for (const line of p.items) {
      rows.push([
        p.purchasedAt,
        p.merchant,
        p.platform ?? '',
        sourceNames[p.sourceType] ?? p.sourceType,
        p.totalAmount,
        p.discountAmount ?? '',
        line.name,
        line.quantity,
        line.unitPrice,
        line.subtotal,
        line.spec ?? '',
        p.note ?? '',
      ]);
    }
  }
  return '\uFEFF' + [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
}
