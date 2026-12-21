# blog

Vue 3 + Vite 应用，保留现有 shadcn-vue 组件和界面。

![vork-blog 架构图](./docs/architecture.svg)

安装依赖：`pnpm install`。开发：`pnpm dev`。接口类型从 `@telosia/vork-sdk` 引入通用信封与分页结构；博客 P0 字段由本仓库 `src/api/blog-types.ts` 维护，因为更新后的 SDK 尚未发布到 npm。`@telosia/vork-sdk` 仍锁定 `1.0.0`，文件库读取走本仓库 `src/api/files.ts`。

默认代理 `/api` 到统一 API 服务 `https://api.vorkweb.cn`；可用环境变量 `BLOG_API_PROXY_TARGET` 覆盖。浏览器默认同源调用；跨域部署可设置 `VITE_BLOG_API_BASE`（仅服务地址，不放凭据）。API 使用 `/api/v1`。

文章列表改为服务端分页与筛选，不再 `collectPages` 拉全库。`GET /api/v1/posts` 返回不含 `bodyMarkdown` 的瘦列表，支持 `pageIndex`、`pageSize`、`category`、`tag`、`contentType`、`featured`、`q`、`from`、`to`、`source`。详情走 `GET /api/v1/posts/:slug`。分类来自 `GET /api/v1/categories`。响应统一解包 success/message/msgType/code/data/timestamp；失败消息展示服务端 message。

固定教程、学习资料和面试 HTML 不再打进前端发布包，也不写入文章库。文件仍在 praxis 文件存储库，由管理后台查看。公开博客不再提供「资料库」和「专题」菜单，也不再提供 `/library` 与 `/learn` 页面，包括 `/learn/tools` 和 `/learn/ai-agent-app-from-zero`。旧地址 `/learning/*`、`/interview/*`、`/images/*`、`/assets/*` 不再转到阅读页。

作品页每张卡片整张可点，跳到原来的作品地址：vork-ui 打开 `https://github.com/skyiimaple/vork-ui`，「Agent 工程师 · 12 步实战体系」打开 `/posts/agent-engineering-12-steps`，工具箱打开 `https://tools.vorkweb.cn/`。正文通过现有文件库接口读取 `content/agent-engineering/interpretation.md`，不写入文章列表，也不恢复资料库或学习章节页。

文章正文里的图片如果仍使用 `/images/...`、`/learning/...` 这类站内路径，会改写成文件接口上的图片地址，避免配图丢失。文档链接保持原样，不再打开公开阅读页。

`vorkweb.cn` 需要把 `/sitemap.xml`、`/rss.xml`、`/robots.txt` 反代到 praxis，见 `deploy/nginx/vork-blog.conf`。同源 `/api` 反代继续覆盖文章接口；文章配图若走文件接口，也要覆盖 `/api/v1/library`。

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

3. 文件留在管理后台即可。发布本前端不会再提供公开资料库或那些阅读页。文章配图若引用已导入的图片，仍依赖文件接口；图片尚未导入时，对应配图无法显示。

作品和首页结构仍写在 TypeScript 中（`src/data/works.ts`、`home.ts` 等），它们是页面结构，不是固定文章文件。开源书签数据在 `src/data/projects.json`，公开入口仍是 `/collection`。
