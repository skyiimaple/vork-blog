本系列面向能使用电脑、愿意动手写程序，但还没有完成过 Agent 项目的读者。你将下载一个练习工程，按顺序完成 12 个独立实验。**本地演示、真实协议接入、真实模型调用是三种不同的验证，不要混为一谈。**

[下载完整练习工程 ZIP](/learning/agent-engineering/agent-engineering-labs.zip)。解压后进入 `labs/` 目录；本页和各章的命令都以此目录为起点。文件不会上传你的聊天、密钥或数据库。

## 先检查需要的基础

你应能理解变量、列表、字典、函数、循环和异常。还不会时，先花时间完成 [Python 官方教程](https://docs.python.org/3/tutorial/)，重点练习数据结构、模块、输入输出和异常。不要以“两三天一定掌握”作为进度目标。

先手写一个函数：输入商品名和数量，返回 JSON 对象；对负数抛异常；把结果写入文件再读回来。再用 `unittest` 检查它。能解释 `try/finally` 为什么要关闭资源，再开始第 01 步会更顺畅。

## 第一步：建立不污染系统的 Python 环境

选择 Python **3.11 或 3.12**。一些电脑的 `python3` 仍是 3.9，先检查，不要照抄一个解释器名字就认为版本正确。

```sh
python3 --version
python3.12 --version
```

如果已有 uv，可以创建独立环境（不用修改系统 Python）：

```sh
uv venv --python 3.12 .venv
source .venv/bin/activate
python --version
```

没有 uv，但已安装 Python 3.12 时：

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python --version
```

Windows PowerShell 的激活命令是 `.venv\Scripts\Activate.ps1`。若组织策略禁止脚本，直接使用 `.venv\Scripts\python.exe` 执行，不建议为了练习全局放宽策略。uv 的安装方式见 [官方安装页](https://docs.astral.sh/uv/getting-started/installation/)。本系列不要求你必须使用 uv。

## 第二步：认识工程目录

```text
labs/
  README.md                  使用说明与验证边界
  model_client.py            受限的 DeepSeek 工具调用示例
  step01.py ... step12.py     每一步的完整源码
  tests/                     行为测试
  .lab/                      运行时生成的练习结果（不是代码的一部分）
```

浏览器、MCP 和沙箱章节还会提供相应的辅助文件或依赖说明，以各章文件表为准。所有示例均为教学代码，不是 Shrimp 博客或生产 Java 服务的运行组件。不要把 `.lab`、真实密钥、登录态、个人文件一起打包提交。

## 第三步：先跑无密钥的工具闭环

```sh
python model_client.py --demo
```

预期输出是 JSON，`mode` 为 `fixture-no-network`，工具调用数为 1，答案中的练习库存 `book=7`。这证明消息和工具结果能按协议拼起来，**不证明 DeepSeek 接口已连通，也不证明模型一定会正确选工具**。

阅读 [完整 model_client.py](/learning/agent-engineering/labs/model_client.py)，重点看三个位置：

1. `TOOLS` 描述模型可以请求的 `stock_lookup` 工具。
2. `dispatch` 在执行时再次检查工具名称和参数，只能读固定练习库存。
3. `run_agent` 保存 assistant 的完整工具请求，为每个结果附上对应的 `tool_call_id`，无工具请求时才作为最终回答返回。

模型返回工具请求不是工具已经执行。没有执行器校验，就算 JSON 结构正确也可能越权。这里故意只开放固定数据查询，不提供任意 SQL、Shell 或网络地址。

## 第四步：可选接入自己的 DeepSeek

先阅读 [官方工具调用文档](https://api-docs.deepseek.com/guides/tool_calls/)。2026-10-20 核对时，官方示例使用 `deepseek-flash`；教程允许通过环境变量选择你账户实际支持的模型，不把这个名字当作永久承诺。

macOS / Linux 可在自己的终端交互式读取密钥，避免把值写进代码、文档和命令历史：

```sh
printf 'DeepSeek API Key: '
read -r -s DEEPSEEK_API_KEY
printf '\n'
export DEEPSEEK_API_KEY
export DEEPSEEK_MODEL=deepseek-flash
python model_client.py --live --question '请查询 book 和 pen 的练习库存'
unset DEEPSEEK_API_KEY
```

Windows 可使用系统凭据管理或当前 PowerShell 进程的环境变量，切勿把截图中的值发给别人。只有 `--live` 会发出付费请求。示例最多 4 轮模型调用、总共最多 6 次工具调用、单轮最多 4 个工具请求；每轮限制输出 token 数，并设置连接超时。**这些是次数和输出上限，不是精确金额保证**：实际价格、输入 token 和账户计费以供应商记录为准。

执行成功应看到 `mode=live-billable`，回答引用本地库存来源。API Key 无效、网络超时、工具参数不合规时应退出，而不是输出“成功”。本次编写没有使用你的真实 Key；真实请求需你自行运行核对。保存供应商用量及脱敏结果，不要保存 Authorization 请求头。

## 第五步：先看测试，再开始各章

```sh
python -m unittest discover -s tests -v
```

基础测试针对状态变化、校验和失败行为。带第三方依赖的测试以各章安装说明为准；跳过或未运行不能算通过。每次实验使用单独的 `--workdir`，避免上一次结果污染下一次。

```sh
python step01.py --demo --workdir .lab/step01
```

查看具体章节中的命令、输出与验收，不要把所有脚本无脑串成 Shell 流水线。例如第 06 步缺少 Docker 时拒绝执行，是安全行为，不应改成宿主机执行来追求“全绿”。

## 怎样跟着完成每一步

建议每步分三次学习，不给所有人承诺固定天数：

1. **读懂**：画出输入、状态、输出及失败分支；写下本步不会做什么。
2. **做出**：在空的练习目录按命令运行，打开产物，修改一个参数再运行。
3. **破坏并恢复**：中断进程、提供错误参数、重复提交，观察程序是否按约定失败。

每章的验收都应留下“输入→命令→产物→判定”。面试时讲这条证据链，比背一句“我们使用多 Agent 架构”更有说服力。

## 安全约定与常见环境错误

- 邮件、发票、商品和人员都是模拟数据，不触发真实付款或给真实收件人发信。
- 不把生产数据库、浏览器用户目录或 SSH 密钥挂到容器里；不把 Docker socket 当作普通文件授权给 Agent。
- 本地服务只绑定回环地址，不为方便调试开放到公网。浏览器脚本只访问本章演示站。
- `ModuleNotFoundError`：确认当前 `python` 与安装依赖时的解释器相同，使用 `python -m pip`，而非不明来源的 `pip`。
- 浏览器启动失败：核对 Playwright 包与对应浏览器二进制；缺少二进制不等于业务逻辑错。
- `401` 不应无限重试；连接超时不意味着外部写入一定没有成功。

## 验收清单与下一步

你应能回答：我在什么环境执行？哪个命令会访问网络并可能计费？实验输出保存在哪里？哪个测试证明工具不能做别的事？怎样清理 Key 而不删除源代码？

准备好后进入 [01 · 架构和状态机](/learn/engineering/01-state-machine)。完整设计见 [项目流程设计](/learn/engineering/design)；面试问答在 [60 道深入问答](/learn/engineering/interviews)。

参考核对日期：2026-10-20。本地固定夹具测试和真实供应商调用分别验收；不使用前者的通过率给后者背书。
