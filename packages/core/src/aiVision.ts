import {
  LocationNode,
  OcrSettings,
  ParsedPackageResult,
  ParsedReceiptResult,
  Tag,
  createId,
  todayISO,
} from './types.js';
import { formatLocationPath, roundMoney } from './locationTree.js';
import { suggestLocationAndTags } from './parsers.js';

export type VisionTask = 'receipt' | 'order' | 'package';

export function buildVisionPrompt(
  task: VisionTask,
  locations: LocationNode[],
  tags: Tag[]
): string {
  const locList = locations
    .slice(0, 60)
    .map((l) => `- ${l.id}: ${formatLocationPath(locations, l.id)}`)
    .join('\n');
  const tagList = tags.slice(0, 40).map((t) => `- ${t.id}: ${t.name}`).join('\n');

  if (task === 'package') {
    return `你是一个家庭物品收纳助手。请识别这张物品或商品包装照片中的文字与关键信息，并严格只返回一段 JSON（不要 markdown 代码块或多余解释）：
{
  "name": "物品名称（简洁准确）",
  "brand": "品牌（没有填null）",
  "spec": "规格或净含量（如500ml、24抽，没有填null）",
  "barcode": "条形码数字（没有填null）",
  "price": 数字或null,
  "productionDate": "YYYY-MM-DD或null",
  "shelfLifeText": "保质期原文如12个月或null",
  "expiryDate": "YYYY-MM-DD或null（如能根据生产日期和保质期推算请算出）",
  "suggestedLocationId": "从下方位置列表中选最合适的一个id或null",
  "suggestedTagIds": ["从下方标签列表中选1-3个最合适id"],
  "rawText": "识别出的关键原文摘要"
}

用户现有位置列表：
${locList || '（暂无）'}

用户现有标签列表：
${tagList || '（暂无）'}`;
  }

  const sceneLabel = task === 'order' ? '电商/外卖订单截图（可能包含多件商品）' : '纸质购物小票/收据';
  return `你是一个购物记账与家庭收纳识别助手。请仔细识别这张${sceneLabel}中的所有购买明细，并严格只返回一段 JSON（不要 markdown 代码块或多余解释）：
{
  "merchant": "商家或店铺名称",
  "platform": "平台（如淘宝/京东/拼多多/美团/山姆/盒马，没有填null）",
  "purchasedAt": "YYYY-MM-DD（看不清填${todayISO()}）",
  "totalAmount": 实付总金额数字,
  "discountAmount": 优惠金额数字或0,
  "items": [
    {
      "name": "商品名称",
      "quantity": 数量数字,
      "unit": "单位（如件/瓶/盒/kg）",
      "unitPrice": 单价数字,
      "subtotal": 小计金额数字,
      "spec": "规格或null",
      "suggestedLocationId": "从下方位置列表中选最合适的id或null",
      "suggestedTagIds": ["标签id数组"]
    }
  ],
  "rawText": "识别出的关键原文"
}

注意：忽略运费说明/积分/收银员/电话等非商品信息；确保每件商品数量×单价尽量等于小计。

用户现有位置列表：
${locList || '（暂无）'}

用户现有标签列表：
${tagList || '（暂无）'}`;
}

