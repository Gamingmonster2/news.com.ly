import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const channelsPath = path.join(root, 'src/config/channels.json')
const outDir = path.join(root, 'src/data')
const outPath = path.join(outDir, 'videos.json')
const PER_CHANNEL = 18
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
  const url = `https://www.youtube.com/${channel.handle}/videos`
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.8' },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`صفحة القناة ${res.status}`)
  const html = await res.text()
  const match =
    html.match(/"externalId":"(UC[A-Za-z0-9_-]{22})"/) ||
    html.match(/"channelId":"(UC[A-Za-z0-9_-]{22})"/)
  return match ? match[1] : null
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
      live: /مباشر|بث مباشر|لايف|\blive\b|🔴/i.test(title),
    })
  }
  return videos
}

let previous = { videos: [] }
try {
  previous = JSON.parse(await readFile(outPath, 'utf8'))
} catch {
  // First run — no cached data yet.
}

const channels = JSON.parse(await readFile(channelsPath, 'utf8'))
const videos = []
const errors = []

for (const channel of channels) {
  try {
    const id = await resolveId(channel)
    if (!id) throw new Error('تعذّر حلّ معرّف القناة')
    const items = parseFeed(await fetchFeed(id))
      .slice(0, PER_CHANNEL)
      .map((item) => ({
        ...item,
        sourceId: channel.id,
        channelId: id,
        channelName: channel.name,
        category: channel.category,
        city: channel.city ?? null,
        cities: channel.cities ?? [],
      }))
    videos.push(...items)
    console.log(`✓ ${channel.name}: ${items.length} فيديو`)
  } catch (error) {
    const cached = (previous.videos || []).filter((video) => video.sourceId === channel.id)
    if (cached.length) {
      videos.push(...cached)
      console.log(`↻ ${channel.name}: ${cached.length} من النسخة المخزّنة`)
    }
    errors.push(`${channel.name}: ${error.message}`)
    console.error(`✗ ${channel.name}: ${error.message}`)
  }
}

videos.sort((a, b) => new Date(b.published).getTime() - new Date(a.published).getTime())

await mkdir(outDir, { recursive: true })
await writeFile(
  outPath,
  JSON.stringify({ generatedAt: new Date().toISOString(), videos, channels, errors }, null, 2),
  'utf8',
)
console.log(`\n${videos.length} فيديو → ${outPath}`)
