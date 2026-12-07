const assets = import.meta.glob('../../assets/scenes/garden/weather/*.svg', {
  eager: true,
  import: 'default',
  query: '?url',
})

const captions = [
  'Sunce osvjetljava i zagrijava Zemlju.',
  'Kišobran zadržava kišne kapljice iznad nas.',
  'Termometar pokazuje koliko je toplo ili hladno.',
  'Vazduh koji se kreće pomjera zastavu.',
  'Magla smanjuje vidljivost blizu tla.',
  'Kristali leda padaju iz oblaka kao snijeg.',
  'Tokom grmljavine uđi u čvrstu zatvorenu zgradu.',
  'Sunčeva svjetlost i kapljice vode stvaraju dugu.',
  'Slojevi odjeće zadržavaju tjelesnu toplotu.',
  'Prognoza pomaže da se pripremimo za izlet.',
]

function Picture({ name, x, y, size, className }) {
  return (
    <image
      href={assets[`../../assets/scenes/garden/weather/${name}.svg`]}
      x={x}
      y={y}
      width={size}
      height={size}
      className={className}
    />
  )
}

export default function WeatherExperiment({ position }) {
  return (
    <div className="garden-weather-workshop__experiment">
      <svg viewBox="0 0 320 140" aria-hidden="true">
        {position === 1 && (
          <>
            <Picture name="sun" x={8} y={2} size={135} />
            <g
              className="weather-reveal"
              stroke="#ffd052"
              strokeWidth="6"
              strokeLinecap="round"
            >
              <path d="M128 44L170 63M137 76L176 85M131 101L170 110" />
            </g>
            <Picture name="tree" x={185} y={15} size={120} />
          </>
        )}
        {position === 2 && (
          <>
            <Picture name="rain" x={15} y={0} size={110} />
            <g
              className="weather-fall"
              stroke="#2ba3ed"
              strokeWidth="5"
              strokeLinecap="round"
            >
              <path d="M67 82l-7 14M94 83l-7 14M235 37l-7 14M260 45l-7 14M280 65l-7 14" />
            </g>
            <Picture name="umbrella" x={105} y={15} size={126} />
          </>
        )}
        {position === 3 && (
          <>
            <Picture name="sun" x={15} y={7} size={120} />
            <rect
              x="190"
              y="10"
              width="40"
              height="103"
              rx="20"
              fill="#f4faff"
              stroke="#658ea7"
              strokeWidth="3"
            />
            <circle
              cx="210"
              cy="114"
              r="22"
              fill="#df5239"
              stroke="#f4faff"
              strokeWidth="4"
            />
            <rect
              className="weather-rise"
              x="204"
              y="28"
              width="12"
              height="86"
              rx="6"
              fill="#df5239"
            />
            <path
              d="M230 28H241M230 48H241M230 68H241M230 88H241"
              stroke="#fff"
              strokeWidth="3"
            />
            <text x="258" y="78" fill="#fff7d5" fontSize="19" fontWeight="bold">
              °C
            </text>
          </>
        )}
        {position === 4 && (
          <>
            <Picture
              name="wind"
              x={10}
              y={14}
              size={128}
              className="weather-drift"
            />
            <path
              d="M183 13V137"
              stroke="#724324"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <g className="weather-drift">
              <path
                d="M187 23Q224 4 275 32V84Q224 58 187 76Z"
                fill="#ee6544"
                stroke="#a84c31"
                strokeWidth="3"
              />
              <path
                d="M189 48Q230 33 275 56"
                stroke="#fff3cc"
                strokeWidth="8"
                fill="none"
              />
            </g>
          </>
        )}
        {position === 5 && (
          <>
            <Picture name="tree" x={22} y={7} size={125} />
            <Picture name="tree" x={175} y={7} size={125} />
            <g
              className="weather-drift"
              stroke="#e2f4ff"
              strokeWidth="15"
              strokeLinecap="round"
              opacity=".85"
            >
              <path d="M29 78H280M10 101H304M42 125H281" />
            </g>
          </>
        )}
        {position === 6 && (
          <>
            <Picture name="cloud" x={100} y={-18} size={120} />
            <g
              className="weather-fall"
              fill="#eafaff"
              stroke="#4eabd8"
              strokeWidth="1.5"
            >
              {[72, 112, 152, 192, 232].map((x, i) => (
                <circle key={x} cx={x} cy={76 + (i % 2) * 20} r="7" />
              ))}
            </g>
            <path
              d="M30 132Q80 108 160 125T290 132"
              stroke="#eefaff"
              strokeWidth="12"
              fill="none"
              strokeLinecap="round"
            />
          </>
        )}
        {position === 7 && (
          <>
            <Picture name="storm" x={2} y={0} size={130} />
            <Picture name="house" x={150} y={5} size={140} />
            <g className="weather-reveal">
              <circle
                cx="276"
                cy="27"
                r="17"
                fill="#599c32"
                stroke="#e2f9b8"
                strokeWidth="3"
              />
              <path
                d="M268 27L274 33 285 20"
                stroke="white"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          </>
        )}
        {position === 8 && (
          <>
            <Picture name="sun" x={1} y={1} size={96} />
            <Picture name="rain" x={223} y={0} size={95} />
            <Picture
              name="rainbow"
              x={83}
              y={-4}
              size={155}
              className="weather-reveal"
            />
          </>
        )}
        {position === 9 && (
          <>
            <Picture name="snow" x={5} y={10} size={120} />
            <Picture name="coat" x={172} y={4} size={138} />
            <g
              className="weather-reveal"
              fill="none"
              stroke="#ffc15b"
              strokeWidth="3"
              strokeLinecap="round"
            >
              <path d="M158 41q-16 15 0 30M151 82q-13 16 0 30M306 41q13 15 0 30" />
            </g>
          </>
        )}
        {position === 10 && (
          <>
            <Picture name="forecast" x={12} y={0} size={140} />
            <Picture
              name="umbrella"
              x={184}
              y={8}
              size={125}
              className="weather-reveal"
            />
            <path
              d="M146 70H176M166 61L176 70 166 79"
              stroke="#fff5d3"
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
      <span>{captions[position - 1]}</span>
    </div>
  )
}
