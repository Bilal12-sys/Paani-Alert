import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getNextReportStatus } from '../data/reports'
import { getNextTankerStatus } from '../data/tankers'
import {
  createReportApi,
  createTankerApi,
  deleteReportApi,
  fetchReportsApi,
  fetchTankersApi,
  updateReportStatusApi,
  updateTankerStatusApi,
} from '../services/api'
import type {
  NewReportInput,
  NewTankerInput,
  Report,
  ReportStatus,
  TankerRequest,
  TankerStatus,
} from '../types'

const STORAGE_KEY_USER_TANKER_ID = 'paani-alert-user-tanker-id'

interface AppDataContextValue {
  reports: Report[]
  isLoading: boolean
  apiError: string | null
  refreshData: () => Promise<void>
  addReport: (input: NewReportInput) => Promise<Report>
  updateReportStatus: (id: string, status?: ReportStatus) => Promise<Report | undefined>
  deleteReport: (id: string) => Promise<void>
  reportCounts: {
    total: number
    newCount: number
    inProgressCount: number
    fixedCount: number
    activeCount: number
  }
  tankerQueue: TankerRequest[]
  userTankerId: string | null
  addTankerRequest: (input: NewTankerInput) => Promise<TankerRequest>
  cycleTankerStatus: (id: string, status?: TankerStatus) => Promise<TankerRequest | undefined>
  pendingTankerCount: number
  dispatchedTankerCount: number
}

const AppDataContext = createContext<AppDataContextValue | null>(null)

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [reports, setReports] = useState<Report[]>([])
  const [tankerQueue, setTankerQueue] = useState<TankerRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [userTankerId, setUserTankerId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_USER_TANKER_ID)
    } catch {
      return null
    }
  })

  useEffect(() => {
    try {
      if (userTankerId) {
        localStorage.setItem(STORAGE_KEY_USER_TANKER_ID, userTankerId)
      } else {
        localStorage.removeItem(STORAGE_KEY_USER_TANKER_ID)
      }
    } catch {
      // Ignore storage errors
    }
  }, [userTankerId])

  const refreshData = useCallback(async () => {
    setIsLoading(true)
    setApiError(null)
    try {
      const [liveReports, liveTankers] = await Promise.all([
        fetchReportsApi(),
        fetchTankersApi(userTankerId),
      ])
      setReports(liveReports)
      setTankerQueue(liveTankers)
    } catch (error) {
      setReports([])
      setTankerQueue([])
      setApiError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to Paani Alert backend server.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [userTankerId])

  useEffect(() => {
    void refreshData()
  }, [refreshData])

  const addReport = async (input: NewReportInput): Promise<Report> => {
    const created = await createReportApi(input)
    setReports((prev) => [created, ...prev])
    return created
  }

  const updateReportStatus = async (
    id: string,
    status?: ReportStatus,
  ): Promise<Report | undefined> => {
    const existing = reports.find((item) => item.id === id)
    if (!existing) return undefined

    const nextStatus = status ?? getNextReportStatus(existing.status)
    const updated = await updateReportStatusApi(id, nextStatus)
    setReports((prev) => prev.map((report) => (report.id === id ? updated : report)))
    return updated
  }

  const deleteReport = async (id: string): Promise<void> => {
    await deleteReportApi(id)
    setReports((prev) => prev.filter((report) => report.id !== id))
  }

  const addTankerRequest = async (input: NewTankerInput): Promise<TankerRequest> => {
    const created = await createTankerApi(input)
    setUserTankerId(created.id)
    const liveTankers = await fetchTankersApi(created.id)
    setTankerQueue(liveTankers)
    return created
  }

  const cycleTankerStatus = async (
    id: string,
    status?: TankerStatus,
  ): Promise<TankerRequest | undefined> => {
    const existing = tankerQueue.find((item) => item.id === id)
    if (!existing) return undefined

    const nextStatus = status ?? getNextTankerStatus(existing.status)
    const updated = await updateTankerStatusApi(id, nextStatus, userTankerId)
    const liveTankers = await fetchTankersApi(userTankerId)
    setTankerQueue(liveTankers)
    return updated
  }

  const reportCounts = useMemo(() => {
    const newCount = reports.filter((r) => r.status === 'New').length
    const inProgressCount = reports.filter((r) => r.status === 'In progress').length
    const fixedCount = reports.filter((r) => r.status === 'Fixed').length
    return {
      total: reports.length,
      newCount,
      inProgressCount,
      fixedCount,
      activeCount: newCount + inProgressCount,
    }
  }, [reports])

  const pendingTankerCount = useMemo(
    () => tankerQueue.filter((item) => item.status === 'Queued').length,
    [tankerQueue],
  )

  const dispatchedTankerCount = useMemo(
    () => tankerQueue.filter((item) => item.status === 'Dispatched').length,
    [tankerQueue],
  )

  const value: AppDataContextValue = {
    reports,
    isLoading,
    apiError,
    refreshData,
    addReport,
    updateReportStatus,
    deleteReport,
    reportCounts,
    tankerQueue,
    userTankerId,
    addTankerRequest,
    cycleTankerStatus,
    pendingTankerCount,
    dispatchedTankerCount,
  }

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider')
  return ctx
}
