# blog

Vue 3 + Vite 应用，保留现有 shadcn-vue 组件和界面。

![vork-blog 架构图](./docs/architecture.svg)

安装依赖：`pnpm install`。开发：`pnpm dev`。接口类型从 `@telosia/vork-sdk` 引入通用信封与分页结构；博客 P0 字段由本仓库 `src/api/blog-types.ts` 维护，因为更新后的 SDK 尚未发布到 npm。`@telosia/vork-sdk` 仍锁定 `1.0.0`，文件库读取走本仓库 `src/api/files.ts`。

默认代理 `/api` 到统一 API 服务 `https://api.vorkweb.cn`；可用环境变量 `BLOG_API_PROXY_TARGET` 覆盖。浏览器默认同源调用；跨域部署可设置 `VITE_BLOG_API_BASE`（仅服务地址，不放凭据）。API 使用 `/api/v1`。

文章列表改为服务端分页与筛选，不再 `collectPages` 拉全库。`GET /api/v1/posts` 返回不含 `bodyMarkdown` 的瘦列表，支持 `pageIndex`、`pageSize`、`category`、`tag`、`contentType`、`featured`、`q`、`from`、`to`、`source`。详情走 `GET /api/v1/posts/:slug`。分类来自 `GET /api/v1/categories`。响应统一解包 success/message/msgType/code/data/timestamp；失败消息展示服务端 message。

固定教程、学习资料和面试 HTML 不再打进前端发布包，也不写入文章库。它们由 praxis 文件存储库保存，博客只通过公开接口读取：

- `GET /api/v1/files`、`GET /api/v1/files/groups`、`GET /api/v1/files/:id`
- `GET /api/v1/files/:id/content`
- `GET /api/v1/library/<relativePath>`

统一入口是 `/library`（资料库）。原 `/learn/docs/*`、`/learn/roadmap/*`、`/learn/engineering/*` 仍可用，正文改为按库内路径读取。旧静态地址 `/learning/*`、`/interview/*`、`/images/*`、`/assets/*` 会转到资料库阅读页。只有 `PUBLIC` 文件可见；隐藏或缺失文件显示 404。

HTML 用 iframe 打开 API 库地址，并设置 `sandbox="allow-scripts allow-downloads allow-same-origin"`，以便文档加载同目录 CSS/JSON。Markdown / TXT 由博客渲染器显示。PDF 打开内容 URL。SVG 用 `<img>`。站点绝对路径如 `/learning/...`、`/images/...` 会改写成资料库地址。

`vorkweb.cn` 需要把 `/sitemap.xml`、`/rss.xml`、`/robots.txt` 反代到 praxis，见 `deploy/nginx/vork-blog.conf`。同源 `/api` 反代需继续覆盖 `/api/v1/files` 与 `/api/v1/library`。

## 发布顺序

1. 部署 praxis 文件存储库（V8 迁移与 `FILE_STORAGE_DIR`）。
2. 用**仍包含固定内容的 vork-blog 树**执行导入。本分支已从发布包移除这些文件，导入请使用 P0 分支 `cursor/blog-p0-frontend-e344` 或导入前的检出：

```sh
CONFIRM_VORK_BLOG_FILE_IMPORT=yes \
DATABASE_URL=... \
FILE_STORAGE_DIR=/srv/praxis/shared/files \
VORK_BLOG_ROOT=/path/to/vork-blog-p0 \
node dist/database/import-vork-blog-files.js
```

导入映射：`src/content/**` → `content/**`；`public/learning/**` → `learning/**`；`public/interview/**` → `interview/**`；`public/assets/**` → `assets/**`；`public/images/**` → `images/**`。

3. 确认公开列表能读到这些文件后，再发布本前端。若先发前端、后导入，资料库和学习页会是空状态或 404。

作品、专题、首页结构仍写在 TypeScript 中（`src/data/works.ts`、`topics.ts`、`home.ts` 等），它们是页面结构，不是固定文章文件。开源书签数据在 `src/data/projects.json`。`/learn/ai-agent-app-from-zero` 仍是站内 Vue 页面。
