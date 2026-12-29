import {
  LocationNode,
  ParsedPackageResult,
  ParsedReceiptResult,
  PurchaseLineItem,
  Tag,
  createId,
  todayISO,
} from './types.js';
import { getLocationPath, roundMoney } from './locationTree.js';

/**
 * Normalize full-width digits/symbols and noisy OCR spacing so Chinese receipts
 * and order screenshots parse deterministically.
 */
export function normalizeOcrText(raw: string): string {
  if (!raw) return '';
  let text = raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Full-width ASCII variants -> half-width
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, ' ')
    .replace(/[￥]/g, '¥')
    .replace(/[×✕✖＊]/g, 'x')
    .replace(/[：]/g, ':')
    .replace(/[，、]/g, ',')
    .replace(/[—–−]/g, '-')
    // Repair common OCR character confusions inside numeric decimals: "19.9O" / "19,9O" -> "19.90", "19,90" -> "19.90"
    .replace(/(\d)[.,](\d)[Oo](?!\d)/g, '$1.$20')
    .replace(/(\d),(\d{2})(?!\d)/g, '$1.$2')
    // Repair OCR gaps inside decimal prices like "19. 90" or "19 .90"
    .replace(/(\d)\s*\.\s*(\d{1,2})(?!\d)/g, '$1.$2')
    // Collapse multiple spaces/tabs inside each line
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n');

  // Repair separated currency symbol "¥ 19.90" -> "¥19.90"
  text = text.replace(/¥\s+(\d)/g, '¥$1');
  return text;
}

