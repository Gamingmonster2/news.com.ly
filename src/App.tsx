import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Github,
  Globe2,
  Layers,
  Map as MapIcon,
  MapPin,
  Play,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import arData from './data/videos.ar.json'
import enData from './data/videos.en.json'
import frData from './data/videos.fr.json'
import zhData from './data/videos.zh.json'
import esData from './data/videos.es.json'
import { buildClusters, type Cluster } from './cluster'
import type { Video, VideoData } from './types'
import { LOCALES, isLocaleCode, localeByCode, type LocaleCode } from './config/locales'
import { DICTS } from './i18n'
import { cn } from './lib/utils'
import { MarketsTicker } from './components/MarketsTicker'
import { Button } from './components/ui/button'
import { Badge } from './components/ui/badge'
import { Card, CardContent } from './components/ui/card'
import { Input } from './components/ui/input'
import { Separator } from './components/ui/separator'
import { ScrollArea } from './components/ui/scroll-area'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './components/ui/dialog'
import { AnimatedGradientText } from './components/magic/animated-gradient-text'
import { BorderBeam } from './components/magic/border-beam'
import { BlurFade } from './components/magic/blur-fade'
import { NumberTicker } from './components/magic/number-ticker'
import { DotPattern } from './components/magic/dot-pattern'

const DATA: Record<LocaleCode, VideoData> = {
  ar: arData as unknown as VideoData,
  en: enData as unknown as VideoData,
  fr: frData as unknown as VideoData,
  zh: zhData as unknown as VideoData,
  es: esData as unknown as VideoData,
}

const INTL: Record<LocaleCode, string> = { ar: 'ar-LY', en: 'en-US', fr: 'fr-FR', zh: 'zh-CN', es: 'es-ES' }

const MapLibreMap = lazy(() => import('./components/MapLibreMap').then((mod) => ({ default: mod.MapLibreMap })))
const GlobeView = lazy(() => import('./components/GlobeView').then((mod) => ({ default: mod.GlobeView })))

function getInitialLocale(): LocaleCode {
  try {
    const saved = localStorage.getItem('ncl-locale')
    if (isLocaleCode(saved)) return saved
  } catch {
    // localStorage غير متاح
  }
  if (typeof navigator !== 'undefined') {
    const first = navigator.language.slice(0, 2).toLowerCase()
    if (isLocaleCode(first)) return first
  }
  return 'ar'
}

function timeAgo(iso: string, locale: LocaleCode): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (!Number.isFinite(minutes) || minutes < 1) return locale === 'ar' ? 'الآن' : locale === 'zh' ? '刚刚' : locale === 'fr' ? "à l'instant" : locale === 'es' ? 'ahora' : 'just now'
  if (minutes < 60) {
    if (locale === 'ar') return `قبل ${minutes} دقيقة`
    if (locale === 'zh') return `${minutes} 分钟前`
    if (locale === 'fr') return `il y a ${minutes} min`
    if (locale === 'es') return `hace ${minutes} min`
    return `${minutes}m ago`
  }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    if (locale === 'ar') return `قبل ${hours} ساعة`
    if (locale === 'zh') return `${hours} 小时前`
    if (locale === 'fr') return `il y a ${hours} h`
    if (locale === 'es') return `hace ${hours} h`
    return `${hours}h ago`
  }
  const days = Math.floor(hours / 24)
  if (locale === 'ar') return `قبل ${days} يوم`
  if (locale === 'zh') return `${days} 天前`
  if (locale === 'fr') return `il y a ${days} j`
  if (locale === 'es') return `hace ${days} d`
  return `${days}d ago`
}

function highlight(title: string, terms: string[]): ReactNode {
  if (!terms.length) return title
  const escaped = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
  return title.split(regex).map((part, index) =>
    terms.some((term) => term.toLowerCase() === part.toLowerCase()) ? (
      <mark key={index} className="rounded bg-teal/20 px-0.5 text-teal">{part}</mark>
    ) : (
      part
    ),
  )
}

function MapFallback({ label }: { label: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#05080c]">
      <div className="flex flex-col items-center gap-3 text-muted-foreground">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-teal/20 border-t-teal" />
        <span className="text-[11px]">{label}</span>
      </div>
    </div>
  )
}

