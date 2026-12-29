# 记忆箱微信小程序发布清单（Release Checklist）

在将 `apps/mp-weixin` 提交微信审核发布前，请按顺序核对以下 5 项配置：

## 1. 替换正式 AppID
- 打开 `apps/mp-weixin/project.config.json`，将 `"appid": "touristappid"` 替换为你自己在微信公众平台申请的正式小程序 AppID。
- 打开微信开发者工具 → 导入 `apps/mp-weixin` → 在右上角「详情 → 本地设置」中确认 **不勾选**「不校验合法域名」（正式发布前用真机校验）。

## 2. 配置服务器合法域名（仅使用拍照 AI 视觉 / 自定义 OCR 时需要）
在微信公众平台后台 →「开发管理 → 开发设置 → 服务器域名」中按需添加：
- **`request` 合法域名**（取决于你在小程序「我的」中选用的 AI 视觉服务商）：
  - 通义千问 Qwen-VL：`https://dashscope.aliyuncs.com`
  - 智谱 GLM-4V：`https://open.bigmodel.cn`
  - 硅基流动 SiliconFlow：`https://api.siliconflow.cn`
- **`uploadFile` 合法域名**（仅配置了自定义 OCR 接口时需要）：填入你自己的 HTTPS 域名。
- *注意*：若用户仅使用「位置收纳、标签、计划单、粘贴订单文字拆解、扫码查箱贴」，**无需任何后台域名**，纯离线本地运行。

## 3. 补全「用户隐私保护指引」
在微信公众平台后台 →「设置 → 服务内容声明 → 用户隐私保护指引」中声明以下接口用途（本小程序仅在用户主动点击对应按钮时调用）：
| 接口 | 使用场景 |
| --- | --- |
| 相机 / 选图 (`wx.chooseMedia`) | 为物品、购物小票和订单截图拍照或从相册选图 |
| 保存图片到相册 (`wx.saveImageToPhotosAlbum`) | 保存位置二维码箱贴图片用于打印粘贴 |
| 扫一扫 (`wx.scanCode`) | 扫描收纳箱位置二维码或商品条形码 |
| 剪贴板 (`wx.setClipboardData` / `wx.getClipboardData`) | 导出/导入与 App 版互通的 JSON 备份或复制位置清单 |

## 4. 深色模式与基础库要求
- `app.json` 已开启 `"darkmode": true` 并指向 `theme.json`（AntiGem Midnight Aurora 深色方案），页面 `.wxss` 已内置 `@media (prefers-color-scheme: dark)`。
- 二维码箱贴使用 `<canvas type="2d">`，建议在公众平台将「最低基础库版本」设为 **`2.19.0`** 或更高。

## 5. 发布前自动化校验
在仓库根目录运行：
```bash
pnpm verify
```
确认以下项目全部通过：
- `apps/mp-weixin/utils/core.js` 已同步最新核心代码
- 所有页面 `.js` 语法、`.wxml` 标签闭合、`theme.json` 与 TabBar PNG 图标合法
- 小程序总包体积远小于微信 `2048 KB` 主包上限
