export const homeSections = [
  {
    title: '面试与学习',
    description: '梳理知识脉络，把经验变成说得清的理解。',
    path: '/learn',
    icon: 'book-open',
    tags: ['面试题库', '项目复盘'],
    tone: 'blue',
  },
  {
    title: '开源发现',
    description: '整理值得研究的项目，让每次发现都有迹可循。',
    path: '/collection',
    icon: 'code-xml',
    tags: ['分类探索', '项目收藏'],
    tone: 'sage',
  },
  {
    title: '文章与随记',
    description: '关于工具、技术与实践，留下一些自己的思考。',
    path: '/posts',
    icon: 'pen-line',
    tags: ['AI 工具', '开发记录'],
    tone: 'sand',
  },
  {
    title: '阅读与归档',
    description: '把读过的好文章和写下的记录，慢慢整理好。',
    path: '/archives',
    icon: 'bookmark',
    tags: ['时间归档', '反复回看'],
    tone: 'lilac',
  },
] as const
