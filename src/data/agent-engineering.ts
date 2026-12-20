export const engineeringChapters = [
  {
    slug: 'interpretation',
    icon: 'newspaper',
    title: '读懂 Agent 工程师 12 步学习路线',
    description: '从会调用模型，到能恢复、能约束、能评测的系统。',
    kind: '文章',
  },
  {
    slug: 'getting-started',
    icon: 'rocket',
    title: '开始之前 · 环境与实验约定',
    description: '安装 Python、下载完整练习工程，区分本地实验和真实接入。',
    kind: '学习资料',
  },
  {
    slug: '01-state-machine',
    icon: 'workflow',
    title: '01 · 架构和状态机',
    description: '把任务拆成状态，保存检查点，暂停后继续完成。',
    kind: '学习资料',
  },
  {
    slug: '02-mcp',
    icon: 'plug',
    title: '02 · 工具调用和 MCP',
    description: '实现只读数据库 MCP 服务，校验参数与权限。',
    kind: '学习资料',
  },
  {
    slug: '03-browser',
    icon: 'monitor',
    title: '03 · 操作电脑界面',
    description: '在本地演示后台采集商品，导出可核对的 CSV。',
    kind: '学习资料',
  },
  {
    slug: '04-memory',
    icon: 'brain',
    title: '04 · 记忆和上下文',
    description: '保留近期消息、提取摘要与检索，并约束上下文预算。',
    kind: '学习资料',
  },
  {
    slug: '05-multi-agent',
    icon: 'network',
    title: '05 · 多 Agent 协作',
    description: '用结构化协议组织调研、编写与审查的交接。',
    kind: '学习资料',
  },
  {
    slug: '06-sandbox',
    icon: 'container',
    title: '06 · 沙箱执行',
    description: '在受限 Docker 容器中运行 Python，不回退到宿主执行。',
    kind: '学习资料',
  },
  {
    slug: '07-security',
    icon: 'shield',
    title: '07 · Agent 安全防护',
    description: '把邮件当数据，阻断提示注入引导的越权工具调用。',
    kind: '学习资料',
  },
  {
    slug: '08-approval',
    icon: 'approval',
    title: '08 · 人工审批',
    description: '持久化模拟发票审批，处理过期、重复与进程重启。',
    kind: '学习资料',
  },
  {
    slug: '09-repair',
    icon: 'wrench',
    title: '09 · 自我纠错',
    description: '依据可复现的错误反馈修复，限制尝试与执行权限。',
    kind: '学习资料',
  },
  {
    slug: '10-evaluation',
    icon: 'checklist',
    title: '10 · 执行轨迹评测',
    description: '评测 100 条带故障夹具，检查顺序、参数和权限证据。',
    kind: '学习资料',
  },
  {
    slug: '11-fallback',
    icon: 'lifebuoy',
    title: '11 · 降级兜底',
    description: '只读 API 故障时有限降级，不让一处故障拖垮全链路。',
    kind: '学习资料',
  },
  {
    slug: '12-retrospective',
    icon: 'notebook',
    title: '12 · 公开复盘',
    description: '用真实实验记录写成本、失败率、边界和改进。',
    kind: '学习资料',
  },
  {
    slug: 'design',
    icon: 'compass',
    title: '项目流程设计文档',
    description: '架构、数据流、状态机、时序、审批与评测设计。',
    kind: '学习资料',
  },
  {
    slug: 'interviews',
    icon: 'messages',
    title: '工程面试 · 60 道深入问答',
    description: '围绕 12 个实验，解释问题成因、方案取舍和验证证据。',
    kind: '学习资料',
  },
] as const

const sources = import.meta.glob(
  ['../content/agent-engineering/*.md', '!../content/agent-engineering/README.md'],
  { query: '?raw', import: 'default' },
) as Record<string, () => Promise<string>>

export function engineeringHref(slug: string) {
  return slug === 'interpretation'
    ? '/posts/agent-engineering-12-steps'
    : `/learn/engineering/${slug}`
}

export async function getEngineeringChapter(slug: string) {
  const chapter = engineeringChapters.find((item) => item.slug === slug)
  if (!chapter) return undefined
  const body = await sources[`../content/agent-engineering/${slug}.md`]?.()
  return body ? { ...chapter, body } : undefined
}
