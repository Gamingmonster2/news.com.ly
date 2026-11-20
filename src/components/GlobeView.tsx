import { useEffect, useRef } from 'react'
import Globe from 'globe.gl'
import { GLOBE_TEXTURES, type Place } from '@/config/geo'

interface Props {
  center: { lat: number; lng: number; altitude: number }
  places: Place[]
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

export function GlobeView({ center, places, activeCity, counts, onCityClick }: Props) {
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

    globe
      .pointsData([])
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

    const points: GlobePoint[] = places.map((place, index) => {
      const count = counts[place.name] ?? 0
      const isActive = place.name === activeCity
      return {
        lat: place.lat,
        lng: place.lng,
        name: place.name,
        count,
        size: (isActive ? 0.4 : 0.14) + (index < 3 ? 0.05 : 0.02),
        color: isActive ? '#2ac5a6' : count > 0 ? '#e8b23a' : '#64748b',
      }
    })
    globe.pointsData(points)

    const active = places.find((place) => place.name === activeCity)
    globe.ringsData(active ? [{ lat: active.lat, lng: active.lng }] : [])
  }, [places, counts, activeCity])

  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    const target = center
    globe.pointOfView({ lat: target.lat, lng: target.lng, altitude: target.altitude }, 900)
    const controls = globe.controls() as { autoRotate: boolean }
    controls.autoRotate = !activeCity
  }, [center, activeCity])

  return <div ref={container} className="h-full w-full" />
}
