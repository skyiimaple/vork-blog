# vork-blog

Vork 生态公开博客站点，基于 **Vue 3 + TypeScript + Vite + `vork-ui`** 构建，对接 **`vork-server`** `/api/v1` 接口，提供文章阅读、归档、作品展示与开源书签集合。

- **线上地址**：`https://vorkweb.cn`
- **包名**：`@vork/blog`
- **运行要求**：Node.js >= 22 / pnpm `10.33.3`

## 核心功能

- **首页与个人介绍**：展示站点内容与作者信息（`/`, `/about`），首页与作品结构由 `src/data/` 维护。
- **文章列表与详情**：`GET /api/v1/posts` 服务端分页与筛选（`pageIndex`、`pageSize`、`category`、`tag`、`contentType`、`featured`、`q`、`from`、`to`、`source`），瘦列表不含 `bodyMarkdown`；详情走 `GET /api/v1/posts/:slug`，分类来自 `GET /api/v1/categories`。
- **归档、作品与开源书签**：提供归档页（`/archives`）、作品页（`/works`，卡片直链 `vork-ui` 与 `https://tools.vorkweb.cn/`）与开源书签页（`/collection`，数据位于 `src/data/projects.json`）。
- **内容与媒体约定**：文章正文中的站内图片路径（如 `/images/...`、`/learning/...`）会自动改写到文件接口地址；固定教程、学习资料与面试 HTML 不再打进前端包，也不再暴露 `/library`、`/learn` 等旧公开页面。
- **SEO 与订阅**：`vorkweb.cn` 通过 Nginx 将 `/sitemap.xml`、`/rss.xml`、`/robots.txt` 反代到 `vork-server`。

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

所有接口响应统一解包 `success / message / msgType / code / data / timestamp`，失败时展示服务端返回的 `message`。

## 技术栈

- **框架 / 运行时**：Vue 3、Vue Router 4、Pinia 3、TypeScript ~5.9
- **UI 与渲染**：`vork-ui`、Tailwind CSS v4、`@vueuse/core`、Marked、Highlight.js、DOMPurify、YAML
- **请求**：Axios
- **工程化与测试**：Vite 7、ESLint 9、Prettier 3、Vitest 3、`@vue/test-utils`、`jsdom`、`vue-tsc`

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

参考 [`.env.example`](./.env.example) 创建 `.env`（可选，本地默认代理到 `https://api.vorkweb.cn`）：

| 变量名                  | 说明                                          | 必填 | 默认值 / 示例            |
| ----------------------- | --------------------------------------------- | ---- | ------------------------ |
| `BLOG_API_PROXY_TARGET` | 本地开发代理 `/api` 的目标后端地址            | 否   | `https://api.vorkweb.cn` |
| `VITE_BLOG_API_BASE`    | 跨域部署时的 API 服务地址（仅地址，勿放凭据） | 否   | 空（默认同源调用）       |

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
| `pnpm typecheck`    | TypeScript / Vue 类型检查                                 |
| `pnpm lint`         | ESLint 代码检查                                           |
| `pnpm format`       | Prettier 自动格式化                                       |
| `pnpm format:check` | Prettier 格式检查                                         |
| `pnpm test`         | 运行 Vitest 单元测试                                      |

## 部署说明与历史文件导入顺序

- 由 `.github/workflows/deploy.yml` 负责构建并发布静态产物到服务器 `/srv/vork-blog/current/blog`。
- Nginx 配置说明见 [`deploy/nginx/vork-blog.conf`](./deploy/nginx/vork-blog.conf)，同源 `/api` 反代需覆盖文章接口及 `/api/v1/library` 配图请求。

若需首次导入旧版固定内容文件到 `vork-server` 文件存储库，按以下顺序操作：

1. 先部署 `vork-server` 文件存储库（完成 V8 迁移并配置 `FILE_STORAGE_DIR`）。
2. 使用**仍包含固定内容的旧分支/检出**执行导入脚本：

```sh
CONFIRM_VORK_BLOG_FILE_IMPORT=yes \
DATABASE_URL=... \
FILE_STORAGE_DIR=/srv/vork-server/shared/files \
VORK_BLOG_ROOT=/path/to/vork-blog-p0 \
node dist/database/import-vork-blog-files.js
```

导入映射：`src/content/**` → `content/**`；`public/learning/**` → `learning/**`；`public/interview/**` → `interview/**`；`public/assets/**` → `assets/**`；`public/images/**` → `images/**`。

## 关联项目

- `vork-server`：统一 `/api/v1` 后端、RSS/Sitemap 与文件存储服务
- `vork-admin`：文章发布与文件库管理后台
- `vork-ui`：共享 Vue 3 组件库
