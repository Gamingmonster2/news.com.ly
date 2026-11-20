import type { Video } from './types'

export interface Cluster {
  id: string
  title: string
  videos: Video[]
  channels: string[]
  score: number
  common: string[]
  unique: string[]
  latest: string
}

const STOP = new Set(
  `في من على عن إلى مع هذا هذه ذلك التي الذي الذين كان كانت قد بعد قبل بين كل بعض هناك هنا كما لكن أو ما لا لم لن أن هو هي هم هن ثم أيضا فقط منذ حتى عند لدى داخل خارج ضد نحو حول عبر خلال نفسه نفسها جميع كلها أخرى آخر قال قالت قالوا يقول تقول أكد أكدت أوضح أشار وفقا بحسب حسب تقرير اخبار خبر فيديو مباشر بث قناة لان لذلك الان بينما اول اخرين جديد جديده كبيره صغيره special report breaking news the and for with from this that are was were has have its into their they them our your his her not but what why how who which when where will could would should just now buy wait live future first last year years day days week month le la les de des du un une et en pour avec sur dans ce cette ces que qui au aux par plus pas ne est sont il elle on nous vous ils elles el los las del y con por para sobre quien como mas menos no es son esta este estos estas al lo su sus se`.split(
    /\s+/,
  ),
)

let displayNames = new Map<string, Map<string, number>>()

const normalize = (value: string): string =>
  value
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ترمب/g, 'ترامب')
    .toLowerCase()

const cleanToken = (value: string): string =>
  value
    .replace(/^وال/, '')
    .replace(/^(بال|لل|كال)/, '')
    .replace(/^ال/, '')
    .replace(/^[0-9]+$/, '')

const isCjkToken = (token: string): boolean => /[\u3400-\u9fff]/u.test(token)

function tokensOf(title: string): string[] {
  const clean = title.replace(/[«»"'’'،,.!؟?؛:()\[\]{}|\\/]+/g, ' ')
  const normalized = normalize(clean)
  const rawParts = clean.replace(/[\u3400-\u9fff]+/gu, ' ').split(/\s+/)
  const normParts = normalized.replace(/[\u3400-\u9fff]+/gu, ' ').split(/\s+/)
  const tokens = new Set<string>()

  // Chinese has no spaces: use overlapping character bigrams so two headlines
  // about the same company/event can actually be grouped together.
  for (const run of normalized.match(/[\u3400-\u9fff]{2,}/gu) ?? []) {
    for (let index = 0; index < run.length - 1; index++) {
      const gram = run.slice(index, index + 2)
      if (!STOP.has(gram)) tokens.add(gram)
    }
  }

  normParts.forEach((normalizedPart, index) => {
    const token = cleanToken(normalizedPart)
    if (!token || token.length < 3 || STOP.has(token)) return
    tokens.add(token)
    const raw = rawParts[index] || token
    const forms = displayNames.get(token) ?? new Map<string, number>()
    forms.set(raw, (forms.get(raw) ?? 0) + 1)
    displayNames.set(token, forms)
  })
  return [...tokens]
}

const display = (token: string): string => {
  const forms = displayNames.get(token)
  if (!forms) return token
  return [...forms.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? token
}

export function buildClusters(videos: Video[]): Cluster[] {
  displayNames = new Map()
  const items = videos.map((video) => ({ video, tokens: tokensOf(video.title) }))
  const total = items.length || 1

  const df = new Map<string, number>()
  for (const item of items) {
    for (const token of item.tokens) df.set(token, (df.get(token) ?? 0) + 1)
  }
  const weight = (token: string): number => 1 + Math.log(1 + total / (df.get(token) ?? 1))
  const tokenWeight = (tokens: string[]): number => tokens.reduce((sum, token) => sum + weight(token), 0)

  const similarity = (a: string[], b: string[]): number => {
    const bSet = new Set(b)
    const shared = a.filter((token) => bSet.has(token))
    if (shared.length < 2) return 0
    const minWeight = Math.min(tokenWeight(a), tokenWeight(b))
    return minWeight === 0 ? 0 : tokenWeight(shared) / minWeight
  }

  const anchors = [...df.entries()]
    .filter(([token, count]) => {
      const minLength = isCjkToken(token) ? 2 : 4
      const maxShare = isCjkToken(token) ? 0.8 : 0.6
      return token.length >= minLength && count >= 2 && count <= Math.ceil(total * maxShare)
    })
    .sort((a, b) => b[1] - a[1] || weight(b[0]) - weight(a[0]))
    .slice(0, 45)
    .map(([token]) => token)

  const candidates: Cluster[] = []

  for (const anchor of anchors) {
    const group = items.filter((item) => item.tokens.includes(anchor))
    const channels = new Set(group.map((item) => item.video.channelName))
    if (group.length < 2 || channels.size < 2) continue

    const freq = new Map<string, number>()
    for (const item of group) {
      for (const token of item.tokens) freq.set(token, (freq.get(token) ?? 0) + 1)
    }

    const common = [...freq.entries()]
      .filter(([token, count]) => token !== anchor && count >= Math.ceil(group.length * 0.6))
      .sort((a, b) => weight(b[0]) - weight(a[0]))
      .map(([token]) => display(token))
      .slice(0, 8)

    const unique = [...freq.entries()]
      .filter(([, count]) => count === 1)
      .sort((a, b) => (df.get(a[0]) ?? 1) - (df.get(b[0]) ?? 1))
      .map(([token]) => display(token))
      .slice(0, 8)

    let pairSum = 0
    let pairCount = 0
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        pairSum += similarity(group[i].tokens, group[j].tokens)
        pairCount++
      }
    }
    const score = pairCount ? Math.round((pairSum / pairCount) * 100) : 0

    const central = group
      .map((item) => {
        const others = group.filter((other) => other !== item)
        const average = others.length
          ? others.reduce((sum, other) => sum + similarity(item.tokens, other.tokens), 0) / others.length
          : 0
        const lengthPenalty = Math.abs(item.video.title.length - 70) / 250
        return { item, rank: average - lengthPenalty }
      })
      .sort((a, b) => b.rank - a.rank)[0]?.item

    const ids = group.map((item) => item.video.id).sort()
    candidates.push({
      id: `${anchor}:${ids.join('-')}`.slice(0, 160),
      title: (central?.video.title ?? display(anchor)).slice(0, 120),
      videos: group.map((item) => item.video).sort((a, b) => b.published.localeCompare(a.published)),
      channels: [...channels],
      score,
      common: [display(anchor), ...common].slice(0, 8),
      unique,
      latest: group.map((item) => item.video.published).sort().at(-1) ?? '',
    })
  }

  candidates.sort((a, b) => b.channels.length - a.channels.length || b.videos.length - a.videos.length)

  const clusters: Cluster[] = []
  for (const candidate of candidates) {
    const set = new Set(candidate.videos.map((video) => video.id))
    const duplicate = clusters.some((existing) => {
      const other = new Set(existing.videos.map((video) => video.id))
      const shared = [...set].filter((id) => other.has(id)).length
      return shared / Math.min(set.size, other.size) > 0.6
    })
    if (!duplicate) clusters.push(candidate)
  }

  return clusters.sort(
    (a, b) => b.channels.length - a.channels.length || b.videos.length - a.videos.length || b.latest.localeCompare(a.latest),
  )
}
