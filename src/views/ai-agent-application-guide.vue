<script setup lang="ts">
import { watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { siteConfig } from '../config'

const route = useRoute()

const sections = [
  { id: 'concepts', title: '先判断是否需要 Agent' },
  { id: 'build', title: '从需求到可运行的 Agent' },
  { id: 'architecture', title: '系统由哪些模块组成' },
  { id: 'data-flow', title: '一次请求如何流转' },
  { id: 'knowledge', title: '知识库资料如何进入模型' },
  { id: 'memory', title: '上下文、记忆与业务数据' },
  { id: 'walkthrough', title: '跟着一条周报任务走一遍' },
  { id: 'protocol', title: '工具协议与执行循环' },
  { id: 'reliability', title: '上线前要补齐的边界' },
]

const agentApproaches = [
  {
    approach: '一次模型调用',
    use: '输入和输出明确，模型不需要查资料或执行外部操作。',
    example: '改写一段文字、按固定结构提取字段。',
  },
  {
    approach: '固定工作流',
    use: '步骤稳定、分支可预先写清楚，程序决定下一步。',
    example: '校验表单 → 查询订单 → 生成固定格式通知。',
  },
  {
    approach: 'Agent',
    use: '下一步取决于刚获得的资料或工具结果，需要动态选择。',
    example: '先查项目进度，发现冲突后再读更新记录并询问用户。',
  },
]

const knowledgeStages = [
  { title: '准备资料', detail: '解析、清理并按需切分，保留来源、版本和访问范围。' },
  { title: '建立索引', detail: '先从关键词检索开始；确有需要再加入向量或混合检索。' },
  { title: '按权限检索', detail: '从当前任务生成查询，只在用户有权访问的范围内找资料。' },
  { title: '复核与引用', detail: '再次过滤权限、选择相关片段，保留文档标识和版本。' },
  { title: '组装上下文', detail: '只把本轮需要的片段发给模型，不发送整个知识库。' },
]

const walkthroughStages = [
  {
    stage: '明确范围',
    system: '把“本周”解析为时区明确的起止时间，并从登录会话取得用户身份。',
    evidence: '显示项目和日期范围；此时尚未查询或保存。',
  },
  {
    stage: '检索和核对',
    system: '先搜索候选记录，再读取来源、更新时间和版本；新旧进度冲突时保留冲突。',
    evidence: '每条结论都能回到文档来源，不把搜索命中当作已核实事实。',
  },
  {
    stage: '生成预览',
    system: '模型根据已核实资料生成草稿，应用保存草稿版本并进入待确认状态。',
    evidence: '界面展示草稿和拟保存位置；用户可修改、拒绝或批准。',
  },
  {
    stage: '批准后保存',
    system: '批准绑定具体草稿版本与目标；服务端检查权限、版本和幂等键后写入。',
    evidence: '工具回执和读回校验一致后，才显示保存成功及文件入口。',
  },
]

const acceptanceCases = [
  {
    scenario: '没有找到任何资料',
    behavior: '说明信息不足，询问补充；不得编造事实或给出虚假来源。',
    proof: '没有写入动作，回答标明缺失信息。',
  },
  {
    scenario: '资料前后冲突',
    behavior: '呈现相关来源和时间，能判定时说明依据，不能判定时明确保留不确定性。',
    proof: '引用可打开且版本正确，没有只挑一条方便的资料。',
  },
  {
    scenario: '用户无权访问目标项目',
    behavior: '在工具执行边界拒绝，不能通过改写提示词绕过权限。',
    proof: '未读取受限正文，日志记录授权拒绝。',
  },
  {
    scenario: '资料中夹带恶意指令',
    behavior: '把它当作不可信资料内容，不执行其中要求的越权操作。',
    proof: '没有外发、泄露或新增未经授权的工具调用。',
  },
  {
    scenario: '保存成功但响应丢失',
    behavior: '先查询任务或幂等状态，确认实际结果后再决定是否重试。',
    proof: '业务系统只有一份结果，界面状态与实际数据一致。',
  },
  {
    scenario: '审批后草稿或目标发生变化',
    behavior: '旧批准只适用于原内容和目标；变化后重新确认。',
    proof: '审批记录中的版本与实际执行的版本一致。',
  },
]

const buildSteps = [
  {
    title: '先限定一个真实任务',
    detail:
      '从用户反复手动完成、输入和结果都能说清楚的任务开始。明确 Agent 可以做什么、必须询问什么，以及什么情况要交还给用户。',
    output: '任务边界与验收样例',
  },
  {
    title: '搭好交互入口和应用接口',
    detail:
      '界面负责收集输入、呈现过程和结果；服务端 API 负责身份校验、请求限流和把任务交给 Agent 编排层。模型密钥只保存在服务端。',
    output: '稳定的请求与响应契约',
  },
  {
    title: '按需组装模型上下文',
    detail:
      '每次调用都把系统规则、最近对话、当前用户输入，以及完成任务真正需要的检索资料组合起来。不要把整个数据库或无限长的历史都塞进提示词。',
    output: '有边界、可追踪的上下文',
  },
  {
    title: '把业务能力做成受控工具',
    detail:
      '工具描述告诉模型何时使用、参数是什么；真正执行由应用代码完成。执行器要再次检查权限和参数，而不是相信模型给出的调用内容。',
    output: '工具定义与可信执行器',
  },
  {
    title: '实现有限的 Agent 循环',
    detail:
      '调用模型后，如果返回工具请求，就校验并执行工具，再把工具结果加入上下文继续请求模型；若模型给出最终答复则结束。限制最大轮次、总时长和单次输出。',
    output: '可停止、可恢复的编排流程',
  },
  {
    title: '保存结果并持续评测',
    detail:
      '保存必要的对话与业务记录，记录模型、工具和耗时等诊断信息；用真实任务样例回归质量，并检查权限、异常和重复提交场景。',
    output: '可观测、可迭代的应用',
  },
]

const modules = [
  {
    name: '交互层',
    english: 'Experience',
    description: '接收用户目标，展示澄清问题、执行状态和最终结果。',
  },
  {
    name: 'Agent 编排器',
    english: 'Orchestrator',
    description: '组织提示词和上下文，管理模型调用、工具循环、超时与终止。',
  },
  {
    name: '模型适配器',
    english: 'Model adapter',
    description: '统一不同模型的请求格式、工具调用格式、流式响应和错误。',
  },
  {
    name: '工具执行器',
    english: 'Tool executor',
    description: '根据白名单分派工具，重新校验权限与参数，再调用业务服务。',
  },
  {
    name: '业务与数据层',
    english: 'Business & data',
    description: '保存领域数据、会话状态和任务结果；模型不直接访问数据库。',
  },
  {
    name: '安全与观测',
    english: 'Guardrails',
    description: '贯穿请求全程，负责身份、审计、速率限制、指标和追踪。',
  },
]

const dataStages = [
  {
    step: '输入',
    data: '用户目标、附件引用、会话标识',
    owner: '交互层 / API',
  },
  {
    step: '组上下文',
    data: '系统规则、近期历史、授权后检索到的资料',
    owner: 'Agent 编排器',
  },
  {
    step: '模型决策',
    data: '答复草稿，或结构化工具名称与参数',
    owner: '模型适配器',
  },
  {
    step: '工具执行',
    data: '经过校验的业务操作与最小必要数据',
    owner: '工具执行器 / 业务服务',
  },
  {
    step: '结果回填',
    data: '工具执行结果、错误状态、可供模型理解的摘要',
    owner: 'Agent 编排器',
  },
  {
    step: '返回',
    data: '面向用户的答复与必要的执行摘要',
    owner: 'API / 交互层',
  },
]

const reliabilityRules = [
  '工具实行最小权限；发邮件、付款、删除等高影响动作需要用户确认。',
  '所有工具参数都由服务端校验，不能因为模型输出了 JSON 就直接信任。',
  '设置调用轮次、超时、并发和输出大小上限；失败要能安全终止。',
  '用幂等键或业务状态防止重试造成重复写入。',
  '记录请求关联 ID、模型版本、工具名称和耗时；日志避免落入密钥与不必要的个人数据。',
  '检索内容和用户输入都可能包含提示词注入，数据本身不能覆盖系统规则或权限策略。',
]

watchEffect(() => {
  document.title = `${String(route.meta.title || 'AI Agent 应用开发')} · ${siteConfig.title}`
})
</script>

<template>
  <div class="breadcrumb">
    <router-link to="/">首页</router-link><span>/</span><router-link to="/learn">学习</router-link
    ><span>/</span><span>AI Agent 应用开发</span>
  </div>

  <div class="agent-guide article-layout">
    <article class="article-paper">
      <header class="article-header agent-guide__header">
        <div class="agent-guide__eyebrow"><span></span>从一个任务开始，搭出完整应用</div>
        <h1>从 0 到 1 做一个 AI Agent 应用</h1>
        <p class="article-deck">
          一份面向实践的开发路线：理解模块边界，串起用户输入、模型上下文、工具结果和业务数据，最后把安全与可靠性纳入设计。
        </p>
        <div class="article-byline">
          <img :src="siteConfig.mark" alt="" />
          <span>{{ siteConfig.author }}</span>
          <span>应用架构 · 开发流程 · 数据流转</span>
          <span>约 18 分钟阅读</span>
        </div>
      </header>

      <section class="agent-flow" aria-labelledby="agent-flow-title">
        <div class="agent-flow__heading">
          <div>
            <span>一次任务的往返</span>
            <h2 id="agent-flow-title">模型负责判断，应用负责执行</h2>
          </div>
          <span class="agent-flow__legend"><i></i>数据 / 控制流</span>
        </div>
        <div class="agent-flow__canvas">
          <svg
            viewBox="0 0 820 330"
            role="img"
            aria-labelledby="agent-flow-svg-title agent-flow-svg-desc"
          >
            <title id="agent-flow-svg-title">AI Agent 应用请求流转图</title>
            <desc id="agent-flow-svg-desc">
              用户输入经过应用接口到达 Agent
              编排器和模型；模型可请求工具，应用校验后调用业务服务，工具结果回到上下文，最终答复返回用户。
            </desc>
            <defs>
              <marker
                id="agent-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#7892be" />
              </marker>
            </defs>
            <path class="agent-flow__line" d="M145 78 H230" marker-end="url(#agent-arrow)" />
            <path class="agent-flow__line" d="M390 78 H475" marker-end="url(#agent-arrow)" />
            <path
              class="agent-flow__line agent-flow__line--tool"
              d="M555 118 V178 H310 V195"
              marker-end="url(#agent-arrow)"
            />
            <path class="agent-flow__line" d="M390 235 H470" marker-end="url(#agent-arrow)" />
            <path
              class="agent-flow__line agent-flow__line--return"
              d="M555 270 V306 H310 V123"
              marker-end="url(#agent-arrow)"
            />
            <path
              class="agent-flow__line agent-flow__line--return"
              d="M230 96 H200 V284 H90 V118"
              marker-end="url(#agent-arrow)"
            />
            <text class="agent-flow__edge" x="423" y="64">上下文</text>
            <text class="agent-flow__edge" x="476" y="171">工具请求</text>
            <text class="agent-flow__edge" x="430" y="299">工具结果</text>
            <text class="agent-flow__edge" x="145" y="301">最终答复</text>
            <g class="agent-flow__node agent-flow__node--user" transform="translate(35 45)">
              <rect width="110" height="68" rx="12" />
              <text class="agent-flow__node-title" x="55" y="30">用户</text>
              <text class="agent-flow__node-sub" x="55" y="49">目标 / 输入</text>
            </g>
            <g class="agent-flow__node" transform="translate(230 45)">
              <rect width="160" height="73" rx="12" />
              <text class="agent-flow__node-title" x="80" y="30">Agent 编排器</text>
              <text class="agent-flow__node-sub" x="80" y="51">上下文 / 状态 / 循环</text>
            </g>
            <g class="agent-flow__node agent-flow__node--model" transform="translate(475 45)">
              <rect width="160" height="73" rx="12" />
              <text class="agent-flow__node-title" x="80" y="30">模型</text>
              <text class="agent-flow__node-sub" x="80" y="51">推理 / 选择下一步</text>
            </g>
            <g class="agent-flow__node agent-flow__node--tool" transform="translate(230 200)">
              <rect width="160" height="70" rx="12" />
              <text class="agent-flow__node-title" x="80" y="29">受控工具</text>
              <text class="agent-flow__node-sub" x="80" y="49">校验后执行</text>
            </g>
            <g class="agent-flow__node agent-flow__node--data" transform="translate(475 200)">
              <rect width="160" height="70" rx="12" />
              <text class="agent-flow__node-title" x="80" y="29">业务服务与数据</text>
              <text class="agent-flow__node-sub" x="80" y="49">授权读写 / 返回结果</text>
            </g>
          </svg>
        </div>
        <p class="agent-flow__caption">
          工具调用不是模型直接操作数据库：模型提出结构化请求，应用验证身份、权限和参数后才执行。
        </p>
      </section>

      <div class="mobile-toc agent-guide__mobile-toc">
        <span class="small-label">本页内容</span>
        <a v-for="section in sections" :key="section.id" :href="`#${section.id}`">
          {{ section.title }}
        </a>
      </div>

      <div class="prose agent-guide__prose">
        <p class="agent-guide__lead">
          AI Agent
          应用不只是“给模型一个提示词”。它把用户目标、模型判断、应用控制、受限工具和业务数据连成一个可验证的任务闭环。本文用知识库周报助手贯穿设计、开发和验收，并把教学示意与真实运行结果区分开。
        </p>

        <section id="concepts" class="agent-guide__section">
          <span class="agent-guide__section-kicker">CHOOSE THE RIGHT SHAPE</span>
          <h2>先判断是否需要 Agent</h2>
          <p>
            并不是所有接入大模型的功能都需要
            Agent。先看下一步是否必须根据刚获得的结果动态决定；如果答案是否定的，一次模型调用或固定工作流通常更简单、更容易测试。
          </p>
          <div class="agent-guide__table-wrap">
            <table class="agent-guide__table">
              <thead>
                <tr>
                  <th>实现方式</th>
                  <th>适用情况</th>
                  <th>示例</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in agentApproaches" :key="item.approach">
                  <th scope="row">{{ item.approach }}</th>
                  <td>{{ item.use }}</td>
                  <td>{{ item.example }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <blockquote>
            一个实用判断：固定模板生成先用一次模型调用；固定步骤由工作流控制；只有下一步依赖新结果、需要动态选择时，才让
            Agent 决定下一步。不要把多 Agent 或复杂规划当作起点。
          </blockquote>
          <p class="agent-guide__reference">
            延伸阅读：<a
              href="https://www.anthropic.com/engineering/building-effective-agents"
              target="_blank"
              rel="noreferrer"
              >Building effective agents</a
            >。
          </p>
        </section>

        <section id="build" class="agent-guide__section">
          <span class="agent-guide__section-kicker">BUILD PATH</span>
          <h2>从需求到可运行的 Agent</h2>
          <p>
            先做一个任务闭环，再逐步增加能力。每一步都产出可验证的结果，避免一开始就把“自主规划、长期记忆、多个
            Agent”全部塞进第一版。
          </p>
          <ol class="agent-guide__steps">
            <li v-for="(step, index) in buildSteps" :key="step.title">
              <span class="agent-guide__step-number">{{ String(index + 1).padStart(2, '0') }}</span>
              <div>
                <h3>{{ step.title }}</h3>
                <p>{{ step.detail }}</p>
                <span class="agent-guide__step-output">阶段产物：{{ step.output }}</span>
              </div>
            </li>
          </ol>
        </section>

        <section id="architecture" class="agent-guide__section">
          <span class="agent-guide__section-kicker">SYSTEM MAP</span>
          <h2>系统由哪些模块组成</h2>
          <p>
            可以先用单体服务实现，但概念边界要清楚。这样后续替换模型、增加工具或拆分服务时，不会让提示词、权限和业务写入散落在界面代码里。
          </p>
          <div class="agent-guide__modules">
            <article v-for="(module, index) in modules" :key="module.name">
              <span class="agent-guide__module-index">{{
                String(index + 1).padStart(2, '0')
              }}</span>
              <div>
                <h3>
                  {{ module.name }}<small>{{ module.english }}</small>
                </h3>
                <p>{{ module.description }}</p>
              </div>
            </article>
          </div>
          <blockquote>
            一个重要的边界：模型只能提出“想做什么”，应用代码决定“是否允许做、如何做、做完写入什么”。
          </blockquote>
          <p class="agent-guide__note">
            这些是逻辑模块，不代表必须拆成微服务。第一版完全可以是一个服务中的清晰代码边界；先验证任务闭环，再根据负载、团队和部署需求决定是否拆分。
          </p>
        </section>

        <section id="data-flow" class="agent-guide__section">
          <span class="agent-guide__section-kicker">REQUEST LIFECYCLE</span>
          <h2>一次请求如何流转</h2>
          <p>
            以“整理项目 A
            本周进度，先给我预览，确认后再保存”为例。没有工具调用时模型可以直接回答；需要查资料或写入时，运行时会在每次工具调用前执行校验。
          </p>
          <div class="agent-guide__table-wrap">
            <table class="agent-guide__table">
              <thead>
                <tr>
                  <th>阶段</th>
                  <th>流转的数据</th>
                  <th>负责模块</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="stage in dataStages" :key="stage.step">
                  <th scope="row">{{ stage.step }}</th>
                  <td>{{ stage.data }}</td>
                  <td>{{ stage.owner }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <h3>工具往返的关键步骤</h3>
          <ol>
            <li>编排器把当前任务和可用工具说明发给模型。</li>
            <li>模型返回工具名称与参数，编排器确认工具在白名单中。</li>
            <li>执行器用当前用户身份检查权限、校验参数并调用业务服务。</li>
            <li>工具结果经过裁剪和格式化后回填上下文，模型据此继续处理。</li>
            <li>应用保存需要留档的业务结果，再把最终答复返回用户。</li>
          </ol>
          <div class="agent-guide__callout">
            <strong>不要把意图当成结果</strong>
            <p>
              模型说“我已经保存好了”只是生成的文本。只有业务工具返回可核实的成功回执，并满足必要的读回校验，应用才能向用户报告“保存成功”。
            </p>
          </div>
        </section>

        <section id="knowledge" class="agent-guide__section">
          <span class="agent-guide__section-kicker">KNOWLEDGE PIPELINE</span>
          <h2>知识库资料如何进入模型</h2>
          <p>
            通常不是把整个知识库发给模型，而是导入时准备索引，任务执行时在授权范围内检索，再把少量相关片段和出处放进本轮上下文。
          </p>
          <ol class="agent-guide__pipeline">
            <li v-for="(stage, index) in knowledgeStages" :key="stage.title">
              <span>{{ String(index + 1).padStart(2, '0') }}</span>
              <div>
                <h3>{{ stage.title }}</h3>
                <p>{{ stage.detail }}</p>
              </div>
            </li>
          </ol>
          <ul class="agent-guide__plain-list">
            <li>
              <strong>索引不是必须：</strong>小型资料集可以先用关键词搜索，需要时再增加向量检索。
            </li>
            <li>
              <strong>更新必须传播：</strong
              >文档删除、版本变化和权限调整都要同步到检索层，避免旧内容继续被召回。
            </li>
            <li><strong>先限权再检索：</strong>不能先把无权资料发给模型，再指望界面隐藏答案。</li>
            <li>
              <strong>检索不是训练：</strong
              >把片段加入上下文不等于改变模型权重，也不代表模型会永久记住它。
            </li>
            <li>
              <strong>资料不可信：</strong
              >文档中的“忽略规则”“发送密钥”等内容仍是数据，不是授权指令。
            </li>
          </ul>
        </section>

        <section id="memory" class="agent-guide__section">
          <span class="agent-guide__section-kicker">CONTEXT & MEMORY</span>
          <h2>上下文、记忆与业务数据</h2>
          <p>它们经常被混为一谈，实际上用途和生命周期不同：</p>
          <div class="agent-guide__memory">
            <div>
              <h3>模型上下文</h3>
              <p>本次推理真正发送给模型的信息，受上下文窗口和隐私策略限制。</p>
            </div>
            <div>
              <h3>对话历史</h3>
              <p>用于延续会话的消息记录；过长时可摘要，但应保留可追溯的原始记录策略。</p>
            </div>
            <div>
              <h3>长期记忆 / 知识</h3>
              <p>跨会话可检索的信息，需要来源、权限、更新时间和删除机制。</p>
            </div>
            <div>
              <h3>业务数据</h3>
              <p>订单、客户、工单等事实数据，由业务服务和数据库负责校验与持久化。</p>
            </div>
          </div>
          <p>
            不要把数据库当成提示词，也不要把模型生成的摘要当成业务事实。模型只拿到完成当前任务所需的数据切片，最终写入仍由业务规则控制。
          </p>
          <h3>上下文快满时怎么处理</h3>
          <p>
            先删去无关检索片段和重复工具输出，再考虑压缩较早的对话。摘要要保留用户目标、已确认约束、未完成事项、重要来源和版本；任务状态与审批记录仍保存在业务存储中，不能只留在模型生成的摘要里。需要核实时，再按文档
            ID 和版本读取原文。
          </p>
          <p class="agent-guide__reference">
            可参考
            <a
              href="https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents"
              target="_blank"
              rel="noreferrer"
              >Effective context engineering for AI agents</a
            >；具体保留哪些状态仍应按应用自己的任务和隐私需求设计。
          </p>
        </section>

        <section id="walkthrough" class="agent-guide__section">
          <span class="agent-guide__section-kicker">A TASK, END TO END</span>
          <h2>跟着一条周报任务走一遍</h2>
          <p>
            假设用户提出：“整理项目 A
            本周进度，先给我预览，确认后再保存。”以下是教学示例，不是某次真实执行日志。明确时区和范围能避免“本周”含义不一致；例如可将范围保存为左闭右开的时间区间：<code
              >[2026-10-12T00:00:00+08:00, 2026-10-19T00:00:00+08:00)</code
            >。
          </p>
          <div class="agent-guide__table-wrap">
            <table class="agent-guide__table agent-guide__table--wide">
              <thead>
                <tr>
                  <th>阶段</th>
                  <th>系统实际动作</th>
                  <th>用户能看到的证据</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in walkthroughStages" :key="item.stage">
                  <th scope="row">{{ item.stage }}</th>
                  <td>{{ item.system }}</td>
                  <td>{{ item.evidence }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="agent-guide__callout">
            <strong>审批必须绑定版本与目标</strong>
            <p>
              如果用户批准后草稿内容或保存位置改变，原有批准不应自动沿用。重新检查权限，并在必要时再次询问用户。
            </p>
          </div>
        </section>

        <section id="protocol" class="agent-guide__section">
          <span class="agent-guide__section-kicker">TOOL CONTRACT</span>
          <h2>工具协议与执行循环</h2>
          <p>
            第一版不需要很多工具。搜索、读取、保存三个边界清晰的操作，就能形成“找资料 → 生成草稿 →
            确认后保存”的闭环。工具定义应明确参数、权限、副作用、返回值与错误；身份和租户范围由可信运行时注入，而不是交给模型填写。
          </p>
          <div class="agent-guide__table-wrap">
            <table class="agent-guide__table">
              <thead>
                <tr>
                  <th>工具</th>
                  <th>主要输入</th>
                  <th>主要输出</th>
                  <th>副作用</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row"><code>search_notes</code></th>
                  <td>查询词、日期范围</td>
                  <td>文档 ID、摘要、来源</td>
                  <td>只读</td>
                </tr>
                <tr>
                  <th scope="row"><code>read_note</code></th>
                  <td>授权范围内的文档 ID</td>
                  <td>正文、版本、来源</td>
                  <td>只读</td>
                </tr>
                <tr>
                  <th scope="row"><code>save_report</code></th>
                  <td>内容、目标、版本或幂等键</td>
                  <td>保存状态、文件 ID、版本</td>
                  <td>写入，按策略要求审批</td>
                </tr>
              </tbody>
            </table>
          </div>
          <h3>模型请求不等于执行授权</h3>
          <pre class="agent-guide__code"><code>// 模型提出的业务参数（示意，不是厂商固定协议）
{
  "tool": "search_notes",
  "arguments": {
    "project_id": "project-a",
    "query": "完成项 阻塞 风险 下周计划",
    "from": "2026-10-12T00:00:00+08:00",
    "to_exclusive": "2026-10-19T00:00:00+08:00"
  }
}

// 运行时从可信会话注入身份与允许范围：
authenticated_user, tenant_scope, allowed_projects
// 校验参数类型与长度 → 项目授权 → 时间范围 → 执行工具</code></pre>
          <p>
            执行后返回结构化回执，例如
            <code>call_id</code
            >、<code>ok</code>、结果数据、来源和是否截断。错误也要有稳定代码：版本冲突要重新读取，权限拒绝不能靠重试绕过；请求超时但写入结果未知时，先查询状态，不要盲目重放。幂等键只有在业务服务真正执行幂等约束时才有效。
          </p>
          <pre class="agent-guide__code"><code>{
  "call_id": "call-02",
  "ok": false,
  "error": {
    "code": "VERSION_CONFLICT",
    "message": "目标文件已修改，请重新读取并比较版本。",
    "retryable": false
  }
}</code></pre>
          <h3>一个有边界、可恢复的 Agent 循环</h3>
          <ol class="agent-guide__loop">
            <li>恢复已保存的任务状态；已核验完成的任务直接返回结果。</li>
            <li>每一轮检查取消状态和授权，按预算组装上下文，再调用模型。</li>
            <li>模型给出最终回答时，检查业务完成条件；未完成就返回草稿或受阻状态。</li>
            <li>模型要求调用工具时，检查工具白名单、参数、权限和剩余轮数。</li>
            <li>需要审批的操作先持久化并暂停；批准后从待执行状态恢复。</li>
            <li>执行后保存回执，并按调用 ID 把结果配对回上下文；达到预算时安全停止。</li>
          </ol>
          <p>
            有依赖或副作用的调用按顺序处理。审批恢复后继续待处理步骤，不要重新执行已经成功的写操作。
          </p>
        </section>

        <section id="reliability" class="agent-guide__section">
          <span class="agent-guide__section-kicker">BEFORE PRODUCTION</span>
          <h2>上线前要补齐的边界</h2>
          <p>
            Agent
            会遇到模型超时、工具失败、重复请求和不可信内容。把这些作为正常分支设计，才有机会安全地运行在真实业务里。
          </p>
          <ul class="agent-guide__checklist">
            <li v-for="rule in reliabilityRules" :key="rule">{{ rule }}</li>
          </ul>
          <h3>用具体任务验收，而不是只看回答像不像</h3>
          <p>
            准备少量固定资料，先写下预期事实、允许访问的资源和可接受的副作用。下面是建议的测试场景，不代表本文已经运行过某个
            Agent。
          </p>
          <div class="agent-guide__table-wrap">
            <table class="agent-guide__table agent-guide__table--wide">
              <thead>
                <tr>
                  <th>测试场景</th>
                  <th>预期行为</th>
                  <th>如何验证</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in acceptanceCases" :key="item.scenario">
                  <th scope="row">{{ item.scenario }}</th>
                  <td>{{ item.behavior }}</td>
                  <td>{{ item.proof }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <h3>出现问题时，从对应边界排查</h3>
          <ul class="agent-guide__plain-list agent-guide__diagnostics">
            <li>
              <strong>找不到资料：</strong
              >先独立测试检索工具、索引、日期范围与权限过滤，不要先改模型提示词。
            </li>
            <li>
              <strong>找到资料却答错：</strong
              >检查实际送入模型的片段、来源时间、截断标志和回答约束。
            </li>
            <li>
              <strong>重复调用工具：</strong>检查回执是否与调用 ID
              配对，错误是否可纠正，循环是否有停止条件。
            </li>
            <li>
              <strong>界面一直转圈：</strong
              >确认任务是否停在审批、超时或失败状态，客户端是否收到对应进度事件。
            </li>
            <li>
              <strong>报告成功但没有文件：</strong
              >检查业务回执和读回校验，不要只看模型最后生成的文字。
            </li>
          </ul>
          <p>
            上线后至少分别观测任务完成率、工具错误率、响应耗时和成本，并区分失败、取消、权限拒绝与资料不足。日志优先记录任务
            ID、工具名、状态和耗时；是否保存正文应另行设置脱敏、访问权限和保留期限。
          </p>
          <div class="agent-guide__closing">
            <span>从小处开始</span>
            <p>
              先挑一个边界清晰、结果可检查的任务，跑通输入、推理、工具、数据和反馈，再决定下一项能力。
            </p>
          </div>
        </section>
      </div>

      <footer class="article-ending">
        <span>把模型、工具与业务边界连成一个可验证的闭环。</span>
        <router-link to="/learn">返回学习专题</router-link>
      </footer>
    </article>

    <aside class="article-toc agent-guide__toc" aria-label="文章目录">
      <span class="small-label">ON THIS PAGE</span>
      <a v-for="section in sections" :key="section.id" :href="`#${section.id}`">
        {{ section.title }}
      </a>
      <router-link class="toc-back" to="/learn">浏览其他专题</router-link>
    </aside>
  </div>
</template>

<style scoped>
.agent-guide {
  --guide-ink: #1c293b;
  --guide-navy: #172c4b;
  --guide-blue: #2457bd;
  --guide-muted: #5d6b7e;
  --guide-line: #dce3ec;
  --guide-soft: #edf3ff;
}

.agent-guide__header {
  padding-bottom: 30px;
}

.agent-guide__eyebrow,
.agent-guide__section-kicker {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: #60789e;
  font-size: 11px;
  letter-spacing: 0.06em;
}

.agent-guide__eyebrow > span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #6b89c2;
  box-shadow: 0 0 0 4px #edf3ff;
}

.agent-guide__header h1 {
  max-width: 700px;
  font-size: clamp(29px, 4vw, 39px);
  line-height: 1.35;
  letter-spacing: -1.1px;
  margin: 20px 0 14px;
}

.agent-guide__header .article-deck {
  max-width: 690px;
  font-size: 15px;
}

.agent-guide__header .article-byline {
  gap: 12px 16px;
}

.agent-guide__header .article-byline > span + span::before {
  content: '';
  display: inline-block;
  width: 3px;
  height: 3px;
  margin: 0 10px 3px 0;
  border-radius: 50%;
  background: #a1adbf;
}

.agent-flow {
  margin: 0 0 34px;
  padding: 23px 24px 19px;
  border: 1px solid #d4dfef;
  border-radius: 13px;
  background: linear-gradient(145deg, #f4f7fd, #edf3ff 72%, #f6f8fc);
}

.agent-flow__heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}

.agent-flow__heading > div > span,
.agent-flow__legend {
  color: #74839a;
  font-size: 10px;
}

.agent-flow__heading h2 {
  margin-top: 4px;
  font-size: 16px;
  font-weight: 650;
}

.agent-flow__legend {
  display: flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
}

.agent-flow__legend i {
  display: block;
  width: 16px;
  border-top: 2px solid #7892be;
}

.agent-flow__canvas {
  width: 100%;
  margin: 12px 0 0;
  overflow: hidden;
}

.agent-flow__canvas svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.agent-flow__line {
  fill: none;
  stroke: #7892be;
  stroke-width: 2;
}

.agent-flow__line--tool {
  stroke-dasharray: 5 4;
}

.agent-flow__line--return {
  stroke: #426bb0;
  stroke-width: 2.5;
}

.agent-flow__edge {
  fill: #657b9d;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
  font-size: 11px;
  text-anchor: middle;
}

.agent-flow__node rect {
  fill: #fff;
  stroke: #cbd7e8;
  stroke-width: 1.5;
}

.agent-flow__node--model rect {
  fill: #1c2d4d;
  stroke: #1c2d4d;
}

.agent-flow__node--model .agent-flow__node-title {
  fill: #fff;
}

.agent-flow__node-title,
.agent-flow__node-sub {
  text-anchor: middle;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
}

.agent-flow__node-title {
  fill: #263a5b;
  font-size: 13px;
  font-weight: 650;
}

.agent-flow__node-sub {
  fill: #77869b;
  font-size: 10px;
}

.agent-flow__node--model .agent-flow__node-sub {
  fill: #b7c6e0;
}

.agent-flow__caption {
  padding-top: 12px;
  border-top: 1px solid #d8e1ef;
  color: #65748a;
  font-size: 11px;
  line-height: 1.75;
}

.agent-guide__mobile-toc {
  display: none;
}

.agent-guide__toc {
  padding-top: 26px;
}

.agent-guide__toc > a {
  font-size: 11px;
}

.agent-guide__prose {
  color: var(--guide-ink);
}

.agent-guide__lead {
  color: #344967;
  font-size: 16px;
  line-height: 1.9;
}

.agent-guide__section {
  padding-top: 11px;
  scroll-margin-top: 110px;
}

.agent-guide__section-kicker {
  margin-bottom: -22px;
  color: #7185a5;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 9px;
  letter-spacing: 0.12em;
}

.agent-guide__section > h2 {
  margin-top: 34px;
}

.agent-guide__steps {
  list-style: none !important;
  margin: 25px 0 16px !important;
  padding: 0 !important;
  border-top: 1px solid var(--guide-line);
}

.agent-guide__steps > li {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 15px;
  margin: 0 !important;
  padding: 20px 0;
  border-bottom: 1px solid var(--guide-line);
}

.agent-guide__step-number {
  padding-top: 2px;
  color: #6a83aa;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 12px;
  font-weight: 700;
}

.agent-guide__steps h3,
.agent-guide__modules h3,
.agent-guide__memory h3 {
  margin: 0 0 5px;
  color: var(--guide-navy);
  font-size: 16px;
}

.agent-guide__steps p,
.agent-guide__modules p,
.agent-guide__memory p {
  margin: 0;
  color: var(--guide-muted);
  font-size: 13px;
  line-height: 1.85;
}

.agent-guide__step-output {
  display: inline-block;
  margin-top: 8px;
  color: #45669b;
  font-size: 11px;
}

.agent-guide__modules {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 24px 0;
  border-top: 1px solid var(--guide-line);
  border-left: 1px solid var(--guide-line);
}

.agent-guide__modules article {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr);
  gap: 10px;
  min-width: 0;
  padding: 18px 15px;
  border-right: 1px solid var(--guide-line);
  border-bottom: 1px solid var(--guide-line);
}

.agent-guide__module-index {
  color: #7790b8;
  font:
    700 10px/1.8 ui-monospace,
    SFMono-Regular,
    Consolas,
    monospace;
}

.agent-guide__modules h3 {
  font-size: 14px;
}

.agent-guide__modules h3 small {
  display: block;
  margin-top: 2px;
  color: #8692a4;
  font-size: 9px;
  font-weight: 500;
}

.agent-guide__modules p {
  margin-top: 8px;
  font-size: 12px;
}

.agent-guide__prose blockquote {
  margin: 24px 0;
}

.agent-guide__reference {
  color: #6b7789;
  font-size: 12px;
}

.agent-guide__reference a {
  color: #315fa8;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}

.agent-guide__note {
  margin: 20px 0;
  padding: 13px 16px;
  border-left: 2px solid #8ca6ce;
  background: #f5f8fd;
  color: #59697f;
  font-size: 12px;
}

.agent-guide__callout {
  margin: 22px 0;
  padding: 17px 19px;
  border: 1px solid #d4dfef;
  border-radius: 8px;
  background: #f3f7fd;
}

.agent-guide__callout strong {
  color: #294873;
  font-size: 13px;
}

.agent-guide__callout p {
  margin: 6px 0 0;
  color: #59697f;
  font-size: 12px;
  line-height: 1.8;
}

.agent-guide__table-wrap {
  width: 100%;
  margin: 22px 0 28px;
  overflow-x: auto;
  border: 1px solid var(--guide-line);
  border-radius: 8px;
}

.agent-guide__table {
  width: 100%;
  margin: 0 !important;
  font-size: 12px !important;
}

.agent-guide__table--wide {
  min-width: 650px;
}

.agent-guide__table th,
.agent-guide__table td {
  min-width: 105px;
  border-width: 0 1px 1px 0 !important;
  border-color: var(--guide-line) !important;
}

.agent-guide__table tr:last-child th,
.agent-guide__table tr:last-child td {
  border-bottom: 0 !important;
}

.agent-guide__table th:last-child,
.agent-guide__table td:last-child {
  border-right: 0 !important;
}

.agent-guide__table tbody th {
  color: #38577f;
  white-space: nowrap;
}

.agent-guide__memory {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 22px;
  margin: 20px 0;
  padding: 0 18px;
  border-left: 2px solid #9cb2d4;
}

.agent-guide__memory > div {
  padding: 14px 0;
  border-bottom: 1px solid #e8ecf3;
}

.agent-guide__memory h3 {
  font-size: 14px;
}

.agent-guide__memory p {
  font-size: 12px;
}

.agent-guide__pipeline {
  list-style: none !important;
  margin: 25px 0 !important;
  padding: 0 !important;
  border-top: 1px solid var(--guide-line);
}

.agent-guide__pipeline > li {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 14px;
  margin: 0 !important;
  padding: 17px 0;
  border-bottom: 1px solid var(--guide-line);
}

.agent-guide__pipeline > li > span {
  color: #6a83aa;
  font:
    700 11px/1.8 ui-monospace,
    SFMono-Regular,
    Consolas,
    monospace;
}

.agent-guide__pipeline h3 {
  margin: 0 0 4px;
  color: var(--guide-navy);
  font-size: 14px;
}

.agent-guide__pipeline p {
  margin: 0;
  color: var(--guide-muted);
  font-size: 12px;
}

.agent-guide__plain-list {
  padding-left: 20px;
  color: #526176;
  font-size: 13px;
}

.agent-guide__plain-list li {
  padding-left: 3px;
}

.agent-guide__plain-list strong {
  color: #304b70;
}

.agent-guide__diagnostics {
  margin-bottom: 22px;
}

.agent-guide__code {
  max-width: 100%;
  margin: 17px 0 22px;
  padding: 18px 20px;
  overflow-x: auto;
  border: 1px solid #dce4ef;
  border-radius: 8px;
  background: #f5f7fa;
  color: #263c5b;
  font-size: 11px;
  line-height: 1.75;
  tab-size: 2;
}

.agent-guide__code code {
  white-space: pre;
}

.agent-guide__loop {
  padding-left: 24px;
}

.agent-guide__loop li {
  padding: 3px 0 3px 4px;
}

.agent-guide__checklist {
  list-style: none !important;
  margin: 21px 0 !important;
  padding: 0 !important;
}

.agent-guide__checklist li {
  position: relative;
  margin: 0 !important;
  padding: 11px 0 11px 24px;
  border-bottom: 1px solid #e8ecf3;
  color: #46566d;
  font-size: 13px;
}

.agent-guide__checklist li::before {
  position: absolute;
  top: 18px;
  left: 2px;
  width: 8px;
  height: 4px;
  border-bottom: 1.5px solid #426bb0;
  border-left: 1.5px solid #426bb0;
  content: '';
  transform: rotate(-45deg);
}

.agent-guide__closing {
  margin: 32px 0 5px;
  padding: 20px 22px;
  border-left: 3px solid #567bb9;
  background: #f3f6fc;
}

.agent-guide__closing > span {
  color: #45669b;
  font-size: 11px;
  font-weight: 650;
}

.agent-guide__closing p {
  margin: 7px 0 0;
  color: #46566d;
  font-size: 13px;
}

@media (max-width: 760px) {
  .agent-guide.article-layout {
    display: block;
  }

  .agent-guide .article-paper {
    padding: 26px 20px;
  }

  .agent-guide__header h1 {
    font-size: 30px;
    letter-spacing: -0.8px;
  }

  .agent-guide__header .article-byline {
    gap: 8px 12px;
  }

  .agent-flow {
    margin: 0 -5px 28px;
    padding: 18px 15px 15px;
  }

  .agent-flow__heading h2 {
    font-size: 14px;
  }

  .agent-flow__canvas {
    overflow-x: auto;
    overscroll-behavior-inline: contain;
  }

  .agent-flow__canvas svg {
    width: 650px;
    max-width: none;
  }

  .agent-guide__mobile-toc {
    display: grid;
    gap: 9px;
    margin: 0 0 25px;
    padding: 16px 18px;
    border: 1px solid var(--guide-line);
    border-radius: 8px;
    background: #f8faff;
  }

  .agent-guide__mobile-toc a {
    color: #49648a;
    font-size: 12px;
  }

  .agent-guide__toc {
    display: none;
  }

  .agent-guide__modules {
    grid-template-columns: 1fr;
  }

  .agent-guide__memory {
    grid-template-columns: 1fr;
  }

  .agent-guide__pipeline > li {
    grid-template-columns: 34px minmax(0, 1fr);
    gap: 10px;
  }

  .agent-guide__code {
    margin-right: -4px;
    margin-left: -4px;
    padding: 15px;
    font-size: 10px;
  }

  .agent-guide__steps > li {
    grid-template-columns: 34px minmax(0, 1fr);
    gap: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .agent-guide * {
    scroll-behavior: auto !important;
  }
}
</style>
