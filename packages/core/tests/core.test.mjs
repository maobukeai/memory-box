import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBackupPayload,
  buildLocationTree,
  buildQrMatrix,
  buildQrSvg,
  canMoveLocation,
  clearDemoData,
  computeInventoryAlerts,
  computeLocationAggregates,
  computePurchaseStats,
  createStarterLocationsData,
  decodeScanPayload,
  encodeLocationQr,
  exportItemsToCsv,
  exportPurchasesToCsv,
  extractJsonFromModelText,
  formatLocationPath,
  getItemPhotoIds,
  getPurchasePhotoIds,
  mergeAppData,
  normalizeAiPackageResult,
  normalizeAiReceiptResult,
  parseBackupJson,
  parsePackageText,
  parseReceiptOrOrderText,
  summarizePlans,
} from '../dist/index.js';

test('location tree supports nested categories and prevents cycles', () => {
  const data = createStarterLocationsData();
  assert.equal(formatLocationPath(data.locations, 'loc_kitchen_fridge_cold'), '厨房 › 冰箱 › 冷藏室中层');

  const agg = computeLocationAggregates(data.locations, data.items);
  assert.equal(agg.get('loc_kitchen')?.totalItemCount, 2);
  assert.equal(agg.get('loc_kitchen_fridge')?.totalItemCount, 1);
  assert.equal(agg.get('loc_living_tv_l')?.directItemCount, 2);

  assert.equal(canMoveLocation(data.locations, 'loc_kitchen', 'loc_kitchen_fridge_cold'), false);
  assert.equal(canMoveLocation(data.locations, 'loc_kitchen_fridge', 'loc_living'), true);

  const tree = buildLocationTree(data.locations, data.items);
  assert.equal(tree.length, 6);
});

test('soft-deleted items and purchases are excluded from counts, alerts, stats and CSV', () => {
  const data = createStarterLocationsData();
  data.items[0].deletedAt = '2026-12-29T00:00:00Z'; // soft-delete milk
  data.purchases[0].deletedAt = '2026-12-29T00:00:00Z'; // soft-delete hema receipt

  const agg = computeLocationAggregates(data.locations, data.items);
  assert.equal(agg.get('loc_kitchen_fridge_cold')?.directItemCount, 0);
  assert.equal(agg.get('loc_kitchen')?.totalItemCount, 1);

  const alerts = computeInventoryAlerts(data.items, 30);
  assert.equal(alerts.expiringSoon.some((i) => i.id === data.items[0].id), false);

  const stats = computePurchaseStats(data.purchases, data.items, data.locations, data.tags, 'all');
  assert.equal(stats.orderCount, 2);

  const csvItems = exportItemsToCsv(data.items, data.locations, data.tags);
  assert.equal(csvItems.includes('蒙牛纯牛奶'), false);
  const csvPur = exportPurchasesToCsv(data.purchases);
  assert.equal(csvPur.includes('盒马鲜生'), false);
});

test('receipt parser handles Chinese two-line thermal receipts, OCR typos, weight, and discounts', () => {
  const data = createStarterLocationsData();
  const raw = `
  **** 盒马鲜生 ****
  日期：2026-12-28 18:20
  收银员：008
  蒙牛纯牛奶 250ml×12
  1 x 39,9O 39.90
  红富士苹果
  1.5kg 16.00/kg 24.00
  维达抽纸 2 19.90 39.80
  满减优惠 -10.00
  实付款 ￥93.70
  谢谢惠顾，欢迎光临
  `;
  const res = parseReceiptOrOrderText(raw, data.locations, data.tags);
  assert.equal(res.merchant, '盒马鲜生');
  assert.equal(res.platform, '盒马');
  assert.equal(res.purchasedAt, '2026-12-28');
  assert.equal(res.items.length, 3);
  assert.equal(res.discountAmount, 10);
  assert.equal(res.totalAmount, 93.7);
  assert.equal(res.sumMismatch, false);
  assert.equal(res.items[0].suggestedLocationId, 'loc_kitchen_fridge_cold');
});

test('order parser handles Taobao/JD screenshot text with spec lines and UI chrome', () => {
  const data = createStarterLocationsData();
  const raw = `
  淘宝
  7天无理由
  已发货
  罗技M650无线蓝牙静音鼠标
  颜色分类: 石墨黑 中小手
  ¥149.00
  ×1
  绿联 Type-C 100W 编织数据线 2m
  规格: 2米 灰色
  ¥39.90 ×2
  官方立减 -15.00
  退换/售后
  延长收货
  实付款 ¥213.80
  `;
  const res = parseReceiptOrOrderText(raw, data.locations, data.tags);
  assert.equal(res.platform, '淘宝');
  assert.equal(res.items.length, 2);
  assert.equal(res.items[0].spec, '石墨黑 中小手');
  assert.equal(res.items[1].quantity, 2);
  assert.equal(res.items[1].subtotal, 79.8);
  assert.equal(res.discountAmount, 15);
  assert.equal(res.totalAmount, 213.8);
  assert.equal(res.sumMismatch, false);
  assert.equal(res.items[0].suggestedLocationId, 'loc_study_digital');
});

test('takeout parser handles Meituan delivery + packaging fees without false sumMismatch', () => {
  const data = createStarterLocationsData();
  const raw = `
  美团外卖
  商家已接单
  招牌黄焖鸡米饭 x1 ¥26.00
  冰红茶500ml x1 ¥4.00
  包装费 ¥2.00
  配送费 ¥3.50
  红包 -5.00
  实付 ¥30.50
  `;
  const res = parseReceiptOrOrderText(raw, data.locations, data.tags);
  assert.equal(res.platform, '美团');
  assert.equal(res.items.length, 2);
  assert.equal(res.totalAmount, 30.5);
  assert.equal(res.sumMismatch, false);
  assert.equal(res.items[0].addToInventory, false);
});

