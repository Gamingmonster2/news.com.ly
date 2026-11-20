import { useEffect, useRef } from 'react'
import Globe from 'globe.gl'
import { GLOBE_TEXTURES, LIBYAN_CITIES } from '@/config/geo'

interface Props {
  activeCity: string | null
  counts: Record<string, number>
  onCityClick: (city: string) => void
}

interface GlobePoint {
  lat: number
  lng: number
  name: string
  count: number
  color: string
  size: number
}

export function GlobeView({ activeCity, counts, onCityClick }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const globeRef = useRef<InstanceType<typeof Globe> | null>(null)
  const onCityClickRef = useRef(onCityClick)
  onCityClickRef.current = onCityClick

  useEffect(() => {
    if (!container.current) return

    const globe = new Globe(container.current, { animateIn: true })
    globeRef.current = globe

    globe
      .width(container.current.clientWidth)
      .height(container.current.clientHeight)
      .backgroundColor('rgba(0,0,0,0)')
      .globeImageUrl(GLOBE_TEXTURES.globe)
      .bumpImageUrl(GLOBE_TEXTURES.bump)
      .showAtmosphere(true)
      .atmosphereColor('#3b82f6')
      .atmosphereAltitude(0.18)
      .showGraticules(true)

    const controls = globe.controls() as InstanceType<typeof Globe>['controls'] & {
      autoRotate: boolean
      autoRotateSpeed: number
      enableDamping: boolean
      dampingFactor: number
    }
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.34
    controls.enableDamping = true
    controls.dampingFactor = 0.08

    const points: GlobePoint[] = LIBYAN_CITIES.map((city) => ({
      lat: city.lat,
      lng: city.lng,
      name: city.name,
      count: 0,
      color: '#e8b23a',
      size: 0.16 + (city.weight ?? 1) * 0.035,
    }))

    globe
      .pointsData(points)
      .pointLat('lat')
      .pointLng('lng')
      .pointColor('color')
      .pointAltitude('size')
      .pointRadius(0.42)
      .pointLabel((point) => `<div class="globe-tip">${(point as GlobePoint).name}</div>`)
      .onPointClick((point) => onCityClickRef.current((point as GlobePoint).name))

    globe
      .ringsData([])
      .ringLat('lat')
      .ringLng('lng')
      .ringColor(() => () => 'rgba(42,197,166,0.9)')
      .ringMaxRadius(4)
      .ringPropagationSpeed(2)
      .ringRepeatPeriod(900)

    const observer = new ResizeObserver(() => {
      if (container.current) globe.width(container.current.clientWidth).height(container.current.clientHeight)
    })
    observer.observe(container.current)

    return () => {
      observer.disconnect()
      ;(globe as unknown as { _destructor?: () => void })._destructor?.()
      globeRef.current = null
    }
  }, [])

  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return

    const points: GlobePoint[] = LIBYAN_CITIES.map((city) => {
      const count = counts[city.name] ?? 0
      const isActive = city.name === activeCity
      return {
        lat: city.lat,
        lng: city.lng,
        name: city.name,
        count,
        size: (isActive ? 0.4 : 0.16) + (city.weight ?? 1) * 0.035,
        color: isActive ? '#2ac5a6' : count > 0 ? '#e8b23a' : '#64748b',
      }
    })
    globe.pointsData(points)

    const active = LIBYAN_CITIES.find((city) => city.name === activeCity)
    globe.ringsData(active ? [{ lat: active.lat, lng: active.lng }] : [])

    if (active) {
      globe.pointOfView({ lat: active.lat, lng: active.lng, altitude: 2.1 }, 900)
      const controls = globe.controls() as { autoRotate: boolean }
      controls.autoRotate = false
    } else {
      globe.pointOfView({ lat: 29, lng: 17, altitude: 2.6 }, 900)
      const controls = globe.controls() as { autoRotate: boolean }
      controls.autoRotate = true
    }
  }, [activeCity, counts])

  return <div ref={container} className="h-full w-full" />
}
