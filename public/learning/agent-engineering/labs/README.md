# Agent 工程师 · 12 步实战

配套博客教程入口：`/learn/agent-engineering`。本目录是独立练习代码，不是生产服务。

## 开始

1. 解压 ZIP 后进入 `labs/`，使用 Python 3.11 或 3.12 建立虚拟环境。
2. 先运行 `python model_client.py --demo`，这是无网络固定夹具。
3. 基础行为测试：`python -m unittest discover -s tests -v`。前六步测试需要相应第三方依赖，先 `python -m pip install -r requirements-01-06.txt`；第07—12与模型闭环测试只需标准库。
4. 跟随各章运行 `python step01.py --demo --workdir .lab/step01` 等。各脚本 `--help` 显示额外参数。

## 文件与章节

| 文件                          | 实验                                             |
| ----------------------------- | ------------------------------------------------ |
| model_client.py               | 固定模型响应演示 / 显式 --live DeepSeek 工具调用 |
| step01.py                     | 状态机、检查点、崩溃恢复                         |
| step02.py                     | MCP stdio 服务与客户端、只读 SQLite              |
| step03.py                     | 本机演示后台、Playwright、CSV                    |
| step04.py                     | 有来源记忆、近期上下文与本地检索                 |
| step05.py                     | 调研 / 编写 / 审查的结构化交接                   |
| step06.py                     | Docker 隔离、资源限制与安全拒绝                  |
| step07.py                     | 邮件视为数据、工具 schema 与权限                 |
| step08.py                     | SQLite 审批、过期、参数绑定、幂等                |
| step09.py                     | 有上限的安全表达式纠错练习                       |
| step10.py                     | 100 条轨迹夹具的确定性检查                       |
| step11.py / step11_browser.py | API 故障后的本地只读降级 / 可选真实浏览器        |
| step12.py                     | 从有来源的事件记录生成复盘                       |
| tests/                        | 行为测试，使用临时目录                           |

## 真实依赖与验证边界

- MCP 和 Playwright 的直接依赖版本见 `requirements-01-06.txt`；第11步浏览器依赖见 `requirements-11-browser.txt`。先安装包，再按第03或11步文档安装匹配的 Chromium。
- 本地 MCP 握手与查询、独立 Chromium 操作本地演示页面可以真实验证，不等于真实模型规划成功。
- Docker 必须由你自行安装并启动。缺少 CLI 或 daemon 时第06步应退出，不会退回宿主执行。容器不等于微虚拟机，不提供所有生产隔离保证。
- `--demo` 使用模拟数据或确定性规则，不能用它报告真实模型成功率。
- `model_client.py --live` 才会调用 DeepSeek 并可能计费，需要自己的环境变量 `DEEPSEEK_API_KEY`。仅有轮数与输出上限，不是精确费用保证。示例作者未使用你的 Key 验证。
- SQLite 审批记的是模拟账本；没有真实付款，CLI 角色参数也不是生产身份认证。
- 12个脚本独立，不是已经接好的统一平台。统一事件协议与生产升级见博客设计文档。

所有实验使用新的练习工作目录。不要指向已有业务目录、生产数据库或真实浏览器用户目录。不要上传 `.lab/`、`.venv/`、`.env`、密钥、登录态或个人文件。本工程不需要这些文件。
