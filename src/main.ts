import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './styles.css'
import raw from './data/videos.json'
import { buildClusters, type Cluster } from './cluster'
import type { Video, VideoData } from './types'

const data = raw as unknown as VideoData
const clusters = buildClusters(data.videos)
const app = document.getElementById('app') as HTMLElement

const CITIES = [
  { name: 'طرابلس', lat: 32.8872, lng: 13.1913 },
  { name: 'بنغازي', lat: 32.1173, lng: 20.0832 },
  { name: 'مصراتة', lat: 32.3739, lng: 15.095 },
  { name: 'سرت', lat: 31.2089, lng: 16.5931 },
  { name: 'سبها', lat: 27.0385, lng: 14.4179 },
  { name: 'البيضاء', lat: 32.7569, lng: 21.7531 },
]

let activeCategory = 'الكل'
let activeCity: string | null = null
let query = ''
let view: 'events' | 'videos' = 'events'
let map: L.Map | null = null

const esc = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
    return entities[char] ?? char
  })

const timeAgo = (iso: string): string => {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (!Number.isFinite(minutes) || minutes < 1) return 'الآن'
  if (minutes < 60) return `قبل ${minutes} دقيقة`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `قبل ${hours} ساعة`
  return `قبل ${Math.floor(hours / 24)} يوم`
}

const matches = (video: Video): boolean => {
  if (activeCategory !== 'الكل' && video.category !== activeCategory) return false
  if (
    activeCity &&
    !(
      video.title.includes(activeCity) ||
      video.channelName.includes(activeCity) ||
      video.city === activeCity ||
      video.cities?.includes(activeCity)
    )
  )
    return false
  if (query && !`${video.title} ${video.channelName}`.toLowerCase().includes(query)) return false
  return true
}

app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="/" aria-label="news.com.ly">
      <span class="brand-mark">n</span>
      <span class="brand-text"><strong>news.com.ly</strong><small>لوحة مقارنة الأخبار</small></span>
    </a>
    <label class="search">
      <span aria-hidden="true">⌕</span>
      <input id="search" type="search" placeholder="ابحث عن حدث أو قناة..." autocomplete="off" />
    </label>
    <span class="live-pill"><i></i> ${data.videos.length} فيديو</span>
  </header>

  <main>
    <section class="hero hero-copy">
      <div class="copy">
        <span class="eyebrow">الفكرة</span>
        <h1>الخبر نفسه… عشر روايات</h1>
        <p>
          على يوتيوب تشاهد قناة واحدة. هنا نجمع تغطية القنوات الليبية والعربية
          <strong>للحدث الواحد</strong> في صندوق واحد. ما تتفق عليه كل القنوات هو الأقرب للحقيقة،
          وما تنفرد به قناة واحدة يستحق التحقق.
        </p>
        <div id="stats" class="stats"></div>
      </div>
      <section class="map-panel">
        <div class="panel-head"><h2>خريطة الأحداث</h2><span>اضغط على مدينة للتصفية</span></div>
        <div id="map" class="map"></div>
        <div id="chips" class="chips"></div>
      </section>
    </section>

    <section class="board">
      <div class="feed-head">
        <h2>لوحة المقارنة</h2>
        <div class="controls">
          <div id="tabs" class="tabs"></div>
          <div class="view-switch">
            <button class="view-btn active" data-view="events">الأحداث</button>
            <button class="view-btn" data-view="videos">كل الفيديوهات</button>
          </div>
        </div>
      </div>
      <p id="result-count" class="result-count"></p>
      <div id="clusters" class="cluster-grid"></div>
      <div id="grid" class="grid" hidden></div>
    </section>

    <div class="ad-slot" data-ad="top"></div>
  </main>

  <footer>
    <span><strong>news.com.ly</strong> — مقارنة آلية لعناوين القنوات، وليست حكمًا على صحة الخبر.</span>
    <span>للإعلانات أو الاقتراحات: hello@news.com.ly</span>
  </footer>

  <div id="compare" class="modal" hidden>
    <div class="modal-backdrop" data-close-compare></div>
    <div class="compare-box" role="dialog" aria-modal="true" aria-label="مقارنة التغطية">
      <button class="modal-close" data-close-compare aria-label="إغلاق">✕</button>
      <header id="compare-head"></header>
      <div id="compare-cards" class="compare-cards"></div>
    </div>
  </div>

  <div id="modal" class="modal" hidden>
    <div class="modal-backdrop" data-close></div>
    <div class="modal-box" role="dialog" aria-modal="true" aria-label="مشغّل الفيديو">
      <button class="modal-close" data-close aria-label="إغلاق">✕</button>
      <div id="player" class="player"></div>
      <div id="modal-info" class="modal-info"></div>
    </div>
  </div>
