# blog

Vue 3 + Vite 应用，保留现有 shadcn-vue 组件和界面。

![vork-blog 架构图](./docs/architecture.svg)

安装依赖：`pnpm install`。开发：`pnpm dev`。接口类型从 `@telosia/vork-sdk` 引入通用信封与分页结构；博客 P0 字段由本仓库 `src/api/blog-types.ts` 维护，因为更新后的 SDK 尚未发布到 npm。

默认代理 `/api` 到统一 API 服务 `https://api.vorkweb.cn`；可用环境变量 `BLOG_API_PROXY_TARGET` 覆盖。浏览器默认同源调用；跨域部署可设置 `VITE_BLOG_API_BASE`（仅服务地址，不放凭据）。API 使用 `/api/v1`。

文章列表改为服务端分页与筛选，不再 `collectPages` 拉全库。`GET /api/v1/posts` 返回不含 `bodyMarkdown` 的瘦列表，支持 `pageIndex`、`pageSize`、`category`、`tag`、`contentType`、`featured`、`q`、`from`、`to`、`source`。详情走 `GET /api/v1/posts/:slug`。分类来自 `GET /api/v1/categories`。响应统一解包 success/message/msgType/code/data/timestamp；失败消息展示服务端 message。

`vorkweb.cn` 需要把 `/sitemap.xml`、`/rss.xml`、`/robots.txt` 反代到 praxis，见 `deploy/nginx/vork-blog.conf`。
