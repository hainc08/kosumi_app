---
name: kosumi-web-design
description: >-
  Guides high-craft UI/UX design, design system setup, layout architecture, and
  visual polish for the Kosumi management web app. Use whenever designing new
  screens, building dashboards, data tables, forms, modals/drawers, defining
  color/typography tokens, or reviewing and upgrading frontend visual quality.
---

# Kosumi Enterprise Web Design Skill

Use this skill to design and build cohesive, high-clarity, production-grade operational web interfaces for Kosumi — avoiding generic AI boilerplate and cluttered admin templates.

For concrete color semantics, typography pairings, spacing scales, and anti-patterns, read [references/enterprise-design-system.md](./references/enterprise-design-system.md) on demand.

## Core Design Principles

1. **Operational Clarity First**: Every pixel must help Kosumi staff scan status, find records, and act quickly. Calm neutral surfaces (`90%`) + restrained brand primary (`8%`) + semantic status accents (`2%`).
2. **Vietnamese-First Typography**: MUST use fonts with crisp Vietnamese diacritic rendering (`Be Vietnam Pro`, `Inter`, `Plus Jakarta Sans`, or `IBM Plex Sans`). Enforce `font-variant-numeric: tabular-nums` on all prices, quantities, percentages, dates, and IDs.
3. **Predictable Spatial Hierarchy**: Follow a strict 4px/8px spacing rhythm, max 2 elevation tiers (flat bordered cards + floating overlays), and one dominant primary action per view.
4. **Anti-Slop Guardrails**:
   - NEVER use marketing hero banners, decorative glassmorphism, neon gradients, or unnecessary animations inside operational pages.
   - NEVER mix inconsistent border radii, icon sets, or button heights across screens.
   - NEVER use placeholder gray text that fails WCAG AA (`4.5:1` for body text, `3:1` for large text/UI borders).

## Execution Steps

1. **Check Spec & Brand Context**:
   - Read the target feature spec in `docs/specs/` and existing theme/tokens in the codebase (once bootstrapped).
   - Confirm user roles so unauthorized actions are hidden or cleanly disabled.
2. **Design Page Anatomy**:
   - **App Shell**: Persistent left sidebar (collapsible to icon rail on desktop, slide-over drawer on mobile) + compact topbar (`56px`) with breadcrumbs, global search trigger (if in spec), and current user/role badge.
   - **Page Header**: Page title (`20-24px` semibold), concise subtitle or record count, and **1 clear Primary CTA** on the right (secondary/bulk actions grouped cleanly).
   - **Control Bar**: Search input + compact faceted filters + sort + active filter chips with one-click "Xóa bộ lọc".
   - **Primary Content**: Data table, split detail view, Kanban/calendar, or structured multi-section form.
3. **Select Right Interaction Pattern**:
   - Quick edits / inspecting a record without losing table context → **Right Slide-Over Drawer**.
   - Short focused confirmation or 1–3 field action → **Modal Dialog**.
   - Complex multi-section creation (orders, invoices, employee profiles) → **Dedicated Page** with sticky footer action bar.
   - Destructive actions (delete, cancel, void) → **Explicit Confirmation Dialog** naming the exact record/code.
4. **Implement All 5 Mandatory UI States**:
   - **Loading**: Geometry-matched skeletons (table rows, KPI cards, form blocks).
   - **Empty**: Clear Vietnamese message explaining what belongs here + Primary CTA (if permitted).
   - **Filtered-Empty**: Distinct message ("Không tìm thấy kết quả phù hợp") + reset filter button.
   - **Error**: Actionable Vietnamese message + Retry button (never raw stack traces).
   - **Permission / Read-Only**: Cleanly omit or disable disallowed actions without broken gaps.
5. **Polish Tables, Forms & Localization**:
   - Tables: Sticky header, comfortable row density (`44-52px`), right-aligned numeric columns, scannable status badges, truncated long text with tooltips, server-side pagination footer showing exact range (`Hiển thị 1–20 / 145`).
   - Forms: Top-aligned labels, clear required markers, inline field errors, disabled submit with spinner while pending, preserve input on error.
   - Formats: Dates `DD/MM/YYYY`, timestamps `DD/MM/YYYY HH:mm`, currency `1.250.000 ₫` (Vietnamese locale `vi-VN`).
6. **Verify Visually & Technically**:
   - Run frontend typecheck/build (`lint`, `typecheck`, `build`).
   - Visually inspect rendered pages with the `browser` subagent at **1440px** (desktop) and **375px** (mobile): zero horizontal overflow, zero overlapping text, clean contrast, and zero console/network errors.

## Done Criteria

- Page follows the consistent App Shell, Page Header, and spacing/color token system.
- Vietnamese diacritics, currency, date formats, and button labels render cleanly without awkward wrapping.
- All 5 UI states (loading, empty, filtered-empty, error, permission) are implemented.
- Verified PASS on build/typecheck and visually verified at `1440px` and `375px` with zero console errors.
