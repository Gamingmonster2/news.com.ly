import { readFile } from 'node:fs/promises'

const suspicious =
  /(trump|biden|putin|zelensky|netanyahu|ukraine|russia|gaza|israel|hamas|war|missile|election|president|government|minister|congress|senate|politics|xi jinping|ترمب|ترامب|بايدن|بوتين|حرب|صواريخ|غزة|أوكرانيا|روسيا|إسرائيل|انتخاب|حكومة|سياس|guerre|ukraine|poutine|président|élection|gobierno|presidente|guerra|elecciones|特朗普|普京|乌克兰|俄罗斯|战争|导弹|峰会|外交)/i

for (const code of ['ar', 'en', 'fr', 'zh', 'es']) {
  const data = JSON.parse(await readFile(new URL(`../src/data/videos.${code}.json`, import.meta.url), 'utf8'))
  const bad = data.videos.filter((video) => suspicious.test(video.title))
  console.log(`\n[${code}] ${data.videos.length} videos, suspicious=${bad.length}`)
  bad.slice(0, 10).forEach((video) => console.log(`  ! ${video.title.slice(0, 120)}`))
  data.videos.slice(0, 12).forEach((video) => console.log(`  - ${video.title.slice(0, 120)}`))
}
