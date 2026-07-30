const FLOAT_IMAGES = [
  'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&q=80',
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
  'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80',
  'https://images.unsplash.com/photo-1529042410799-b00af85a0840?w=600&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
]

export function AnimatedBackground() {
  return (
    <div className="ambient-bg" aria-hidden>
      <div className="ambient-gradient" />
      <div className="ambient-fire" />
      <div className="ambient-fire ambient-fire-2" />
      <div className="ambient-smoke ambient-smoke-1" />
      <div className="ambient-smoke ambient-smoke-2" />
      <div className="ambient-smoke ambient-smoke-3" />
      <div className="ambient-steam ambient-steam-1" />
      <div className="ambient-steam ambient-steam-2" />
      <div className="ambient-steam ambient-steam-3" />
      {FLOAT_IMAGES.map((src, index) => (
        <div
          key={src}
          className={`ambient-float ambient-float-${index + 1}`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
      <div className="ambient-embers">
        {Array.from({ length: 12 }).map((_, index) => (
          <span key={index} className={`ember ember-${index + 1}`} />
        ))}
      </div>
      <div className="ambient-vignette" />
    </div>
  )
}
