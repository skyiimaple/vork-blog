## 参考方案的边界

本页是学习用的**建议架构**，不是这些开源项目原样部署的拓扑，也不表示 Shrimp 已实现这些业务。图中省略了部分网络、容灾与运维细节；文字中的契约、失败路径和安全边界同样属于设计。先用合成数据完成一个闭环，不同时上九套系统。

## 两大基础设施

**AI 研发效能**：任务模板、版本控制、自动化测试、固定评测集、提示词/模型版本、实验对照、产物验收。目标是每次改动可解释、可回滚，而不是用生成代码数量衡量效率。

**AI Infra**：统一入口与身份、模型适配/限流、工具授权、任务队列、持久状态、对象与关系数据、检索索引、链路观测、费用预算和备份恢复。小规模起步可用一个应用加 PostgreSQL、对象存储和 worker，不必为了画图部署所有中间件。只有存在独立扩容/故障隔离需求才拆服务。

## 共享总体架构

![共享平台参考架构](/learning/agent-route/diagrams/platform-architecture.svg)

[打开交互架构图](/learning/agent-route/diagrams/platform-architecture.html)

入口鉴权后，编排层才获得可信 tenant_id。模型网关处理模型调用，工具网关负责业务权限与参数校验；状态/队列保证长任务不依赖浏览器连接。审计记录关联 run_id，敏感值先脱敏。图中的数据层逻辑上包括关系库、对象存储和检索索引，实际部署可以按规模合并。

## 共享总体数据流

![共享平台数据流](/learning/agent-route/diagrams/platform-flow.svg)

[打开交互数据流图](/learning/agent-route/diagrams/platform-flow.html)

请求经鉴权、检索/工具与生成后进入验收；未通过必须拒答、修订或转人工，不能直接交付。离线评测结果可形成**候选改动**，不允许未经审核直接改生产模型。数据入库过程另见数据中台图。

所有项目沿用：输入版本化 → 权限验证 → 幂等执行 → 产物验证 → 明确终态。每个写动作都有意图 ID，审批记录绑定具体版本，所有失败都能追溯到来源。

## 九个项目的选题顺序

建议先做 1（数据中台）的最小切片，再做 9（Harness）支撑一个主场景；2/3/5 可作为主项目，4/6 以辅助建议和模拟交易为限，7 在单 Agent 基线后再做，8 在有独立评测集后再做。以下每个项目均给出架构、数据流、契约和验证口径。

## 1. AI 数据中台

把商品、订单与政策数据变成可追溯、可授权的知识与指标。

**MVP 范围**：两种合成数据源、商品主键映射、一条增量链路、一组数据质量规则与知识索引。

**数据契约**：输入 source_id/event_id/version/tenant_id；输出规范商品表、文档块、索引版本与质量报告。原始数据只追加，修订可追溯。

![AI 数据中台参考架构](/learning/agent-route/diagrams/data-architecture.svg)

[交互架构图](/learning/agent-route/diagrams/data-architecture.html)

![AI 数据中台数据流程](/learning/agent-route/diagrams/data-flow.svg)

[交互数据流图](/learning/agent-route/diagrams/data-flow.html)

**失败与恢复**：坏行进入隔离区，不阻塞所有正常批次；重放以 event_id 去重。

**评估指标**：新鲜度延迟、主键缺失率、重复率、索引更新成功率；用注入坏数据验证报警。

**安全边界**：严格区分原始层/清洗层/服务层；订单个人信息脱敏，租户 ACL 随索引传播。

**开源对应**：dlt、Dagster、pgvector。下面的地图说明哪些能力可借鉴、哪些仍需自行实现。

## 2. AI RTC 语音客服

让语音对话接入知识与只读订单查询，并能被打断、转人工。

**MVP 范围**：浏览器测试房间、流式转写、RAG 回答、语音播报；只读订单工具，明确转人工入口。

**数据契约**：输入 room_id/session_id/turn_id 与音频帧；输出转写、检索证据、分段音频和结束原因。

