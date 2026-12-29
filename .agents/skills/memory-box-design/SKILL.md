---
name: memory-box-design
description: Design and audit UI changes in 记忆箱 using Apple HIG + Material Design 3 + AntiGem × Eta visual tokens defined in DESIGN.md. Use whenever creating, styling, refactoring, or reviewing any page or component in apps/web-app or apps/mp-weixin.
---

# 记忆箱 Frontend Design Skill

Follow this reusable workflow before and after any UI change in this repository.

## 1. Before Writing UI Code
1. Read `DESIGN.md` at the repository root.
2. Reuse existing CSS semantic variables from `apps/web-app/src/index.css` (and matching `rpx` values in `apps/mp-weixin/app.wxss`).
   - Use **Apple HIG** for safe areas, `>= 44px` primary hit targets, generous breathing room, and system typography with `.num` (`tabular-nums`).
   - Use **Material Design 3** for `4px`/`8px` spacing rhythm (`--space-0_5`, `--space-1`..`--space-8`), window size classes (`<600px` Compact, `600–839px` Medium, `>=840px` Expanded), and `48px` accessibility touch targets on list rows and FABs.
   - Keep **AntiGem × Eta** visual cohesion: light Lavender/Porcelain (`#F3F4F6` / `#FFFFFF` / `#7651C7`), dark Midnight Aurora (`#141218` / `#1F1D27` / `#A388FF` + optional pure black OLED), one-silhouette `.group-card` containers with `0.5px` inset hairlines, frosted glass top bar, and floating glass capsule bottom dock.
3. Never introduce conflicting systems (no Carbon 0px enterprise grids, no Ant Design 24-column admin chrome).
4. Never hardcode legacy warm hex codes (`#c96a3b`, `#f7f4ee`, `#e8e0d2`, etc.) or light-only backgrounds (`#fff` on themed cards). Always use CSS variables so Light, Dark, and Pure Black modes stay legible.
5. Never use native `alert()`, `confirm()`, or `prompt()` in `apps/web-app`; use `ConfirmSheet` and `ToastHost`.

## 2. Spacing, Radius, and Alignment Rules
- **Spacing grid**: use only `0`, `2px` (optical micro), `4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`, `40px` — preferably via `var(--space-*)`.
- **Radius scale**: use only `var(--radius-xs)` (`8px`), `var(--radius-sm)` (`12px`), `var(--radius-lg)` (`16px`), `var(--radius-xl)` (`20px`), `var(--radius-2xl)` (`24px`), `var(--radius-pill)` (`999px`), or `50%` for circles.
- **Cross-platform parity**: mirror changes to `apps/mp-weixin` using `1px = 2rpx` on a `375px` viewport.

## 3. After Editing (Mandatory Verification)
Run in order:
```bash
pnpm audit:design
pnpm build
pnpm test
```
Then verify visually (render & inspect if a browser/preview tool is available; check Light, Dark, Pure Black, narrow ~375px viewport, bottom dock clearance, Chinese truncation, empty/loading states). Fix any violations found before finishing. If no headless browser is installed in the current environment, state that honestly while confirming automated token audit and preview availability.
