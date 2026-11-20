export type LocaleCode = 'ar' | 'en' | 'fr' | 'zh' | 'es'

export interface Place {
  name: string
  lat: number
  lng: number
}

export interface LocaleConfig {
  code: LocaleCode
  label: string
  dir: 'rtl' | 'ltr'
  region: string
  center: [number, number]
  zoom: number
  globeCenter: { lat: number; lng: number; altitude: number }
  categories: string[]
  places: Place[]
}

export const LOCALES: LocaleConfig[] = [
  {
    code: 'ar',
    label: 'العربية',
    dir: 'rtl',
    region: 'الشرق الأوسط والخليج',
    center: [47, 26],
    zoom: 4.4,
    globeCenter: { lat: 26, lng: 47, altitude: 2.3 },
    categories: ['الكل', 'مال', 'أسواق', 'شركات', 'تقنية'],
    places: [
      { name: 'دبي', lat: 25.2048, lng: 55.2708 },
      { name: 'أبوظبي', lat: 24.4539, lng: 54.3773 },
      { name: 'الرياض', lat: 24.7136, lng: 46.6753 },
      { name: 'جدة', lat: 21.4858, lng: 39.1925 },
      { name: 'الدمام', lat: 26.4344, lng: 50.1032 },
      { name: 'الدوحة', lat: 25.2854, lng: 51.531 },
      { name: 'الكويت', lat: 29.3759, lng: 47.9774 },
      { name: 'المنامة', lat: 26.2285, lng: 50.586 },
      { name: 'مسقط', lat: 23.588, lng: 58.3829 },
      { name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
    ],
  },
  {
    code: 'en',
    label: 'English',
    dir: 'ltr',
    region: 'Wall Street & Silicon Valley',
    center: [-98, 39],
    zoom: 3.6,
    globeCenter: { lat: 39, lng: -98, altitude: 2.3 },
    categories: ['All', 'Markets', 'AI', 'Startups'],
    places: [
      { name: 'New York', lat: 40.7128, lng: -74.006 },
      { name: 'San Francisco', lat: 37.7749, lng: -122.4194 },
      { name: 'Los Angeles', lat: 34.0522, lng: -118.2437 },
      { name: 'Chicago', lat: 41.8781, lng: -87.6298 },
      { name: 'Austin', lat: 30.2672, lng: -97.7431 },
      { name: 'Seattle', lat: 47.6062, lng: -122.3321 },
      { name: 'Boston', lat: 42.3601, lng: -71.0589 },
      { name: 'Toronto', lat: 43.6532, lng: -79.3832 },
    ],
  },
  {
    code: 'fr',
    label: 'Français',
    dir: 'ltr',
    region: 'France & Europe',
    center: [5, 47],
    zoom: 4.2,
    globeCenter: { lat: 47, lng: 5, altitude: 2.3 },
    categories: ['Tout', 'Marchés', 'Crypto', 'Startups', 'Économie', 'Tech', 'IA'],
    places: [
      { name: 'Paris', lat: 48.8566, lng: 2.3522 },
      { name: 'Lyon', lat: 45.764, lng: 4.8357 },
      { name: 'Marseille', lat: 43.2965, lng: 5.3698 },
      { name: 'Bruxelles', lat: 50.8503, lng: 4.3517 },
      { name: 'Zurich', lat: 47.3769, lng: 8.5417 },
      { name: 'Genève', lat: 46.2044, lng: 6.1432 },
      { name: 'Francfort', lat: 50.1109, lng: 8.6821 },
      { name: 'Londres', lat: 51.5074, lng: -0.1278 },
    ],
  },
  {
    code: 'zh',
    label: '中文',
    dir: 'ltr',
    region: '中国与亚洲市场',
    center: [110, 34],
    zoom: 3.8,
    globeCenter: { lat: 34, lng: 110, altitude: 2.3 },
    categories: ['全部', '市场', '公司', '投资', '科技'],
    places: [
      { name: '北京', lat: 39.9042, lng: 116.4074 },
      { name: '上海', lat: 31.2304, lng: 121.4737 },
      { name: '深圳', lat: 22.5431, lng: 114.0579 },
      { name: '香港', lat: 22.3193, lng: 114.1694 },
      { name: '杭州', lat: 30.2741, lng: 120.1551 },
      { name: '广州', lat: 23.1291, lng: 113.2644 },
      { name: '台北', lat: 25.033, lng: 121.5654 },
      { name: '首尔', lat: 37.5665, lng: 126.978 },
    ],
  },
  {
    code: 'es',
    label: 'Español',
    dir: 'ltr',
    region: 'España y América Latina',
    center: [-62, 10],
    zoom: 3,
    globeCenter: { lat: 10, lng: -62, altitude: 2.4 },
    categories: ['Todo', 'Mercados', 'Cripto', 'Empresas', 'Economía', 'IA'],
    places: [
      { name: 'Madrid', lat: 40.4168, lng: -3.7038 },
      { name: 'Barcelona', lat: 41.3874, lng: 2.1686 },
      { name: 'Ciudad de México', lat: 19.4326, lng: -99.1332 },
      { name: 'São Paulo', lat: -23.5505, lng: -46.6333 },
      { name: 'Buenos Aires', lat: -34.6037, lng: -58.3816 },
      { name: 'Bogotá', lat: 4.711, lng: -74.0721 },
      { name: 'Santiago', lat: -33.4489, lng: -70.6693 },
      { name: 'Lima', lat: -12.0464, lng: -77.0428 },
    ],
  },
]

export const localeByCode = (code: LocaleCode): LocaleConfig =>
  LOCALES.find((locale) => locale.code === code) ?? LOCALES[0]

export const isLocaleCode = (value: string | null): value is LocaleCode =>
  !!value && LOCALES.some((locale) => locale.code === value)
