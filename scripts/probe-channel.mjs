import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { topicDecision } from './topic-filter.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sources = JSON.parse(await readFile(path.join(root, 'src/config/sources.json'), 'utf8'))
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36'
const [code, ...argv] = process.argv.slice(2)
const config = sources.locales.find((locale) => locale.code === code)
if (!config) {
  console.error('Usage: node scripts/probe-channel.mjs <locale> [@handle ...]')
  process.exit(1)
}

const EXTRA = {
  zh: [
    '@xiaolinshuo', '@XiaolinTalks', '@xiaolinsaid', '@ZhiNanCaiJing', '@wenyifei',
    '@cls_cn', '@yicai_channel', '@yicaifinance', '@yicaitv', '@21jingji', '@eeo_com',
    '@jiemiannews', '@thepapernews', '@tmtpost_com', '@huxiu_com', '@cyzone_cn',
    '@ebrun_com', '@geekpark_net', '@ifanr_com', '@36kr_com', '@ifengfinance',
    '@sina_finance', '@neteasefinance', '@qqfinance', '@cctv_com', '@XinhuaNews',
    '@yetanfinance', '@财商', '@价值投资', '@A股观察', '@美股研究社', '@USStockClub',
    '@WallStreetMeme', '@半佛',
  ],
  ar: [
    '@SaudiEconomy', '@FinanceArabia', '@AlMalNews', '@AlAhramBusiness', '@ForbesMiddleEast',
    '@EntrepreneurME', '@GulfNewsBusiness', '@CNNArabicBusiness', '@AlJazeeraEconomy',
    '@SaudiExchange', '@Tadawul', '@EGX', '@DIFC', '@ADGM', '@CentralBankUAE',
    '@MENAventures', '@TechstarsDubai', '@DubaiFuture', '@AhlanTech', '@SaudiTech',
    '@EconomyMiddleEast', '@ArabEconomy', '@AlIqtisad', '@BinYad', '@Maqal', '@Thaqafat',
    '@AlMohtarif', '@AkhbarAlMal', '@AlBorsa', '@SahmEkonomie',
  ],
  fr: [
    '@LeFigaro', '@Franceinfo', '@Frandroid', '@01net', '@Cryptoast', '@Cointribune',
    '@RTSInfo', '@BFMBusiness', '@BourseDirect', '@Boursorama', '@Investir', '@LeRevenu',
    '@FinancesNet', '@MoneyFr', '@Immobilier', '@SeLoger', '@EuronewsFr', '@FranceCulture',
    '@FranceInter', '@DWBusiness', '@LesEchosStart', '@LeParticulier', '@Revenus',
    '@Patrimoine', '@BourseValeurs', '@TradingSat', '@ActuFinance', '@EconomieFr',
    '@StartupFr', '@LaFrenchTech',
  ],
}
const handles = argv.length ? argv : (EXTRA[code] ?? [])

async function resolve(handle) {
  const res = await fetch(`https://www.youtube.com/${handle}/videos`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en,ar;q=0.8' },
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) return null
  const html = await res.text()
  const id =
    html.match(/"externalId":"(UC[A-Za-z0-9_-]{22})"/)?.[1] ??
    html.match(/"channelId":"(UC[A-Za-z0-9_-]{22})"/)?.[1] ??
    null
  const title = html.match(/<meta property="og:title" content="([^"]+)"/)?.[1] ?? ''
  return id ? { id, title: title.slice(0, 50) } : null
}

const decode = (value = '') =>
  value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")

async function feed(id) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`, {
    headers: { 'User-Agent': UA },
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) return []
  const xml = await res.text()
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map((match) => decode((match[1].match(/<title>([\s\S]*?)<\/title>/) ?? [])[1] ?? ''))
    .filter(Boolean)
}

const jobs = [...new Set(handles)]
let cursor = 0
const rows = []
async function worker() {
  while (cursor < jobs.length) {
    const handle = jobs[cursor++]
    try {
      const found = await resolve(handle)
      if (!found) { rows.push({ handle }); continue }
      const titles = await feed(found.id)
      const kept = titles.filter((title) => topicDecision(title, config).keep)
      rows.push({ handle, ...found, total: titles.length, kept: kept.length, sample: kept.slice(0, 3), raw: titles.slice(0, 2) })
    } catch (error) {
      rows.push({ handle, error: error.message })
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker))

for (const row of rows) {
  if (!row.id) { console.log(`NO  ${row.handle.padEnd(26)} ${row.error ?? ''}`); continue }
  console.log(`\n${row.kept ? 'OK ' : '---'} ${row.handle.padEnd(26)} ${row.id} ${row.title}`)
  console.log(`    rss=${row.total} kept=${row.kept}`)
  if (row.sample.length) row.sample.forEach((title) => console.log(`    + ${title.slice(0, 92)}`))
  else row.raw.forEach((title) => console.log(`    - ${title.slice(0, 92)}`))
}