`

const tabsEl = document.getElementById('tabs') as HTMLElement
const chipsEl = document.getElementById('chips') as HTMLElement
const clustersEl = document.getElementById('clusters') as HTMLElement
const gridEl = document.getElementById('grid') as HTMLElement
const countEl = document.getElementById('result-count') as HTMLElement
const statsEl = document.getElementById('stats') as HTMLElement
const compareEl = document.getElementById('compare') as HTMLElement
const compareHeadEl = document.getElementById('compare-head') as HTMLElement
const compareCardsEl = document.getElementById('compare-cards') as HTMLElement
const modalEl = document.getElementById('modal') as HTMLElement
const playerEl = document.getElementById('player') as HTMLElement
const modalInfoEl = document.getElementById('modal-info') as HTMLElement

const uniqueVideos = (list: Video[]): Video[] => list.filter(matches)
const uniqueClusters = (): Cluster[] =>
  clusters
    .map((cluster) => ({ ...cluster, videos: cluster.videos.filter(matches) }))
    .filter((cluster) => cluster.videos.length >= 2)
    .map((cluster) => ({ ...cluster, channels: [...new Set(cluster.videos.map((v) => v.channelName))] }))
    .filter((cluster) => cluster.channels.length >= 2)

function renderStats(): void {
  const channels = new Set(data.videos.map((video) => video.channelName)).size
  statsEl.innerHTML = `
    <div><strong>${clusters.length}</strong><span>حدث مشترك</span></div>
    <div><strong>${channels}</strong><span>قناة</span></div>
    <div><strong>${data.videos.length}</strong><span>فيديو</span></div>
  `
}

function renderTabs(): void {
  const categories = ['الكل', ...Array.from(new Set(data.channels.map((channel) => channel.category)))]
  tabsEl.innerHTML = categories
    .map((category) => `<button class="tab ${activeCategory === category ? 'active' : ''}" data-category="${esc(category)}">${esc(category)}</button>`)
    .join('')
  tabsEl.querySelectorAll<HTMLButtonElement>('[data-category]').forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.category ?? 'الكل'
      renderTabs()
      render()
    })
  })
}

function renderChips(): void {
  chipsEl.innerHTML = [
    `<button class="chip ${activeCity === null ? 'active' : ''}" data-city="">كل المدن</button>`,
    ...CITIES.map((city) => `<button class="chip ${activeCity === city.name ? 'active' : ''}" data-city="${esc(city.name)}">${esc(city.name)}</button>`),
  ].join('')
  chipsEl.querySelectorAll<HTMLButtonElement>('[data-city]').forEach((button) => {
    button.addEventListener('click', () => {
      activeCity = button.dataset.city || null
      renderChips()
      render()
    })
  })
}

function renderClusters(list: Cluster[]): void {
  if (!list.length) {
    clustersEl.innerHTML = `<div class="empty">لا توجد أحداث مشتركة في هذا التصفية. جرّب تصنيفًا أو مدينة أخرى.</div>`
    return
  }
  clustersEl.innerHTML = list
    .map((cluster) => {
      const level = cluster.score >= 65 ? 'high' : cluster.score >= 45 ? 'mid' : 'low'
      const shown = cluster.channels.slice(0, 5).map((name) => `<span class="ch">${esc(name)}</span>`).join('')
      const more = cluster.channels.length > 5 ? `<span class="ch more">+${cluster.channels.length - 5}</span>` : ''
      return `
        <button class="cluster-card" data-cluster="${esc(cluster.id)}" aria-label="قارن ${esc(cluster.title)}">
          <div class="cluster-top">
            <span class="cluster-count">${cluster.channels.length} قنوات</span>
            <span class="score ${level}">تشابه ${cluster.score}٪</span>
          </div>
          <h3>${esc(cluster.title)}</h3>
          <div class="cluster-terms">${cluster.common.map((term) => `<span>${esc(term)}</span>`).join('')}</div>
          <div class="channel-row">${shown}${more}</div>
          <div class="cluster-foot"><span>${cluster.videos.length} فيديو</span><span>قارن الروايات ←</span></div>
        </button>
      `
    })
    .join('')
}

function renderVideos(list: Video[]): void {
  if (!list.length) {
    gridEl.innerHTML = `<div class="empty">لا توجد نتائج حاليًا.</div>`
    return
  }
  gridEl.innerHTML = list
    .map((video) => {
      return `
        <button class="card" data-id="${esc(video.id)}" aria-label="تشغيل ${esc(video.title)}">
          <div class="thumb">
            <img src="${esc(video.thumb)}" alt="" loading="lazy" />
            <span class="play">▶</span>
            ${video.live ? '<span class="badge-live">مباشر</span>' : ''}
          </div>
          <div class="card-body">
            <h3>${esc(video.title)}</h3>
            <div class="card-meta"><span>${esc(video.channelName)}</span><span>${timeAgo(video.published)}</span></div>
          </div>
        </button>
      `
    })
    .join('')
}

function render(): void {
  const filteredClusters = uniqueClusters()
  const filteredVideos = uniqueVideos(data.videos)
  countEl.textContent = `${
    view === 'events' ? `${filteredClusters.length} حدث مشترك` : `${filteredVideos.length} فيديو`
  }${activeCity ? ` · ${activeCity}` : ''} · آخر تحديث ${new Date(data.generatedAt).toLocaleString('ar-LY')}`
  clustersEl.hidden = view !== 'events'
  gridEl.hidden = view !== 'videos'
  if (view === 'events') renderClusters(filteredClusters)
  else renderVideos(filteredVideos)
}

function highlight(title: string, terms: string[]): string {
  if (!terms.length) return esc(title)
  const pattern = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  return esc(title).replace(new RegExp(`(${pattern})`, 'gi'), '<mark>$1</mark>')
}

function openCompare(cluster: Cluster): void {
  const level = cluster.score >= 65 ? 'high' : cluster.score >= 45 ? 'mid' : 'low'
  compareHeadEl.innerHTML = `
    <span class="eyebrow">مقارنة التغطية</span>
    <h2>${esc(cluster.title)}</h2>
    <div class="compare-meta">
      <span>${cluster.channels.length} قنوات</span>
      <span class="score ${level}">تشابه ${cluster.score}٪</span>
      <span>${cluster.videos.length} فيديو</span>
    </div>
    <div class="term-block">
      <span class="term-label">ما تتفق عليه القنوات</span>
      <div class="term-list">${cluster.common.map((term) => `<span class="term good">${esc(term)}</span>`).join('') || '<span class="term">—</span>'}</div>
    </div>
    <div class="term-block">
      <span class="term-label">ما تنفرد به قناة واحدة <small>يحتاج تحققًا</small></span>
      <div class="term-list">${cluster.unique.map((term) => `<span class="term warn">${esc(term)}</span>`).join('') || '<span class="term">—</span>'}</div>
    </div>
    <div class="compare-note">
      <span>مقارنة آلية لعناوين الفيديوهات: «ما تتفق عليه القنوات» هو القاسم المشترك، و«ما تنفرد به قناة» يستحق التحقق. مؤشر التشابه يقيس تطابق الكلمات، لا صحة الخبر.</span>
      <button class="ai-btn" disabled title="سيُضاف لاحقًا عند ربط نموذج ذكاء اصطناعي">تحليل ذكي (قريبًا)</button>
    </div>
  `
  compareCardsEl.innerHTML = cluster.videos
    .map(
      (video) => `
        <article class="compare-card">
          <button class="compare-thumb" data-video="${esc(video.id)}" aria-label="تشغيل ${esc(video.title)}">
            <img src="${esc(video.thumb)}" alt="" loading="lazy" />
            <span class="play">▶</span>
          </button>
          <div class="compare-body">
            <div class="compare-channel"><span class="chan">${esc(video.channelName)}</span><span>${timeAgo(video.published)}</span></div>
            <h3>${highlight(video.title, cluster.common)}</h3>
          </div>
        </article>
      `,
    )
    .join('')
  compareEl.hidden = false
  document.body.style.overflow = 'hidden'
}

function openVideo(video: Video): void {
  playerEl.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0" title="${esc(video.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`
  modalInfoEl.innerHTML = `
    <h3>${esc(video.title)}</h3>
    <p>${esc(video.channelName)} · ${timeAgo(video.published)} ·
      <a href="${esc(video.url)}" target="_blank" rel="noopener noreferrer">فتح على يوتيوب ↗</a>
    </p>
  `
  modalEl.hidden = false
  document.body.style.overflow = 'hidden'
}