export default function App() {
  const [locale, setLocale] = useState<LocaleCode>(getInitialLocale)
  const config = localeByCode(locale)
  const t = DICTS[locale]
  const data = DATA[locale]

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(() => localeByCode(getInitialLocale()).categories[0])
  const [city, setCity] = useState<string | null>(null)
  const [feed, setFeed] = useState<'events' | 'videos'>('events')
  const [mapMode, setMapMode] = useState<'map' | 'globe'>('map')
  const [activeCluster, setActiveCluster] = useState<Cluster | null>(null)
  const [activeVideo, setActiveVideo] = useState<Video | null>(null)

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = config.dir
    try {
      localStorage.setItem('ncl-locale', locale)
    } catch {
      // تجاهل
    }
  }, [locale, config.dir])

  const changeLocale = (next: LocaleCode) => {
    if (next === locale) return
    setLocale(next)
    setCategory(localeByCode(next).categories[0])
    setQuery('')
    setCity(null)
    setActiveCluster(null)
    setActiveVideo(null)
  }

  const clusters = useMemo(() => buildClusters(data.videos), [data])

  const matches = (video: Video, ignoreCity = false): boolean => {
    if (category !== config.categories[0] && video.category !== category) return false
    if (
      !ignoreCity &&
      city &&
      !(video.title.includes(city) || video.channelName.includes(city) || video.city === city || video.cities?.includes(city))
    )
      return false
    if (query && !`${video.title} ${video.channelName}`.toLowerCase().includes(query)) return false
    return true
  }

  const filteredClusters = useMemo(
    () =>
      clusters
        .map((cluster) => ({ ...cluster, videos: cluster.videos.filter((video) => matches(video)) }))
        .filter((cluster) => cluster.videos.length >= 2)
        .map((cluster) => ({ ...cluster, channels: [...new Set(cluster.videos.map((video) => video.channelName))] }))
        .filter((cluster) => cluster.channels.length >= 2),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clusters, query, category, city, locale],
  )

  const filteredVideos = useMemo(() => data.videos.filter((video) => matches(video)), [data, query, category, city, locale])

  const placeCounts = useMemo(() => {
    const result: Record<string, number> = {}
    for (const place of config.places) {
      result[place.name] = data.videos.filter(
        (video) => video.title.includes(place.name) || video.channelName.includes(place.name),
      ).length
    }
    return result
  }, [config.places, data])

  const channelCount = useMemo(() => new Set(data.videos.map((video) => video.channelName)).size, [data])
  const liveCount = useMemo(() => data.videos.filter((video) => video.live).length, [data])
  const separator = config.dir === 'rtl' ? '، ' : ', '
  const percent = config.dir === 'rtl' ? '٪' : '%'

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="container flex h-16 items-center gap-3">
          <a href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-teal to-gold text-lg font-black text-background">n</span>
            <span className="hidden flex-col leading-none sm:flex">
              <strong className="text-sm font-bold tracking-tight">news.com.ly</strong>
              <small className="mt-1 text-[10px] text-teal">{t.tagline}</small>
            </span>
          </a>

          {/* Language switcher — each language carries its own world */}
          <div className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-lg border border-border bg-card/70 p-1 md:order-none md:w-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {LOCALES.map((item) => (
              <button
                key={item.code}
                onClick={() => changeLocale(item.code)}
                title={item.region}
                className={cn(
                  'shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all',
                  item.code === locale ? 'bg-teal text-background shadow' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative ms-auto w-full max-w-xs">
            <Search className={cn('pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground', config.dir === 'rtl' ? 'right-3' : 'left-3')} />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.search}
              className={cn('h-9 bg-card/70 text-sm', config.dir === 'rtl' ? 'pe-9' : 'ps-9')}
            />
          </div>

          <Badge variant="outline" className="hidden shrink-0 gap-1.5 border-teal/30 text-teal lg:flex">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-teal" />
            </span>
            <span className="font-mono text-[10px]">{data.videos.length}</span>
          </Badge>
          {liveCount > 0 && (
            <Badge variant="destructive" className="hidden shrink-0 gap-1 text-[10px] lg:flex">
              <Radio className="h-3 w-3" /> {liveCount}
            </Badge>
          )}
        </div>
      </header>

      {/* Market pulse */}
      <div className="container pt-4">
        <MarketsTicker title={t.markets} liveLabel={t.updated} locale={locale} />
      </div>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/60">
          <DotPattern className="opacity-40" />
          <div className="container relative grid gap-10 py-12 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-16">
            <BlurFade>
              <div className="flex flex-col items-start gap-5">
                <AnimatedGradientText className="text-xs font-bold">
                  <Sparkles className="me-2 h-3.5 w-3.5 text-gold" />
                  {t.eyebrow}
                </AnimatedGradientText>
                <h1 className="text-4xl font-black leading-[1.25] tracking-tight sm:text-5xl lg:text-6xl">
                  {t.hero1}
                  <span className="block bg-gradient-to-l from-gold via-teal to-gold bg-clip-text text-transparent">
                    {t.hero2}
                  </span>
                </h1>
                <p className="max-w-xl text-base leading-loose text-muted-foreground sm:text-lg">{t.heroDesc}</p>
                <div className="rounded-lg border border-gold/20 bg-gold/5 px-3 py-2 text-[11px] font-semibold text-gold">
                  {config.label} — {config.region}
                </div>
                <div className="flex flex-wrap items-center gap-7 pt-2">
                  <div className="flex flex-col">
                    <span className="font-mono text-3xl font-bold text-teal"><NumberTicker value={clusters.length} /></span>
                    <span className="text-xs text-muted-foreground">{t.statEvents}</span>
                  </div>
                  <Separator orientation="vertical" className="h-9" />
                  <div className="flex flex-col">
                    <span className="font-mono text-3xl font-bold text-gold"><NumberTicker value={channelCount} /></span>
                    <span className="text-xs text-muted-foreground">{t.statChannels}</span>
                  </div>
                  <Separator orientation="vertical" className="h-9" />
                  <div className="flex flex-col">
                    <span className="font-mono text-3xl font-bold text-foreground"><NumberTicker value={data.videos.length} /></span>
                    <span className="text-xs text-muted-foreground">{t.statVideos}</span>
                  </div>
                </div>
              </div>
            </BlurFade>

            <BlurFade delay={0.15}>
              <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/60 p-2 shadow-2xl shadow-teal/5">
                <BorderBeam size={140} duration={9} />
                <div className="relative h-[320px] overflow-hidden rounded-xl bg-[#05080c] sm:h-[400px]">
                  <Suspense fallback={<MapFallback label={t.globeMode} />}>
                    <GlobeView
                      key={`hero-${locale}`}
                      center={config.globeCenter}
                      places={config.places}
                      activeCity={city}
                      counts={placeCounts}
                      onCityClick={setCity}
                    />
                  </Suspense>
                  <div className="pointer-events-none absolute bottom-3 start-3 rounded-lg border border-border/60 bg-background/80 px-3 py-2 backdrop-blur-md">
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Globe2 className="h-3.5 w-3.5 text-teal" /> {t.globeHint}
                    </div>
                  </div>
                </div>
              </div>
            </BlurFade>
          </div>
        </section>

        {/* Dashboard */}
        <section className="container py-10">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-teal">
                <Activity className="h-4 w-4" /> {t.tagline}
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t.board}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {feed === 'events'
                  ? `${filteredClusters.length} ${t.statEvents} · ${t.updated} ${new Date(data.generatedAt).toLocaleString(INTL[locale])}`
                  : `${filteredVideos.length} ${t.videos} · ${t.updated} ${new Date(data.generatedAt).toLocaleString(INTL[locale])}`}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-border bg-card p-1">
              <Button variant={feed === 'events' ? 'secondary' : 'ghost'} size="sm" className="gap-1.5 text-xs" onClick={() => setFeed('events')}>
                <Layers className="h-3.5 w-3.5" /> {t.tabEvents}
              </Button>
              <Button variant={feed === 'videos' ? 'secondary' : 'ghost'} size="sm" className="gap-1.5 text-xs" onClick={() => setFeed('videos')}>
                <Play className="h-3.5 w-3.5" /> {t.tabVideos}
              </Button>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap items-center gap-2">
            {config.categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-xs font-semibold transition-all',
                  category === item
                    ? 'border-teal bg-teal/15 text-teal'
                    : 'border-border bg-card/50 text-muted-foreground hover:border-teal/50 hover:text-foreground',
                )}
              >
                {item}
              </button>
            ))}
            {city && (
              <button onClick={() => setCity(null)} className="rounded-full border border-gold bg-gold/10 px-3 py-1.5 text-xs font-semibold text-gold">
                <MapPin className="me-1 inline h-3 w-3" /> {city} ✕
              </button>
            )}
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            {/* Map panel */}
            <Card className="relative order-2 overflow-hidden border-border/70 bg-card/50 xl:order-1 xl:sticky xl:top-20 xl:h-[calc(100vh-6.5rem)]">
              <CardContent className="flex h-full flex-col gap-3 p-3">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <MapIcon className="h-4 w-4 text-teal" /> {t.mapTitle}
                  </div>
                  <div className="flex gap-1 rounded-md border border-border bg-background p-0.5" dir="ltr">
                    <button
                      onClick={() => setMapMode('map')}
                      className={cn('flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium transition', mapMode === 'map' ? 'bg-teal/15 text-teal' : 'text-muted-foreground hover:text-foreground')}
                    >
                      <MapIcon className="h-3 w-3" /> {t.mapMode}
                    </button>
                    <button
                      onClick={() => setMapMode('globe')}
                      className={cn('flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium transition', mapMode === 'globe' ? 'bg-teal/15 text-teal' : 'text-muted-foreground hover:text-foreground')}
                    >
                      <Globe2 className="h-3 w-3" /> {t.globeMode}
                    </button>
                  </div>
                </div>

                <div className="relative min-h-[360px] flex-1 overflow-hidden rounded-lg border border-border/60 bg-[#05080c] xl:min-h-0">
                  <Suspense fallback={<MapFallback label={t.mapTitle} />}>
                    {mapMode === 'map' ? (
                      <MapLibreMap
                        key={`map-${locale}`}
                        center={config.center}
                        zoom={config.zoom}
                        places={config.places}
                        activeCity={city}
                        counts={placeCounts}
                        onCityClick={setCity}
                      />
                    ) : (
                      <GlobeView
                        key={`panel-${locale}`}
                        center={config.globeCenter}
                        places={config.places}
                        activeCity={city}
                        counts={placeCounts}
                        onCityClick={setCity}
                      />
                    )}
                  </Suspense>
                </div>

                <div className="flex flex-wrap gap-1.5 px-1">
                  <button
                    onClick={() => setCity(null)}
                    className={cn('rounded-full border px-2.5 py-1 text-[10px] font-medium transition', !city ? 'border-gold bg-gold/10 text-gold' : 'border-border text-muted-foreground hover:text-foreground')}
                  >
                    {t.allCities}
                  </button>
                  {config.places.slice(0, 8).map((place) => (
                    <button
                      key={place.name}
                      onClick={() => setCity(city === place.name ? null : place.name)}
                      dir="auto"
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-[10px] font-medium transition',
                        city === place.name
                          ? 'border-teal bg-teal/15 text-teal'
                          : 'border-border text-muted-foreground hover:border-teal/40 hover:text-foreground',
                      )}
                    >
                      {place.name}
                      <span className="ms-1 font-mono opacity-60">{placeCounts[place.name] ?? 0}</span>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Feed */}
            <div className="order-1 space-y-3 xl:order-2">
              {feed === 'events' ? (
                <>
                  {filteredClusters.length === 0 && (
                    <Card className="border-dashed p-10 text-center text-sm text-muted-foreground">{t.noEvents}</Card>
                  )}
                  {filteredClusters.map((cluster, index) => {
                    const level = cluster.score >= 65 ? 'success' : cluster.score >= 40 ? 'warning' : 'outline'
                    return (
                      <BlurFade key={`${locale}-${cluster.id}`} delay={Math.min(index * 0.04, 0.3)}>
                        <Card
                          className={cn('group relative cursor-pointer overflow-hidden border-border/70 bg-card/60 transition-all hover:border-teal/50 hover:bg-card', index === 0 && 'border-teal/30')}
                          onClick={() => setActiveCluster(cluster)}
                        >
                          {index === 0 && <BorderBeam size={90} duration={10} />}
                          <CardContent className="p-4">
                            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="success" className="gap-1 text-[10px]">
                                  <ShieldCheck className="h-3 w-3" /> {cluster.channels.length} {t.channels}
                                </Badge>
                                <Badge variant={level} className="font-mono text-[10px]">{t.similarity} {cluster.score}{percent}</Badge>
                                <Badge variant="outline" className="text-[10px] text-muted-foreground">{cluster.videos.length} {t.videos}</Badge>
                              </div>
                              <span className="text-[10px] text-muted-foreground">{timeAgo(cluster.latest, locale)}</span>
                            </div>

                            <h3 className="mb-2 text-sm font-bold leading-relaxed group-hover:text-teal sm:text-base" dir="auto">{cluster.title}</h3>

                            <p className="mb-3 text-[11px] leading-relaxed text-muted-foreground" dir="auto">
                              {t.brief(cluster.channels.length, cluster.videos.length, cluster.common.slice(0, 3).join(separator))}
                            </p>

                            <div className="mb-3 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                              {cluster.videos.slice(0, 6).map((video) => (
                                <div key={video.id} className="relative aspect-video overflow-hidden rounded border border-border/60 bg-muted">
                                  <img src={video.thumb} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100" />
                                  <span className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition group-hover:opacity-100">
                                    <Play className="h-3 w-3 fill-white text-white" />
                                  </span>
                                </div>
                              ))}
                            </div>

                            <div className="flex flex-wrap gap-1 border-t border-border/60 pt-2.5">
                              {cluster.channels.slice(0, 4).map((name) => (
                                <span key={name} className="rounded-full border border-border bg-background/50 px-2 py-0.5 text-[10px] text-muted-foreground" dir="auto">{name}</span>
                              ))}
                              {cluster.channels.length > 4 && (
                                <span className="rounded-full border border-gold/40 px-2 py-0.5 text-[10px] text-gold">+{cluster.channels.length - 4}</span>
                              )}
                            </div>

                            <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-teal">
                              <span>{t.compare}</span>
                              {config.dir === 'rtl'
                                ? <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                                : <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />}
                            </div>
                          </CardContent>
                        </Card>
                      </BlurFade>
                    )
                  })}
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {filteredVideos.map((video, index) => (
                    <BlurFade key={`${locale}-${video.id}`} delay={Math.min(index * 0.02, 0.3)}>
                      <Card className="group cursor-pointer overflow-hidden border-border/70 bg-card/60 transition hover:border-teal/50" onClick={() => setActiveVideo(video)}>
                        <div className="relative aspect-video overflow-hidden bg-muted">
                          <img src={video.thumb} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                          <span className="absolute bottom-1.5 start-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-medium text-white" dir="auto">{video.channelName}</span>
                          {video.live && <span className="absolute end-1.5 top-1.5 rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-bold text-white">{t.live}</span>}
                        </div>
                        <CardContent className="p-2.5">
                          <p className="line-clamp-2 text-[11px] font-semibold leading-relaxed" dir="auto">{video.title}</p>
                          <p className="mt-1.5 text-[10px] text-muted-foreground">{timeAgo(video.published, locale)}</p>
                        </CardContent>
                      </Card>
                    </BlurFade>
                  ))}
                  {filteredVideos.length === 0 && (
                    <Card className="col-span-full border-dashed p-10 text-center text-sm text-muted-foreground">{t.noVideos}</Card>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60 bg-card/30">
        <div className="container flex flex-wrap items-center justify-between gap-3 py-6 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <strong className="text-foreground">news.com.ly</strong>
            <Separator orientation="vertical" className="h-3" />
            {t.footer}
          </span>
          <div className="flex items-center gap-4">
            <span>{t.ads}: hello@news.com.ly</span>
            <a href="https://github.com/Gamingmonster2/news.com.ly" target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-foreground">
              <Github className="h-3.5 w-3.5" /> {t.tagline}
            </a>
          </div>
        </div>
      </footer>

      {/* Compare dialog */}
      <Dialog open={!!activeCluster} onOpenChange={(open) => !open && setActiveCluster(null)}>
        <DialogContent className="max-h-[92vh] max-w-5xl overflow-hidden p-0">
          {activeCluster && (
            <ScrollArea className="max-h-[92vh]">
              <div className="p-5 sm:p-7">
                <DialogHeader className="mb-5">
                  <div className="mb-2 flex items-center gap-2 text-[11px] font-bold text-teal">
                    <Layers className="h-3.5 w-3.5" /> {t.compare}
                  </div>
                  <DialogTitle className="text-lg leading-relaxed sm:text-2xl" dir="auto">{activeCluster.title}</DialogTitle>
                  <DialogDescription className="flex flex-wrap items-center gap-2 pt-2">
                    <Badge variant="success" className="text-[10px]">{activeCluster.channels.length} {t.channels}</Badge>
                    <Badge variant="outline" className="font-mono text-[10px]">{t.similarity} {activeCluster.score}{percent}</Badge>
                    <Badge variant="outline" className="text-[10px]">{activeCluster.videos.length} {t.videos}</Badge>
                    <span className="text-[10px]">{timeAgo(activeCluster.latest, locale)}</span>
                  </DialogDescription>
                </DialogHeader>

                <div className="mb-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-teal/25 bg-teal/5 p-4">
                    <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-teal">
                      <ShieldCheck className="h-4 w-4" /> {t.common}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeCluster.common.map((term, i) => (
                        <Badge key={`${term}-${i}`} variant="success" className="font-medium" dir="auto">{term}</Badge>
                      ))}
                    </div>
                    <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">{t.commonHint}</p>
                  </div>
                  <div className="rounded-xl border border-red-500/25 bg-red-500/5 p-4">
                    <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-red-400">
                      <AlertTriangle className="h-4 w-4" /> {t.unique}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeCluster.unique.length ? activeCluster.unique.map((term, i) => (
                        <Badge key={`${term}-${i}`} variant="destructive" className="font-medium opacity-80" dir="auto">{term}</Badge>
                      )) : <span className="text-xs text-muted-foreground">—</span>}
                    </div>
                    <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">{t.uniqueHint}</p>
                  </div>
                </div>

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-border bg-background/40 p-3">
                  <p className="max-w-2xl text-[11px] leading-relaxed text-muted-foreground">{t.aiNote}</p>
                  <Button disabled size="sm" variant="outline" className="gap-1.5 text-[11px] opacity-60">
                    <Sparkles className="h-3.5 w-3.5 text-gold" /> {t.aiSoon}
                  </Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {activeCluster.videos.map((video) => (
                    <Card key={video.id} className="group overflow-hidden border-border/70 bg-background/50 transition hover:border-teal/50">
                      <button
                        className="relative block aspect-video w-full overflow-hidden bg-muted"
                        onClick={() => { setActiveCluster(null); setActiveVideo(video) }}
                      >
                        <img src={video.thumb} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition group-hover:opacity-100">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-background"><Play className="h-4 w-4 fill-current" /></span>
                        </span>
                        {video.live && <span className="absolute end-2 top-2 rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-bold text-white">{t.live}</span>}
                      </button>
                      <CardContent className="p-3">
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                          <span className="font-semibold text-gold" dir="auto">{video.channelName}</span>
                          <span>{timeAgo(video.published, locale)}</span>
                        </div>
                        <h4 className="text-[11px] font-medium leading-relaxed" dir="auto">{highlight(video.title, activeCluster.common)}</h4>
                        <a href={video.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[10px] text-teal hover:underline">
                          {t.openYt} <ExternalLink className="h-3 w-3" />
                        </a>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>

      {/* Video player dialog */}
      <Dialog open={!!activeVideo} onOpenChange={(open) => !open && setActiveVideo(null)}>
        <DialogContent className="max-w-4xl p-3 sm:p-5">
          {activeVideo && (
            <>
              <DialogHeader>
                <DialogTitle className="text-sm leading-relaxed sm:text-base" dir="auto">{activeVideo.title}</DialogTitle>
                <DialogDescription className="text-[11px]">{activeVideo.channelName} · {timeAgo(activeVideo.published, locale)}</DialogDescription>
              </DialogHeader>
              <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
                <iframe
                  className="h-full w-full"
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeVideo.id)}?autoplay=1&rel=0`}
                  title={activeVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <div className="flex justify-end">
                <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
                  <a href={activeVideo.url} target="_blank" rel="noreferrer">{t.openYt} <ExternalLink className="h-3 w-3" /></a>
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
