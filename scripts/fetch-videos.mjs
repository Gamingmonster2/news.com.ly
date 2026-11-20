import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { topicDecision } from './topic-filter.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourcesPath = path.join(root, 'src/config/sources.json')
const outDir = path.join(root, 'src/data')
const archiveDir = path.join(outDir, 'archive')
// Use the local calendar day (not UTC) so a fetch just after midnight in
// Tripoli/Cairo is filed under the date the visitor sees on the site.
const localDate = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const today = localDate()
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36'

const decode = (value = '') =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))

async function resolveId(channel) {
  if (channel.channelId) return channel.channelId
  if (!channel.handle) return null
  const res = await fetch(`https://www.youtube.com/${channel.handle}/videos`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en,ar;q=0.8' },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`صفحة القناة ${res.status}`)
  const html = await res.text()
  return (
    html.match(/"externalId":"(UC[A-Za-z0-9_-]{22})"/)?.[1] ||
    html.match(/"channelId":"(UC[A-Za-z0-9_-]{22})"/)?.[1] ||
    null
  )
}

async function fetchFeed(id) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`, {
    headers: { 'User-Agent': UA },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`RSS ${res.status}`)
  return res.text()
}

function parseFeed(xml) {
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
  const videos = []
  for (const match of entries) {
    const entry = match[1]
    const id = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1]
    if (!id) continue
    const title = decode((entry.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '')
    const published = (entry.match(/<published>([^<]+)<\/published>/) || [])[1] || ''
    videos.push({
      id,
      title,
      published,
      thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${id}`,
      live: /مباشر|بث مباشر|لايف|\blive\b|🔴|直播|en direct|en vivo/i.test(title),
    })
  }
  return videos
}

// The dataset is an archive, not a rolling window: everything ever fetched
// stays in the repo and on the site. Fresh RSS metadata wins on duplicates,
// but firstSeen (the archive date) is never overwritten.
function mergeArchive(previousVideos = [], fetchedVideos = []) {
  const byId = new Map()
  for (const video of previousVideos) {
    byId.set(video.id, {
      ...video,
      firstSeen: video.firstSeen ?? today,
      lastSeen: video.lastSeen ?? today,
    })
  }
  for (const video of fetchedVideos) {
    const existing = byId.get(video.id)
    byId.set(video.id, {
      ...video,
      firstSeen: existing?.firstSeen ?? video.firstSeen ?? today,
      lastSeen: today,
    })
  }
  return [...byId.values()].sort(
    (a, b) => new Date(b.published).getTime() - new Date(a.published).getTime(),
  )
}

const sources = JSON.parse(await readFile(sourcesPath, 'utf8'))
const perChannel = sources.perChannel ?? 30
await mkdir(outDir, { recursive: true })
await mkdir(archiveDir, { recursive: true })

let grandTotal = 0
let grandAdded = 0

for (const localeConfig of sources.locales) {
  const code = localeConfig.code
  const outPath = path.join(outDir, `videos.${code}.json`)
  let previous = { videos: [] }
  try {
    previous = JSON.parse(await readFile(outPath, 'utf8'))
  } catch {
    // أول تشغيل لهذه اللغة
  }

  const previousVideos = Array.isArray(previous.videos) ? previous.videos : []
  // Older datasets had no archive metadata. Their first run after migration
  // writes a baseline snapshot so the whole current archive is versioned.
  const isLegacyArchive = previousVideos.length > 0 && !previousVideos.some((video) => video.firstSeen)
  const previousIds = new Set(previousVideos.map((video) => video.id))
  const isOnTopic = (title) => topicDecision(title, localeConfig).keep

  const videos = []
  const errors = []

  for (const channel of localeConfig.channels) {
    try {
      const id = await resolveId(channel)
      if (!id) throw new Error('تعذّر حلّ معرّف القناة')
      const all = parseFeed(await fetchFeed(id)).slice(0, perChannel)
      const items = all
        .filter((item) => isOnTopic(item.title))
        .map((item) => ({
          ...item,
          sourceId: channel.id,
          channelId: id,
          channelName: channel.name,
          category: channel.category,
          locale: code,
        }))
      videos.push(...items)
      console.log(`✓ [${code}] ${channel.name}: ${items.length}/${all.length} مالٍ وذكاء اصطناعي`)
    } catch (error) {
      const cached = previousVideos.filter((video) => video.sourceId === channel.id)
      if (cached.length) {
        // القديم محفوظ أصلاً في الأرشيف؛ لا نحتاج نسخه هنا، فقط نُبلغ.
        console.log(`↻ [${code}] ${channel.name}: ${cached.length} محفوظة في الأرشيف`)
      }
      errors.push(`${channel.name}: ${error.message}`)
      console.error(`✗ [${code}] ${channel.name}: ${error.message}`)
    }
  }

  const unique = mergeArchive(previousVideos, videos)
  const added = unique.filter((video) => !previousIds.has(video.id))

  await writeFile(
    outPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        locale: code,
        archivedVideos: unique.length,
        lastAddedAt: added.length || isLegacyArchive ? today : previous.lastAddedAt ?? null,
        videos: unique,
        channels: localeConfig.channels,
        errors,
      },
      null,
      2,
    ),
    'utf8',
  )

  const indexPath = path.join(archiveDir, 'index.json')
  let index = {}
  try {
    index = JSON.parse(await readFile(indexPath, 'utf8'))
  } catch {
    // أول يوم أرشفة
  }

  const snapshotVideos = added.length ? added : isLegacyArchive ? unique : []
  if (snapshotVideos.length) {
    const dayDir = path.join(archiveDir, today)
    await mkdir(dayDir, { recursive: true })
    await writeFile(
      path.join(dayDir, `videos.${code}.json`),
      JSON.stringify(
        { date: today, locale: code, kind: added.length ? 'daily' : 'baseline', count: snapshotVideos.length, videos: snapshotVideos },
        null,
        2,
      ),
      'utf8',
    )
    index[code] = [...new Set([...(index[code] ?? []), today])].sort()
  }

  // Record every check, even on days with no new videos, so the scheduled
  // workflow produces a meaningful commit and Cloudflare rebuilds the site.
  index.lastChecked = today
  await writeFile(indexPath, JSON.stringify(index, null, 2), 'utf8')

  grandTotal += unique.length
  grandAdded += added.length
  console.log(
    `  → [${code}] ${unique.length} فيديو في الأرشيف (+${added.length} اليوم) → ${path.basename(outPath)}\n`,
  )
}

console.log(
  `الإجمالي: ${grandTotal} فيديو مؤرشف عبر ${sources.locales.length} لغات (جديد اليوم: ${grandAdded})`,
)
