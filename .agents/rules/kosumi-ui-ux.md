---
trigger: model_decision
description: Apply when designing, building, reviewing, or modifying frontend UI components, pages, layouts, tables, forms, or dashboards for the Kosumi management web app.
---

# Kosumi Management UI/UX Standards

## Enterprise Admin Design Principles

- **Clarity & Density Over Decoration**: This is an operational management system. Prioritize scannable typography, clear visual hierarchy, predictable navigation, and fast keyboard/mouse workflows over marketing animations.
- **Consistent App Shell**: Use a persistent sidebar/topbar layout with clear active navigation states, breadcrumbs for nested views, and a visible current-user role indicator.
- **Vietnamese-First Localization**: All user-facing labels, buttons, empty states, validation messages, date/number formats (`DD/MM/YYYY`, VND/currency formatting) MUST read naturally in Vietnamese (unless multi-language i18n is explicitly configured later).

## Required UI States (NEVER Omit)

Every data-driven screen MUST handle all 5 states cleanly:
1. **Loading**: Skeleton loaders matching layout geometry (avoid jarring layout shifts).
2. **Empty**: Clear explanation + primary call-to-action button (when user has permission).
3. **Error**: Actionable Vietnamese error message + retry button (never expose raw stack traces).
4. **Partial / Filtered Empty**: Distinguish "no records exist" from "no records match current filters" with a one-click reset filter action.
5. **Permission Denied**: Hide or disable unauthorized actions in UI AND rely on server-side enforcement.

## Tables, Forms & Destructive Actions

- **Data Tables**: Support search, filter, sort, pagination (server-side for large datasets), right-aligned numeric/currency columns, and clear status badges with consistent semantic colors.
- **Forms**: Label every input clearly, show inline validation errors next to fields, disable submit while pending to prevent duplicate submissions, and preserve user input on error.
- **Destructive Actions**: Every delete/cancel/void action MUST require an explicit confirmation dialog naming the affected record.

## Responsive & Visual Verification

- MUST work cleanly at **1440px (desktop)** and **375px (mobile)** without horizontal overflow or clipped controls.
- After implementing or modifying UI screens, verify rendered output in the browser at both viewports and check console for zero runtime errors.