test('package parser handles compact bottle dates, English shelf life, and Chinese numerals', () => {
  const data = createStarterLocationsData();
  const raw1 = `
  品名：舒肤佳纯白清香沐浴露
  品牌：舒肤佳
  净含量：720ml
  生产日期：2026年06月15日
  保质期：24个月
  6903148271234
  `;
  const r1 = parsePackageText(raw1, data.locations, data.tags);
  assert.equal(r1.name, '舒肤佳纯白清香沐浴露');
  assert.equal(r1.brand, '舒肤佳');
  assert.equal(r1.spec, '720ml');
  assert.equal(r1.barcode, '6903148271234');
  assert.equal(r1.expiryDate, '2028-06-15');
  assert.equal(r1.suggestedLocationId, 'loc_bath_mirror');

  const raw2 = `
  海天零添加酱油 500mL
  MFG: 260310
  保质期：一年半
  `;
  const r2 = parsePackageText(raw2, data.locations, data.tags);
  assert.equal(r2.productionDate, '2026-03-10');
  assert.equal(r2.expiryDate, '2027-09-10');
  assert.equal(r2.shelfLifeText, '一年半');
});

test('QR protocol encodes/decodes locations, barcodes, and generates valid QR SVG & matrix', () => {
  const qrText = encodeLocationQr('loc_living_tv_l');
  assert.equal(qrText, 'memorybox://loc/loc_living_tv_l');
  assert.deepEqual(decodeScanPayload(qrText), { kind: 'location', locationId: 'loc_living_tv_l' });
  assert.deepEqual(decodeScanPayload('6903148271234'), { kind: 'barcode', barcode: '6903148271234' });
  assert.deepEqual(decodeScanPayload('普通文字'), { kind: 'text', text: '普通文字' });

  const matrix = buildQrMatrix(qrText);
  assert.ok(matrix.size >= 21);
  assert.equal(matrix.rows.length, matrix.size);
  const svg = buildQrSvg(qrText, 160);
  assert.ok(svg.startsWith('<svg ') && svg.includes('</svg>'));
});

test('multi-photo helpers stay backward compatible with legacy photoId', () => {
  assert.deepEqual(getItemPhotoIds({ photoId: 'p1' }), ['p1']);
  assert.deepEqual(getItemPhotoIds({ photoId: 'p1', photoIds: ['p2', 'p3'] }), ['p2', 'p3']);
  assert.deepEqual(getPurchasePhotoIds({}), []);
  assert.deepEqual(getPurchasePhotoIds({ photoIds: ['a', 'b'] }), ['a', 'b']);
});

test('AI JSON extractor parses fenced receipt & package responses cleanly', () => {
  const data = createStarterLocationsData();
  const modelText = '识别结果：\n```json\n{"merchant":"山姆","purchasedAt":"2026-12-20","totalAmount":89.9,"items":[{"name":"碧浪洗衣凝珠","quantity":1,"unitPrice":89.9,"subtotal":89.9,},],}\n```';
  const json = extractJsonFromModelText(modelText);
  const res = normalizeAiReceiptResult(json, data.locations, data.tags);
  assert.equal(res.merchant, '山姆');
  assert.equal(res.items.length, 1);
  assert.equal(res.totalAmount, 89.9);
  assert.equal(res.sumMismatch, false);

  const pkg = normalizeAiPackageResult(
    { name: '芬必得布洛芬', brand: '芬必得', spec: '20粒', price: 18.5, expiryDate: '2027-08-01' },
    data.locations,
    data.tags
  );
  assert.equal(pkg.name, '芬必得布洛芬');
  assert.equal(pkg.suggestedLocationId, 'loc_med_box');
});

test('stats engine, plans, clearDemo and legacy backup merge preserve user data', () => {
  const data = createStarterLocationsData();
  const stats = computePurchaseStats(data.purchases, data.items, data.locations, data.tags, 'all');
  assert.equal(stats.orderCount, 3);
  assert.equal(stats.totalAmount, 491.2);
  assert.ok(stats.byLocation.length > 0);
  assert.ok(stats.byMerchant.length >= 3);

  const s = summarizePlans(data.plans);
  assert.equal(s.pendingBuy, 2);
  assert.equal(s.estimatedBuyTotal, 45.5);

  data.items.push({
    id: 'item_real_1',
    name: '用户私人物品',
    locationId: 'loc_kitchen_fridge_cold',
    tagIds: [],
    quantity: 1,
    unit: '件',
    status: 'in_stock',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  data.plans.push({
    id: 'plan_real_1',
    type: 'todo',
    title: '给阳台绿萝浇水',
    completed: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  const cleared = clearDemoData(data);
  assert.equal(cleared.items.length, 1);
  assert.equal(cleared.purchases.length, 0);
  assert.equal(cleared.plans.length, 1);
  assert.ok(cleared.locations.some((l) => l.id === 'loc_kitchen_fridge_cold'));

  const legacy = buildBackupPayload(data);
  delete legacy.plans;
  const parsedLegacy = parseBackupJson(JSON.stringify(legacy));
  assert.deepEqual(parsedLegacy.plans, []);
  const merged = mergeAppData(cleared, parsedLegacy);
  assert.ok(merged.items.length > cleared.items.length);
  assert.equal(merged.settings.aiApiKey, '');
});
