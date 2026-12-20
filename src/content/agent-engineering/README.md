# Agent 工程师 12 步实战 · 维护说明

日期：2026-10-20。本文集依据用户提供的路线图片进行独立解读和教学扩写。保持12步顺序，不把图片上的作者身份当成已经核实。

## 新增内容清单

- `interpretation.md`：路线解读，公开地址 `/posts/agent-engineering-12-steps`。
- `getting-started.md`：零基础准备、完整工程下载、无密钥与真实API的区别。
- `01-state-machine.md` 至 `12-retrospective.md`：12个跟做实验，五道深入问答随每章维护。
- `design.md`：工程设计、7张设计图及集成边界。
- `interviews.md`：60题自动汇总，不手改。
- `../../../public/learning/agent-engineering/labs/`：实际练习源文件和测试。
- 同级 `diagrams/`：SeeCode JSON源、交互HTML、文档SVG。

## 页面接入

元数据在 `src/data/agent-engineering.ts`。专题入口 `/learn/agent-engineering`，章节 `/learn/engineering/:chapter`。共享阅读页 `src/views/engineering-guide.vue` 复用现有安全Markdown渲染器，并提供章节选择、目录与前后篇。

解读是一篇**随静态教程发布的文章**：由文章列表与全局搜索链接到独立地址，不写入CMS数据库，也不需要修改Java种子。后端文章仍由原有API管理；不要为了新增教程覆盖服务端文章。解读不自动出现在基于API的归档里。所有新章节和独立解读直接访问时均不等待posts API。

## 更新与验收

1. 修改某章的正文或五道问答；编号001—060保持连续。
2. `pnpm prepare:engineering`：校验12章与60题结构、汇总面试页、按白名单重新打包ZIP（需要系统zip命令）。源码和下载包必须同步更新。
3. `PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s public/learning/agent-engineering/labs/tests -v`，需要按教程安装测试依赖。
4. `pnpm test && pnpm lint && pnpm build`。
5. 在桌面和390px手机宽度实际检查专题、章节、图表、代码滚动和ZIP下载。不能仅凭SPA返回200判断内容已经正确渲染。

运行产物与虚拟环境放到仓库外或独立练习目录；public中的内容会被构建公开。尤其不要在public中留下 `__pycache__`、`.venv`、`.lab`、密钥或截图中的私人数据。图表修改用 SeeCode JSON，不编辑生成的SVG/HTML。

不把固定夹具测试、真实MCP/浏览器验证、Docker运行和真实模型调用混记成一个通过率。真实Key与Docker未验证的部分要明确标注；不虚构面试项目经历。