export function buildVisionRequestPayload(
  settings: OcrSettings,
  imageDataUrl: string,
  task: VisionTask,
  locations: LocationNode[],
  tags: Tag[]
): { url: string; headers: Record<string, string>; body: Record<string, unknown> } {
  const baseUrl = settings.aiBaseUrl.replace(/\/+$/, '');
  const url = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${settings.aiApiKey.trim()}`,
  };
  const body = {
    model: settings.aiModel.trim() || 'qwen-vl-plus',
    temperature: 0.1,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: buildVisionPrompt(task, locations, tags) },
          { type: 'image_url', image_url: { url: imageDataUrl } },
        ],
      },
    ],
  };
  return { url, headers, body };
}

export function extractJsonFromModelText(text: string): Record<string, unknown> {
  if (!text) throw new Error('AI 返回内容为空');
  let cleaned = text.trim();
  const fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) cleaned = fence[1].trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('未能从 AI 返回中解析出 JSON');
  }
  const slice = cleaned.slice(start, end + 1).replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(slice) as Record<string, unknown>;
}

export function normalizeAiReceiptResult(
  json: Record<string, unknown>,
  locations: LocationNode[],
  tags: Tag[]
): ParsedReceiptResult {
  const locIdSet = new Set(locations.map((l) => l.id));
  const tagIdSet = new Set(tags.map((t) => t.id));
  const rawItems = Array.isArray(json.items) ? json.items : [];

  const items = rawItems
    .map((entry) => {
      const obj = (entry ?? {}) as Record<string, unknown>;
      const name = String(obj.name ?? '').trim();
      if (!name) return null;
      const quantity = Number(obj.quantity) > 0 ? roundMoney(Number(obj.quantity)) : 1;
      const subtotalNum = Number(obj.subtotal);
      const unitPriceNum = Number(obj.unitPrice);
      const subtotal =
        Number.isFinite(subtotalNum) && subtotalNum > 0
          ? roundMoney(subtotalNum)
          : Number.isFinite(unitPriceNum) && unitPriceNum > 0
            ? roundMoney(unitPriceNum * quantity)
            : 0;
      const unitPrice =
        Number.isFinite(unitPriceNum) && unitPriceNum > 0
          ? roundMoney(unitPriceNum)
          : quantity > 0
            ? roundMoney(subtotal / quantity)
            : 0;

      const fallback = suggestLocationAndTags(name, locations, tags);
      const locCandidate = typeof obj.suggestedLocationId === 'string' ? obj.suggestedLocationId : undefined;
      const rawTags = Array.isArray(obj.suggestedTagIds)
        ? obj.suggestedTagIds.filter((t): t is string => typeof t === 'string' && tagIdSet.has(t))
        : [];

      return {
        id: createId('pli'),
        name,
        quantity,
        unit: obj.unit ? String(obj.unit) : '件',
        unitPrice,
        subtotal,
        spec: obj.spec && obj.spec !== 'null' ? String(obj.spec) : undefined,
        suggestedLocationId: locCandidate && locIdSet.has(locCandidate) ? locCandidate : fallback.locationId,
        suggestedTagIds: rawTags.length > 0 ? rawTags : fallback.tagIds,
        addToInventory: true,
        checked: true,
      };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  const computedSubtotal = roundMoney(items.reduce((s, it) => s + it.subtotal, 0));
  const discountRaw = Number(json.discountAmount);
  const discountAmount = Number.isFinite(discountRaw) && discountRaw > 0 ? roundMoney(discountRaw) : undefined;
  const totalRaw = Number(json.totalAmount);
  const totalAmount =
    Number.isFinite(totalRaw) && totalRaw > 0
      ? roundMoney(totalRaw)
      : roundMoney(Math.max(0, computedSubtotal - (discountAmount ?? 0)));

  const expected = roundMoney(Math.max(0, computedSubtotal - (discountAmount ?? 0)));
  const sumMismatch = items.length > 0 && Math.abs(expected - totalAmount) > 0.5;
  const purchasedAt =
    typeof json.purchasedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(json.purchasedAt)
      ? json.purchasedAt
      : todayISO();

  return {
    merchant: typeof json.merchant === 'string' && json.merchant.trim() ? json.merchant.trim() : '未识别商家',
    platform: typeof json.platform === 'string' && json.platform !== 'null' && json.platform.trim()
      ? json.platform.trim()
      : undefined,
    purchasedAt,
    totalAmount,
    discountAmount,
    items,
    sumMismatch,
    computedSubtotal,
    rawText: typeof json.rawText === 'string' ? json.rawText : '',
    warnings: sumMismatch
      ? [`明细小计 ¥${computedSubtotal.toFixed(2)} 与总价 ¥${totalAmount.toFixed(2)} 存在差异，请核对。`]
      : [],
  };
}

export function normalizeAiPackageResult(
  json: Record<string, unknown>,
  locations: LocationNode[],
  tags: Tag[]
): ParsedPackageResult {
  const locIdSet = new Set(locations.map((l) => l.id));
  const tagIdSet = new Set(tags.map((t) => t.id));
  const name = typeof json.name === 'string' && json.name.trim() ? json.name.trim() : '未识别物品';
  const fallback = suggestLocationAndTags(`${name} ${String(json.brand ?? '')}`, locations, tags);

  const locCandidate = typeof json.suggestedLocationId === 'string' ? json.suggestedLocationId : undefined;
  const rawTags = Array.isArray(json.suggestedTagIds)
    ? json.suggestedTagIds.filter((t): t is string => typeof t === 'string' && tagIdSet.has(t))
    : [];
  const priceNum = Number(json.price);

  const strOrUndef = (v: unknown) =>
    typeof v === 'string' && v.trim() && v.trim() !== 'null' ? v.trim() : undefined;
  const dateOrUndef = (v: unknown) =>
    typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) ? v.trim() : undefined;

  return {
    name,
    brand: strOrUndef(json.brand),
    spec: strOrUndef(json.spec),
    barcode: strOrUndef(json.barcode),
    price: Number.isFinite(priceNum) && priceNum > 0 ? roundMoney(priceNum) : undefined,
    productionDate: dateOrUndef(json.productionDate),
    shelfLifeText: strOrUndef(json.shelfLifeText),
    expiryDate: dateOrUndef(json.expiryDate),
    suggestedLocationId: locCandidate && locIdSet.has(locCandidate) ? locCandidate : fallback.locationId,
    suggestedTagIds: rawTags.length > 0 ? rawTags : fallback.tagIds,
    rawText: typeof json.rawText === 'string' ? json.rawText : '',
  };
}
