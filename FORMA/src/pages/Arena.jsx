import { Link } from 'react-router-dom'
import { ATHLETES, FEED } from '../data/community'
import { Icon } from '../lib/icons'
import { useApp } from '../context/AppContext'

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function kindIcon(kind) {
  if (kind === 'duel') return 'live'
  if (kind === 'streak') return 'flame'
  if (kind === 'score') return 'target'
  return 'spark'
}

function collapseBattles(battles = []) {
  const groups = []
  for (const battle of battles) {
    const key = `${battle.result}|${battle.opponent}`
    const last = groups[groups.length - 1]
    if (last && last.key === key) {
      last.count += 1
      last.score = battle.score
      last.at = battle.at
    } else {
      groups.push({ key, count: 1, ...battle })
    }
  }
  return groups.slice(0, 3).map((group) => ({
    id: `battle-${group.at}`,
    user: 'You',
    action: group.count > 1
      ? `${group.result} vs ${group.opponent} · ${group.count} bouts`
      : `${group.result} vs ${group.opponent} · ${group.score}`,
    time: 'now',
    kind: 'duel',
  }))
}

export default function Arena() {
  const { state } = useApp()
  const battles = state.battles || []
  const isPreview = battles.length === 0
  const ranked = [...ATHLETES].sort((a, b) => b.score - a.score)
  const opponent = ranked[0]
  const latestScore = Number(battles[0]?.score)
  const yourScore = Number.isFinite(latestScore) ? latestScore : 88
  const activity = [...collapseBattles(battles), ...FEED].slice(0, 4)

  return (
    <div className="page arena-page arena-v2">
      <header className="arena-v2-head">
        <div>
          <p className="kicker">Competitive form</p>
          <h2 className="display">Hold your form under pressure.</h2>
        </div>
        <p>Live head-to-head scoring for movement quality, control, and consistency.</p>
      </header>

      <section className="arena-match-card">
        <div className="arena-match-photo" aria-hidden="true" />
        <div className="arena-match-shade" />
        <div className="arena-match-top">
          <span className="arena-live-pill"><i /> Live studio</span>
          {isPreview && <span className="arena-preview-pill">Preview</span>}
        </div>
        <div className="arena-match-body">
          <div className="arena-player">
            <span className="arena-player-avatar you"><Icon name="body" size={18} /></span>
            <div><small>You</small><strong>{yourScore}</strong></div>
          </div>
          <div className="arena-versus"><span>VS</span><i /></div>
          <div className="arena-player opponent">
            <div><small>{opponent.name.split(' ')[0]}</small><strong>{opponent.score}</strong></div>
            <span className="arena-player-avatar">{initials(opponent.name)}</span>
          </div>
        </div>
        <Link to="/arena/live" className="arena-enter">
          <span><b>Enter live duel</b><small>Camera-to-camera form scoring</small></span>
          <Icon name="chevron" size={18} />
        </Link>
      </section>

      <section className="arena-stat-strip" aria-label="Your arena statistics">
        <div><span>Rank</span><b>#12</b></div>
        <div><span>Best form</span><b>91</b></div>
        <div><span>Win streak</span><b>6</b></div>
      </section>

      <section className="arena-section arena-board">
        <div className="arena-section-head">
          <div><p className="kicker">Weekly board</p><h3>Cleanest movement</h3></div>
          {isPreview && <span>Demo data</span>}
        </div>
        <div className="arena-rank-list">
          {ranked.slice(0, 4).map((athlete, index) => (
            <article className="arena-rank-row" key={athlete.id}>
              <span className={`arena-rank-number rank-${index + 1}`}>{index + 1}</span>
              <span className="arena-rank-avatar">{initials(athlete.name)}</span>
              <div className="arena-rank-copy">
                <b>{athlete.name}</b>
                <p>{athlete.focus} · {athlete.streak} day streak</p>
              </div>
              <strong>{athlete.score}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="arena-section arena-activity">
        <div className="arena-section-head">
          <div><p className="kicker">Room pulse</p><h3>Recent activity</h3></div>
          <Icon name="live" size={18} />
        </div>
        <div className="arena-feed-list">
          {activity.map((item) => (
            <article className="arena-feed-row" key={item.id}>
              <span className={`arena-feed-icon is-${item.kind}`}>
                {item.user === 'You' ? <Icon name={kindIcon(item.kind)} size={15} /> : initials(item.user)}
              </span>
              <div><b>{item.user}</b><p>{item.action}</p></div>
              <time>{item.time}</time>
            </article>
          ))}
        </div>
      </section>

      <section className="arena-rules">
        <div className="arena-rules-mark"><Icon name="target" size={19} /></div>
        <div>
          <p className="kicker">How you win</p>
          <h3>Quality beats load.</h3>
          <p>Depth, tracking, brace, and control decide every round.</p>
        </div>
        <Link to="/arena/live" aria-label="Start a duel"><Icon name="chevron" size={18} /></Link>
      </section>
    </div>
  )
}