![AI RTC 语音客服参考架构](/learning/agent-route/diagrams/voice-architecture.svg)

[交互架构图](/learning/agent-route/diagrams/voice-architecture.html)

![AI RTC 语音客服数据流程](/learning/agent-route/diagrams/voice-flow.svg)

[交互数据流图](/learning/agent-route/diagrams/voice-flow.html)

**失败与恢复**：工具超时先说明等待或转人工；用 turn_id 丢弃被打断轮次的过期输出。

**评估指标**：首段音频延迟、转写错误率、打断响应时间、转人工率与任务完成率；按噪声环境分层。

**安全边界**：录音前告知与最短留存；断流不能触发交易。正在播报的答案被打断后不能继续写入后续轮次。

**开源对应**：LiveKit Agents、Pipecat、LangGraph。下面的地图说明哪些能力可借鉴、哪些仍需自行实现。

## 3. 自媒体运营 Agent

从有来源的选题到可审核的草稿，而不是无人审核地批量发布。

**MVP 范围**：三份合规参考资料、一个内容模板、草稿与引用检查、审批后模拟发布。

**数据契约**：输入 brief_id/audience/source_ids；输出 draft_version/citations/review_id/publish_intent。

![自媒体运营 Agent参考架构](/learning/agent-route/diagrams/content-architecture.svg)

[交互架构图](/learning/agent-route/diagrams/content-architecture.html)

![自媒体运营 Agent数据流程](/learning/agent-route/diagrams/content-flow.svg)

[交互数据流图](/learning/agent-route/diagrams/content-flow.html)

**失败与恢复**：发布意图绑定草稿版本；修改后原审批失效，重复执行只能发布一次。

**评估指标**：事实支持率、编辑采纳率、每稿成本、生成耗时；互动率仅在真实合规发布后另测，不能冒充已有收益。

**安全边界**：引用、版权与品牌禁词单独检查，外部素材视为不可信；账号凭据不得进入模型上下文。

**开源对应**：Deep Agents、browser-use、Langfuse。下面的地图说明哪些能力可借鉴、哪些仍需自行实现。

## 4. 销售与员工考核 Agent

汇总可核查的经营证据，提供辅助建议而非自动决定人事奖惩。

**MVP 范围**：合成销售记录、明确指标字典、个人报告与申诉流程；不自动扣薪、排名裁员。

**数据契约**：输入 period/subject_id/metric_version；输出聚合指标、证据、缺失数据说明和人工复核记录。

![销售与员工考核 Agent参考架构](/learning/agent-route/diagrams/assessment-architecture.svg)

[交互架构图](/learning/agent-route/diagrams/assessment-architecture.html)

![销售与员工考核 Agent数据流程](/learning/agent-route/diagrams/assessment-flow.svg)

[交互数据流图](/learning/agent-route/diagrams/assessment-flow.html)

**失败与恢复**：缺失证据不得默认为低绩效；复核结果保留变更理由与操作者。

**评估指标**：指标计算一致率、缺失率、证据可追溯率；人工检查不同群体/岗位是否存在不合理偏差。

**安全边界**：最小化个人数据访问；指标、分母与时间窗公开可解释；对人有重大影响的决定交给有权限的人审议。

**开源对应**：Dagster、LangGraph、Langfuse。下面的地图说明哪些能力可借鉴、哪些仍需自行实现。

## 5. 素材中心

统一图片、视频、文案的版本、授权、检索和复用关系。

**MVP 范围**：仅上传自有合成素材，提取元数据与缩略图，按标签/向量检索，记录授权到期日。

**数据契约**：输入 asset_id/hash/mime/license/owner；输出对象引用、派生版本、embedding_version 和可用范围。

![素材中心参考架构](/learning/agent-route/diagrams/assets-architecture.svg)

[交互架构图](/learning/agent-route/diagrams/assets-architecture.html)

![素材中心数据流程](/learning/agent-route/diagrams/assets-flow.svg)

