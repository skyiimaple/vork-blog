export interface WorkLink {
  label: string
  to?: string
  href?: string
}

export interface EngineeringWork {
  id: string
  category: string
  badge: string
  title: string
  summary: string
  metrics: string[]
  bullets: string[]
  proof: string
  stack: string[]
  links: WorkLink[]
}

export const works: EngineeringWork[] = [
  {
    id: 'vork-ui',
    category: '组件库',
    badge: 'npm · 零第三方 UI 依赖',
    title: 'vork-ui 零依赖组件与动效图标库',
    summary:
      '仓库内唯一面向 npm.js 公开发布的 Vue 3 组件与 SVG 图标体系（仅声明 vue >= 3.5.0 peerDependency），覆盖 Warm Studio × Obsidian 双主题与全平台十字折叠布局。',
    metrics: ['30+ 业务/基础组件', '139+ 静态 SVG', '8 个内置动效 SVG'],
    bullets: [
      '实现 VAppShell（⌘B 十字交点可隐藏侧栏）、VCommandPalette、VDataTable、VToastHost 等完整组件',
      '设计 <VMotionSvg> 资产消毒管道：服务端与前端双层白名单过滤 + DOM ID / keyframes 作用域隔离',
      '完善 Vitest 组件单测、导出契约校验与 pack --dry-run 发布流水线',
    ],
    proof: 'Zero external UI/icon runtime dependencies · Warm Studio Light × Obsidian Dark',
    stack: ['Vue 3.5', 'Design Tokens', 'SVG Sanitizer', 'Vitest'],
    links: [{ label: 'vork-ui ↗', href: 'https://github.com/skyiimaple/vork-ui' }],
  },
  {
    id: 'agent-12-steps',
    category: 'AI Agent',
    badge: 'Engineering Labs · 12 步实战',
    title: 'Agent 工程师 · 12 步实战体系',
    summary:
      '一套从零搭建「可恢复、可约束、可评测」Agent 系统的工程实验室：覆盖显式状态机、只读数据库 MCP、浏览器界面采集、Docker 沙箱与执行轨迹回归评测。',
    metrics: ['12 个可运行实验', 'Docker 强制沙箱', '轨迹回归 Eval'],
    bullets: [
      '实现检查点持久化与人工审批挂起恢复（01 状态机 + 08 审批流），拒绝黑盒死循环',
      '基于 MCP 协议构建只读数据库工具与参数/权限校验中间件（02 MCP + 07 安全）',
      '为工具调用链建立 Trace 回放数据集与退化回归评测（10 评测 + 11 回退兜底）',
    ],
    proof: '01 State Machine → 02 MCP → 04 Memory → 06 Docker Sandbox → 08 Approval → 10 Eval',
    stack: ['Python', 'MCP', 'Docker', 'Playwright', 'Eval Trace'],
    links: [
      { label: '阅读路线解读 →', to: '/posts/agent-engineering-12-steps' },
      { label: '进入 12 步专题 →', to: '/learn/agent-engineering' },
    ],
  },
  {
    id: 'toolbox-pickone',
    category: '效率与跨端',
    badge: '92 Tools · Taro 小程序',
    title: 'Vork Toolbox & PickOne 跨端应用',
    summary:
      '本地优先开发者工具站（集成 92 个高频工具路由、Jev 调用试炼场与 Agent 对话）以及 Taro + Vue 3 决策小程序 PickOne，共用底层推荐与算法包。',
    metrics: ['92 个工具路由', 'Local-First 优先', 'Web × 小程序共享核心'],
    bullets: [
      'JSON / 编码 / 加密 / 正则等本地纯前端秒开执行，网络与 AI 工具平滑对接后台网关',
      '落地 Jev（Noul / Choice / Score）在线调试试炼场，支持可视化编辑与请求预览',
      '小程序与 Web 共用同一套推荐逻辑，避免两套实现',
    ],
    proof:
      'https://tools.vorkweb.cn/ · 92 client-first tools + Jev playground + PickOne mini-program',
    stack: ['Vue 3', 'Taro', 'Jev'],
    links: [{ label: '体验在线工具箱 ↗', href: 'https://tools.vorkweb.cn/' }],
  },
]

export const workCategories = ['全部', ...new Set(works.map((w) => w.category))]

export const engineerMetrics = [
  { value: '139+', label: 'vork-ui SVG' },
  { value: '12 步', label: 'Agent 实验' },
]

export const techStackGroups = [
  {
    label: 'Frontend',
    items: ['Vue 3', 'TypeScript', 'Vite', 'CSS Tokens'],
  },
  {
    label: 'Backend & Infra',
    items: ['NestJS', 'Fastify', 'PostgreSQL', 'pnpm'],
  },
  {
    label: 'AI Engineering',
    items: ['Agent Harness', 'MCP', 'Eval Trace'],
  },
]

export const capabilityMatrix = [
  {
    title: '前端工程与组件架构',
    items: [
      'Vue 3 / TypeScript 深度实践，独立设计并维护零依赖组件库 vork-ui',
      'Design Tokens 双主题系统、可折叠工作台壳层（VAppShell）与无障碍规范',
      'Vite 构建优化、Vitest 组件测试与 Playwright 端到端回归',
    ],
  },
  {
    title: 'AI Agent 工程落地',
    items: [
      'Agent 显式状态机、MCP 只读工具、Docker 沙箱与人工审批恢复',
      '执行轨迹数据集（Trace Eval）与可回归评测',
    ],
  },
]

export const engineeringTimeline = [
  {
    period: '2026 — 至今',
    title: 'vork-ui 与公开站点',
    description: '发布零依赖组件库 vork-ui，并维护本博客与在线工具站。',
  },
  {
    period: '2026.10',
    title: 'Agent 工程师 12 步实战体系',
    description: '沉淀 12 个从状态机到沙箱评测的端到端实验。',
  },
  {
    period: '过往工作经历',
    title: '[可补充过往公司 / 职位 / 核心业务成果]',
    description:
      '可在后续补充工作年限、所在城市、团队角色与量化业务成果（如性能提升、中后台架构升级或主导项目）。',
  },
]
