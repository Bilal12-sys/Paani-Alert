export interface GeocodedPlace {
  label: string
  lat: number
  lng: number
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] }
  properties?: {
    name?: string
    street?: string
    housenumber?: string
    district?: string
    city?: string
    state?: string
    country?: string
  }
}

const PHOTON_API = 'https://photon.komoot.io/api/'
const PHOTON_REVERSE_API = 'https://photon.komoot.io/reverse/'

function toPlace(feature: PhotonFeature): GeocodedPlace | null {
  const coordinates = feature.geometry?.coordinates
  if (!coordinates || coordinates.length < 2) return null
  const [lng, lat] = coordinates
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null

  const address = feature.properties ?? {}
  const street = [address.housenumber, address.street].filter(Boolean).join(' ')
  const label = [...new Set([
    address.name, street, address.district, address.city, address.state, address.country,
  ].filter(Boolean))].join(', ')
  return label ? { label, lat, lng } : null
}

export async function geocodePlaces(query: string, signal?: AbortSignal): Promise<GeocodedPlace[]> {
  const params = new URLSearchParams({
    q: query,
    lat: '24.882',
    lon: '67.072',
    zoom: '9',
    limit: '5',
    lang: 'en',
  })
  const response = await fetch(`${PHOTON_API}?${params}`, { signal })
  if (!response.ok) throw new Error('Location search is temporarily unavailable.')

  const data = await response.json() as { features?: PhotonFeature[] }
  return (data.features ?? []).map(toPlace).filter((place): place is GeocodedPlace => place !== null)
}

export async function reverseGeocode(lat: number, lng: number, signal?: AbortSignal): Promise<GeocodedPlace | null> {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lng), lang: 'en' })
  const response = await fetch(`${PHOTON_REVERSE_API}?${params}`, { signal })
  if (!response.ok) throw new Error('Could not look up this map location.')
  const data = await response.json() as { features?: PhotonFeature[] }
  return data.features?.map(toPlace).find((place): place is GeocodedPlace => place !== null) ?? null
}
