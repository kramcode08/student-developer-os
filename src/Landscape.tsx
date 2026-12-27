import { memo, useEffect, useRef } from 'react'

// Deterministic vector landscape. All geometry is drawn locally.
export const Landscape = memo(function Landscape() {
  const scene = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const element = scene.current!
    const resize = new ResizeObserver(
      ([
        {
          contentRect: { width, height },
        },
      ]) => {
        if (width) element.style.setProperty('--aspect', String(height / 200 / (width / 840)))
      },
    )
    resize.observe(element)
    return () => resize.disconnect()
  }, [])
  let seed = 812
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function ridge(values: number[], color: string, rough: number, trees = 0) {
    const step = 840 / (values.length - 1)
    const height = (x: number) => {
      const i = Math.min(Math.floor(x / step), values.length - 2)
      return (
        values[i] +
        (values[i + 1] - values[i]) * (x / step - i) +
        Math.sin(x / 9) * rough * 0.38 +
        Math.sin(x / 3.8) * rough * 0.18
      )
    }
    let path = 'M0 200'
    for (let x = 0; x <= 840; x += 2)
      path += 'L' + x + ' ' + (height(x) + random() * rough).toFixed(1)
    path += 'V200Z'
    const pines = []
    if (trees)
      for (let x = 0; x < 840; x += 1 + random() * trees * 0.14) {
        const y = height(x) + 4
        const size = trees * (0.2 + random() ** 3) * (0.2 + Math.min(1, Math.abs(x - 556) / 230))
        pines.push(
          <use
            key={x}
            href="#pine"
            transform={'translate(' + x + ' ' + y + ') scale(' + size / 100 + ')'}
          />,
        )
      }
    return (
      <g fill={color}>
        <path d={path} />
        {pines}
      </g>
    )
  }
  return (
    <svg
      ref={scene}
      className="landscape"
      viewBox="0 0 840 200"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#211c46" />
          <stop offset=".43" stopColor="#6656a8" />
          <stop offset=".75" stopColor="#c091cf" />
          <stop offset="1" stopColor="#8363af" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="#ffd3ee" stopOpacity=".65" />
          <stop offset="1" stopColor="#dc94ff" stopOpacity="0" />
        </radialGradient>

        <path
          id="pine"
          d="M0 -100 -4 -77 -2 -79 -9 -63 -5 -66 -13 -48 -8 -52 -18 -31 -10 -35 -23 -11 -13 -14 -25 0H22L13 -14 21 -11 10 -36 17 -32 7 -52 12 -48 5 -66 8 -63 2 -79 4 -77Z"
        />
      </defs>
      <path fill="url(#sky)" d="M0 0h840v200H0z" />
      <ellipse fill="url(#halo)" cx="583" cy="94" rx="273" ry="132" />
      {Array.from({ length: 123 }, (_, i) => {
        const x = random() * 840,
          y = random() * 111
        return i % 17 ? (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={random() * 0.9 + 0.28}
            fill="white"
            opacity={random() * 0.75 + 0.15}
          />
        ) : (
          <path
            key={i}
            transform={'translate(' + x + ' ' + y + ')'}
            fill="#fff"
            opacity=".8"
            d="M0 -3 .6 -.6 3 0 .6 .6 0 3 -.6 .6 -3 0 -.6 -.6Z"
          />
        )
      })}
      <g style={{ transformOrigin: '583px 75px', transform: 'scaleX(var(--aspect,1))' }}>
        <circle fill="#fff0eb" cx="583" cy="75" r="23" />
        <circle fill="#feedff" opacity=".09" cx="583" cy="75" r="31" />
      </g>
      <path d="m414 46 64 -24 -61 25zM690 56l34 -12 -31 13Z" fill="#fff5fc" opacity=".7" />
      {Array.from({ length: 17 }, (_, i) => (
        <ellipse
          key={i}
          cx={random() * 840}
          cy={80 + random() * 45}
          rx={random() * 78}
          ry={random() * 1.5}
          fill="#f8c6e6"
          opacity=".14"
        />
      ))}
      {ridge([70, 80, 69, 93, 86, 114, 83, 103, 93, 122, 106, 84, 96, 74, 110, 115], '#8166ad', 5)}
      {ridge(
        [86, 102, 84, 108, 112, 100, 119, 82, 98, 117, 127, 111, 101, 71, 95, 70, 77],
        '#594b91',
        6,
      )}
      {ridge(
        [123, 90, 99, 119, 86, 106, 77, 102, 128, 137, 149, 137, 117, 105, 95, 78, 71],
        '#403873',
        4,
        10,
      )}
      {ridge(
        [86, 102, 70, 91, 109, 117, 101, 124, 132, 157, 166, 154, 136, 129, 106, 93, 77],
        '#2a2858',
        3,
        20,
      )}
      <path d="M470 158H681L800 200H366Z" fill="#7868ac" />
      <path
        d="m503 160 107 1 -43 2 22 4 -49 4 41 3 -82 9 72 -5 -12 9 39 13h-93l29 -13 -35 -4 65 -9 -35 -4 45 -5Z"
        fill="#d1a6dc"
        opacity=".68"
      />
      {ridge(
        [109, 98, 130, 97, 102, 120, 109, 144, 155, 169, 177, 211, 167, 153, 139, 129, 113],
        '#1b1b3b',
        2,
        32,
      )}
      {ridge(
        [157, 120, 104, 127, 147, 143, 152, 158, 181, 193, 214, 222, 191, 173, 165, 147, 136],
        '#101126',
        2,
        65,
      )}
      <g fill="#101126">
        {[
          [810, 170, 147],
          [766, 175, 109],
          [735, 177, 73],
          [670, 190, 47],
          [300, 173, 103],
          [345, 180, 79],
          [398, 186, 54],
        ].map(([x, y, h]) => (
          <use
            href="#pine"
            key={x}
            transform={'translate(' + x + ' ' + y + ') scale(' + h / 100 + ')'}
          />
        ))}
      </g>
    </svg>
  )
})