[交互数据流图](/learning/agent-route/diagrams/assets-flow.html)

**失败与恢复**：授权到期事件使检索、下载链接与发布引用同步失效；保留使用链路便于撤回。

**评估指标**：重复识别率、检索命中率、派生任务延迟、过期授权拦截率。

**安全边界**：上传校验真实类型、大小与解压膨胀；独立沙箱处理媒体，未经授权素材不得公开访问。

**开源对应**：Immich（媒体处理参考）、pgvector、Temporal。下面的地图说明哪些能力可借鉴、哪些仍需自行实现。

## 6. 商品自进化交易系统

用观测和实验提出商品优化建议，交易写入仍服从确定性规则。

**MVP 范围**：合成商品目录、描述改进草稿、离线评分与人工审批；模拟库存、订单，不做自动扣款。

**数据契约**：输入 sku/catalog_version/experiment_id；输出候选文案、实验分组、批准版本与幂等交易意图。

![商品自进化交易系统参考架构](/learning/agent-route/diagrams/commerce-architecture.svg)

[交互架构图](/learning/agent-route/diagrams/commerce-architecture.html)

![商品自进化交易系统数据流程](/learning/agent-route/diagrams/commerce-flow.svg)

[交互数据流图](/learning/agent-route/diagrams/commerce-flow.html)

**失败与恢复**：候选绑定商品版本；库存冲突重查而非让模型猜，实验异常立即回滚。

**评估指标**：内容合规率、离线相关性、审批采纳率；转化提升需真实对照实验与样本说明，不预设结论。

**安全边界**：价格/库存由业务服务校验；禁止自动循环用模型输出训练自身或操纵评价；资金操作独立授权。

**开源对应**：Medusa、LangGraph、Langfuse。下面的地图说明哪些能力可借鉴、哪些仍需自行实现。

## 7. MCN 与 Agent 集群

分配独立内容任务并合并验收，验证多 Agent 是否真的优于单 Agent。

**MVP 范围**：一个调度器、两个隔离 worker、队列与产物目录；同一批任务运行单 Agent 基线。

**数据契约**：输入 batch_id/task_id/lease/input_version；输出 artifact_ref/hash/usage/status，主任务验收后合并。

![MCN 与 Agent 集群参考架构](/learning/agent-route/diagrams/mcn-architecture.svg)

[交互架构图](/learning/agent-route/diagrams/mcn-architecture.html)

![MCN 与 Agent 集群数据流程](/learning/agent-route/diagrams/mcn-flow.svg)

[交互数据流图](/learning/agent-route/diagrams/mcn-flow.html)

**失败与恢复**：租约过期可重投，产物以 task_id/version 去重；重试耗尽进人工队列。

**评估指标**：每批成功率、P95 完成时间、每个合格产物成本、重复执行率与人工干预次数。

**安全边界**：按任务隔离凭据/目录；子 Agent 无权给其他任务扩大权限。避免多个 worker 同写一个文件。

**开源对应**：Temporal、Deep Agents、OpenTelemetry。下面的地图说明哪些能力可借鉴、哪些仍需自行实现。

## 8. 模型训练与微调平台

建立数据—训练—评测—注册的可复现实验链路，先证明数据与任务有价值。

**MVP 范围**：一份合成标注集、去重/分组拆分、一个小模型适配实验、独立评测与版本注册。无 GPU 时先完成数据和评测链路。

**数据契约**：输入 dataset_hash/base_model/license/config/seed；输出 adapter_hash/metrics/eval_report/model_card。

![模型训练与微调平台参考架构](/learning/agent-route/diagrams/training-architecture.svg)

[交互架构图](/learning/agent-route/diagrams/training-architecture.html)

![模型训练与微调平台数据流程](/learning/agent-route/diagrams/training-flow.svg)

[交互数据流图](/learning/agent-route/diagrams/training-flow.html)

**失败与恢复**：失败实验仍保存配置和日志；注册不等于生产发布，灰度/安全门禁另行执行。

