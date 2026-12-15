# Kosumi Enterprise Design System Reference

Use this baseline blueprint when initializing Tailwind/CSS design tokens and core UI primitives during Phase 2+ (adjust brand primary hue once Kosumi's official brand color is provided).

## 1. Surface & Color Semantics

Prefer a crisp neutral palette (Slate/Zinc scale) with high-legibility borders instead of heavy drop shadows.

| Role | Light Mode Guidance | Usage |
| :--- | :--- | :--- |
| **App Canvas** | `#F8FAFC` (Slate 50) | Main workspace background behind cards/tables |
| **Primary Surface** | `#FFFFFF` | Cards, tables, drawers, modals, sidebar |
| **Subtle Surface** | `#F1F5F9` (Slate 100) | Table header row, hover highlights, input fills |
| **Border Default** | `#E2E8F0` (Slate 200) | Card outlines, table dividers, section separators |
| **Text Primary** | `#0F172A` (Slate 900) | Headings, table primary cells, key values |
| **Text Secondary** | `#475569` (Slate 600) | Labels, metadata, helper text (WCAG AA safe) |
| **Brand Primary** | `[TBD - Kosumi Brand]` (Default fallback: `#1D4ED8` / Blue 700 or `#0F766E` / Teal 700) | Primary CTA, active nav indicator, focus rings |

### Semantic Status Badges (Soft Fill + Strong Text + Subtle Border)

| Status | Meaning (Vietnamese examples) | Tone |
| :--- | :--- | :--- |
| `neutral` | Nháp (`Draft`), Đã lưu trữ (`Archived`) | Slate bg `#F1F5F9` / text `#334155` |
| `info` | Đang xử lý (`Processing`), Chờ giao (`In Transit`) | Blue bg `#EFF6FF` / text `#1D4ED8` |
| `warning` | Chờ duyệt (`Pending`), Sắp hết hàng (`Low Stock`) | Amber bg `#FFFBEB` / text `#B45309` |
| `success` | Đã duyệt (`Approved`), Hoàn tất (`Completed`), Đã thanh toán | Emerald bg `#ECFDF5` / text `#047857` |
| `danger` | Quá hạn (`Overdue`), Đã hủy (`Cancelled`), Hết hàng, Lỗi | Rose bg `#FFF1F2` / text `#BE123C` |

## 2. Typography Scale (Vietnamese-Safe)

Recommended primary sans-serif stack (excellent Vietnamese glyph support):
- **Primary UI**: `'Be Vietnam Pro'` or `'Inter'` (fallback: `system-ui, -apple-system, sans-serif`)
- **Monospace (Codes / SKU / IDs)**: `'JetBrains Mono'` or `'IBM Plex Mono'`

| Token | Size / Line-Height | Weight | Usage |
| :--- | :--- | :--- | :--- |
| `page-title` | `22px / 28px` | `600` | Page header title |
| `section-title` | `16px / 24px` | `600` | Card / form section heading |
| `body` | `14px / 20px` | `400` | Default table cells, inputs, paragraphs |
| `body-strong` | `14px / 20px` | `500` | Primary cell values, labels, nav items |
| `caption` | `12px / 16px` | `500` | Table column headers, badges, timestamps |
| `kpi-value` | `24px–28px / 32px` | `700` | Dashboard metric numbers (`tabular-nums`) |

## 3. Layout, Radius & Spacing Metrics

- **Sidebar width**: `240px` expanded / `64px` collapsed (desktop); drawer overlay on `< 1024px`.
- **Topbar height**: `56px`.
- **Container padding**: `24px` desktop (`>= 1024px`), `16px` mobile (`375px`).
- **Card / Section gap**: `16px–20px`.
- **Control heights**: `36px` (`h-9`) default for inputs, selects, and buttons in dense admin screens; `40px` (`h-10`) on mobile touch views.
- **Border radius**: `6px–8px` for inputs/buttons, `10px–12px` for cards/modals, `9999px` for status pills.
- **Iconography**: Use one unified icon library (e.g., Lucide `16px–18px`, stroke `1.75`) across the entire app.

## 4. Enterprise UI Anti-Patterns (Avoid)

| Anti-Pattern | Replacement |
| :--- | :--- |
| 6+ KPI cards crammed across one row | Max 4 KPI cards per row with clear label, value, and comparison delta |
| Raw `alert()` / `confirm()` browser dialogs | Styled accessible confirmation dialog naming the target record |
| Generic "Có lỗi xảy ra" with no action | Specific Vietnamese explanation + "Thử lại" action button |
| Wrapping table cells breaking row height | Concise column widths, truncation with tooltip, or mobile card view at `375px` |
| Multiple bright primary buttons on one toolbar | 1 solid Primary CTA + outline/ghost Secondary actions |
| Disappearing user input when form submit fails | Preserve form state, focus first invalid field, show inline error |
