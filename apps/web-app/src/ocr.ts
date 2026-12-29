import {
  LocationNode,
  OcrSettings,
  ParsedPackageResult,
  ParsedReceiptResult,
  PhotoAsset,
  Tag,
  VisionTask,
  buildVisionRequestPayload,
  createId,
  extractJsonFromModelText,
  normalizeAiPackageResult,
  normalizeAiReceiptResult,
  nowISO,
  parsePackageText,
  parseReceiptOrOrderText,
} from '@memory-box/core';

export interface CompressedImage {
  dataUrl: string;
  width: number;
  height: number;
  size: number;
}

export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('无法解码图片，请选择 JPG/PNG/WebP 图片'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  options: { maxDim?: number; quality?: number; enhanceReceipt?: boolean } = {}
): Promise<CompressedImage> {
  const { maxDim = 1280, quality = 0.82, enhanceReceipt = false } = options;
  const img = await loadImageFromFile(file);
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 初始化失败');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  if (enhanceReceipt) {
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;
    // Compute luminance histogram to stretch contrast gently for faded thermal receipts
    let minL = 255;
    let maxL = 0;
    for (let i = 0; i < d.length; i += 16) {
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (l < minL) minL = l;
      if (l > maxL) maxL = l;
    }
    const span = Math.max(40, maxL - minL);
    for (let i = 0; i < d.length; i += 4) {
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      let norm = ((l - minL) / span) * 255;
      // Soft S-curve contrast boost without destroying faint digits
      norm = norm < 130 ? norm * 0.85 : Math.min(255, norm * 1.12 + 12);
      const v = Math.max(0, Math.min(255, Math.round(norm)));
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  return {
    dataUrl,
    width,
    height,
    size: Math.round((dataUrl.length * 3) / 4),
  };
}

export function createPhotoAsset(img: CompressedImage): PhotoAsset {
  return {
    id: createId('pho'),
    dataUrl: img.dataUrl,
    width: img.width,
    height: img.height,
    size: img.size,
    createdAt: nowISO(),
  };
}

export interface OcrProgress {
  stage: string;
  progress: number; // 0..1
}

let cachedWorkerPromise: Promise<import('tesseract.js').Worker> | null = null;
let cachedLangPath = '';

async function getTesseractWorker(
  langPath: string | undefined,
  onProgress?: (p: OcrProgress) => void
): Promise<import('tesseract.js').Worker> {
  const effectiveLangPath = langPath?.trim() || '';
  if (cachedWorkerPromise && cachedLangPath === effectiveLangPath) {
    return cachedWorkerPromise;
  }

  onProgress?.({ stage: '正在加载离线 OCR 引擎…', progress: 0.08 });
  cachedLangPath = effectiveLangPath;
  cachedWorkerPromise = (async () => {
    const Tesseract = await import('tesseract.js');
    const options: Record<string, unknown> = {
      logger: (m: { status?: string; progress?: number }) => {
        if (m.status === 'loading tesseract core') {
          onProgress?.({ stage: '加载 OCR 内核…', progress: 0.12 + (m.progress ?? 0) * 0.18 });
        } else if (m.status === 'loading language traineddata') {
          onProgress?.({ stage: '首次下载中文识别包（约15MB，自动缓存）…', progress: 0.3 + (m.progress ?? 0) * 0.4 });
        } else if (m.status === 'initializing api') {
          onProgress?.({ stage: '初始化中文识别引擎…', progress: 0.72 });
        } else if (m.status === 'recognizing text') {
          onProgress?.({ stage: '正在识别图片文字…', progress: 0.75 + (m.progress ?? 0) * 0.22 });
        }
      },
    };
    if (effectiveLangPath) {
      options.langPath = effectiveLangPath;
      if (effectiveLangPath.includes('tesseract-ocr/tessdata')) {
        options.gzip = false;
      }
    }
    const worker = await Tesseract.createWorker('chi_sim+eng', 1, options);
    return worker;
  })();

  try {
    return await cachedWorkerPromise;
  } catch (err) {
    cachedWorkerPromise = null;
    throw err;
  }
}

export async function preloadOfflineOcr(
  settings: OcrSettings,
  onProgress?: (p: OcrProgress) => void
): Promise<void> {
  await getTesseractWorker(settings.tessLangPath, onProgress);
  onProgress?.({ stage: '离线中文 OCR 已就绪！', progress: 1 });
}

export async function runOfflineOcr(
  imageDataUrl: string,
  settings: OcrSettings,
  onProgress?: (p: OcrProgress) => void
): Promise<string> {
  const worker = await getTesseractWorker(settings.tessLangPath, onProgress);
  onProgress?.({ stage: '正在识别图片文字…', progress: 0.75 });
  const { data } = await worker.recognize(imageDataUrl);
  onProgress?.({ stage: '识别完成', progress: 1 });
  return data.text || '';
}

export async function runAiVisionRaw(
  imageDataUrl: string,
  task: VisionTask,
  settings: OcrSettings,
  locations: LocationNode[],
  tags: Tag[]
): Promise<Record<string, unknown>> {
  if (!settings.aiApiKey.trim()) {
    throw new Error('未填写 AI 视觉 API Key');
  }
  const { url, headers, body } = buildVisionRequestPayload(settings, imageDataUrl, task, locations, tags);
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`AI 视觉接口报错 (${res.status})：${errText.slice(0, 120)}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  const text = Array.isArray(content)
    ? content.map((part) => part.text ?? '').join('\n')
    : String(content ?? '');
  return extractJsonFromModelText(text);
}

export async function testAiConnection(settings: OcrSettings): Promise<string> {
  if (!settings.aiApiKey.trim()) throw new Error('请先填写 API Key');
  const baseUrl = settings.aiBaseUrl.replace(/\/+$/, '');
  const url = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.aiApiKey.trim()}`,
    },
    body: JSON.stringify({
      model: settings.aiModel.trim() || 'qwen-vl-plus',
      max_tokens: 16,
      messages: [{ role: 'user', content: '请回复：OK' }],
    }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${t.slice(0, 120)}`);
  }
  return '连接成功！模型响应正常';
}

export async function recognizeReceiptSmart(
  imageDataUrl: string,
  task: 'receipt' | 'order',
  settings: OcrSettings,
  locations: LocationNode[],
  tags: Tag[],
  onProgress?: (p: OcrProgress) => void
): Promise<{ result: ParsedReceiptResult; engine: 'ai' | 'offline'; warning?: string }> {
  const canUseAi = Boolean(settings.aiApiKey.trim());
  let warning: string | undefined;

  if (settings.mode === 'ai' || (settings.mode === 'auto' && canUseAi)) {
    try {
      onProgress?.({ stage: `正在通过 AI 视觉识别（${settings.aiModel}）…`, progress: 0.45 });
      const json = await runAiVisionRaw(imageDataUrl, task, settings, locations, tags);
      onProgress?.({ stage: '解析完成', progress: 1 });
      return {
        result: normalizeAiReceiptResult(json, locations, tags),
        engine: 'ai',
      };
    } catch (err) {
      if (settings.mode === 'ai') throw err;
      warning = `AI 识别失败，已回退离线 OCR：${err instanceof Error ? err.message : '未知错误'}`;
    }
  }

  const rawText = await runOfflineOcr(imageDataUrl, settings, onProgress);
  return {
    result: parseReceiptOrOrderText(rawText, locations, tags),
    engine: 'offline',
    warning,
  };
}

export async function recognizePackageSmart(
  imageDataUrl: string,
  settings: OcrSettings,
  locations: LocationNode[],
  tags: Tag[],
  onProgress?: (p: OcrProgress) => void
): Promise<{ result: ParsedPackageResult; engine: 'ai' | 'offline'; warning?: string }> {
  const canUseAi = Boolean(settings.aiApiKey.trim());
  let warning: string | undefined;

  if (settings.mode === 'ai' || (settings.mode === 'auto' && canUseAi)) {
    try {
      onProgress?.({ stage: `正在通过 AI 视觉识别包装（${settings.aiModel}）…`, progress: 0.45 });
      const json = await runAiVisionRaw(imageDataUrl, 'package', settings, locations, tags);
      onProgress?.({ stage: '解析完成', progress: 1 });
      return {
        result: normalizeAiPackageResult(json, locations, tags),
        engine: 'ai',
      };
    } catch (err) {
      if (settings.mode === 'ai') throw err;
      warning = `AI 识别失败，已回退离线 OCR：${err instanceof Error ? err.message : '未知错误'}`;
    }
  }

  const rawText = await runOfflineOcr(imageDataUrl, settings, onProgress);
  return {
    result: parsePackageText(rawText, locations, tags),
    engine: 'offline',
    warning,
  };
}
