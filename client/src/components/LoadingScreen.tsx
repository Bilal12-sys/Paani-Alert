import logoImg from '../assets/flonix-logo-nobg.png'

export default function LoadingScreen() {
  return (
    <div className="loader-overlay" role="status" aria-live="polite" aria-label="Loading latest reports">
      <div className="loader-card">
        <img src={logoImg} alt="" className="loader-logo-img" />
        <span className="loader-spinner" aria-hidden="true" />
        <span>Loading latest reports</span>
      </div>
    </div>
  )
}
