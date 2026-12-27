import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { BrandLogo, Icon } from '../lib/icons'
import { useApp } from '../context/AppContext'
import { t } from '../lib/i18n'
import AiAssistant from './AiAssistant'

export default function Layout() {
  const loc = useLocation()
  const { state } = useApp()
  const [aiOpen, setAiOpen] = useState(false)
  const home = loc.pathname === '/'
  const bleed = home || loc.pathname === '/arena'
  const lang = state.settings?.language || 'en'
  const tabs = [
    { to: '/', label: t(lang, 'tab_home'), icon: 'home', end: true },
    { to: '/lab', label: t(lang, 'tab_lab'), icon: 'scan' },
    { to: '/train', label: t(lang, 'tab_train'), icon: 'dumbbell' },
    { to: '/arena', label: t(lang, 'tab_arena'), icon: 'users' },
    { to: '/settings', label: t(lang, 'tab_settings'), icon: 'gear' },
  ]

  const homeActive =
    loc.pathname === '/' ||
    loc.pathname.startsWith('/progress') ||
    loc.pathname.startsWith('/coach') ||
    loc.pathname.startsWith('/library')

  return (
    <div className={`app-shell ${bleed ? 'is-home' : ''}`}>
      <header className="app-nav">
        <BrandLogo compact />
        <div className="app-nav-actions">
          <button type="button" className="ai-nav-button" onClick={() => setAiOpen(true)} aria-label="Open AI training assistant">
            <Icon name="spark" size={18} />
          </button>
          <NavLink to="/settings" className="nav-profile" aria-label="Your profile">
            {(state.profile?.name || 'A').trim().slice(0, 1).toUpperCase()}
          </NavLink>
        </div>
      </header>
      <main className="main" id="main-content">
        <Outlet />
      </main>
      <AiAssistant open={aiOpen} onClose={() => setAiOpen(false)} />
      <nav className="tabbar" aria-label="Main navigation">
        {tabs.map((tab) => {
          const active = tab.end
            ? homeActive
            : loc.pathname.startsWith(tab.to)
          return (
            <NavLink key={tab.to} to={tab.to} end={tab.end} className={active ? 'active' : ''}>
              <Icon name={tab.icon} size={22} />
              {tab.label}
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
