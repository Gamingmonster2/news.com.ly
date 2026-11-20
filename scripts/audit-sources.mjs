import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { topicDecision } from './topic-filter.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sources = JSON.parse(await readFile(path.join(root, 'src/config/sources.json'), 'utf8'))
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36'

const candidates = {
  ar: [
    '@AsharqBusiness', '@ArabianBusiness', '@KhaleejTimes', '@AhramOnline', '@SkyNewsArabia',
    '@CGTNArabic', '@CNBCArabia', '@AlArabiya', '@Magnitt', '@Awaed', '@AhlanEgypt',
    '@EgyptIndependent', '@DailyNewsEgypt', '@Mubasher', '@MubasherEgypt', '@SaudiEconomy',
    '@GulfBusiness', '@TechArabia', '@AITechnology', '@FutureInvestment', '@NEOM',
    '@SaudiVision2030', '@FinanceArabia', '@AlBawabaBusiness', '@EgyptBusiness', '@AlMalNews',
    '@AlAhramBusiness', '@Youm7Economy', '@AlGhadEconomy',
  ],
  en: [
    '@CNBC', '@WSJ', '@FT', '@Reuters', '@LexClips', '@TechCrunch', '@BusinessInsider',
    '@TheInformation', '@GoogleDeepMind', '@TwoMinutePapers', '@YahooFinance', '@MarketWatch',
    '@Investopedia', '@TheStreet', '@WallStreetMojo', '@Primer', '@ThePlainBagel', '@Fireship',
    '@Veritasium', '@YCombinator', '@a16z', '@Sequoia',
  ],
  fr: [
    '@BFMBusiness', '@LesEchosFr', '@France24', '@LaTribuneFR', '@RTSInfo', '@ZoneBourse',
    '@LeFigaro', '@Challenges', '@CapitalFR', '@LCI', '@Franceinfo', '@Arte', '@TF1Info',
    '@Cointribune', '@Cryptoast', '@FrenchWeb', '@Numerama', '@Frandroid', '@01net',
    '@NextImpact', '@LesNumeriques', '@LeBigData', '@DataScientest', '@MITx',
  ],
  zh: [
    '@CGTN', '@CCTV', '@36Kr', '@SinaTech', '@PhoenixTV', '@CGTNEurope', '@CaixinGlobal',
    '@TechNode', '@PingWest', '@CCTVFinance', '@YicaiGlobal', '@FirstFinancial',
    '@Wallstreetcn', '@Sina', '@SinaTechnology', '@Ifanr', '@Huxiu', '@TMTPost', '@CYZone',
    '@iStartup', '@EqualOcean', '@ChinaTech', '@CGTNTechnology', '@Xinhua', '@BiliFinance',
  ],
  es: [
    '@BloombergLinea', '@ExpansionTV', '@ElEconomista', '@Portafolio', '@BBCMundo', '@ElPais',
    '@LaVanguardia', '@ElMundo', '@Expansion', '@PortafolioTV', '@CNNEnEspanol',
    '@ElConfidencial', '@LaRazon', '@LibreMercado', '@InvertirEnBolsa', '@CriptoNoticias',
    '@BeInCrypto_ES', '@Emprendedores', '@SouthSummit', '@CincoDas', '@EconomiaDigital',
    '@Dinero', '@Valor',
  ],
}

async function resolveId(handle) {
  const res = await fetch(`https://www.youtube.com/${handle}/videos`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en,ar;q=0.8' },
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) return null
  const html = await res.text()
  return (
    html.match(/"externalId":"(UC[A-Za-z0-9_-]{22})"/)?.[1] ??
    html.match(/"channelId":"(UC[A-Za-z0-9_-]{22})"/)?.[1] ??
    null
  )
}

const decode = (value = '') =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")

async function titles(id) {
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

const queue = []
for (const [code, list] of Object.entries(candidates)) {
  const config = sources.locales.find((locale) => locale.code === code)
  for (const handle of [...new Set(list)]) queue.push({ code, handle, config })
}

const results = []
let cursor = 0
async function worker() {
  while (cursor < queue.length) {
    const job = queue[cursor++]
    try {
      const id = await resolveId(job.handle)
      if (!id) {
        results.push({ ...job, id: null })
        continue
      }
      const list = await titles(id)
      const kept = list.filter((title) => topicDecision(title, job.config).keep)
      results.push({ ...job, id, total: list.length, kept: kept.length, sample: kept.slice(0, 2) })
    } catch (error) {
      results.push({ ...job, error: error.message })
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker))

for (const code of Object.keys(candidates)) {
  console.log(`\n===== ${code} =====`)
  const rows = results
    .filter((row) => row.code === code)
    .sort((a, b) => (b.kept ?? 0) - (a.kept ?? 0) || (b.total ?? 0) - (a.total ?? 0))
  for (const row of rows) {
    const flag = row.id ? (row.kept ? 'OK ' : '---') : 'NO '
    console.log(
      `${flag} ${row.handle.padEnd(24)} rss=${String(row.total ?? 0).padStart(2)} kept=${String(row.kept ?? 0).padStart(2)} ${row.sample?.map((title) => title.slice(0, 56)).join(' | ') ?? row.error ?? ''}`,
    )
  }
}
