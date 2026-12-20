// Regenerate derived teaching artifacts; never package runtime data or credentials.
import {
  copyFileSync,
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const blog = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const content = join(blog, 'src/content/agent-engineering')
const publicRoot = join(blog, 'public/learning/agent-engineering')
const chapters = readdirSync(content)
  .filter((name) => /^\d{2}-.+\.md$/.test(name))
  .sort()
if (chapters.length !== 12)
  throw new Error('Expected twelve authored lesson files before packaging')
let questions = []
const sections = chapters.map((name) => {
  const body = readFileSync(join(content, name), 'utf8')
  const section = body.split(/\r?\n## /).find((part) => /^(深入面试|面试与追问)\r?\n/.test(part))
  if (!section) throw new Error(`Interview section missing: ${name}`)
  const text = section.slice(section.indexOf('\n') + 1).trim()
  const ids = [...text.matchAll(/^### (\d{3})\./gm)].map((match) => Number(match[1]))
  if (ids.length !== 5) throw new Error(`Expected five questions: ${name}`)
  questions = questions.concat(ids)
  const title = body.match(/^# (.+)$/m)?.[1] || name.slice(0, -3)
  return `## ${title}\n\n[回到本章实验](/learn/engineering/${name.slice(0, -3)})\n\n${text}`
})
if (questions.some((id, index) => id !== index + 1))
  throw new Error('Question IDs must be 001 through 060')
const introduction = `这里汇总 12 个实验的 60 道深入问答。每题都有问题背景、成因或考察点、参考答案、取舍与递进追问，并附实际意思、具体例子、追问参考答案、追问拆解与适用边界。先运行对应实验、记录一次失败，再尝试不看答案解释；不要背诵答案后声称完成过真实生产项目。\n\n这些参考答案针对教学实现及其边界，不保证覆盖某家公司全部面试要求。固定夹具、真实协议和真实模型验证需要分别说明。新增例子用于解释工程原则，属于假设场景，不代表本章实验已实现或已验证对应业务；示意数字不是实测指标。问题以各章为唯一维护源，本页由 \`pnpm prepare:engineering\` 汇总生成。\n\n`
writeFileSync(join(content, 'interviews.md'), introduction + sections.join('\n\n') + '\n')

const files = []
const allowed = /\.(?:py|md|txt|json|html|csv)$/
function visit(relative) {
  for (const name of readdirSync(join(publicRoot, relative)).sort()) {
    if (name.startsWith('.') || name === '__pycache__' || name === 'node_modules') continue
    const next = `${relative}/${name}`
    const stat = lstatSync(join(publicRoot, next))
    if (stat.isSymbolicLink()) throw new Error(`Refusing symlink in public lab: ${next}`)
    if (stat.isDirectory()) visit(next)
    else if (allowed.test(name)) files.push(next)
  }
}
visit('labs')
if (!files.includes('labs/README.md') || !files.includes('labs/step12.py'))
  throw new Error('Incomplete source bundle')
const temporary = mkdtempSync(join(tmpdir(), 'agent-engineering-package-'))
try {
  const archive = join(temporary, 'agent-engineering-labs.zip')
  execFileSync('zip', ['-q', '-X', archive, ...files], { cwd: publicRoot })
  copyFileSync(archive, join(publicRoot, 'agent-engineering-labs.zip'))
} finally {
  rmSync(temporary, { recursive: true })
}
console.log(
  JSON.stringify({
    lessons: chapters.length,
    questions: questions.length,
    packagedFiles: files.length,
  }),
)
