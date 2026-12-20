# Agent 学习路线维护说明

入口：`/learn` → Agent 学习路线 → `/learn/agent-roadmap`。

## 内容清单

- `overview.md`：五阶段大纲、依赖、时间盒和验收。
- `foundations.md`：第一阶段 11 个主题的原理、实验、排错与掌握标准。
- `interviews.md`：分层深挖版 100 题（原理 20、工程 40、架构 30、综合设计 10），每题包含问题、原因、定位证据、解决方法、方案取舍、验证方法与带答题要点的递进追问，另附自测量表和官方原理参考。
- `projects.md`：两大基础设施、九个项目、20 个开源项目与许可边界。
- `practice.md`：真实项目叙事、模拟面试与 WorkBuddy 对照实验。

资料注册在 `blog/src/data/learning-path.ts`，卡片在 `blog/src/data/topics.ts`。Markdown 通过已有文章渲染器清洗后显示，正文按章节加载；新资料不依赖文章 API。旧学习资料与首页原来的专题推荐保留。

## 图表清单与更新

`blog/public/learning/agent-route/diagrams/` 保存 21 组 JSON 规格、SVG 静态图与交互 HTML：

- `roadmap`：总体路线。
- `platform-architecture` / `platform-flow`：共享架构与数据流。
- `data`、`voice`、`content`、`assessment`、`assets`、`commerce`、`mcn`、`training`、`harness`：各有 `-architecture` 与 `-flow`。

图是学习参考方案，不是已部署项目或开源项目自身的精确拓扑。文字补充接口契约、失败恢复、评估与安全边界。

使用 SeeCode 从 JSON 重建，不手改生成的 SVG/HTML。配色保存在仓库 `.seecode/config.json`，使用系统字体，不加载在线字体。安装 SeeCode skill 后，在仓库根目录运行（将 `<seecode-skill>` 替换为自己的 skill 路径）：

```sh
node <seecode-skill>/scripts/seecode.mjs render blog/public/learning/agent-route/diagrams/roadmap.json
node <seecode-skill>/scripts/seecode.mjs export blog/public/learning/agent-route/diagrams/roadmap.html --formats svg
```

修改其他图时替换文件名并重新导出 SVG。内容页内嵌 SVG，同时提供原始 HTML 交互链接；构建会将 public 中的三种文件原样复制到 dist，不包含任何密钥。

## 验证

在 `blog/` 运行 `pnpm test`、`pnpm lint`、`pnpm build`。新增 `src/views/learning-path.spec.ts` 校验卡片、搜索收录、章节切换、未知资料、100 题结构和项目图文件存在性。还应在桌面和手机宽度检查表格滚动、目录与图像加载。

外部资料核对日期为 2026-10-18；没有安装或逐一运行这些开源项目。新增引用或升级依赖后，重新核对官方文档与具体版本许可证。没有自动提交或部署。
