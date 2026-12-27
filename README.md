# vork-blog

Vork 生态公开博客站点，基于 **Vue 3 + TypeScript + Vite + `vork-ui`** 构建，对接 **`vork-server`** `/api/v1` 接口，提供文章阅读、归档、作品展示与开源书签集合。

- **线上地址**：<https://vorkweb.cn>
- **包名**：`@vork/blog`
- **运行要求**：Node.js `>= 22` / pnpm `10.33.3`

## 核心功能

- **首页与个人介绍**：展示站点精选与作者资料（`/`、`/about`），首页与作品基础结构由 `src/data/` 维护。
- **文章列表与详情**：`GET /api/v1/posts` 服务端分页与多维度筛选（分类、标签、内容类型、精选、时间区间与关键词），瘦列表不含正文；详情走 `GET /api/v1/posts/:slug`。
- **归档、作品与开源书签**：提供归档页（`/archives`）、作品页（`/works`，直链 `vork-ui` 与 `https://tools.vorkweb.cn`）与开源书签页（`/collection`，数据位于 `src/data/projects.json`）。
- **内容与媒体约定**：文章正文中的站内图片路径（如 `/images/...`、`/learning/...`）自动改写到文件库接口；固定教程与学习资料不再打进前端包。
- **SEO 与订阅**：生产 Nginx 将 `/sitemap.xml`、`/rss.xml`、`/robots.txt` 反代至 `vork-server`。

## 架构与目录结构

![vork-blog 架构图](./docs/architecture.svg)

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

## 技术栈

- **框架 / 运行时**：Vue 3、Vue Router 4、Pinia 3、TypeScript ~5.9
- **UI 与渲染**：`vork-ui`、Tailwind CSS v4、`@vueuse/core`、Marked、Highlight.js、DOMPurify、YAML
- **请求与工程化**：Axios、Vite 7、ESLint 9、Prettier 3、Vitest 3、`vue-tsc`

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量（可选）

参考 [`.env.example`](./.env.example) 创建 `.env`（默认代理到 `https://api.vorkweb.cn`）：

| 变量名                  | 说明                                  | 必填 | 默认值 / 示例            |
| ----------------------- | ------------------------------------- | ---- | ------------------------ |
| `BLOG_API_PROXY_TARGET` | 本地开发代理 `/api` 的目标后端地址    | 否   | `https://api.vorkweb.cn` |
| `VITE_BLOG_API_BASE`    | 跨域部署时的 API 服务地址（勿放凭据） | 否   | 空（默认同源调用）       |

### 3. 启动开发

```bash
pnpm dev
```

## 常用脚本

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

## 部署说明

- 由 `.github/workflows/deploy.yml` 自动构建并发布静态产物至服务器 `/srv/vork-blog/current/blog`。
- Nginx 配置参考 [`deploy/nginx/vork-blog.conf`](./deploy/nginx/vork-blog.conf)，同源 `/api` 反代需覆盖文章接口及 `/api/v1/library` 配图请求。

## 关联项目

- `vork-server`：统一 `/api/v1` 后端、RSS / Sitemap 与文件存储服务
- `vork-admin`：文章发布与文件库管理后台
- `vork-ui`：共享 Vue 3 组件库