**评估指标**：保留集任务分数、旧任务退化、峰值显存、训练时长与复现差异。

**安全边界**：数据使用权、敏感信息与模型许可先审查；测试集禁止进入训练/调参反馈，发布前安全回归。

**开源对应**：Label Studio、LlamaFactory、PEFT、MLflow、vLLM。下面的地图说明哪些能力可借鉴、哪些仍需自行实现。

## 9. Harness 与 Agent Loop

做一个最小、可观测、有限预算且可恢复的执行环境。

**MVP 范围**：模型接口、只读工具、状态机、检查点、审批门与固定评测；从单 Agent 开始。

**数据契约**：输入 run_id/messages/tool_schema/budget；输出动作记录、状态版本、产物与终止原因。

![Harness 与 Agent Loop参考架构](/learning/agent-route/diagrams/harness-architecture.svg)

[交互架构图](/learning/agent-route/diagrams/harness-architecture.html)

![Harness 与 Agent Loop数据流程](/learning/agent-route/diagrams/harness-flow.svg)

[交互数据流图](/learning/agent-route/diagrams/harness-flow.html)

**失败与恢复**：达到完成条件后终止；超预算/越权/失败分别保存终态，不能都称成功。

**评估指标**：任务成功率、越权拦截率、恢复成功率、平均步数、每成功任务费用。

**安全边界**：模型输出不能定义自身权限；工具返回、网页和仓库文本都是不可信数据；高风险动作必须宿主审批。

**开源对应**：LangGraph、Deep Agents、Langfuse、OpenTelemetry。下面的地图说明哪些能力可借鉴、哪些仍需自行实现。

## 开源项目地图（2026-10-18 核对）

以下核对了官方仓库与许可证信息，不代表已在本项目安装或跑通，也不是商用法律意见。许可证以具体版本、文件目录与依赖为准，部署前重新审核；不使用 stars 代替适配评估。

