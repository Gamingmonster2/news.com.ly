import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './styles.css'
import raw from './data/videos.json'
import type { Video, VideoData } from './types'

const data = raw as unknown as VideoData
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
let map: L.Map | null = null

const esc = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
    return map[char] ?? char
  })

const timeAgo = (iso: string): string => {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (!Number.isFinite(minutes) || minutes < 1) return 'الآن'
  if (minutes < 60) return `قبل ${minutes} دقيقة`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `قبل ${hours} ساعة`
  return `قبل ${Math.floor(hours / 24)} يوم`
}

app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="/" aria-label="news.com.ly">
      <span class="brand-mark">n</span>
      <span class="brand-text"><strong>news.com.ly</strong><small>أخبار ليبيا والعالم</small></span>
    </a>
    <label class="search">
      <span aria-hidden="true">⌕</span>
      <input id="search" type="search" placeholder="ابحث عن فيديو أو قناة..." autocomplete="off" />
    </label>
    <span class="live-pill"><i></i> بث مباشر</span>
  </header>

  <main>
    <section class="hero">
      <article class="feature" id="feature"></article>
      <section class="map-panel">
        <div class="panel-head">
          <h2>خريطة الأحداث</h2>
          <span>اضغط على مدينة للتصفية</span>
        </div>
        <div id="map" class="map"></div>
        <div id="chips" class="chips"></div>
      </section>
    </section>

    <div class="ad-slot" data-ad="top"></div>

    <section class="feed">
      <div class="feed-head">
        <h2>آخر الفيديوهات</h2>
        <div id="tabs" class="tabs"></div>
      </div>
      <p id="result-count" class="result-count"></p>
      <div id="grid" class="grid"></div>
    </section>

    <div class="ad-slot" data-ad="bottom"></div>
  </main>

  <footer>
    <span><strong>news.com.ly</strong> — محتوى عربي، فيديو أولًا. المصدر: قنوات يوتيوب الرسمية.</span>
    <span>للإعلانات أو الاقتراحات: hello@news.com.ly</span>
  </footer>

  <div id="modal" class="modal" hidden>
    <div class="modal-backdrop" data-close></div>
    <div class="modal-box" role="dialog" aria-modal="true" aria-label="مشغّل الفيديو">
      <button class="modal-close" data-close aria-label="إغلاق">✕</button>
      <div id="player" class="player"></div>
      <div id="modal-info" class="modal-info"></div>
    </div>
  </div>
`

const featureEl = document.getElementById('feature') as HTMLElement
const tabsEl = document.getElementById('tabs') as HTMLElement
const chipsEl = document.getElementById('chips') as HTMLElement
const gridEl = document.getElementById('grid') as HTMLElement
const countEl = document.getElementById('result-count') as HTMLElement
const modalEl = document.getElementById('modal') as HTMLElement
const playerEl = document.getElementById('player') as HTMLElement
const modalInfoEl = document.getElementById('modal-info') as HTMLElement

function renderFeature(): void {
  const featured = data.videos.find((video) => video.live) ?? data.videos[0]
  if (!featured) {
    featureEl.innerHTML = '<div class="feature-empty">لا توجد فيديوهات متاحة حاليًا.</div>'
    return
  }
  featureEl.innerHTML = `
    <div class="feature-thumb">
      <img src="${esc(featured.thumb)}" alt="" />
      <span class="play">▶</span>
      ${featured.live ? '<span class="badge-live">مباشر</span>' : ''}
    </div>
    <div class="feature-info">
      <span class="kicker">فيديو اليوم</span>
      <h1>${esc(featured.title)}</h1>
      <div class="meta"><span class="chan">${esc(featured.channelName)}</span><span>${timeAgo(featured.published)}</span></div>
    </div>
  `
  featureEl.addEventListener('click', () => openVideo(featured))
}

function renderTabs(): void {
  const categories = ['الكل', ...Array.from(new Set(data.channels.map((channel) => channel.category)))]
  tabsEl.innerHTML = categories
    .map(
      (category) =>
        `<button class="tab ${activeCategory === category ? 'active' : ''}" data-category="${esc(category)}">${esc(category)}</button>`,
    )
    .join('')
  tabsEl.querySelectorAll<HTMLButtonElement>('[data-category]').forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.category ?? 'الكل'
      renderTabs()
      renderFeed()
    })
  })
}

function renderChips(): void {
  const chips = [
    `<button class="chip ${activeCity === null ? 'active' : ''}" data-city="">كل المدن</button>`,
    ...CITIES.map(
      (city) =>
        `<button class="chip ${activeCity === city.name ? 'active' : ''}" data-city="${esc(city.name)}">${esc(city.name)}</button>`,
    ),
  ]
  chipsEl.innerHTML = chips.join('')
  chipsEl.querySelectorAll<HTMLButtonElement>('[data-city]').forEach((button) => {
    button.addEventListener('click', () => {
      activeCity = button.dataset.city || null
      renderChips()
      renderFeed()
    })
  })
}

function renderFeed(): void {
  const videos = data.videos.filter((video) => {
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
  })

  countEl.textContent = `${videos.length} فيديو${activeCity ? ` · ${activeCity}` : ''} · آخر تحديث ${new Date(data.generatedAt).toLocaleString('ar-LY')}`

  if (!videos.length) {
    gridEl.innerHTML = `<div class="empty">لا توجد نتائج حاليًا. جرّب مدينة أو تصنيفًا آخر.</div>`
    return
  }

  gridEl.innerHTML = videos
    .map(
      (video) => `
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
      `,
    )
    .join('')
}

gridEl.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('.card')
  if (!button) return
  const video = data.videos.find((item) => item.id === button.dataset.id)
  if (video) openVideo(video)
})

function initMap(): void {
  const element = document.getElementById('map') as HTMLElement
  map = L.map(element, {
    center: [29, 17],
    zoom: 5,
    zoomControl: false,
    scrollWheelZoom: false,
  })
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(map)
  L.control.zoom({ position: 'topleft' }).addTo(map)

  for (const city of CITIES) {
    const marker = L.marker([city.lat, city.lng], {
      icon: L.divIcon({
        className: 'city-marker',
        html: `<span>${esc(city.name)}</span>`,
        iconSize: [0, 0],
      }),
    }).addTo(map)
    marker.on('click', () => {
      activeCity = activeCity === city.name ? null : city.name
      renderChips()
      renderFeed()
    })
  }
  window.setTimeout(() => map?.invalidateSize(), 150)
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

function closeVideo(): void {
  modalEl.hidden = true
  playerEl.innerHTML = ''
  document.body.style.overflow = ''
}

modalEl.querySelectorAll('[data-close]').forEach((element) => element.addEventListener('click', closeVideo))
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeVideo()
})

document.getElementById('search')?.addEventListener('input', (event) => {
  query = (event.target as HTMLInputElement).value.trim().toLowerCase()
  renderFeed()
})

renderFeature()
renderTabs()
renderChips()
renderFeed()
initMap()
