import { useRef } from 'react'
import { FiArrowUpRight, FiDroplet, FiMap, FiRadio, FiZap } from 'react-icons/fi'
import { Link } from 'react-router-dom'
import logoImg from '../assets/flonix-logo-nobg.png'
import { usePageMotion } from '../hooks/usePageMotion'
import './AboutPage.css'

const pillars = [
  { icon: FiMap, number: '01', title: 'A clearer city view', text: 'Find nearby leaks, flooding and water updates on one live map.' },
  { icon: FiRadio, number: '02', title: 'Local voices, visible', text: 'Community reports bring street level context to the issues that matter.' },
  { icon: FiZap, number: '03', title: 'Updates that move', text: 'Follow each report from the first alert through to a resolution.' },
]

const tech = ['React + TypeScript', 'Leaflet maps', 'GSAP motion', 'Local-first data']

export default function AboutPage() {
  const pageRef = useRef<HTMLElement>(null)
  usePageMotion(pageRef)

  return <main ref={pageRef} className="about-page">
    <section className="about-hero-v2" data-animate>
      <div className="about-hero-copy">
        <span className="about-kicker"><i /> COMMUNITY WATER WATCH <span>·</span> KARACHI</span>
        <h1>Water issues<br />{' '}<em>deserve to be seen.</em></h1>
        <p>Paani Alert gives Karachi a simple, shared view of what’s happening with water in our neighbourhoods — so people can stay informed and help make the next step clearer.</p>
        <div className="about-hero-meta"><span><FiDroplet /> Built around the city we share</span><span className="about-meta-divider" /><span>PAANI ALERT <b>2026</b></span></div>
      </div>
      <div className="about-brand-art" aria-label="Paani Alert logo">
        <div className="about-orbit orbit-one" /><div className="about-orbit orbit-two" />
        <div className="about-logo-disc"><img src={logoImg} alt="Paani Alert" /></div>
        <span className="orbit-label label-north">KARACHI <i>24.86° N</i></span>
        <span className="orbit-label label-east">WATER <i>IS EVERYONE’S</i></span>
        <span className="orbit-dot dot-a" /><span className="orbit-dot dot-b" /><span className="orbit-dot dot-c" />
        <span className="art-caption">A little more connected.<br />A lot more informed.</span>
      </div>
    </section>

    <section className="about-pillars" aria-label="What Paani Alert does">
      {pillars.map(({ icon: Icon, number, title, text }) => <article className="about-pillar" key={number} data-animate-card>
        <div className="pillar-top"><span className="pillar-icon"><Icon /></span><span className="pillar-number">{number}</span></div>
        <h2>{title}</h2><p>{text}</p><span className="pillar-rule" />
      </article>)}
    </section>

    <section className="about-bottom" data-animate>
      <div className="about-note"><span className="about-kicker">DESIGNED FOR REAL LIFE</span><p>Clear information. Calm design. A tool that feels at home on any screen.</p></div>
      <div className="about-tech"><span className="about-kicker">THE CLIENT TOOLKIT</span><div className="tech-chips">{tech.map(item => <span key={item}>{item}</span>)}</div></div>
      <Link className="about-back-link" to="/">Explore live map <FiArrowUpRight /></Link>
    </section>
  </main>
}
