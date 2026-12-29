# 记忆箱（Memory Box）

一个专为家庭与日常收纳打造的**双端物品归纳、计划清单与采购识别统计工具**（App/PWA + 微信小程序，共享 `@memory-box/core` 核心引擎），采用 AntiGem × Eta × Apple HIG × Material Design 3 统一设计规范（详见 [DESIGN.md](./DESIGN.md)）。

## 核心功能

- **多级位置分类（大分类与小分类皆看位置）**
  - 支持无限层级递归位置树（如 `客厅 › 电视柜 › 左侧抽屉`、`厨房 › 冰箱 › 冷藏室中层`）。
  - 支持位置编号、层级调整迁移、实时统计含子位置件数与估值。
  - **可打印二维码箱贴**：为任意位置生成可扫描二维码箱贴（`memorybox://loc/<id>`），Web/App 支持高清 PNG 下载，小程序支持直接保存到相册；打印贴箱后扫码直达对应位置。
- **跨位置标签与批量整理**
  - 支持彩色标签管理与**多标签交集筛选**，以及列表 / 网格 / 按顶层位置分组 3 种视图。
  - 支持**批量整理模式**：多选物品一键批量移动位置、批量打标签或批量移入回收站。
- **扫码查位置与商品条码**
  - Web/App 内置实时摄像头扫码（`BarcodeDetector` + `jsQR` 兜底 + 相册识码 + 手动输入），小程序直接调用原生 `wx.scanCode`。
  - 扫位置二维码 → 直达该收纳位置；扫商品条形码 → 查到在库物品直接打开详情，未录入则自动预填条码进入录入页。
- **拍照记录（多图）+ 图片文字识别（OCR）**
  - 物品详情与采购账单均支持**最多 6 张照片附件**，点击可滑动大图预览。
  - **App / 网页版**：内置 **Tesseract.js 离线中文 OCR**（免 API Key，热敏小票对比度增强，提供国内 Fastly / Gcore / Naptha 语言包镜像一键切换），并支持选填 **AI 视觉 API**（通义千问 Qwen-VL / 智谱 GLM-4V / 硅基流动 / OpenAI 兼容接口）。
  - **微信小程序版**：支持配置 **AI 视觉 API** 或自定义 OCR 服务接口多图连续识别，也支持微信「提取文字」粘贴后一键拆解。
- **购买记录一键识别与统计**
  - 支持纸质小票拍照、电商/外卖订单截图（淘宝/京东/拼多多/美团/盒马/山姆等）、商品包装保质期推算（自动识别紧凑日期/中英文保质期）及粘贴文字拆解。
  - 自动匹配建议存放位置与标签，勾选即可「入账并同步存入物品库」；支持事后编辑已保存账单。
  - 统计面板涵盖按月/近3月/本年/全部切换、前后翻月、支出趋势图、入库率与均单进度条、按位置/按商家/按标签/常购排行及 CSV 导出。
- **计划单（待买 / 待办 / 备忘）**
  - 记录想买什么、要做什么和随手备忘，支持优先级、截止日期、预计单价与关联存放位置。
  - 物品详情支持一键「加待买」；勾选已买项后可**一键转入采购入账并自动入库**。
- **安全护栏与双端互通**
  - 删除物品与账单默认进入**回收站**（Web 版附带撤销 Toast），支持随时恢复或彻底清空。
  - 内置**本地存储空间诊断与无引用照片清理**；微信小程序采用分片存储（`mb_*_v1`），突破单键 1MB 上限。
  - 原生深色模式（Midnight Aurora 默认 + Eta Porcelain 浅色 + OLED 纯黑 + 5 套点缀色；微信小程序原生 `darkmode`）。

---

## 目录结构

```text
记忆箱/
├── packages/core/             # 跨端共享核心引擎（位置树、OCR解析、QR协议、统计、计划单、备份）
├── apps/web-app/              # App / PWA 版（React 19 + Vite + IndexedDB + Tesseract.js + jsQR + Capacitor）
├── apps/mp-weixin/            # 微信小程序原生源码（分片存储 + 原生 darkmode + Canvas 2D 箱贴二维码）
├── scripts/
│   ├── sync-mp-core.mjs       # 将 packages/core 打包同步为小程序 utils/core.js
│   ├── audit-design-tokens.mjs# DESIGN.md 令牌、4px 网格与无障碍自动化审计
│   └── verify-all.mjs         # 一键全量验收（审计 + 单测 + 双端构建 + 小程序校验 + 预览冒烟）
├── .github/workflows/         # GitHub Pages PWA 自动部署 & Android APK 云端构建工作流
└── DESIGN.md                  # 跨端统一设计系统规范
```

---

## 快速开始与验证

```bash
# 安装依赖
pnpm install

# 启动本地开发服务（同局域网手机可直接访问）
pnpm dev

# 一键全量验收（设计审计 + 核心单测 + 双端构建 + 小程序完整性校验 + HTTP 冒烟）
pnpm verify
```

### 发布为手机 App（PWA / Android APK）
- **PWA 免打包直装**：推送到 GitHub 仓库并开启 Pages（Source 选 `GitHub Actions`），`.github/workflows/ci-deploy-pwa.yml` 会自动部署 HTTPS 站点；手机浏览器打开后点击「添加到主屏幕」即可离线使用并调用摄像头扫码。
- **Android APK**：在 GitHub Actions 中手动触发 `Build Android APK`（或推送 `v*` 标签），云端会自动通过 Capacitor + Gradle 构建并产出可下载的 `memory-box-android-debug-apk`。

### 发布微信小程序
- 将 `apps/mp-weixin` 直接导入**微信开发者工具**即可预览调试。
- 正式提审前的 AppID、合法域名与隐私协议核对清单见 [apps/mp-weixin/RELEASE.md](./apps/mp-weixin/RELEASE.md)。

---

## App 与微信小程序数据互通

两端共享完全一致的 JSON 备份结构（`app: "memory-box"`，导出默认不含 API Key）：
- **App → 小程序**：在 App「我的 → 备份与存储空间 → 导出 JSON 备份」（不勾选原图）→ 复制内容 → 小程序「我的 → 粘贴 JSON → 合并导入备份」。
- **小程序 → App**：在小程序「我的 → 复制备份 JSON」→ 保存为 `.json` → App「我的 → 备份与存储空间 → 导入 JSON 备份」。
