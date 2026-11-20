import { useEffect, useRef } from 'react'
import maplibregl, { setWorkerUrl, type Map as MapLibreInstance, type Marker } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-csp-worker.js?url'
import { MAP_STYLE_URL, type Place } from '@/config/geo'

setWorkerUrl(workerUrl)

interface Props {
  center: [number, number]
  zoom: number
  places: Place[]
  activeCity: string | null
  counts: Record<string, number>
  onCityClick: (city: string) => void
}

export function MapLibreMap({ center, zoom, places, activeCity, counts, onCityClick }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreInstance | null>(null)
  const markersRef = useRef<Map<string, Marker>>(new Map())
  const onCityClickRef = useRef(onCityClick)
  onCityClickRef.current = onCityClick

  useEffect(() => {
    if (!container.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: container.current,
      style: MAP_STYLE_URL,
      center,
      zoom,
      minZoom: 2,
      maxZoom: 18,
      maxPitch: 65,
      pitch: 40,
      canvasContextAttributes: { antialias: true },
      attributionControl: { compact: true },
    })
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-left')

    // OpenFreeMap uses OpenMapTiles schema; add real 3D buildings from the
    // same free vector source instead of a flat raster basemap.
    map.on('load', () => {
      if (!map.getSource('openmaptiles') || map.getLayer('ofm-3d-buildings')) return
      const firstSymbol = map.getStyle().layers?.find((layer) => layer.type === 'symbol')?.id
      map.addLayer(
        {
          id: 'ofm-3d-buildings',
          type: 'fill-extrusion',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 14,
          filter: ['!=', ['get', 'hide_3d'], true],
          paint: {
            'fill-extrusion-color': '#1a3352',
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 10],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 0.75,
          },
        },
        firstSymbol,
      )
    })

    return () => {
      markersRef.current.clear()
      map.remove()
      mapRef.current = null
    }
    // الخريطة تُنشأ مرة واحدة؛ تغيير المركز يتم في التأثير أدناه
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    for (const marker of markersRef.current.values()) marker.remove()
    markersRef.current.clear()

    for (const place of places) {
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'wm-city-marker'
      el.setAttribute('aria-label', place.name)
      el.dataset.city = place.name

      const pulse = document.createElement('span')
      pulse.className = 'wm-city-pulse'
      const label = document.createElement('span')
      label.className = 'wm-city-label'
      label.textContent = place.name
      const count = document.createElement('span')
      count.className = 'wm-city-count'
      count.dataset.countFor = place.name

      el.append(pulse, label, count)
      el.addEventListener('click', (event) => {
        event.stopPropagation()
        onCityClickRef.current(place.name)
      })

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([place.lng, place.lat])
        .addTo(map)
      markersRef.current.set(place.name, marker)
    }
  }, [places])

  useEffect(() => {
    for (const [name, count] of Object.entries(counts)) {
      const el = markersRef.current.get(name)?.getElement()
      const badge = el?.querySelector<HTMLElement>(`[data-count-for="${CSS.escape(name)}"]`)
      if (!badge) continue
      badge.textContent = count > 0 ? String(count) : ''
      badge.classList.toggle('is-empty', count === 0)
    }
  }, [counts, places])

  useEffect(() => {
    for (const [name, marker] of markersRef.current) {
      marker.getElement().classList.toggle('is-active', name === activeCity)
    }
    const map = mapRef.current
    if (!map) return
    if (activeCity) {
      const place = places.find((item) => item.name === activeCity)
      if (place) map.flyTo({ center: [place.lng, place.lat], zoom: Math.max(zoom, 6), duration: 1000 })
    } else {
      map.flyTo({ center, zoom, duration: 900 })
    }
  }, [activeCity, center, zoom, places])

  return <div ref={container} className="h-full w-full" />
}
