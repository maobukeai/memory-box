# DESIGN.md — 「记忆箱」前端与小程序统一设计规范

> 本文档结合该 [X 帖子](https://x.com/2363yzzy/status/2136672098303267135) 的方法论整理，筛选并统一适合本项目的官方设计规范，作为 App 端（React/Vite/PWA/Capacitor）与微信小程序端（`apps/mp-weixin`）的**唯一视觉标准**。

---

## 1. 选用的设计体系与取舍原则

「记忆箱」面向**移动端家庭收纳、拍照 OCR 与日常采买计划**，属于**移动端工具型 App**（非企业级后台看板），因此采用：

| 层级 | 采用标准 | 负责范围 |
| --- | --- | --- |
| **交互与布局基准** | **Apple Human Interface Guidelines (HIG)** | 安全区（`env(safe-area-inset-*)`）、≥ `44px` 最小点击热区、克制留白、系统无衬线字体、`tabular-nums` 等宽数字、半透明磨砂导航层 |
| **栅格与无障碍基准** | **Material Design 3 (M3)** | `4px` / `8px` 基准间距律动、窗口尺寸断点（Compact `<600px` / Medium `600–839px` / Expanded `≥840px`）、`48px` 无障碍推荐热区、语义化颜色角色（primary / surface / outline / error） |
| **视觉皮肤与动效气质** | **AntiGem × Eta** | 浅色冷雾灰 `Lavender / Porcelain`（`#F3F4F6` + `#FFFFFF` + `#7651C7`）、深色 `Midnight Aurora`（`#141218` + `#1F1D27` + `#A388FF` + 可选纯黑 OLED）、单轮廓分组卡片（`16px` 圆角 + `0.5px` 内缩分割线）、悬浮毛砂胶囊底栏 |

**明确禁止混入**：
- 不混用 IBM Carbon 的 `0px` 直角高密度企业表格风。
- 不混用 Ant Design 24 栏后台侧边栏与复杂表格壳层。
- 仅借用 Fluent 2 / Carbon 的 `2px` 极小光学微调概念（`--space-0_5`）用于角标与徽章内部对齐。

---

## 2. Design Tokens（唯一真相源）

所有样式均以 `apps/web-app/src/index.css` 中 `:root` 变量为准；微信小程序 `apps/mp-weixin/app.wxss` 按 **`1px = 2rpx`**（基于 `375px` 设计宽）等比同步。

### 2.1 色彩角色（Color Roles）

| 语义变量 | 浅色（默认 Aurora/Lavender） | 深色（Midnight Aurora） | 纯黑 OLED | 用途 |
| --- | --- | --- | --- | --- |
| `--bg` | `#F3F4F6` | `#141218` | `#000000` | 页面底布 |
| `--bg-deep` | `#E7EAF0` | `#24212E` | `#1E1E22` | 分段控件底槽、次要按钮底 |
| `--surface` | `#FFFFFF` | `#1F1D27` | `#161618` | 卡片、分组列表、弹层底面 |
| `--surface-soft` | `#F7F8FA` | `#272432` | `#212125` | 输入框、嵌套信息块 |
| `--surface-glass` | `rgba(243,244,246,0.78)` | `rgba(20,18,24,0.78)` | `rgba(0,0,0,0.76)` | 顶部渐进磨砂栏 |
| `--nav-glass` | `rgba(255,255,255,0.84)` | `rgba(31,29,39,0.82)` | `rgba(22,22,24,0.86)` | 底部悬浮毛砂 Dock |
| `--ink` | `#191B22` | `#F3F3F6` | `#F3F3F6` | 主文字、标题 |
| `--ink-2` | `#525663` | `#C4C6D1` | `#C4C6D1` | 次要正文、表单标签 |
| `--ink-3` | `#6B707D` | `#8F92A0` | `#8F92A0` | 辅助说明、占位符 |
| `--line` | `rgba(25,27,34,0.085)` | `rgba(243,243,246,0.085)` | 同深色 | `0.5px` 卡片描边与分割线 |
| `--primary` | `#7651C7` | `#A388FF` | `#A388FF` | 主操作、选中态、品牌强调 |
| `--sage` | `#098340` | `#38CA5D` | `#38CA5D` | 成功、已完成、在库/免Key状态点 |
| `--slate` | `#1264D5` | `#78ADFF` | `#78ADFF` | 信息、AI 接口徽章、补货提示 |
| `--amber` | `#996200` | `#ECA900` | `#ECA900` | 临期、识别警告、示例横幅 |
| `--danger` | `#C63636` | `#FF6E6E` | `#FF6E6E` | 删除、已过期、高优先级、逾期 |

可选画廊主题（`data-palette`）：`aurora`（默认极光紫）、`sky`（晴空蓝 `#1264D5`/`#78ADFF`）、`mint`（薄荷青 `#0E8F5B`/`#3DD696`）、`sakura`（樱花粉 `#CC3B72`/`#FF84B0`）、`linen`（亚麻暖 `#B85A2B`/`#F09A6A`）。

> **硬性规则**：组件 TSX/WXML 中禁止硬编码亮底色 `#fff`/`#f7f4ee` 或旧版暖棕 `#c96a3b`，一律走语义变量以保证浅/深/纯黑模式全自动适配。

### 2.2 间距体系（4px 基准栅格，M3 + Fluent 2）

| Token | Web (`px`) | 小程序 (`rpx`) | 典型用途 |
| --- | --- | --- | --- |
| `--space-0_5` | `2px` | `4rpx` | 徽章内极微光学间距、标题与副文紧贴 |
| `--space-1` | `4px` | `8rpx` | 标签间距、图标与文字微距、分段控件内距 |
| `--space-2` | `8px` | `16rpx` | 紧凑网格列距、同组按钮间距、表单 label 与输入框间距 |
| `--space-3` | `12px` | `24rpx` | 卡片内距、常规网格间距、分组卡片外下间距 |
| `--space-4` | `16px` | `32rpx` | 页面左右安全边距、弹窗内边距、章节间距 |
| `--space-5` | `20px` | `40rpx` | 大英雄卡片/标签卡内边距 |
| `--space-6` | `24px` | `48rpx` | 顶部大区块或空状态上下留白 |
| `--space-8` | `32px` | `64rpx` | 空状态垂直呼吸空间 |

### 2.3 字号层级（Typography）

系统字体栈：`-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif`。所有价格、数量、日期与编号必须启用 `font-variant-numeric: tabular-nums`（`.num`）。

| Token | 字号 | 字重 | 行高 | 用途 |
| --- | --- | --- | --- | --- |
| `--text-2xs` | `10px` | `600–700` | `1.2` | 位置编号、底部角标、极小到期徽章 |
| `--text-xs` | `11px` | `500–600` | `1.3` | 底部导航标签、副标题说明、路径面包屑 |
| `--text-sm` | `12px` | `500–600` | `1.4` | 表单标签、分组标题、筛选胶囊、辅助提示 |
| `--text-base` | `13px` | `400–600` | `1.45` | 卡片次要内容、空状态文案 |
| `--text-md` | `14px` | `600–700` | `1.4` | 正文、输入框文字、列表主标题、常规按钮 |
| `--text-lg` | `16px` | `700` | `1.3` | 弹层标题、卡片强调金额 |
| `--text-xl` | `19px` | `700` | `1.25` | 顶栏品牌/页面标题、位置详情主标题 |
| `--text-kpi` | `22px` | `700` | `1.2` | 采购 KPI 大数字 |

### 2.4 圆角规范（Radius Scale）

| Token | 值 | 适用元素 |
| --- | --- | --- |
| `--radius-xs` | `8px` | 小标签、位置编号、缩略图微标、小卡片内部条 |
| `--radius-sm` | `12px` | 输入框、按钮、分段控件、软背景信息块、图标徽章 |
| `--radius-lg` | `16px` | 通用卡片、分组列表（`group-card`）、主题预览卡 |
| `--radius-xl` | `20px` | 英雄卡片、底部悬浮 Dock 内部选中胶囊 |
| `--radius-2xl` | `24px` | 底部弹出面板（ModalSheet）、悬浮 Dock 外壳 |
| `--radius-pill` | `999px` | 搜索框、筛选胶囊、状态徽章、开关、Toast、圆形复选 |

### 2.5 点击热区（Touch Targets）

| 变量 / 元素 | 尺寸 | 依据 |
| --- | --- | --- |
| `--hit-min`（主要按钮、输入框、搜索框） | `≥ 44px` | Apple HIG 44pt 规范 |
| `--hit-a11y`（分组列表行 `group-row`、底部 FAB） | `≥ 48–52px` | Material Design 3 48dp 规范 |
| `.btn-sm` / 紧凑胶囊 | `≥ 32px` 视觉高（外层保持 `≥ 8px` 间距防误触） | 卡片内高频次要操作特例 |

### 2.6 响应式断点与栅格（M3 Window Size Classes）

| 断点 | 窗口类型 | 布局策略 |
| --- | --- | --- |
| `< 600px` | **Compact（手机竖屏）** | 100% 宽度，左右 `16px` 页面边距；位置/主题/KPI 使用 `2` 列（小 KPI 为 `4` 列），物品支持列表/双列切换 |
| `600px – 839px` | **Medium（平板/折叠屏）** | 居中 `520px` 精致手机壳容器，外围展示 `--outer-bg` 景深背景，增加顶部/底部柔和圆角边框感 |
| `≥ 840px` | **Expanded（桌面宽屏）** | 保持居中单列 App 体验（`max-width: 520px`），避免工具型移动界面在宽屏上被过度拉伸破坏可读性 |

---

## 3. 组件对齐与留白纪律

1. **单轮廓分组卡片（One-Silhouette）**：相关联的列表项（如计划单、设置引擎状态）必须放入同一个 `.group-card` 内，使用 `0.5px` 内缩分割线分隔（有图标时 `left: 56px`，纯文字时 `left: 16px`），严禁套娃描边。
2. **禁止原生阻塞弹窗**：Web 端严禁使用 `alert()` / `confirm()` / `prompt()`，统一使用 `ConfirmSheet` 与 `ToastHost`。
3. **安全区与底栏避让**：`page-main` 底部留白必须 `≥ nav-h + 44px + env(safe-area-inset-bottom)`，确保最底部条目不会被悬浮 Dock 或右下角 `+` FAB 遮挡。
4. **AntiGem × Eta 真实组件工艺（直接对齐开源源码）**：
   - **默认深邃 Midnight Aurora 暗色（`#131219` / `#1C1B25` / `#A388FF` / `#28BC4B`）+ 一键切换 Eta Porcelain 浅色（`#F3F4F6` / `#FFFFFF` / `#7651C7`）+ 纯黑 OLED**；微信小程序同步配置 `darkmode: true` 与 `theme.json` 自动跟随系统深浅色。
   - **顶部渐进模糊条 + 实时状态胶囊**（对齐 `02-glass-and-interactions.md` 与 `agent_picker.webp`：`● 8 件在库`）。
   - **横向双列空间卡片**（对齐 `mcp_presets.webp`：左侧 `38×38` 柔和色块细线矢量图标 + 右侧标题/计数与子位置摘要，取消高瘦空旷竖卡与顶部彩色装饰条）。
   - **单轮廓分组行严格遵循 `SettingsRows.kt`**：最小高 `52px`、`16px` Medium 行标题、`22–24px` 无外框细线图标、`0.5px` 内缩分割线（带图标 `left: 56px`，纯文字 `left: 16px`）、`SettingsDetailRow` `12.5px` 等宽键值信息块。
   - **采购概览嵌入 `model_picker_usage.webp` 风格内联进度胶囊**（入库进度条 + 均单读数），将 4 个维度统计收进单张分段洞察卡。
   - **零 UI 卡通 Emoji**：控件、导航、空状态、图标选择器全面使用细线 Lucide 矢量图标。

---

## 4. 视觉与代码验收流程

每次新增或修改前端页面后，依次执行：
1. **读规范**：先查阅本文件 `DESIGN.md`（与 `.agents/skills/memory-box-design/SKILL.md`）。
2. **自动化令牌审计**：运行 `pnpm audit:design`（检测越界圆角、非 4px 网格间距、遗留硬编码色号、原生弹窗函数、双端主色一致）。
3. **构建与测试**：运行 `pnpm build && pnpm test` 以及小程序 WXML/JS 静态校验。
4. **真机/预览目检**：在浏览器或预览容器检查：① 浅色与深色（含纯黑）对比度 ② `375px` 窄屏与 `600px+` 平板居中 ③ 顶部磨砂栏与底部悬浮 Dock 避让 ④ 长中文标题溢出省略 ⑤ 点击热区与空状态文案。*(若当前环境无 headless Chromium，必须如实说明未做自动化截图，不得伪造截图结果。)*
