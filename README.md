<div align="center">

# vork-blog

Vork 生态公开博客站点 · Vue 3 + TypeScript + `vork-ui`

[访问博客](https://vorkweb.cn) · [快速上手](#快速上手) · [架构与脚本](#架构与开发脚本)

<br />

<img alt="vork-blog 架构图" src="./docs/architecture.svg" width="100%" />

<sub>对接 `vork-server` `/api/v1` · 文章阅读、归档、作品展示与开源书签集合</sub>

</div>

<br />

## 核心特性

- **首页与个人介绍**：展示站点精选与作者资料（`/`、`/about`），首页与作品基础结构由 `src/data/` 维护。
- **文章列表与详情**：`GET /api/v1/posts` 服务端分页与多维筛选（分类、标签、内容类型、精选、时间区间与关键词），瘦列表不含正文；详情走 `GET /api/v1/posts/:slug`。
- **归档、作品与开源书签**：提供归档页（`/archives`）、作品页（`/works`，直链 `vork-ui` 与 `https://tools.vorkweb.cn`）与开源书签页（`/collection`，数据位于 `src/data/projects.json`）。
- **站内媒体与 SEO**：正文图片路径自动改写到文件库接口；生产 Nginx 将 `/sitemap.xml`、`/rss.xml`、`/robots.txt` 反代至 `vork-server`。

## 快速上手

```bash
pnpm install
pnpm dev
```

> 运行要求：Node.js `>= 22` / pnpm `10.33.3`。参考 [`.env.example`](./.env.example) 创建 `.env`（默认代理 `/api` 到 `https://api.vorkweb.cn`）。

## 架构与开发脚本

<details>
<summary>查看目录结构与技术栈</summary>

<br />

```text
vork-blog/
├── deploy/
│   ├── automation/       # 发布、接收、校验与测试脚本
│   └── nginx/            # 站点配置说明（vork-blog.conf）
├── docs/
│   └── architecture.svg  # 项目架构图
└── src/
    ├── api/              # API 客户端、信封解包、文章与文件库接口
    ├── components/       # 页头、页脚、全局搜索、正文渲染等组件
    ├── composables/      # 导航指示器与页面元信息
    ├── data/             # 首页、作品、开源书签等静态结构数据
    ├── router/           # 前端路由定义
    ├── stores/           # Pinia 状态（外观、文章、站点）
    ├── utils/            # 文章查询、内容类型与滚动工具
    └── views/            # 首页、文章、归档、作品、书签、关于、404 页面
```

- **技术栈**：Vue 3、Vue Router 4、Pinia 3、TypeScript ~5.9、`vork-ui`、Tailwind CSS v4、`@vueuse/core`、Marked、Highlight.js、DOMPurify、YAML、Axios、Vite 7、Vitest 3。

</details>

<details>
<summary>环境变量、常用脚本与部署说明</summary>

<br />

| 变量名                  | 说明                                  | 必填 | 默认值 / 示例            |
| ----------------------- | ------------------------------------- | ---- | ------------------------ |
| `BLOG_API_PROXY_TARGET` | 本地开发代理 `/api` 的目标后端地址    | 否   | `https://api.vorkweb.cn` |
| `VITE_BLOG_API_BASE`    | 跨域部署时的 API 服务地址（勿放凭据） | 否   | 空（默认同源调用）       |

| 命令                | 说明                                                      |
| ------------------- | --------------------------------------------------------- |
| `pnpm dev`          | 启动本地开发服务器（`127.0.0.1`）                         |
| `pnpm build`        | 执行 `vue-tsc --noEmit` 类型检查并构建生产产物（`dist/`） |
| `pnpm preview`      | 本地预览生产构建产物                                      |
| `pnpm typecheck`    | 运行 TypeScript / Vue 类型检查                            |
| `pnpm lint`         | 运行 ESLint 代码检查                                      |
| `pnpm format`       | Prettier 自动格式化                                       |
| `pnpm format:check` | Prettier 格式校验                                         |
| `pnpm test`         | 运行 Vitest 单元测试                                      |

由 `.github/workflows/deploy.yml` 自动构建并发布静态产物至 `/srv/vork-blog/current/blog`，Nginx 配置参考 [`deploy/nginx/vork-blog.conf`](./deploy/nginx/vork-blog.conf)。

</details>

## 关联项目

- `vork-server` · `vork-admin` · `vork-ui`
