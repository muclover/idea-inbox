# Idea Inbox

单人「想法箱」：Next.js App Router + Prisma + SQLite，支持文字、图片与文件夹层级。可选 `SITE_PASSWORD` 门禁（Cookie 会话）。

## 环境变量

复制 `.env.example` 为 `.env` 并按需修改：

| 变量 | 说明 |
|------|------|
| `DATABASE_URL` | SQLite 路径，示例 `file:./data/dev.db` |
| `SITE_PASSWORD` | 若设置，除 `/login` 与 `/api/health` 外需登录 |
| `AUTH_PEPPER` | 可选，加长派生会话 Cookie 的熵 |
| `MAX_UPLOAD_MB` | 单张图片上限（默认 8）。整表提交上限还受 `next.config` 里 `experimental.serverActions.bodySizeLimit`（当前 16mb）约束 |
| `UPLOAD_DIR` | 图片目录（默认 `./uploads`，可用绝对路径） |

## 本地开发

```bash
cp .env.example .env
# 编辑 .env，至少设置 DATABASE_URL

npm install
npx prisma migrate dev
npm run dev
```

打开 <http://localhost:3000>。若设置了 `SITE_PASSWORD`，先访问 `/login`。

## 生产运行（本机 / VPS，无容器）

```bash
cp .env.example .env
# 设置 DATABASE_URL、SITE_PASSWORD、UPLOAD_DIR 等

npm ci
npx prisma migrate deploy
npm run build
npm run start
```

默认监听 `PORT`（未设置则为 3000）。健康检查：`GET /api/health`（不经鉴权）。

**注意**：SQLite 与本地文件上传不适合多进程/多机同时写同一文件；需要横向扩展时请更换数据库与对象存储。

## 备份（SQLite）

1. **定期拷贝**：停止应用或利用 SQLite 备份窗口，复制 `DATABASE_URL` 对应文件与 `UPLOAD_DIR` 目录。
2. **Litestream**：持续复制到 S3 兼容存储，参见 [Litestream 文档](https://litestream.io/)。
3. **打包**：`tar czf backup.tgz ./data ./uploads`（路径按你的 `.env` 调整）。

## 脚本

- `npm run build`：生成 Prisma Client 并执行 `next build`。
- `npm run db:migrate`：开发迁移（`prisma migrate dev`）。
- `npm run db:deploy`：生产迁移（`prisma migrate deploy`）。
