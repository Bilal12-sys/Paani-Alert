import type { KarachiArea } from '../types'

export const KARACHI_CENTER: [number, number] = [24.882, 67.072]

export const KARACHI_AREAS: KarachiArea[] = [
  { name: 'Gulshan-e-Iqbal, Block 4', hub: 'Gulshan-e-Iqbal Hub', lat: 24.9208, lng: 67.0921 },
  { name: 'Gulshan-e-Iqbal, Block 13', hub: 'Gulshan-e-Iqbal Hub', lat: 24.9344, lng: 67.105 },
  { name: 'North Nazimabad, Block H', hub: 'Nazimabad Hub', lat: 24.9441, lng: 67.0372 },
  { name: 'Nazimabad, No. 4', hub: 'Nazimabad Hub', lat: 24.9182, lng: 67.0338 },
  { name: 'PECHS, Block 2', hub: 'East Corridor Hub', lat: 24.8668, lng: 67.0716 },
  { name: 'PECHS, Block 6', hub: 'East Corridor Hub', lat: 24.8615, lng: 67.0794 },
  { name: 'Clifton, Block 5', hub: 'Clifton South Hub', lat: 24.8144, lng: 67.0265 },
  { name: 'Defence, Phase 6', hub: 'DHA Hub', lat: 24.8022, lng: 67.0642 },
  { name: 'Korangi, Sector 31', hub: 'Korangi Industrial Hub', lat: 24.8287, lng: 67.1194 },
  { name: 'Liaquatabad, No. 10', hub: 'Central Hub', lat: 24.9058, lng: 67.052 },
  { name: 'Lyari, Baghdadi', hub: 'Old Town Hub', lat: 24.8719, lng: 66.9998 },
  { name: 'Shahrah-e-Faisal, Karsaz', hub: 'East Corridor Hub', lat: 24.8805, lng: 67.096 },
  { name: 'Gulistan-e-Johar, Block 15', hub: 'Johar Hub', lat: 24.9154, lng: 67.1315 },
  { name: 'Malir Cantt, Checkpost 5', hub: 'Malir Hub', lat: 24.9389, lng: 67.1943 },
]

export function findAreaByName(areaName: string): KarachiArea {
  return (
    KARACHI_AREAS.find((item) => item.name.toLowerCase() === areaName.toLowerCase()) ??
    KARACHI_AREAS[0]
  )
}
