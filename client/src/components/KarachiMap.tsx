import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { FiCheck, FiCrosshair, FiLayers, FiMinus, FiPlus } from 'react-icons/fi'
import { KARACHI_CENTER } from '../data/areas'
import type { IssueType, MapLayerKey, Report, ReportStatus } from '../types'

const TILE_LAYERS: Record<
  MapLayerKey,
  { label: string; url: string; attribution: string; className?: string }
> = {
  light: {
    label: 'Minimal Light',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    className: 'tiles-soft-light',
  },
  voyager: {
    label: 'Street Detail',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  satellite: {
    label: 'Satellite Imagery',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri',
  },
}

const MARKER_GLYPH_SVG: Record<ReportStatus, string> = {
  New: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><line x1="12" y1="6" x2="12" y2="13"/><circle cx="12" cy="18" r="1" fill="currentColor"/></svg>',
  'In progress':
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  Fixed:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
}

function createPinIcon(status: ReportStatus, type: IssueType, isSelected: boolean) {
  const statusClass = status.toLowerCase().replace(/\s+/g, '-')
  const shortLabel = type === 'Water leak' ? 'Water leak' : 'Flooded street'
  return L.divIcon({
    className: 'paani-marker-wrap',
    html: `<div class="paani-pin-stack ${isSelected ? 'selected' : ''}">
      <span class="paani-pin-caption ${statusClass}">${shortLabel}</span>
      <div class="paani-pin ${statusClass} ${isSelected ? 'selected' : ''}">
        <span class="paani-pin-inner">${MARKER_GLYPH_SVG[status]}</span>
      </div>
    </div>`,
    iconSize: [108, 54],
    iconAnchor: [54, 52],
  })
}

const CLICKED_SPOT_ICON = L.divIcon({
  className: 'paani-marker-wrap',
  html: '<div class="clicked-spot-dot"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

function createUserLocationIcon(userName: string, color: string) {
  const safeName = userName
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  return L.divIcon({
    className: 'paani-marker-wrap',
    html: `<div class="user-location-pin-wrap">
      <span class="user-location-label" style="border-color:${color};color:${color}">${safeName}</span>
      <span class="user-location-dot" style="background:${color};box-shadow:0 0 0 6px ${color}33,0 4px 12px rgba(16,44,52,0.28)"></span>
    </div>`,
    iconSize: [120, 48],
    iconAnchor: [60, 40],
  })
}

/** Keeps Leaflet tiles perfectly sized on mount, route switch, and window resize. */
function MapResizeWatcher() {
  const map = useMap()

  useEffect(() => {
    const refresh = () => {
      map.invalidateSize({ animate: false })
    }

    const timer = window.setTimeout(refresh, 100)
    const timer2 = window.setTimeout(refresh, 350)
    const container = map.getContainer()
    const observer = new ResizeObserver(refresh)
    observer.observe(container)
    window.addEventListener('resize', refresh)

    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(timer2)
      observer.disconnect()
      window.removeEventListener('resize', refresh)
    }
  }, [map])

  return null
}

function MapFlyController({
  target,
}: {
  target: { lat: number; lng: number; zoom?: number; key?: number } | null
}) {
  const map = useMap()

  useEffect(() => {
    if (!target) return
    map.flyTo([target.lat, target.lng], target.zoom ?? 14, {
      duration: 0.85,
      easeLinearity: 0.25,
    })
  }, [map, target])

  return null
}

function MapClickListener({
  onMapClick,
}: {
  onMapClick?: (coords: { lat: number; lng: number }) => void
}) {
  useMapEvents({
    click(event) {
      if (!onMapClick) return
      onMapClick({ lat: event.latlng.lat, lng: event.latlng.lng })
    },
  })
  return null
}

function MapControls({
  layer,
  onLayerChange,
  onLocateMe,
}: {
  layer: MapLayerKey
  onLayerChange: (layer: MapLayerKey) => void
  onLocateMe?: () => void
}) {
  const map = useMap()
  const [menuOpen, setMenuOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    L.DomEvent.disableClickPropagation(el)
    L.DomEvent.disableScrollPropagation(el)
  }, [])

  return (
    <div ref={containerRef} className="map-controls-dock">
      <div className="map-control-group">
        <button
          type="button"
          className="map-control-btn"
          aria-label="Zoom in"
          onClick={() => map.zoomIn()}
        >
          <FiPlus aria-hidden="true" />
        </button>
        <button
          type="button"
          className="map-control-btn"
          aria-label="Zoom out"
          onClick={() => map.zoomOut()}
        >
          <FiMinus aria-hidden="true" />
        </button>
      </div>

      {onLocateMe && (
        <button
          type="button"
          className="map-control-btn map-layer-btn"
          aria-label="Go to my location"
          title="Go to my location"
          onClick={onLocateMe}
        >
          <FiCrosshair aria-hidden="true" />
        </button>
      )}

      <button
        type="button"
        className="map-control-btn map-layer-btn"
        aria-label="Switch map layers"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        <FiLayers aria-hidden="true" />
      </button>

      {menuOpen && (
        <div className="layer-popover" role="menu" aria-label="Base map layer">
          {(Object.keys(TILE_LAYERS) as MapLayerKey[]).map((key) => (
            <button
              key={key}
              type="button"
              role="menuitemradio"
              aria-checked={layer === key}
              className={`layer-option ${layer === key ? 'active' : ''}`}
              onClick={() => {
                onLayerChange(key)
                setMenuOpen(false)
              }}
            >
              <span>{TILE_LAYERS[key].label}</span>
              {layer === key && <FiCheck aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

interface KarachiMapProps {
  reports: Report[]
  selected: Report | null
  flyTarget: { lat: number; lng: number; zoom?: number; key?: number } | null
  clickedSpot?: { lat: number; lng: number } | null
  userLocation?: { lat: number; lng: number; name: string; color: string } | null
  onSelect: (report: Report) => void
  onMapClick?: (coords: { lat: number; lng: number }) => void
  onLocateMe?: () => void
}

export default function KarachiMap({
  reports,
  selected,
  flyTarget,
  clickedSpot,
  userLocation,
  onSelect,
  onMapClick,
  onLocateMe,
}: KarachiMapProps) {
  const [layer, setLayer] = useState<MapLayerKey>('light')
  const activeLayer = TILE_LAYERS[layer]

  const markers = useMemo(
    () =>
      reports.map((report) => ({
        report,
        icon: createPinIcon(report.status, report.type, selected?.id === report.id),
      })),
    [reports, selected?.id],
  )

  const userIcon = useMemo(
    () =>
      userLocation
        ? createUserLocationIcon(userLocation.name, userLocation.color)
        : null,
    [userLocation],
  )

  return (
    <MapContainer
      center={KARACHI_CENTER}
      zoom={12}
      zoomControl={false}
      scrollWheelZoom
      className="map-viewport"
    >
      <TileLayer
        key={layer}
        url={activeLayer.url}
        attribution={activeLayer.attribution}
        className={activeLayer.className}
      />
      <MapResizeWatcher />
      <MapFlyController target={flyTarget} />
      <MapClickListener onMapClick={onMapClick} />
      <MapControls layer={layer} onLayerChange={setLayer} onLocateMe={onLocateMe} />

      {clickedSpot && (
        <Marker position={[clickedSpot.lat, clickedSpot.lng]} icon={CLICKED_SPOT_ICON} />
      )}

      {userLocation && userIcon && (
        <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon} />
      )}

      {markers.map(({ report, icon }) => (
        <Marker
          key={report.id}
          position={[report.lat, report.lng]}
          icon={icon}
          eventHandlers={{
            click: (event) => {
              L.DomEvent.stopPropagation(event)
              onSelect(report)
            },
          }}
        />
      ))}
    </MapContainer>
  )
}