function closeAll(): void {
  compareEl.hidden = true
  modalEl.hidden = true
  playerEl.innerHTML = ''
  document.body.style.overflow = ''
}

clustersEl.addEventListener('click', (event) => {
  const card = (event.target as HTMLElement).closest<HTMLElement>('[data-cluster]')
  if (!card) return
  const cluster = clusters.find((item) => item.id === card.dataset.cluster)
  if (cluster) openCompare(cluster)
})

compareCardsEl.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-video]')
  if (!button) return
  const video = data.videos.find((item) => item.id === button.dataset.video)
  if (video) openVideo(video)
})

gridEl.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-id]')
  if (!button) return
  const video = data.videos.find((item) => item.id === button.dataset.id)
  if (video) openVideo(video)
})

document.querySelectorAll<HTMLElement>('[data-close], [data-close-compare]').forEach((element) => {
  element.addEventListener('click', closeAll)
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeAll()
})

document.getElementById('search')?.addEventListener('input', (event) => {
  query = (event.target as HTMLInputElement).value.trim().toLowerCase()
  render()
})

document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => {
  button.addEventListener('click', () => {
    view = button.dataset.view === 'videos' ? 'videos' : 'events'
    document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((item) => item.classList.toggle('active', item === button))
    render()
  })
})

function initMap(): void {
  const element = document.getElementById('map') as HTMLElement
  map = L.map(element, { center: [29, 17], zoom: 5, zoomControl: false, scrollWheelZoom: false })
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(map)
  L.control.zoom({ position: 'topleft' }).addTo(map)
  for (const city of CITIES) {
    const marker = L.marker([city.lat, city.lng], {
      icon: L.divIcon({ className: 'city-marker', html: `<span>${esc(city.name)}</span>`, iconSize: [0, 0] }),
    }).addTo(map)
    marker.on('click', () => {
      activeCity = activeCity === city.name ? null : city.name
      renderChips()
      render()
    })
  }
  window.setTimeout(() => map?.invalidateSize(), 150)
}

renderStats()
renderTabs()
renderChips()
render()
initMap()
