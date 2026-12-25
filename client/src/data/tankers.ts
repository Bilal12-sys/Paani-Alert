import type { TankerRequest, TankerStatus } from '../types'

export const TANKER_STATUS_ORDER: TankerStatus[] = [
  'Queued',
  'Dispatched',
  'Delivered',
]

// Always starts empty; real tanker requests are loaded from MongoDB via the backend API.
export const initialTankerQueue: TankerRequest[] = []

export function getNextTankerStatus(status: TankerStatus): TankerStatus {
  const index = TANKER_STATUS_ORDER.indexOf(status)
  return TANKER_STATUS_ORDER[(index + 1) % TANKER_STATUS_ORDER.length]
}
