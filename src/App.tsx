import '@fontsource/anton/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-700.css'
import { useState } from 'react'
import Artwork from './Artwork'
import ProjectPrint from './rave/ProjectPrint'
import { projects, profile } from './projects'
import { MotionContext, useMotionPreference } from './motion'
import './rave/prints.css'
import './rave/rave.css'

function Arrow({ direction = 'out' }: { direction?: 'down' | 'out' | 'up' }) {
  return (
    <svg className={`rv-arrow rv-${direction}`} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
      <path d="M2 12h19m-9-9 9 9-9 9" />
    </svg>
  )
}

function Emblem() {
  return (
    <svg className="rv-emblem" viewBox="-44 -23 88 46" fill="none" stroke="currentColor"
      strokeWidth="2.6" aria-hidden="true">
      <g transform="rotate(-15) skewX(-12)">
        <ellipse rx="30" ry="17" />
        <ellipse rx="16" ry="17" />
        <path d="M0-17v34M-30 0h60M-25-9h50M-25 9h50" />
        <path d="M-2-21 43 0-2 21 14 0Z" fill="currentColor" stroke="none" />
      </g>
    </svg>
  )
}

function Masthead() {
  return (
    <header className="rv-header rv-label">
      <span>{profile.name} / Portfolio</span>
      <Emblem />
      <nav aria-label="Portfolio">
        <a href="#lineup">Projects <Arrow direction="down" /></a>
        <a href={profile.github}>GitHub <Arrow /></a>
      </nav>
    </header>
  )
}

function Cover({ onToggle }: { onToggle: () => void }) {
  return (
    <section className="rv-cover" aria-labelledby="rv-name">
      <div className="rv-intro">
        <p className="rv-role rv-label">{profile.role}</p>
        <h1 id="rv-name" aria-label={profile.name}>
          {profile.name.split(' ').map(word => (
            <svg key={word} viewBox="0 0 418 180" aria-hidden="true">
              <text x="-4" y="176" textLength="406" lengthAdjust="spacingAndGlyphs" fill="currentColor">
                {word.toUpperCase()}
              </text>
            </svg>
          ))}
        </h1>
      </div>
      <div className="rv-print">
        <Artwork onToggle={onToggle} />
        <div className="rv-barcode rv-label" aria-hidden="true">ROYSTORMSTOUT</div>
        <svg className="rv-beat" viewBox="0 0 92 106" fill="none" stroke="currentColor" aria-hidden="true">
          <path d="M78 36 52 6M63 57 16 38M59 82 0 88" strokeWidth="10" />
        </svg>
      </div>
    </section>
  )
}

function Project({ project, number, visibleIndex }: { project: (typeof projects)[number]; number: number; visibleIndex: number }) {
  const { title, id, category, year, subtitle, description, bullets, link, linkLabel } = project
  const inverted = visibleIndex % 2 === 1
  return (
    <article className="rv-project" id={id} hidden={visibleIndex < 0} data-inverted={inverted} aria-labelledby={`rv-${id}`}>
      <div className="rv-meta rv-label">
        <span><b>{String(number).padStart(2, '0')}</b> {category}</span>
        <span>{year}</span>
      </div>
      <ProjectPrint id={id} inverted={inverted} />
      <div className="rv-notes">
        <h3 id={`rv-${id}`}>{title}</h3>
        <p className="rv-subtitle">{subtitle}</p>
        <p>{description}</p>
        <div className="rv-actions rv-label">
          {link && <a href={link}>{linkLabel ?? 'View project'} <Arrow /></a>}
          <details id={`contributions-${id}`}>
            <summary>
              My role<span className="rv-sr"> on {title}</span>
            </summary>
            <ul>{bullets.map(item => <li key={item}>{item}</li>)}</ul>
          </details>
        </div>
      </div>
    </article>
  )
}

const categories = ['All', ...new Set(projects.map(project => project.category))]

function Lineup() {
  const [filter, setFilter] = useState('All')
  const visible = projects.filter(project => filter === 'All' || project.category === filter)

  return (
    <section id="lineup" aria-labelledby="rv-program">
      <h2 id="rv-program">
        <a href={`#${visible[0].id}`}>
          <Arrow direction="down" /> Project lineup
          <span className="rv-stripe" aria-hidden="true" />
          <span className="rv-label">2017 — Now</span>
        </a>
      </h2>
      <div className="rv-filters rv-label" role="group" aria-label="Filter projects">
        {categories.map(category => (
          <button key={category} type="button" aria-pressed={filter === category} onClick={() => setFilter(category)}>
            {category}
          </button>
        ))}
        <span role="status">{visible.length} {visible.length === 1 ? 'project' : 'projects'}</span>
      </div>
      {projects.map((project, index) => (
        <Project key={project.id} project={project} number={index + 1} visibleIndex={visible.indexOf(project)} />
      ))}
    </section>
  )
}

export default function App() {
  const { playing, setPlaying } = useMotionPreference()
  return (
    <div className="rave" id="rave-top">
      <a className="rv-skip rv-label" href="#lineup">Skip to projects</a>
      <Masthead />
      <main>
        <MotionContext.Provider value={playing}>
          <Cover onToggle={() => setPlaying(!playing)} />
          <Lineup />
        </MotionContext.Provider>
      </main>
      <footer className="rv-footer rv-label">
        <span><Emblem />{profile.name}</span>
        <a href={profile.github}>GitHub <Arrow /></a>
        <a href="#rave-top">Back to top <Arrow direction="up" /></a>
      </footer>
    </div>
  )
}
