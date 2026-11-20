import { useEffect, useRef } from 'react'
import maplibregl, { type Map as MapLibreInstance, type Marker } from 'maplibre-gl'
import { DARK_TILES, LIBYAN_CITIES, TILE_ATTRIBUTION, type City } from '@/config/geo'

interface Props {
  activeCity: string | null
  counts: Record<string, number>
  onCityClick: (city: string) => void
}

export function MapLibreMap({ activeCity, counts, onCityClick }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreInstance | null>(null)
  const markersRef = useRef<Map<string, Marker>>(new Map())
  const onCityClickRef = useRef(onCityClick)
  onCityClickRef.current = onCityClick

  useEffect(() => {
    if (!container.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: container.current,
      style: {
        version: 8,
        sources: {
          carto: {
            type: 'raster',
            tiles: [DARK_TILES],
            tileSize: 256,
            attribution: TILE_ATTRIBUTION,
          },
        },
        layers: [
          { id: 'bg', type: 'background', paint: { 'background-color': '#080c12' } },
          { id: 'carto', type: 'raster', source: 'carto', paint: { 'raster-opacity': 0.85 } },
        ],
      },
      center: [17, 29],
      zoom: 5.4,
      minZoom: 3.5,
      maxZoom: 12,
      attributionControl: { compact: true },
    })
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left')

    for (const city of LIBYAN_CITIES) {
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'wm-city-marker'
      el.setAttribute('aria-label', city.name)
      el.dataset.city = city.name

      const pulse = document.createElement('span')
      pulse.className = 'wm-city-pulse'
      const label = document.createElement('span')
      label.className = 'wm-city-label'
      label.textContent = city.name
      const count = document.createElement('span')
      count.className = 'wm-city-count'
      count.dataset.countFor = city.name

      el.append(pulse, label, count)
      el.addEventListener('click', (event) => {
        event.stopPropagation()
        onCityClickRef.current(city.name)
      })

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([city.lng, city.lat])
        .addTo(map)
      markersRef.current.set(city.name, marker)
    }

    return () => {
      markersRef.current.clear()
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    for (const [name, count] of Object.entries(counts)) {
      const el = markersRef.current.get(name)?.getElement()
      const badge = el?.querySelector<HTMLElement>(`[data-count-for="${CSS.escape(name)}"]`)
      if (!badge) continue
      badge.textContent = count > 0 ? String(count) : ''
      badge.classList.toggle('is-empty', count === 0)
    }
  }, [counts])

  useEffect(() => {
    for (const [name, marker] of markersRef.current) {
      marker.getElement().classList.toggle('is-active', name === activeCity)
    }
    if (activeCity && mapRef.current) {
      const city = LIBYAN_CITIES.find((item) => item.name === activeCity)
      if (city) mapRef.current.flyTo({ center: [city.lng, city.lat], zoom: 7, duration: 1100 })
    } else if (mapRef.current) {
      mapRef.current.flyTo({ center: [17, 29], zoom: 5.4, duration: 900 })
    }
  }, [activeCity])

  return <div ref={container} className="h-full w-full" />
}

export type { City }
