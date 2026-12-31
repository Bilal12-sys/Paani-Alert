import logoImg from '../assets/flonix-logo-nobg.png'

export default function LoadingScreen() {
  return (
    <div
      className="loader-overlay"
      role="status"
      aria-live="polite"
      aria-label="Loading Flonix water network"
    >
      <div className="loader-stage">
        <div className="loader-water-ring" aria-hidden="true">
          <span className="loader-ring-ripple" />
          <span className="loader-ring-spinner" />
          <span className="loader-ring-core">
            <img src={logoImg} alt="" className="loader-logo-img" />
          </span>
        </div>

        <strong className="loader-brand-name">Flonix</strong>
        <span className="loader-subtitle">Loading live Karachi water network…</span>
      </div>
    </div>
  )
}