const MERCHANT_KEYWORDS: Array<{ match: RegExp; name: string; platform?: string }> = [
  { match: /山姆|Sam'?s\s*Club/i, name: '山姆会员商店', platform: '山姆' },
  { match: /盒马|Freshippo/i, name: '盒马鲜生', platform: '盒马' },
  { match: /叮咚买菜/, name: '叮咚买菜', platform: '叮咚买菜' },
  { match: /朴朴超市|朴朴/, name: '朴朴超市', platform: '朴朴' },
  { match: /胖东来/, name: '胖东来' },
  { match: /永辉/, name: '永辉超市' },
  { match: /大润发/, name: '大润发' },
  { match: /沃尔玛|Walmart/i, name: '沃尔玛' },
  { match: /家乐福/, name: '家乐福' },
  { match: /物美/, name: '物美超市' },
  { match: /华润万家/, name: '华润万家' },
  { match: /麦德龙/, name: '麦德龙' },
  { match: /开市客|Costco/i, name: 'Costco 开市客' },
  { match: /全家|FamilyMart/i, name: '全家便利店' },
  { match: /罗森|LAWSON/i, name: '罗森便利店' },
  { match: /7-?ELEVEn|711|七十一/i, name: '7-ELEVEn' },
  { match: /名创优品|MINISO/i, name: '名创优品' },
  { match: /无印良品|MUJI/i, name: '无印良品' },
  { match: /屈臣氏|Watsons/i, name: '屈臣氏' },
  { match: /迪卡侬|Decathlon/i, name: '迪卡侬' },
  { match: /宜家|IKEA/i, name: '宜家家居' },
  { match: /天猫超市/, name: '天猫超市', platform: '天猫' },
  { match: /天猫/, name: '天猫', platform: '天猫' },
  { match: /淘宝/, name: '淘宝', platform: '淘宝' },
  { match: /京东|JD\.com/i, name: '京东', platform: '京东' },
  { match: /拼多多|PDD/i, name: '拼多多', platform: '拼多多' },
  { match: /美团外卖|美团闪购|美团/, name: '美团', platform: '美团' },
  { match: /饿了么/, name: '饿了么', platform: '饿了么' },
  { match: /抖音/, name: '抖音电商', platform: '抖音' },
  { match: /小红书/, name: '小红书', platform: '小红书' },
  { match: /唯品会/, name: '唯品会', platform: '唯品会' },
];

const IGNORE_LINE_RE =
  /^(小计|合计|总计|应付|实付|实付款|实付金额|实收|应收|找零|支付|付款|微信支付|支付宝|银行卡|现金|刷卡|会员|卡号|积分|余额|收银员?|机号|终端号|流水号|单号|订单号|小票号|交易号|参考号|商户号|地址|电话|热线|客服|营业时间|欢迎光临|谢谢惠顾|请保留小票|发票|开票|开发票|税率|税额|品名|商品名称|名称\s*数量|数量\s*单价|条码|扫描|二维码|关注公众号|扫码|运费险|快递|已签收|已发货|待收货|交易成功|等待|确认收货|申请售后|退换\/售后|退换售后|联系客服|评价|去评价|延长收货|再买一单|再来一单|查看物流|查看账单|加入购物车|7天无理由|极速退款|先用后付|小时达|预计送达|店铺评分|猜你喜欢|商家已接单|骑手已送达|门店自提|更多|展开|返回|首页|购物车|我的|搜索)/;

const FEE_LINE_RE = /^(?:配送费|包装费|餐盒费|运费|打包费|基础运费|服务费)/;
const SPEC_LINE_RE = /^(?:规格|颜色分类|已选|款式|型号|口味|尺码)[:\s]/;
const TOTAL_LINE_RE = /(?:实付款|实付金额|实付|合计|总计|应付金额|应付|实收|支付金额|订单总价|共\s*\d+\s*件.{0,8}?合计|总价)/;
const DISCOUNT_LINE_RE = /(?:优惠|立减|官方立减|满减|满\d+减\d+|店铺优惠|百亿补贴|折扣|红包|代金券|券抵|会员减|抵扣|减免)/;
const NOISE_ONLY_RE = /^[-=*_~·.…\s:/\\|]+$/;
const DATE_PATTERNS = [
  /(20\d{2})[-/.年\s](\d{1,2})[-/.月\s](\d{1,2})日?/,
  /(?<!\d)(2\d)[-/](\d{1,2})[-/](\d{1,2})(?!\d)/,
  /(?<!\d)(20\d{2})(\d{2})(\d{2})(?!\d)/,
  /(?<!\d)(2[0-9])(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?!\d)/,
];

export function extractDate(text: string): string | undefined {
  for (const re of DATE_PATTERNS) {
    const m = text.match(re);
    if (!m) continue;
    let y = Number(m[1]);
    if (y < 100) y += 2000;
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (y >= 2000 && y <= 2045 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  return undefined;
}

export function detectMerchantAndPlatform(text: string): { merchant: string; platform?: string } {
  for (const kw of MERCHANT_KEYWORDS) {
    if (kw.match.test(text)) {
      return { merchant: kw.name, platform: kw.platform };
    }
  }
  const lines = text.split('\n').slice(0, 5);
  for (const line of lines) {
    const cleaned = line.replace(/[*#=_]+/g, '').trim();
    if (
      cleaned.length >= 2 &&
      cleaned.length <= 22 &&
      !IGNORE_LINE_RE.test(cleaned) &&
      !/\d{6,}/.test(cleaned) &&
      !/^\d/.test(cleaned) &&
      !/¥/.test(cleaned)
    ) {
      if (/(超市|便利|商店|药房|药店|商店|百货|生鲜|果蔬|烘焙|茶|咖啡|餐厅|店|旗舰店|专营店)/.test(cleaned)) {
        return { merchant: cleaned };
      }
    }
  }
  return { merchant: '未识别商家' };
}

function cleanItemName(name: string): string {
  return name
    .replace(/^\d{6,14}\s*/, '') // strip leading barcode
    .replace(/^[【\[]?(?:京东|淘宝|天猫|拼多多|美团|饿了么|自营|百亿补贴|包邮|热销|新鲜|秒杀|特价|推荐)[】\]]\s*/g, '')
    .replace(/^[•·*\-\d.)、]+\s*(?=[\u4e00-\u9fa5A-Za-z])/, (m) => {
      // keep things like "3M胶带" or "7喜"
      return /^\d+[.)、\s]/.test(m) || /^[•·*\-]/.test(m) ? '' : m;
    })
    .replace(/[\s,]+$/, '')
    .replace(/\s*x\s*\d+\s*$/i, '')
    .replace(/\s*¥\s*\d+(?:\.\d{1,2})?\s*$/, '')
    .trim();
}

function isLikelyProductName(line: string): boolean {
  if (!line || line.length < 2 || line.length > 60) return false;
  if (NOISE_ONLY_RE.test(line)) return false;
  if (IGNORE_LINE_RE.test(line)) return false;
  if (TOTAL_LINE_RE.test(line) && !/x\d/i.test(line)) return false;
  if (DISCOUNT_LINE_RE.test(line)) return false;
  if (/^\d{1,4}[-/.年]\d{1,2}[-/.月]\d{1,2}/.test(line)) return false;
  if (/^[\d.\s¥x/:%元件包盒瓶袋kgKGgG]+$/.test(line)) return false;
  if (/^(共\d+件|规格:|颜色:|款式:|型号:|数量:|单价:|金额:|条形码)/.test(line)) return false;
  if (!/[\u4e00-\u9fa5A-Za-z]/.test(line)) return false;
  return true;
}

function parseAmount(str: string): number | undefined {
  const n = Number(str.replace(/,/g, '').replace(/¥/g, '').trim());
  if (!Number.isFinite(n) || n < 0 || n > 1000000) return undefined;
  return roundMoney(n);
}

/**
 * Parse a Chinese receipt, e-commerce/takeout order screenshot OCR text,
 * or pasted shopping text into structured line items + totals.
 */
export function parseReceiptOrOrderText(
  rawText: string,
  locations: LocationNode[] = [],
  tags: Tag[] = []
): ParsedReceiptResult {
  const text = normalizeOcrText(rawText);
  const warnings: string[] = [];
  if (!text) {
    return {
      merchant: '未识别商家',
      purchasedAt: todayISO(),
      totalAmount: 0,
      items: [],
      sumMismatch: false,
      computedSubtotal: 0,
      rawText: '',
      warnings: ['未提取到可用文字，请检查图片清晰度或手动录入。'],
    };
  }

  const lines = text.split('\n');
  const { merchant, platform } = detectMerchantAndPlatform(text);
  const detectedDate = extractDate(text) ?? todayISO();

  let detectedTotal: number | undefined;
  let detectedDiscount = 0;
  let detectedFee = 0;
  const items: PurchaseLineItem[] = [];
  let pendingName: string | null = null;
  let pendingSpec: string | undefined;

  function pushItem(nameRaw: string, quantity: number, unitPrice: number, subtotal: number, unit?: string, spec?: string) {
    const name = cleanItemName(nameRaw);
    if (!name || name.length < 1) return;
    if (subtotal <= 0 && unitPrice <= 0) return;
    const qty = quantity > 0 && quantity < 10000 ? roundMoney(quantity) : 1;
    const sub = subtotal > 0 ? roundMoney(subtotal) : roundMoney(qty * unitPrice);
    const up = unitPrice > 0 ? roundMoney(unitPrice) : roundMoney(sub / qty);

    const suggestion = suggestLocationAndTags(`${name} ${spec ?? ''}`, locations, tags);
    items.push({
      id: createId('pli'),
      name,
      quantity: qty,
      unit: unit || (Number.isInteger(qty) ? '件' : 'kg'),
      unitPrice: up,
      subtotal: sub,
      spec,
      suggestedLocationId: suggestion.locationId,
      suggestedTagIds: suggestion.tagIds,
      addToInventory: !isConsumableTakeout(name, platform),
      checked: true,
    });
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (NOISE_ONLY_RE.test(line)) continue;

    // 1. Capture fee lines (delivery/packaging fee) so total reconciliation stays accurate
    if (FEE_LINE_RE.test(line)) {
      const m = line.match(/¥?\s*(\d+(?:\.\d{1,2})?)\s*元?\s*$/);
      if (m) {
        const fee = parseAmount(m[1]);
        if (fee && fee > 0 && fee < 500) detectedFee = roundMoney(detectedFee + fee);
      }
      pendingName = null;
      continue;
    }

    // 1b. Capture discount lines (before item parsing so discounts never become items)
    if (DISCOUNT_LINE_RE.test(line) && !TOTAL_LINE_RE.test(line)) {
      const m = line.match(/-?\s*¥?\s*(\d+(?:\.\d{1,2})?)\s*元?\s*$/);
      if (m) {
        const d = parseAmount(m[1]);
        if (d && d > 0 && d < 50000) detectedDiscount = roundMoney(detectedDiscount + d);
      }
      pendingName = null;
      continue;
    }

    // 2. Capture total lines
    if (TOTAL_LINE_RE.test(line)) {
      const prices = Array.from(line.matchAll(/¥?\s*(\d+(?:\.\d{1,2})?)/g))
        .map((m) => parseAmount(m[1]))
        .filter((v): v is number => v !== undefined && v > 0);
      if (prices.length > 0) {
        const candidate = prices[prices.length - 1];
        // Prefer 实付款 over 合计 if seen later
        if (/(?:实付款|实付|实收|支付金额)/.test(line) || detectedTotal === undefined) {
          detectedTotal = candidate;
        }
      }
      pendingName = null;
      continue;
    }

    // 3. Capture e-commerce spec lines ("颜色分类: 白色 500ml") while keeping pendingName
    if (SPEC_LINE_RE.test(line)) {
      if (pendingName) {
        pendingSpec = line.replace(SPEC_LINE_RE, '').trim();
      }
      continue;
    }

    // 3b. Skip header/footer noise
    if (IGNORE_LINE_RE.test(line)) {
      continue;
    }

    // 4. Two-line receipt pattern: pendingName followed by "2 x 15.80 31.60" or "1.25kg 19.80/kg 24.75"
    if (pendingName) {
      // Pattern: qty x unitPrice subtotal
      const mQtyPrice = line.match(
        /^(?:数量[:\s]*)?(\d+(?:\.\d{1,3})?)\s*(kg|g|件|盒|瓶|包|袋|罐|条|支|套|个|只|份)?\s*(?:x|单价[:\s]*)\s*¥?(\d+(?:\.\d{1,2})?)(?:\/(?:kg|g|件|份))?(?:\s*(?:=|金额[:\s]*|小计[:\s]*)?\s*¥?(\d+(?:\.\d{1,2})?))?$/i
      );
      if (mQtyPrice) {
        const qty = Number(mQtyPrice[1]);
        const unit = mQtyPrice[2];
        const up = Number(mQtyPrice[3]);
        const sub = mQtyPrice[4] ? Number(mQtyPrice[4]) : roundMoney(qty * up);
        pushItem(pendingName, qty, up, sub, unit, pendingSpec);
        pendingName = null;
        pendingSpec = undefined;
        continue;
      }

      // Pattern: standalone weight + unit/kg + subtotal: "1.25kg 15.80/kg 19.75"
      const mWeight = line.match(
        /^(\d+(?:\.\d{1,3})?)\s*(kg|斤|g)\s+¥?(\d+(?:\.\d{1,2})?)(?:\/(?:kg|斤|g))?\s+¥?(\d+(?:\.\d{1,2})?)$/i
      );
      if (mWeight) {
        const qty = Number(mWeight[1]);
        const unit = mWeight[2];
        const up = Number(mWeight[3]);
        const sub = Number(mWeight[4]);
        pushItem(pendingName, qty, up, sub, unit, pendingSpec);
        pendingName = null;
        pendingSpec = undefined;
        continue;
      }

      // Pattern: price line on next row (order screenshot): "¥39.90 x2" or "¥39.90"
      const mOrderPrice = line.match(/^¥(\d+(?:\.\d{1,2})?)(?:\s*x\s*(\d+(?:\.\d{1,2})?))?$/i);
      if (mOrderPrice) {
        const up = Number(mOrderPrice[1]);
        const qty = mOrderPrice[2] ? Number(mOrderPrice[2]) : 1;
        pushItem(pendingName, qty, up, roundMoney(qty * up), undefined, pendingSpec);
        pendingName = null;
        pendingSpec = undefined;
        continue;
      }

      // Pattern: quantity alone after already pushing item ("x2" or "×2")
      const mOnlyQty = line.match(/^x\s*(\d+(?:\.\d{1,2})?)$/i);
      if (mOnlyQty && pendingName) {
        pendingSpec = pendingSpec ? `${pendingSpec}` : undefined;
        // Wait for price line or peek prev
        continue;
      }

      // Pattern: barcode + qty + unitPrice + subtotal
      const mBarcodeQty = line.match(
        /^\d{6,14}\s+(\d+(?:\.\d{1,3})?)\s+¥?(\d+(?:\.\d{1,2})?)\s+¥?(\d+(?:\.\d{1,2})?)$/
      );
      if (mBarcodeQty) {
        pushItem(
          pendingName,
          Number(mBarcodeQty[1]),
          Number(mBarcodeQty[2]),
          Number(mBarcodeQty[3]),
          undefined,
          pendingSpec
        );
        pendingName = null;
        pendingSpec = undefined;
        continue;
      }
    }

    // 5. Single-line receipt: "NAME  QTY  UNIT_PRICE  SUBTOTAL"
    const mFour = line.match(
      /^(.+?)\s+(\d+(?:\.\d{1,3})?)\s+(?:x\s*)?¥?(\d+(?:\.\d{1,2})?)\s+¥?(\d+(?:\.\d{1,2})?)\s*元?$/i
    );
    if (mFour && isLikelyProductName(mFour[1])) {
      const qty = Number(mFour[2]);
      const up = Number(mFour[3]);
      const sub = Number(mFour[4]);
      if (qty > 0 && sub > 0 && Math.abs(qty * up - sub) <= Math.max(0.5, sub * 0.25)) {
        pushItem(mFour[1], qty, up, sub);
        pendingName = null;
        pendingSpec = undefined;
        continue;
      }
    }

    // 6. Single-line: "NAME  UNIT_PRICE  xQTY  SUBTOTAL" or "NAME xQTY ¥PRICE"
    const mNameQtyPrice = line.match(
      /^(.+?)\s+x\s*(\d+(?:\.\d{1,2})?)\s+(?:¥\s*)?(\d+(?:\.\d{1,2})?)\s*元?$/i
    );
    if (mNameQtyPrice && isLikelyProductName(mNameQtyPrice[1])) {
      const qty = Number(mNameQtyPrice[2]);
      const priceVal = Number(mNameQtyPrice[3]);
      // Decide if priceVal is subtotal or unitPrice: in pasted order texts "可乐 x2 6.00" is usually subtotal,
      // while "¥15.00" is ambiguous; treat trailing number as subtotal if >= qty and round.
      const sub = priceVal;
      const up = roundMoney(sub / qty);
      pushItem(mNameQtyPrice[1], qty, up, sub);
      pendingName = null;
      pendingSpec = undefined;
      continue;
    }

    // 7. Single-line: "NAME ¥UNIT_PRICE xQTY"
    const mNamePriceQty = line.match(
      /^(.+?)\s+¥?(\d+(?:\.\d{1,2})?)\s*元?\s+x\s*(\d+(?:\.\d{1,2})?)$/i
    );
    if (mNamePriceQty && isLikelyProductName(mNamePriceQty[1])) {
      const up = Number(mNamePriceQty[2]);
      const qty = Number(mNamePriceQty[3]);
      pushItem(mNamePriceQty[1], qty, up, roundMoney(up * qty));
      pendingName = null;
      pendingSpec = undefined;
      continue;
    }

    // 8. Single-line: "NAME ¥PRICE" or "NAME 19.90" (with decimal or currency symbol)
    const mSimple = line.match(/^(.+?)\s+(¥\d+(?:\.\d{1,2})?|\d+\.\d{1,2})\s*元?$/);
    if (mSimple && isLikelyProductName(mSimple[1])) {
      const val = parseAmount(mSimple[2]);
      if (val !== undefined && val > 0 && val < 100000) {
        // Check if next line is "x2" multiplier
        let qty = 1;
        const nextLine = lines[i + 1];
        if (nextLine && /^x\s*(\d+(?:\.\d{1,2})?)$/i.test(nextLine)) {
          const mq = nextLine.match(/^x\s*(\d+(?:\.\d{1,2})?)$/i)!;
          qty = Number(mq[1]);
          i++;
          pushItem(mSimple[1], qty, val, roundMoney(val * qty));
        } else {
          pushItem(mSimple[1], 1, val, val);
        }
        pendingName = null;
        pendingSpec = undefined;
        continue;
      }
    }

    // 9. Pasted casual format: "纸巾 20元" or "苹果 15"
    const mCasual = line.match(/^([\u4e00-\u9fa5A-Za-z][\u4e00-\u9fa5A-Za-z0-9()（）\-\s/]{0,30})\s+(\d+(?:\.\d{1,2})?)\s*元$/);
    if (mCasual && isLikelyProductName(mCasual[1])) {
      const val = parseAmount(mCasual[2]);
      if (val !== undefined && val > 0) {
        pushItem(mCasual[1], 1, val, val);
        pendingName = null;
        pendingSpec = undefined;
        continue;
      }
    }

    // 10. Otherwise, maybe it's a product name whose price is on the next line
    if (/^x\s*(\d+(?:\.\d{1,2})?)$/i.test(line) && items.length > 0 && !pendingName) {
      const mq = line.match(/^x\s*(\d+(?:\.\d{1,2})?)$/i)!;
      const qty = Number(mq[1]);
      if (qty > 0 && qty < 1000) {
        const last = items[items.length - 1];
        if (last.quantity === 1) {
          last.quantity = qty;
          last.subtotal = roundMoney(last.unitPrice * qty);
        }
      }
      continue;
    }

    if (isLikelyProductName(line) && !/¥\d/.test(line)) {
      pendingName = line;
      pendingSpec = undefined;
    }
  }

  const computedSubtotal = roundMoney(items.reduce((sum, it) => sum + it.subtotal, 0));
  const totalAmount =
    detectedTotal !== undefined && detectedTotal > 0
      ? roundMoney(detectedTotal)
      : roundMoney(Math.max(0, computedSubtotal + detectedFee - detectedDiscount));

  const expectedTotal = roundMoney(Math.max(0, computedSubtotal + detectedFee - detectedDiscount));
  const sumMismatch =
    detectedTotal !== undefined &&
    items.length > 0 &&
    Math.abs(expectedTotal - detectedTotal) > 0.5;

  if (items.length === 0) {
    warnings.push('未能自动拆出商品明细，请手动添加或填写 AI 视觉 API Key 提升识别准确率。');
  } else if (sumMismatch) {
    warnings.push(
      `明细小计 ¥${computedSubtotal.toFixed(2)}${detectedFee > 0 ? `（含运费/包装费 ¥${detectedFee.toFixed(2)}）` : ''}${detectedDiscount > 0 ? `（减优惠 ¥${detectedDiscount.toFixed(2)}）` : ''} 与识别总价 ¥${detectedTotal?.toFixed(2)} 不一致，请核对数量或单价。`
    );
  } else if (detectedFee > 0) {
    warnings.push(`已自动计入配送/包装费 ¥${detectedFee.toFixed(2)}，实付金额核对一致。`);
  }

  return {
    merchant,
    platform,
    purchasedAt: detectedDate,
    totalAmount,
    discountAmount: detectedDiscount > 0 ? detectedDiscount : undefined,
    items,
    sumMismatch,
    computedSubtotal,
    rawText: text,
    warnings,
  };
}

function isConsumableTakeout(name: string, platform?: string): boolean {
  if (platform === '美团' || platform === '饿了么') {
    if (/(饭|面|粉|粥|堡|炸鸡|奶茶|咖啡|套餐|盖饭|小炒|外卖|烧烤|饺子|包子)/.test(name)) {
      return true;
    }
  }
  return false;
}

/**
 * Extract product metadata from packaging / label OCR text.
 */
export function parsePackageText(
  rawText: string,
  locations: LocationNode[] = [],
  tags: Tag[] = []
): ParsedPackageResult {
  const text = normalizeOcrText(rawText);
  const lines = text.split('\n');

  let name = '';
  let brand: string | undefined;
  let spec: string | undefined;
  let barcode: string | undefined;
  let price: number | undefined;
  let productionDate: string | undefined;
  let expiryDate: string | undefined;
  let shelfLifeText: string | undefined;

  // Barcode (EAN-13 / EAN-8, Chinese starts with 69)
  const mBarcode = text.match(/\b(69\d{11}|\d{13})\b/);
  if (mBarcode) barcode = mBarcode[1];

  // Explicit labeled fields
  const mName = text.match(/(?:品名|产品名称|商品名称|名称)[:\s]*([^\n]{2,36})/);
  if (mName) name = mName[1].trim();

  const mBrand = text.match(/(?:品牌)[:\s]*([^\n]{1,20})/);
  if (mBrand) brand = mBrand[1].trim();

  const mSpec = text.match(
    /(?:净含量|规格|容量|重量|包装规格)[:\s]*([^\n]{1,24})/
  );
  if (mSpec) {
    spec = mSpec[1].trim();
  } else {
    const mInlineSpec = text.match(
      /(\d+(?:\.\d+)?\s*(?:ml|mL|ML|L|l|g|G|kg|KG|抽|片|粒|枚|袋|包|瓶|支|卷|张|只|颗)(?:\s*x\s*\d+(?:袋|包|瓶|盒|罐|支|卷)?)?)/
    );
    if (mInlineSpec) spec = mInlineSpec[1].replace(/\s+/g, '');
  }

  const mPrice = text.match(/(?:零售价|建议零售价|售价|价格|¥)\s*[:：]?\s*¥?(\d+(?:\.\d{1,2})?)/);
  if (mPrice) price = parseAmount(mPrice[1]);

  // Production date
  const mProd = text.match(
    /(?:生产日期|制造日期|MFG|PRD)[:\s]*([^\n]{6,20})/i
  );
  if (mProd) productionDate = extractDate(mProd[1]);

  // Expiry date
  const mExp = text.match(
    /(?:有效期至|保质期至|此日期前最佳|到期日期|EXP|BBE)[:\s]*([^\n]{6,20})/i
  );
  if (mExp) expiryDate = extractDate(mExp[1]);

  // Shelf life duration (supports digits, English M/months, and Chinese numerals: 一年半/两年/半年)
  const mLife = text.match(
    /(?:保质期|有效期)[:\s]*(?:常温下?)?(\d+)\s*(年|个月|月|天|日|M|months?|days?)/i
  );
  if (mLife) {
    const amount = Number(mLife[1]);
    const rawUnit = mLife[2].toLowerCase();
    const unit =
      rawUnit === '年'
        ? '年'
        : rawUnit === '个月' || rawUnit === '月' || rawUnit === 'm' || rawUnit.startsWith('month')
          ? '个月'
          : '天';
    shelfLifeText = `${amount}${unit}`;
    if (!expiryDate && productionDate) {
      expiryDate = addDurationToDate(productionDate, amount, unit);
    }
  } else {
    const mZhLife = text.match(/(?:保质期|有效期)[:\s]*(?:常温下?)?(半年|一年半|一年|两年|二年|三年)/);
    if (mZhLife) {
      const zhMonths: Record<string, number> = {
        半年: 6,
        一年: 12,
        一年半: 18,
        两年: 24,
        二年: 24,
        三年: 36,
      };
      shelfLifeText = mZhLife[1];
      if (!expiryDate && productionDate && zhMonths[mZhLife[1]]) {
        expiryDate = addDurationToDate(productionDate, zhMonths[mZhLife[1]], '个月');
      }
    }
  }

  // Fallback dates if OCR dropped label words
  if (!productionDate && !expiryDate) {
    const allDates: string[] = [];
    for (const line of lines) {
      const d = extractDate(line);
      if (d && !allDates.includes(d)) allDates.push(d);
    }
    allDates.sort();
    if (allDates.length === 1) {
      const today = todayISO();
      if (allDates[0] > today) expiryDate = allDates[0];
      else productionDate = allDates[0];
    } else if (allDates.length >= 2) {
      productionDate = allDates[0];
      expiryDate = allDates[allDates.length - 1];
    }
  }

  // Fallback name: pick first clean, prominent line
  if (!name) {
    const labelSkip =
      /^(配料|营养成分|能量|蛋白质|脂肪|碳水|钠|贮存|储存|食用方法|使用方法|注意事项|执行标准|食品生产许可证|生产商|经销商|产地|地址|电话|保质期|生产日期|净含量|合格证|条码|扫描|MFG|EXP)/i;
    for (const line of lines) {
      if (
        line.length >= 2 &&
        line.length <= 28 &&
        !labelSkip.test(line) &&
        !NOISE_ONLY_RE.test(line) &&
        !/^\d+$/.test(line) &&
        /[\u4e00-\u9fa5A-Za-z]/.test(line)
      ) {
        name = cleanItemName(line);
        break;
      }
    }
  }

  const suggestion = suggestLocationAndTags(`${name} ${brand ?? ''} ${text.slice(0, 120)}`, locations, tags);

  return {
    name: name || '未识别物品',
    brand,
    spec,
    barcode,
    price,
    productionDate,
    shelfLifeText,
    expiryDate,
    suggestedLocationId: suggestion.locationId,
    suggestedTagIds: suggestion.tagIds,
    rawText: text,
  };
}

export function addDurationToDate(dateISO: string, amount: number, unit: string): string {
  const parts = dateISO.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateISO;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (unit === '年') {
    d.setFullYear(d.getFullYear() + amount);
  } else if (unit === '个月' || unit === '月') {
    d.setMonth(d.getMonth() + amount);
  } else {
    d.setDate(d.getDate() + amount);
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface KeywordRule {
  keywords: RegExp;
  strongLocationHints: RegExp;
  weakLocationHints?: RegExp;
  tagHints: RegExp;
}

const SUGGESTION_RULES: KeywordRule[] = [
  {
    keywords: /牛奶|酸奶|鸡蛋|豆腐|鲜肉|牛肉|猪肉|鸡胸|虾|鱼|蔬菜|生菜|水果|草莓|蓝莓|果汁|黄油|奶酪|火腿|酸菜|泡菜/,
    strongLocationHints: /冷藏|生鲜/,
    weakLocationHints: /冰箱|厨房/,
    tagHints: /生鲜|食品|冷藏|待补货|常用/,
  },
  {
    keywords: /雪糕|冰淇淋|速冻|水饺|汤圆|牛排|冷冻|薯条|鸡翅/,
    strongLocationHints: /冷冻|冰柜/,
    weakLocationHints: /冰箱/,
    tagHints: /冷冻|食品|囤货/,
  },
  {
    keywords: /酱油|生抽|老抽|醋|盐|糖|食用油|橄榄油|面条|大米|面粉|料酒|蚝油|豆瓣酱|火锅底料|咖啡豆|茶叶|蜂蜜/,
    strongLocationHints: /调料|粮油/,
    weakLocationHints: /橱柜|吊柜|厨房|储物/,
    tagHints: /耗材|厨房|食品|常用/,
  },
  {
    keywords: /薯片|饼干|巧克力|坚果|瓜子|牛肉干|辣条|糖果|海苔|面包|糕点|零食|可乐|雪碧|汽水|饮料|苏打水|茶饮/,
    strongLocationHints: /零食/,
    weakLocationHints: /餐边柜|茶几|客厅/,
    tagHints: /零食|饮料|食品/,
  },
  {
    keywords: /洗发水|护发素|沐浴露|洗面奶|牙膏|牙刷|香皂|洗衣液|柔顺剂|消毒液|马桶|洁厕|浴巾|毛巾|湿巾|棉签/,
    strongLocationHints: /镜柜|洗漱|洗澡|清洁/,
    weakLocationHints: /卫生间|浴室|洗手台|阳台|家政/,
    tagHints: /耗材|日用品|常用|囤货/,
  },
  {
    keywords: /抽纸|卷纸|卫生纸|纸巾/,
    strongLocationHints: /电视柜|纸巾|客厅|卫生间/,
    weakLocationHints: /抽屉|储物/,
    tagHints: /耗材|日用品|常用/,
  },
  {
    keywords: /面霜|乳液|精华|防晒|口红|面膜|爽肤水|化妆|粉底|眉笔|卸妆|香水|护手霜|润唇膏/,
    strongLocationHints: /梳妆|化妆|镜柜/,
    weakLocationHints: /洗手台|洗漱|卧室/,
    tagHints: /护肤|美妆|常用/,
  },
  {
    keywords: /感冒|布洛芬|退烧|创可贴|碘伏|维生素|益生菌|胃药|过敏|药|胶囊|颗粒|滴眼液|体温计|口罩|纱布/,
    strongLocationHints: /药箱|医药|急救|保健/,
    tagHints: /医药|急救|重要/,
  },
  {
    keywords: /数据线|充电器|充电宝|插排|插线板|电池|耳机|鼠标|键盘|U盘|硬盘|内存卡|路由器|转接头|Type-?C|HDMI|灯带/i,
    strongLocationHints: /数码|电脑|配件/,
    weakLocationHints: /书桌|书房|电视柜/,
    tagHints: /数码|常用|保修/,
  },
  {
    keywords: /螺丝刀|扳手|胶带|剪刀|美工刀|卷尺|钉子|扎带|热熔胶|工具|双面胶|502|强力胶/,
    strongLocationHints: /工具|五金/,
    weakLocationHints: /阳台|玄关|杂物|储物/,
    tagHints: /工具|常用/,
  },
  {
    keywords: /笔记本|中性笔|签字笔|文件夹|书|教材|便签|订书机|回形针|马克笔|胶水|打印纸/,
    strongLocationHints: /文具|书架|办公/,
    weakLocationHints: /书桌|书房/,
    tagHints: /文具|办公|常用/,
  },
  {
    keywords: /护照|身份证|户口本|发票|合同|房产证|保修卡|银行卡|说明书|钥匙|证件|病历/,
    strongLocationHints: /证件|文件|保险/,
    weakLocationHints: /书房|玄关/,
    tagHints: /重要证件|保修/,
  },
  {
    keywords: /袜子|内衣|T恤|衬衫|裤子|外套|羽绒服|毛衣|睡衣|帽子|围巾|拖鞋|运动鞋/,
    strongLocationHints: /衣柜|衣物|换季|鞋柜/,
    weakLocationHints: /卧室|玄关/,
    tagHints: /衣物|季节性/,
  },
  {
    keywords: /垃圾袋|保鲜膜|保鲜袋|洗洁精|百洁布|钢丝球|刷子|扫把|拖把|粘毛器|除湿/,
    strongLocationHints: /清洁|家政|水槽|洗手池/,
    weakLocationHints: /阳台|厨房/,
    tagHints: /耗材|日用品|待补货/,
  },
];

export function suggestLocationAndTags(
  text: string,
  locations: LocationNode[],
  tags: Tag[]
): { locationId?: string; tagIds: string[] } {
  const lower = text.trim();
  if (!lower) return { tagIds: [] };

  let bestLocId: string | undefined;
  let bestScore = 0;
  const matchedTagIds = new Set<string>();

  for (const rule of SUGGESTION_RULES) {
    if (!rule.keywords.test(lower)) continue;

    if (locations.length > 0) {
      for (const loc of locations) {
        const depth = getLocationPath(locations, loc.id).length;
        let score = 0;
        if (rule.strongLocationHints.test(loc.name)) {
          score = 100 + depth * 5;
        } else if (rule.weakLocationHints && rule.weakLocationHints.test(loc.name)) {
          score = 30 + depth * 3;
        } else {
          const pathText = getLocationPath(locations, loc.id).map((p) => p.name).join(' ');
          if (rule.strongLocationHints.test(pathText)) {
            score = 60 + depth * 2;
          } else if (rule.weakLocationHints && rule.weakLocationHints.test(pathText)) {
            score = 15 + depth;
          }
        }
        if (score > bestScore) {
          bestScore = score;
          bestLocId = loc.id;
        }
      }
    }

    for (const tag of tags) {
      if (rule.tagHints.test(tag.name)) {
        matchedTagIds.add(tag.id);
      }
    }
  }

  return {
    locationId: bestLocId,
    tagIds: Array.from(matchedTagIds).slice(0, 3),
  };
}
