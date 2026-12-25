import { useEffect } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { FiCrosshair } from 'react-icons/fi'

const pickerIcon = L.divIcon({
  className: 'paani-marker-wrap',
  html: '<div class="paani-pin paani-picker-pin"><span class="paani-pin-inner">●</span></div>',
  iconSize: [30, 30],
  iconAnchor: [15, 29],
})

function Recenter({ target }: { target: [number, number] }) {
  const map = useMap()
  useEffect(() => {
    map.setView(target, map.getZoom(), { animate: true })
  }, [map, target])

  useEffect(() => {
    const refresh = () => map.invalidateSize({ animate: false })
    const timer = window.setTimeout(refresh, 150)
    const observer = new ResizeObserver(refresh)
    observer.observe(map.getContainer())
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [map])

  return null
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number, finished?: boolean) => void }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng, true)
    },
  })
  return null
}

interface LocationPickerMapProps {
  coords: [number, number]
  recenterTarget: [number, number]
  onPick: (lat: number, lng: number, finished?: boolean) => void
  onUseCurrentLocation: () => void
}

export default function LocationPickerMap({
  coords,
  recenterTarget,
  onPick,
  onUseCurrentLocation,
}: LocationPickerMapProps) {
  return (
    <div className="mini-map-wrap report-location-map">
      <MapContainer
        center={recenterTarget}
        zoom={13}
        zoomControl={false}
        scrollWheelZoom={false}
        className="mini-map"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenStreetMap contributors"
          className="tiles-soft-light"
        />
        <Recenter target={recenterTarget} />
        <ClickHandler onPick={onPick} />
        <Marker
          position={coords}
          icon={pickerIcon}
          draggable
          eventHandlers={{
            drag(event) {
              const point = event.target.getLatLng()
              onPick(point.lat, point.lng, false)
            },
            dragend(event) {
              const point = event.target.getLatLng()
              onPick(point.lat, point.lng, true)
            },
          }}
        />
      </MapContainer>

      <button type="button" className="locate-btn" onClick={onUseCurrentLocation}>
        <FiCrosshair aria-hidden="true" />
        Use Current Location
      </button>
    </div>
  )
}
