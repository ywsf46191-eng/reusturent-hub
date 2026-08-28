import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FiArrowLeft,
  FiClock,
  FiDollarSign,
  FiGift,
  FiSearch,
  FiStar,
} from 'react-icons/fi'
import { EmptyState } from '../../components/ui'

function PlaceImage({ src, name }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <span className="browse-card-fallback" aria-hidden>
        {name?.trim()?.charAt(0) || '\u2022'}
      </span>
    )
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}

function sortPlaces(list, sortBy) {
  const copy = [...list]
  if (sortBy === 'rating') return copy.sort((a, b) => b.rating - a.rating)
  if (sortBy === 'fee') return copy.sort((a, b) => a.fee - b.fee)
  if (sortBy === 'time') {
    return copy.sort((a, b) => {
      const aMin = parseInt(a.time, 10) || 999
      const bMin = parseInt(b.time, 10) || 999
      return aMin - bMin
    })
  }
  return copy
}

export function PlaceListing({
  title,
  subtitle,
  items,
  categories,
  searchPlaceholder,
  linkPrefix,
  promo,
  showBackLink = false,
  backTo = '/app',
  backLabel = '\u2190 \u0627\u0644\u0639\u0648\u062f\u0629',
  cardMode = 'brand',
  resultsTitle = '\u0627\u0644\u0623\u0633\u0645\u0627\u0621 \u0627\u0644\u0645\u062a\u0627\u062d\u0629',
}) {
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('rating')

  const safeText = (value, fallback) => {
    if (typeof value !== 'string') return fallback
    const trimmed = value.trim()
    if (!trimmed) return fallback
    if (/[?\uFFFD]{3,}/.test(trimmed)) return fallback
    return trimmed
  }

  const availableCategories = useMemo(() => {
    const ids = new Set(
      items.flatMap((item) => [item.categoryId, item.cuisineType].filter(Boolean))
    )
    return categories.filter((c) => c.id === 'all' || ids.has(c.id))
  }, [categories, items])

  useEffect(() => {
    if (!availableCategories.find((c) => c.id === category)) {
      setCategory('all')
    }
  }, [availableCategories, category])

  const list = useMemo(() => {
    const filtered = items.filter((r) => {
      const placeCuisine = r.categoryId || r.cuisineType
      const byCat = category === 'all' || placeCuisine === category
      const byQuery =
        !query.trim() ||
        r.name.includes(query.trim()) ||
        (r.category || '').includes(query.trim())
      return byCat && byQuery
    })
    return sortPlaces(filtered, sortBy)
  }, [items, category, query, sortBy])

  const subtitleText = safeText(
    subtitle,
    '\u0645\u0631\u062D\u0628\u0627 \u0628\u0643 \u0641\u064A \u062A\u062C\u0631\u0628\u0629 \u0637\u0639\u0627\u0645 \u0623\u0633\u0647\u0644'
  )
  const featuredImages = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.image).filter(Boolean)))
    return unique.slice(0, 4)
  }, [items])

  return (
    <div className="browse-page">
      {showBackLink && (
        <Link to={backTo} className="back-link browse-back">
          <FiArrowLeft aria-hidden />
          {backLabel}
        </Link>
      )}

      <section className="browse-hero">
        <div className="browse-hero-content">
          <div className="browse-eyebrow">
            <span className="browse-eyebrow-dot" />
            {subtitleText}
          </div>
          <h1 className="browse-title">{title}</h1>
          <p className="browse-hero-copy">
            {
              '\u0627\u0643\u062A\u0634\u0641 \u0623\u0641\u0636\u0644 \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0642\u0631\u064A\u0628\u0629 \u0645\u0646\u0643 \u0648\u0627\u062E\u062A\u0631 \u0648\u062C\u0628\u062A\u0643 \u0628\u0633\u0647\u0648\u0644\u0629.'
            }
          </p>

          <label className="browse-search">
            <FiSearch aria-hidden />
            <input
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" className="browse-clear" onClick={() => setQuery('')}>
                {'\u00d7'}
              </button>
            )}
          </label>

          {promo && (
            <div className="browse-promo-chip">
              <span className="browse-promo-icon"><FiGift aria-hidden /></span>
              <span>{promo}</span>
            </div>
          )}
        </div>

        <div className="browse-hero-visual" aria-hidden>
          <span className="browse-orbit browse-orbit-one" />
          <span className="browse-orbit browse-orbit-two" />
          <div className="browse-featured-photo">
            {featuredImages.length <= 1 ? (
              <img src={featuredImages[0] || items[0]?.image} alt="" className="browse-featured-slide-single" />
            ) : (
              featuredImages.map((src, idx) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  className="browse-featured-slide"
                  onError={(e) => {
                    e.currentTarget.style.visibility = 'hidden'
                  }}
                  style={{
                    animationDelay: `${idx * 2.8}s`,
                    animationDuration: `${featuredImages.length * 2.8}s`,
                  }}
                />
              ))
            )}
          </div>
          <div className="browse-hero-stat">
            <FiStar aria-hidden />
            <strong>{items[0]?.rating || '4.8'}</strong>
            <span>{'\u0627\u062E\u062A\u064A\u0627\u0631\u0627\u062A \u0645\u0645\u064A\u0632\u0629'}</span>
          </div>
        </div>
      </section>

      <section className="browse-control-panel">
        <div className="browse-control-head">
          <div>
            <span className="browse-section-kicker">
              {'\u0627\u0633\u062A\u0643\u0634\u0641 \u0627\u0644\u0622\u0646'}
            </span>
            <h2>{'\u0627\u062E\u062A\u0631 \u062D\u0633\u0628 \u0645\u0632\u0627\u062C\u0643'}</h2>
          </div>
        <div className="browse-sort" role="group" aria-label={'\u062a\u0631\u062a\u064a\u0628'}>
          {[
            ['rating', '\u0627\u0644\u062a\u0642\u064a\u064a\u0645', FiStar],
            ['fee', '\u0627\u0644\u0631\u0633\u0648\u0645', FiDollarSign],
            ['time', '\u0627\u0644\u0623\u0633\u0631\u0639', FiClock],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              className={`sort-chip${sortBy === id ? ' active' : ''}`}
              onClick={() => setSortBy(id)}
              aria-pressed={sortBy === id}
            >
              <Icon aria-hidden />
              {label}
            </button>
          ))}
        </div>
        </div>

        <div className="browse-categories" role="tablist">
          {availableCategories.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={category === c.id}
              className={`cat-chip${category === c.id ? ' active' : ''}`}
              onClick={() => setCategory(c.id)}
            >
              <span className="cat-chip-name">{c.name}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="browse-results-head">
        <div>
          <span className="browse-section-kicker">
            {'\u0627\u062e\u062a\u0631 \u062b\u0645 \u062a\u0635\u0641\u062d \u0627\u0644\u0623\u0642\u0633\u0627\u0645 \u0648\u0627\u0644\u0623\u0635\u0646\u0627\u0641'}
          </span>
          <h2>
            {query
              ? `\u0646\u062a\u0627\u0626\u062c \u0627\u0644\u0628\u062d\u062b \u0639\u0646 \u00ab${query}\u00bb`
              : resultsTitle}
          </h2>
        </div>
        <span className="browse-count">
          <strong>{list.length}</strong> {'\u0646\u062a\u064a\u062c\u0629'}
        </span>
      </div>

      {list.length === 0 ? (
        <EmptyState text={'\u0644\u0627 \u062a\u0648\u062c\u062f \u0646\u062a\u0627\u0626\u062c \u0645\u0637\u0627\u0628\u0642\u0629 \u0644\u0628\u062d\u062b\u0643'} />
      ) : (
        <div className={`browse-grid${cardMode === 'brand' ? ' browse-grid-brand' : ''}`}>
          {list.map((r) => {
            const logo = r.logoUrl || r.logo || r.image
            return (
              <Link key={r.id} to={`${linkPrefix}/${r.id}`} className={`browse-card${cardMode === 'brand' ? ' browse-card-brand' : ''}`}>
                {cardMode === 'brand' ? (
                  <>
                    <span className="browse-card-arrow browse-card-arrow-corner" aria-hidden>
                      <FiArrowLeft />
                    </span>
                    <div className="browse-card-logo-wrap">
                      <PlaceImage src={logo} name={r.name} />
                    </div>
                    <div className="browse-card-body browse-card-body-brand">
                      <strong className="browse-card-name">{r.name}</strong>
                      {r.category && <span className="browse-card-cat">{r.category}</span>}
                      <div className="browse-card-meta browse-card-meta-brand">
                        {r.rating != null && (
                          <span>
                            <FiStar aria-hidden /> {r.rating}
                          </span>
                        )}
                        {r.time && (
                          <span>
                            <FiClock aria-hidden /> {r.time}
                          </span>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="browse-card-media">
                      <PlaceImage src={r.image} name={r.name} />
                      <span className="browse-card-shade" aria-hidden />
                      {r.badge && <span className="browse-card-badge">{r.badge}</span>}
                      <span className="browse-card-rating">
                        <FiStar aria-hidden /> {r.rating}
                      </span>
                    </div>
                    <div className="browse-card-body">
                      <div className="browse-card-title-row">
                        <div>
                          <strong className="browse-card-name">{r.name}</strong>
                          <span className="browse-card-cat">{r.category}</span>
                        </div>
                        <span className="browse-card-arrow"><FiArrowLeft aria-hidden /></span>
                      </div>
                      <div className="browse-card-meta">
                        <span>
                          <FiClock aria-hidden /> {r.time}
                        </span>
                        <span>
                          <FiDollarSign aria-hidden /> {r.fee} {'\u0634\u064a\u0643\u0644'}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
