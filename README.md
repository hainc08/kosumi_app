# Kosumi App

Phần mềm quản lý nội bộ cho công ty Kosumi (xưởng sản xuất): khách hàng, báo giá, dự án, giao việc (kanban), chấm công, công nhân và xưởng.

## Công nghệ

| Phần | Công nghệ |
| --- | --- |
| Backend | NestJS 11, TypeORM 0.3, MariaDB 10.11, Swagger tại `/api/docs` |
| Frontend | React 18, Vite 5, React Query 5, Zustand, React Hook Form + zod, Vanilla CSS |
| Test | Jest (backend), Vitest + Testing Library (frontend) |
| Deploy | Plesk (Mắt Bão): bản build sẵn trong `deploy/`, server `git pull` rồi chạy |

## Cấu trúc thư mục

```
backend/            API NestJS
  src/modules/      Các module nghiệp vụ (sites, workers, customers, projects, quotes, tasks, timesheet, dashboard, logs)
  src/database/     Migrations + seeds
  database/         schema.sql (ảnh chụp schema) và demo/ (dữ liệu demo + script sinh)
  test/             Test e2e (cần MariaDB)
frontend/           Giao diện React
  src/pages/        Các màn hình
  src/api/          Gọi API (VITE_USE_MOCK=true để chạy với dữ liệu giả)
  tests/            Test Vitest
deploy/             Bản build dùng cho server (dist/ = backend, client/ = frontend). Không sửa tay.
scripts/            build-deploy.ps1: build FE + BE và làm mới deploy/
docs/               Tài liệu: specs, adr, architecture, deploy; archive/ là tài liệu cũ để tham khảo
.agents/, AGENTS.md Quy tắc và skill cho agent (Antigravity, Claude Code)
```

## Chạy local

```bash
# 1. Database
docker compose up -d                  # MariaDB ở cổng 3307

# 2. Backend
cd backend
cp .env.example .env
npm ci
npm run migration:run
npm run seed                          # dữ liệu mẫu
npm run start:dev                     # http://localhost:3000/api, Swagger: /api/docs

# 3. Frontend
cd frontend
cp .env.example .env
npm ci
npm run dev
```

## Kiểm tra trước khi đẩy code

```bash
cd backend  && npm run build && npx jest --testPathIgnorePatterns e2e
cd frontend && npm run build && npm test && npm run lint
```

## Deploy

Giữ nguyên cách hiện tại: chạy `./scripts/build-deploy.ps1` (Windows), commit thư mục `deploy/`, rồi `git pull` trên Plesk. Chi tiết: [docs/deploy/plesk-matbao.md](docs/deploy/plesk-matbao.md).
