const core = require('./core');

function readImageAsDataUrl(filePath) {
  return new Promise((resolve, reject) => {
    wx.getFileSystemManager().readFile({
      filePath,
      encoding: 'base64',
      success(res) {
        const ext = /\.png$/i.test(filePath) ? 'png' : 'jpeg';
        resolve(`data:image/${ext};base64,${res.data}`);
      },
      fail(err) {
        reject(new Error(err.errMsg || '读取图片失败'));
      },
    });
  });
}

function requestAiVision(filePath, task, settings, locations, tags) {
  return new Promise(async (resolve, reject) => {
    if (!settings.aiApiKey || !settings.aiApiKey.trim()) {
      reject(new Error('请先在「我的」中填写 AI 视觉 API Key，或直接使用粘贴文字拆解 / 自定义 OCR 接口'));
      return;
    }
    try {
      const dataUrl = await readImageAsDataUrl(filePath);
      const { url, headers, body } = core.buildVisionRequestPayload(
        settings,
        dataUrl,
        task,
        locations,
        tags
      );
      wx.request({
        url,
        method: 'POST',
        header: headers,
        data: body,
        timeout: 45000,
        success(res) {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            reject(new Error(`AI 接口报错 (${res.statusCode})`));
            return;
          }
          try {
            const choices = (res.data && res.data.choices) || [];
            const content = choices[0] && choices[0].message && choices[0].message.content;
            const text = Array.isArray(content)
              ? content.map((p) => p.text || '').join('\n')
              : String(content || '');
            const json = core.extractJsonFromModelText(text);
            if (task === 'package') {
              resolve({ result: core.normalizeAiPackageResult(json, locations, tags), engine: 'ai' });
            } else {
              resolve({ result: core.normalizeAiReceiptResult(json, locations, tags), engine: 'ai' });
            }
          } catch (e) {
            reject(e);
          }
        },
        fail(err) {
          reject(new Error(err.errMsg || '网络请求失败，请检查小程序后台是否配置 request 合法域名'));
        },
      });
    } catch (e) {
      reject(e);
    }
  });
}

function requestCustomOcrEndpoint(filePath, task, settings, locations, tags) {
  return new Promise((resolve, reject) => {
    const endpoint = (settings.customOcrEndpoint || '').trim();
    if (!endpoint) {
      reject(new Error('未配置自定义 OCR 接口'));
      return;
    }
    wx.uploadFile({
      url: endpoint,
      filePath,
      name: 'image',
      formData: { task },
      success(res) {
        try {
          const payload = JSON.parse(res.data || '{}');
          const rawText = payload.text || payload.rawText || '';
          if (task === 'package') {
            resolve({ result: core.parsePackageText(rawText, locations, tags), engine: 'endpoint' });
          } else {
            resolve({ result: core.parseReceiptOrOrderText(rawText, locations, tags), engine: 'endpoint' });
          }
        } catch (e) {
          reject(new Error('自定义 OCR 返回格式需为 {"text": "..."}'));
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '上传识别失败'));
      },
    });
  });
}

async function recognizeImage(filePath, task, settings, locations, tags) {
  if (settings.aiApiKey && settings.aiApiKey.trim()) {
    return requestAiVision(filePath, task, settings, locations, tags);
  }
  if (settings.customOcrEndpoint && settings.customOcrEndpoint.trim()) {
    return requestCustomOcrEndpoint(filePath, task, settings, locations, tags);
  }
  throw new Error(
    '小程序沙箱不支持内置 Tesseract.js。请在「我的」填写 AI 视觉 API Key（如通义千问/智谱）或自定义 OCR 接口；也可先长按图片「提取文字」后粘贴到这里一键拆解！'
  );
}

function testAiConnection(settings) {
  return new Promise((resolve, reject) => {
    if (!settings.aiApiKey || !settings.aiApiKey.trim()) {
      reject(new Error('请先填写 API Key'));
      return;
    }
    const baseUrl = (settings.aiBaseUrl || '').replace(/\/+$/, '');
    const url = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
    wx.request({
      url,
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.aiApiKey.trim()}`,
      },
      data: {
        model: settings.aiModel || 'qwen-vl-plus',
        max_tokens: 16,
        messages: [{ role: 'user', content: '请回复OK' }],
      },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve('连接成功！');
        else reject(new Error(`HTTP ${res.statusCode}`));
      },
      fail(err) {
        reject(new Error(err.errMsg || '连接失败'));
      },
    });
  });
}

module.exports = {
  recognizeImage,
  testAiConnection,
};
