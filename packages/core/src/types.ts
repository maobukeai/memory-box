export type ItemStatus = 'in_stock' | 'used_up' | 'discarded' | 'lent';

export interface LocationNode {
  id: string;
  parentId: string | null;
  name: string;
  icon: string;
  color: string;
  code?: string;
  note?: string;
  sortOrder: number;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface Item {
  id: string;
  name: string;
  locationId: string;
  tagIds: string[];
  quantity: number;
  unit: string;
  price?: number;
  brand?: string;
  spec?: string;
  barcode?: string;
  productionDate?: string; // YYYY-MM-DD
  expiryDate?: string; // YYYY-MM-DD
  purchaseDate?: string; // YYYY-MM-DD
  purchaseRecordId?: string;
  photoId?: string;
  photoIds?: string[];
  ocrText?: string;
  note?: string;
  lowStockThreshold?: number;
  status: ItemStatus;
  lentTo?: string;
  deletedAt?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PurchaseSourceType = 'receipt' | 'order' | 'text' | 'manual';

export interface PurchaseLineItem {
  id: string;
  name: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  subtotal: number;
  spec?: string;
  brand?: string;
  expiryDate?: string;
  suggestedLocationId?: string;
  suggestedTagIds?: string[];
  addToInventory?: boolean;
  linkedItemId?: string;
  checked?: boolean;
}

export interface PurchaseRecord {
  id: string;
  sourceType: PurchaseSourceType;
  merchant: string;
  platform?: string;
  purchasedAt: string; // YYYY-MM-DD
  totalAmount: number;
  discountAmount?: number;
  items: PurchaseLineItem[];
  photoId?: string;
  photoIds?: string[];
  ocrText?: string;
  note?: string;
  deletedAt?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PhotoAsset {
  id: string;
  dataUrl: string;
  width?: number;
  height?: number;
  size?: number;
  createdAt: string;
}

export type OcrMode = 'auto' | 'offline' | 'ai';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type ThemePalette = 'aurora' | 'sky' | 'mint' | 'sakura' | 'linen';

export interface OcrSettings {
  mode: OcrMode;
  aiBaseUrl: string;
  aiApiKey: string;
  aiModel: string;
  preprocessReceipt: boolean;
  customOcrEndpoint?: string;
  tessLangPath?: string;
  themeMode?: ThemeMode;
  themePalette?: ThemePalette;
  pureBlack?: boolean;
}

export type PlanType = 'buy' | 'todo' | 'note';
export type PlanPriority = 'normal' | 'high';

export interface PlanItem {
  id: string;
  type: PlanType;
  title: string;
  completed: boolean;
  completedAt?: string;
  priority?: PlanPriority;
  dueDate?: string; // YYYY-MM-DD
  quantity?: number;
  unit?: string;
  estimatedPrice?: number;
  locationId?: string;
  tagIds?: string[];
  note?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppData {
  version: number;
  updatedAt: string;
  locations: LocationNode[];
  tags: Tag[];
  items: Item[];
  purchases: PurchaseRecord[];
  plans?: PlanItem[];
  settings: OcrSettings;
}

export interface BackupPayload extends AppData {
  app: 'memory-box';
  exportedAt: string;
  photos?: Record<string, PhotoAsset>;
}

export interface ParsedReceiptResult {
  merchant: string;
  platform?: string;
  purchasedAt: string;
  totalAmount: number;
  discountAmount?: number;
  items: PurchaseLineItem[];
  sumMismatch: boolean;
  computedSubtotal: number;
  rawText: string;
  warnings: string[];
}

export interface ParsedPackageResult {
  name: string;
  brand?: string;
  spec?: string;
  barcode?: string;
  price?: number;
  productionDate?: string;
  shelfLifeText?: string;
  expiryDate?: string;
  suggestedLocationId?: string;
  suggestedTagIds: string[];
  rawText: string;
}

export const SCHEMA_VERSION = 1;

export const DEFAULT_OCR_SETTINGS: OcrSettings = {
  mode: 'auto',
  aiBaseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  aiApiKey: '',
  aiModel: 'qwen-vl-plus',
  preprocessReceipt: true,
  customOcrEndpoint: '',
  tessLangPath: '',
  themeMode: 'dark',
  themePalette: 'aurora',
  pureBlack: false,
};

export const AI_PROVIDER_PRESETS: Array<{
  id: string;
  label: string;
  baseUrl: string;
  model: string;
  hint: string;
}> = [
  {
    id: 'qwen',
    label: '通义千问 Qwen-VL',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-vl-plus',
    hint: '中文小票与商品包装识别极准，阿里云百炼免费额度充足',
  },
  {
    id: 'zhipu',
    label: '智谱 GLM-4V',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4v-flash',
    hint: 'GLM-4V-Flash 免费高速，支持中文订单截图',
  },
  {
    id: 'siliconflow',
    label: '硅基流动 SiliconFlow',
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'Qwen/Qwen2.5-VL-7B-Instruct',
    hint: '兼容 OpenAI 格式，可选多种开源视觉模型',
  },
  {
    id: 'openai',
    label: 'OpenAI / 兼容接口',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    hint: '支持任何 OpenAI Chat Completions 视觉接口',
  },
];

export const LOCATION_COLORS = [
  '#7651C7',
  '#1264D5',
  '#098340',
  '#C45300',
  '#0F7D8C',
  '#CC3B72',
  '#996200',
  '#61646D',
];

export const LOCATION_ICONS = [
  '🏠', '🛋️', '🛏️', '🍳', '🧊', '🚿', '📚', '🖥️',
  '🪴', '🚪', '🗄️', '📦', '🧺', '🧰', '💊', '🎒',
  '🚗', '🏢', '🧴', '🍽️', '👕', '👟', '🔌', '🔑',
];

export const TAG_COLORS = [
  '#7651C7',
  '#1264D5',
  '#098340',
  '#C45300',
  '#CC3B72',
  '#C63636',
  '#0F7D8C',
  '#61646D',
];

export function createId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function getItemPhotoIds(item: Pick<Item, 'photoId' | 'photoIds'>): string[] {
  const list = Array.isArray(item.photoIds) ? item.photoIds.filter(Boolean) : [];
  if (list.length > 0) return list;
  return item.photoId ? [item.photoId] : [];
}

export function getPurchasePhotoIds(pur: Pick<PurchaseRecord, 'photoId' | 'photoIds'>): string[] {
  const list = Array.isArray(pur.photoIds) ? pur.photoIds.filter(Boolean) : [];
  if (list.length > 0) return list;
  return pur.photoId ? [pur.photoId] : [];
}

export const TESS_MIRROR_PRESETS: Array<{ id: string; label: string; url: string; hint: string }> = [
  { id: 'default', label: '默认源', url: '', hint: 'Tesseract.js 官方默认 CDN（gzip 压缩包）' },
  {
    id: 'fastly',
    label: 'Fastly 镜像',
    url: 'https://fastly.jsdelivr.net/gh/tesseract-ocr/tessdata_fast@4.1.0',
    hint: '国内网络通常较快（含中英语言包）',
  },
  {
    id: 'gcore',
    label: 'Gcore 镜像',
    url: 'https://gcore.jsdelivr.net/gh/tesseract-ocr/tessdata_fast@4.1.0',
    hint: '备用 jsDelivr 加速节点',
  },
  {
    id: 'naptha',
    label: 'Naptha 压缩源',
    url: 'https://tessdata.projectnaptha.com/4.0.0_fast',
    hint: '体积更小的 gzip 压缩语言包',
  },
];
