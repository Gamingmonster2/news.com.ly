// Shared topic filter used by the fetcher and the channel audit.
// Only money / markets / AI. No politics, war, crime or entertainment.

const ARABIC_CHARS = /[\u0600-\u06FF]/gu
const CJK_CHARS = /[\u3400-\u9FFF\uF900-\uFAFF]/gu
const IS_CJK = /[\u3400-\u9FFF\uF900-\uFAFF]/u

export const normalize = (value = '') =>
  value
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[\u0622\u0623\u0625]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u200c\u200d]/g, '')
    .toLowerCase()

const count = (text, regex) => (text.match(regex) ?? []).length

const STOPWORDS = {
  en: `the and for with from this that are was were has have its into their they them our your his her not but how can will what why who new about after before than then`,
  fr: `le la les de des du un une et en pour avec sur dans ce cette ces que qui quoi au aux par plus pas ne est sont il elle on nous vous ils elles chez comme entre apres avant tout tous quel quelle`,
  es: `el los las de del un una y en con por para sobre que quien como mas menos no es son esta este estos estas al lo su sus tras antes entre todo todos se`,
}

const stopSets = Object.fromEntries(
  Object.entries(STOPWORDS).map(([lang, list]) => [lang, new Set(list.split(/\s+/))]),
)

function languageScore(title, lang) {
  const words = normalize(title)
    .replace(/['’]/g, ' ')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
  const letterCount = words.join('').length

  if (lang === 'ar') {
    const arabic = count(title, ARABIC_CHARS)
    return arabic >= 3 && arabic / Math.max(1, letterCount) > 0.35 ? 3 : 0
  }
  if (lang === 'zh') {
    const cjk = count(title, CJK_CHARS)
    return cjk >= 2 && cjk / Math.max(1, letterCount) > 0.25 ? 3 : 0
  }

  const scores = Object.fromEntries(
    Object.entries(stopSets).map(([code, set]) => [code, words.filter((word) => set.has(word)).length]),
  )
  const score = scores[lang] ?? 0
  const bestOther = Math.max(0, ...Object.entries(scores).filter(([code]) => code !== lang).map(([, value]) => value))
  return score >= 1 && score >= bestOther ? score + 1 : 0
}

function matchesTerm(text, term) {
  const needle = normalize(term).trim()
  if (!needle) return false
  if (IS_CJK.test(needle)) return text.includes(needle)

  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const prefix = '(?<![\\p{L}\\p{N}])'
  let suffix = '(?![\\p{L}\\p{N}])'

  if (/^[a-z0-9]+$/u.test(needle) && needle.length >= 4) {
    // Latin inflections only: market/markets, invest/investment, economy/economies.
    // Avoid open prefixes so "bank" never matches "bankrupted".
    suffix = '(?:s|es|ed|ing|er|ers|or|ors|ment|ments|tion|tions|al|ally|ive|ies|y)?(?![\\p{L}\\p{N}])'
  } else if (needle.length >= 4 && /[\p{Script=Arabic}]/u.test(needle)) {
    // Arabic plural/possessive suffixes: استثمار -> استثمارات.
    suffix = '(?:ات|يه|ية|ها|ه|ين)?(?![\\p{L}\\p{N}])'
  }

  return new RegExp(prefix + escaped + suffix, 'u').test(text)
}

export function matchesAny(title, terms = []) {
  const text = normalize(title)
  return terms.some((term) => matchesTerm(text, term))
}

export function topicDecision(title, config = {}) {
  if (matchesAny(title, config.exclude ?? [])) return { keep: false, reason: 'exclude' }
  if (!languageScore(title, config.language ?? config.code)) return { keep: false, reason: 'language' }
  if (!matchesAny(title, config.keywords ?? [])) return { keep: false, reason: 'off-topic' }
  return { keep: true, reason: 'topic' }
}

export const isOnTopic = (title, config) => topicDecision(title, config).keep