| 项目与官方仓库                                                                       | 适用位置 / 重点阅读                             | 已知边界与许可                                                                                                                      |
| ------------------------------------------------------------------------------------ | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| [dlt](https://github.com/dlt-hub/dlt)                                                | 数据中台：增量加载、schema 演化与目的地写入     | Apache-2.0；连接器不等于完整数据治理，需要另补业务主键和权限                                                                        |
| [Dagster](https://github.com/dagster-io/dagster)                                     | 数据中台/标注链：资产依赖、分区、重跑           | Apache-2.0；是数据编排，不替代实时用户会话服务                                                                                      |
| [pgvector](https://github.com/pgvector/pgvector)                                     | RAG/素材检索：SQL 过滤、向量距离与近似索引      | PostgreSQL License；不是自动 RAG 产品，分块、权限和评测自己做；[许可原文](https://github.com/pgvector/pgvector/blob/master/LICENSE) |
| [Haystack](https://github.com/deepset-ai/haystack)                                   | RAG：组件化检索、重排与生成 pipeline            | Apache-2.0；适合对照完整检索链，不要同时堆多个同职能框架                                                                            |
| [GraphRAG](https://github.com/microsoft/graphrag)                                    | 跨文档全局问题：图索引与社区摘要                | MIT；索引成本与数据质量要单独测，不默认优于普通 RAG                                                                                 |
| [LiveKit Agents](https://github.com/livekit/agents)                                  | RTC 客服：音视频会话、语音 Agent 生命周期       | Apache-2.0；云服务、ASR/TTS/模型另有费用与条款，需要实测延迟                                                                        |
| [Pipecat](https://github.com/pipecat-ai/pipecat)                                     | RTC 客服：实时多模态 pipeline 与中断处理        | BSD-2-Clause；与 LiveKit 可比较或按组件组合，先选一条简单主链                                                                       |
| [LangGraph](https://github.com/langchain-ai/langgraph)                               | 审批/Harness：状态图、检查点与恢复              | MIT；业务幂等和租户权限仍由应用负责                                                                                                 |
| [Deep Agents](https://github.com/langchain-ai/deepagents)                            | 内容/长任务：计划、文件上下文与子任务           | MIT；不是无限自主权限，多 Agent 不是必选项                                                                                          |
| [browser-use](https://github.com/browser-use/browser-use)                            | 内容流程：受控浏览器采集与页面操作              | MIT；遵守网站条款，隔离账户，公开发布/交易需审批                                                                                    |
| [Temporal](https://github.com/temporalio/temporal)                                   | 长任务/集群：持久执行、任务重试与版本治理       | MIT；不是模型框架，Activity 副作用仍需幂等；学习有运维成本                                                                          |
| [Immich](https://github.com/immich-app/immich)                                       | 素材中心：学习照片/视频处理、缩略图、元数据组织 | AGPL-3.0；个人媒体管理不是完整企业 DAM，改造/网络提供服务前审查许可义务                                                             |
| [Medusa](https://github.com/medusajs/medusa)                                         | 商品系统：商品、库存、订单模块边界              | 核心 MIT，企业材料另有许可；不把 AI 接入交易核心直接改价格；[分区许可说明](https://github.com/medusajs/medusa/blob/develop/LICENSE) |
| [Label Studio](https://github.com/HumanSignal/label-studio)                          | 标注平台：任务模板、标注结果、导入导出          | Apache-2.0（本仓库）；托管/企业产品范围不同，仍需自建标签质量流程                                                                   |
| [LlamaFactory](https://github.com/hiyouga/LlamaFactory)                              | 微调实验：数据格式、训练配置与评估入口          | Apache-2.0；基础模型与数据许可另审，不意味着任意硬件可训练任意模型                                                                  |
| [PEFT](https://github.com/huggingface/peft)                                          | LoRA：适配器注入、训练参数与权重加载            | Apache-2.0；不是完整训练平台，需自行管理数据与实验                                                                                  |
| [MLflow](https://github.com/mlflow/mlflow)                                           | 实验/训练：运行记录、指标、产物与版本           | Apache-2.0；记录齐全不等于实验无泄漏，权限与部署需配置                                                                              |
| [vLLM](https://github.com/vllm-project/vllm)                                         | 推理 Infra：批处理、KV cache 与服务压测         | Apache-2.0；模型兼容性和显存按版本实测，小流量不必自托管                                                                            |
| [Langfuse](https://github.com/langfuse/langfuse)                                     | 全链路：trace、评测、提示词与成本分析           | 核心 MIT，ee 等目录另有条款；[许可范围](https://github.com/langfuse/langfuse/blob/main/LICENSE)；采集前脱敏，不是安全网关           |
| [OpenTelemetry Collector](https://github.com/open-telemetry/opentelemetry-collector) | Infra：接收、处理、导出遥测，统一 trace 关联    | Apache-2.0；不提供完整可视化后台，后端存储另选；注意敏感属性                                                                        |

## 最小可落地组合

第一版只选：**Python + 模型 SDK + PostgreSQL/pgvector + 一个 worker + 固定评测脚本**。需要暂停/恢复时再引入 LangGraph；需要音视频时再选 LiveKit 或 Pipecat；需要持久复杂跨服务任务时评估 Temporal。观察与评测先从结构化日志和离线报告开始，再接 Langfuse/OpenTelemetry。

不要把此表当成必须全部安装的采购清单。每引入一个组件写下：解决什么问题、替代方案、存储了什么敏感数据、失败时怎么处理、如何移除。

## 主项目的验收清单

1. 用合成数据演示正常、无答案、越权、超时和重复提交五类路径。
2. 画清模型、工具、用户与持久存储边界，图和代码/接口契约对应。
3. 保存独立评测集、版本与基线，不拿开发演示当生产成绩。
4. 实际执行一次进程中断恢复和数据恢复，记录结果与未通过项。
5. 交付 README、启动方式、环境变量模板、权限说明、成本口径和回滚步骤。
6. 外部服务账号、费用或敏感数据接入另行取得授权，本学习页面不自动开通或部署服务。
