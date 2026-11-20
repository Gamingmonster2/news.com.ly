import type { LocaleCode } from './config/locales'

export interface Dict {
  tagline: string
  eyebrow: string
  hero1: string
  hero2: string
  heroDesc: string
  statEvents: string
  statChannels: string
  statVideos: string
  globeHint: string
  board: string
  tabEvents: string
  tabVideos: string
  search: string
  allCities: string
  mapTitle: string
  mapMode: string
  globeMode: string
  compare: string
  common: string
  unique: string
  commonHint: string
  uniqueHint: string
  aiNote: string
  aiSoon: string
  openYt: string
  noEvents: string
  noVideos: string
  updated: string
  footer: string
  ads: string
  markets: string
  live: string
  channels: string
  videos: string
  similarity: string
  brief: (channels: number, videos: number, terms: string) => string
}

export const DICTS: Record<LocaleCode, Dict> = {
  ar: {
    tagline: 'المال والذكاء الاصطناعي',
    eyebrow: 'نصوّب إلى النجوم',
    hero1: 'لا أخبار مُرهقة.',
    hero2: 'فقط مالٌ وذكاء اصطناعي.',
    heroDesc: 'نجمع تغطية القنوات حول حدث واحد في صندوق واحد: ما تتفق عليه هو الأقرب للواقع، وما تنفرد به قناة واحدة يستحق التحقق.',
    statEvents: 'حدث مشترك',
    statChannels: 'قناة',
    statVideos: 'فيديو',
    globeHint: 'كرة أرضية تفاعلية — اسحب للتدوير، اضغط على مدينة للتصفية',
    board: 'لوحة الأحداث',
    tabEvents: 'الأحداث',
    tabVideos: 'كل الفيديوهات',
    search: 'ابحث عن حدث، قناة، أو مدينة...',
    allCities: 'كل المدن',
    mapTitle: 'خريطة التغطية',
    mapMode: 'خريطة',
    globeMode: 'كرة 3D',
    compare: 'قارن الروايات',
    common: 'ما تتفق عليه القنوات',
    unique: 'ما تنفرد به قناة واحدة',
    commonHint: 'القاسم المشترك بين الروايات — الأقرب للحدث.',
    uniqueHint: 'كلمات لم تقلها إلا قناة واحدة — تستحق التحقق.',
    aiNote: 'مقارنة لغوية لعناوين الفيديوهات. مؤشر التشابه يقيس تطابق الكلمات، لا صحة الخبر.',
    aiSoon: 'تحليل ذكي (قريبًا)',
    openYt: 'فتح على يوتيوب',
    noEvents: 'لا توجد أحداث مشتركة في هذا التصفية.',
    noVideos: 'لا توجد نتائج حاليًا.',
    updated: 'آخر تحديث',
    footer: 'مقارنة آلية لعناوين القنوات، وليست حكمًا على صحة الخبر.',
    ads: 'للإعلانات',
    markets: 'نبض الأسواق',
    live: 'مباشر',
    channels: 'قنوات',
    videos: 'فيديو',
    similarity: 'تشابه',
    brief: (channels, videos, terms) => `تناولت ${channels} قنوات هذا الحدث في ${videos} فيديو. أبرز ما اتفقت عليه: ${terms}.`,
  },
  en: {
    tagline: 'Money & AI',
    eyebrow: 'Aim for the stars',
    hero1: 'No noisy politics.',
    hero2: 'Just money and AI.',
    heroDesc: 'One event, many channels, one box. What they all agree on is closest to the story — what only one says is worth checking.',
    statEvents: 'shared events',
    statChannels: 'channels',
    statVideos: 'videos scanned',
    globeHint: 'Interactive globe — drag to rotate, click a city to filter',
    board: 'Events board',
    tabEvents: 'Events',
    tabVideos: 'All videos',
    search: 'Search an event, channel, or city...',
    allCities: 'All cities',
    mapTitle: 'Coverage map',
    mapMode: 'Map',
    globeMode: '3D globe',
    compare: 'Compare coverage',
    common: 'What channels agree on',
    unique: 'What only one channel says',
    commonHint: 'The shared ground across narratives — closest to the event.',
    uniqueHint: 'Words used by a single channel only — worth verifying.',
    aiNote: 'A linguistic comparison of video titles. The similarity score measures word overlap, not truth.',
    aiSoon: 'AI analysis (soon)',
    openYt: 'Open on YouTube',
    noEvents: 'No shared events in this filter.',
    noVideos: 'No results right now.',
    updated: 'Last updated',
    footer: 'An automated comparison of channel headlines — not a judgement on whether the news is true.',
    ads: 'Advertising',
    markets: 'Market pulse',
    live: 'LIVE',
    channels: 'channels',
    videos: 'videos',
    similarity: 'similarity',
    brief: (channels, videos, terms) => `Covered by ${channels} channels across ${videos} videos. Common ground: ${terms}.`,
  },
  fr: {
    tagline: 'Argent & IA',
    eyebrow: 'Viser les étoiles',
    hero1: 'Pas de politique bruyante.',
    hero2: 'Juste l’argent et l’IA.',
    heroDesc: 'Un événement, plusieurs chaînes, une seule place. Ce sur quoi elles s’accordent est le plus proche des faits ; ce que seule une chaîne avance mérite vérification.',
    statEvents: 'événements partagés',
    statChannels: 'chaînes',
    statVideos: 'vidéos analysées',
    globeHint: 'Globe interactif — glissez pour tourner, cliquez sur une ville pour filtrer',
    board: 'Tableau des événements',
    tabEvents: 'Événements',
    tabVideos: 'Toutes les vidéos',
    search: 'Rechercher un événement, une chaîne ou une ville...',
    allCities: 'Toutes les villes',
    mapTitle: 'Carte de couverture',
    mapMode: 'Carte',
    globeMode: 'Globe 3D',
    compare: 'Comparer les récits',
    common: 'Ce sur quoi les chaînes s’accordent',
    unique: 'Ce que seule une chaîne dit',
    commonHint: 'Le dénominateur commun — le plus proche de l’événement.',
    uniqueHint: 'Des mots cités par une seule chaîne — à vérifier.',
    aiNote: 'Comparaison linguistique des titres de vidéos. Le score de similarité mesure le chevauchement des mots, pas la vérité.',
    aiSoon: 'Analyse IA (bientôt)',
    openYt: 'Ouvrir sur YouTube',
    noEvents: 'Aucun événement partagé avec ce filtre.',
    noVideos: 'Aucun résultat pour le moment.',
    updated: 'Dernière mise à jour',
    footer: 'Comparaison automatique des titres de chaînes — pas un jugement sur la véracité de l’information.',
    ads: 'Publicité',
    markets: 'Pouls des marchés',
    live: 'EN DIRECT',
    channels: 'chaînes',
    videos: 'vidéos',
    similarity: 'similarité',
    brief: (channels, videos, terms) => `${channels} chaînes ont couvert cet événement dans ${videos} vidéos. Point commun : ${terms}.`,
  },
  zh: {
    tagline: '资本与人工智能',
    eyebrow: '瞄准星辰',
    hero1: '没有嘈杂的政治。',
    hero2: '只有资本与人工智能。',
    heroDesc: '一个事件、多家频道、一个面板。它们一致的部分最接近事实，只有一家提到的部分值得核实。',
    statEvents: '共同事件',
    statChannels: '频道',
    statVideos: '已扫描视频',
    globeHint: '交互式地球 — 拖动旋转，点击城市筛选',
    board: '事件面板',
    tabEvents: '事件',
    tabVideos: '全部视频',
    search: '搜索事件、频道或城市...',
    allCities: '全部城市',
    mapTitle: '报道地图',
    mapMode: '地图',
    globeMode: '3D 地球',
    compare: '对比报道',
    common: '各频道一致的部分',
    unique: '仅一家频道提到',
    commonHint: '各家叙述的交集 — 最接近事件本身。',
    uniqueHint: '只有一家使用的词 — 值得核实。',
    aiNote: '对视频标题的语言学对比。相似度衡量词语重合，不代表真假。',
    aiSoon: 'AI 分析（即将推出）',
    openYt: '在 YouTube 打开',
    noEvents: '当前筛选下没有共同事件。',
    noVideos: '暂时没有结果。',
    updated: '最后更新',
    footer: '对频道标题的自动对比，不判断新闻真伪。',
    ads: '广告合作',
    markets: '市场脉搏',
    live: '直播',
    channels: '频道',
    videos: '视频',
    similarity: '相似度',
    brief: (channels, videos, terms) => `${channels} 家频道在 ${videos} 条视频中报道了此事件。共同点：${terms}。`,
  },
  es: {
    tagline: 'Dinero e IA',
    eyebrow: 'Apunta a las estrellas',
    hero1: 'Sin política ruidosa.',
    hero2: 'Solo dinero e IA.',
    heroDesc: 'Un evento, muchos canales, un solo panel. Lo que todos coinciden es lo más cercano a los hechos; lo que dice uno solo merece verificación.',
    statEvents: 'eventos compartidos',
    statChannels: 'canales',
    statVideos: 'videos analizados',
    globeHint: 'Globo interactivo — arrastra para girar, pulsa una ciudad para filtrar',
    board: 'Panel de eventos',
    tabEvents: 'Eventos',
    tabVideos: 'Todos los videos',
    search: 'Buscar un evento, canal o ciudad...',
    allCities: 'Todas las ciudades',
    mapTitle: 'Mapa de cobertura',
    mapMode: 'Mapa',
    globeMode: 'Globo 3D',
    compare: 'Comparar cobertura',
    common: 'En lo que coinciden los canales',
    unique: 'Lo que dice un solo canal',
    commonHint: 'El terreno común entre relatos — lo más cercano al evento.',
    uniqueHint: 'Palabras que solo usó un canal — conviene verificar.',
    aiNote: 'Comparación lingüística de títulos de video. La similitud mide solapamiento de palabras, no verdad.',
    aiSoon: 'Análisis IA (pronto)',
    openYt: 'Abrir en YouTube',
    noEvents: 'No hay eventos compartidos con este filtro.',
    noVideos: 'No hay resultados ahora mismo.',
    updated: 'Última actualización',
    footer: 'Comparación automática de titulares — no es un juicio sobre si la noticia es cierta.',
    ads: 'Publicidad',
    markets: 'Pulso del mercado',
    live: 'EN VIVO',
    channels: 'canales',
    videos: 'videos',
    similarity: 'similitud',
    brief: (channels, videos, terms) => `${channels} canales cubrieron este evento en ${videos} videos. Punto común: ${terms}.`,
  },
}
