export interface City {
  name: string
  lat: number
  lng: number
  weight?: number
}

export const LIBYAN_CITIES: City[] = [
  { name: 'طرابلس', lat: 32.8872, lng: 13.1913, weight: 5 },
  { name: 'بنغازي', lat: 32.1173, lng: 20.0832, weight: 4 },
  { name: 'مصراتة', lat: 32.3739, lng: 15.095, weight: 3 },
  { name: 'سرت', lat: 31.2089, lng: 16.5931, weight: 3 },
  { name: 'سبها', lat: 27.0385, lng: 14.4179, weight: 2 },
  { name: 'البيضاء', lat: 32.7569, lng: 21.7531, weight: 2 },
  { name: 'الخمس', lat: 32.65, lng: 14.2667, weight: 1 },
  { name: 'زليتن', lat: 32.4583, lng: 14.5764, weight: 1 },
  { name: 'أجدابيا', lat: 30.7528, lng: 20.225, weight: 1 },
  { name: 'نالوت', lat: 31.8167, lng: 10.3333, weight: 1 },
  { name: 'طبرق', lat: 32.7667, lng: 22.75, weight: 1 },
  { name: 'مرزق', lat: 28.9667, lng: 15.4, weight: 1 },
]

export const cityByName = (name: string): City | undefined =>
  LIBYAN_CITIES.find((city) => city.name === name)

export const DARK_TILES = 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'

export const GLOBE_TEXTURES = {
  globe: 'https://unpkg.com/three-globe/example/img/earth-dark.jpg',
  bump: 'https://unpkg.com/three-globe/example/img/earth-topology.png',
}
