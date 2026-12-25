import { NavLink } from 'react-router-dom'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <NavLink to="/" className="site-footer-brand">
        PAANI ALERT <i>·</i> A clearer view of Karachi
      </NavLink>
      <span className="site-footer-meta">Built with React, Leaflet, Node/Express &amp; MongoDB</span>
    </footer>
  )
}
