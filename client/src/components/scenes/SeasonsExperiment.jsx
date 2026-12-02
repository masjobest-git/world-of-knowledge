const names = {
  spring: 'Proljeće',
  summer: 'Ljeto',
  autumn: 'Jesen',
  winter: 'Zima',
}
const order = ['spring', 'summer', 'autumn', 'winter']
const after = [
  'spring',
  'summer',
  'autumn',
  'winter',
  'spring',
  'summer',
  'autumn',
  'winter',
]
const before = [
  'winter',
  'spring',
  'summer',
  'autumn',
  'winter',
  'spring',
  'summer',
  'autumn',
]
const captions = [
  'Pupoljci se otvaraju i drvo cvjeta.',
  'Drvo je zeleno i plodovi rastu.',
  'Listopadno drveće gubi lišće.',
  'Drvo miruje tokom zime.',
  'Zima → proljeće',
  'Proljeće → ljeto',
  'Ljeto → jesen',
  'Jesen → zima',
  'Oko početka ljeta dan je najduži.',
  'Proljeće → ljeto → jesen → zima',
]
const colors = {
  spring: '#ffabd5',
  summer: '#ffda55',
  autumn: '#e99527',
  winter: '#e9fbff',
}

export default function SeasonsExperiment({ position, picture }) {
  const season = after[position - 1]
  return (
    <div className="garden-seasons-workshop__experiment">
      <svg viewBox="0 0 420 160" aria-hidden="true">
        {position <= 8 && (
          <>
            <ellipse
              className="season-glow"
              cx="210"
              cy="139"
              rx="126"
              ry="15"
              fill="none"
              stroke="#fff6a5"
              strokeWidth="5"
            />
            <image
              className="season-before"
              href={picture(before[position - 1])}
              x="112"
              y="0"
              width="196"
              height="140"
            />
            <image
              className="season-after"
              href={picture(season)}
              x="112"
              y="0"
              width="196"
              height="140"
            />
            <g
              className="season-particle"
              fill={colors[season]}
              stroke="#fff9d7"
              strokeWidth="1"
            >
              {Array.from({ length: 14 }, (_, i) => (
                <circle
                  key={i}
                  cx={65 + ((i * 43) % 300)}
                  cy={16 + ((i * 31) % 105)}
                  r={season === 'winter' ? 3 : 4}
                />
              ))}
            </g>
          </>
        )}
        {position === 9 && (
          <>
            <rect
              x="30"
              y="10"
              width="360"
              height="140"
              rx="16"
              fill="#fff5d8"
              stroke="#c28d44"
              strokeWidth="2"
            />
            {['Zima', 'Ljeto'].map((label, i) => (
              <g key={label} transform={`translate(0 ${i * 58})`}>
                <text
                  x="43"
                  y="41"
                  fontSize="18"
                  fontWeight="bold"
                  fill="#56321b"
                >
                  {label}
                </text>
                <rect
                  x="43"
                  y="48"
                  width="334"
                  height="23"
                  rx="11"
                  fill="#284d86"
                />
                <rect
                  x="43"
                  y="48"
                  width={i === 0 ? 130 : 222}
                  height="23"
                  rx="11"
                  fill="#ffcd4f"
                />
                <text x="54" y="65" fontSize="13" fill="#513512">
                  Dan
                </text>
                <text x="327" y="65" fontSize="13" fill="white">
                  Noć
                </text>
              </g>
            ))}
          </>
        )}
        {position === 10 && (
          <>
            <rect
              x="5"
              y="13"
              width="410"
              height="134"
              rx="18"
              fill="#fff5d8"
              stroke="#c28d44"
              strokeWidth="2"
            />
            {order.map((name, i) => (
              <g key={name} transform={`translate(${10 + i * 103} 0)`}>
                <image
                  href={picture(name)}
                  x="0"
                  y="20"
                  width="92"
                  height="96"
                />
                <text
                  x="46"
                  y="130"
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="bold"
                  fill="#56321b"
                >
                  {names[name]}
                </text>
                {i < 3 && (
                  <text
                    x="94"
                    y="80"
                    textAnchor="middle"
                    fontSize="20"
                    fill="#98642f"
                  >
                    →
                  </text>
                )}
              </g>
            ))}
          </>
        )}
      </svg>
      <span>{captions[position - 1]}</span>
    </div>
  )
}
