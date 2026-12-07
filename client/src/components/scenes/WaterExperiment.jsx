const captions = [
  'Bezbjedna voda za piće',
  'Hlađenje: voda prelazi u led',
  'Toplota: led prelazi u vodu',
  'Toplota: voda isparava',
  'Kapljice iz oblaka padaju kao kiša',
  'Voda teče prema nižim mjestima',
  'Zatvorena slavina štedi vodu',
  'Otpad pripada kanti, a ne rijeci',
  'Voda pomaže biljci da živi',
  'More sadrži rastvorene soli',
]

function Drops({ className = '', x = 0, y = 0 }) {
  return (
    <g
      className={className}
      transform={`translate(${x} ${y})`}
      fill="#42c9f5"
      stroke="#d5fbff"
      strokeWidth="1.2"
    >
      <path d="M0 0 Q-12 16 0 20 Q12 16 0 0Z" />
      <path d="M22 12 Q12 27 22 30 Q32 27 22 12Z" />
      <path d="M44 0 Q32 16 44 20 Q56 16 44 0Z" />
    </g>
  )
}

function Glass({ children }) {
  return (
    <g>
      <path
        d="M125 24 L138 117 Q180 128 222 117 L235 24Z"
        fill="#e5fbff"
        fillOpacity=".55"
        stroke="#c8f9ff"
        strokeWidth="4"
      />
      {children}
      <ellipse
        cx="180"
        cy="24"
        rx="55"
        ry="10"
        fill="none"
        stroke="#e6fcff"
        strokeWidth="4"
      />
      <path
        d="M138 36 L145 103"
        stroke="white"
        strokeWidth="5"
        strokeLinecap="round"
        opacity=".8"
      />
    </g>
  )
}

function Ice({ className = '' }) {
  return (
    <g
      className={className}
      fill="url(#wok-mila-ice)"
      stroke="#dffbff"
      strokeWidth="2"
    >
      <path d="M151 53 L184 45 L209 60 L207 95 L174 108 L149 92Z" />
      <path d="M151 53 L174 69 L209 60 M174 69 L174 108" fill="none" />
      <path d="M178 35 L198 29 L216 41 L214 62 L195 69 L177 56Z" opacity=".9" />
    </g>
  )
}

function Cloud() {
  return (
    <g fill="url(#wok-mila-cloud)" stroke="#eafaff" strokeWidth="2">
      <path d="M120 60 C95 35 129 18 148 28 C153 5 190 3 205 25 C237 7 266 36 248 57 C242 68 130 70 120 60Z" />
    </g>
  )
}

function Sun() {
  return (
    <g
      transform="translate(272 23)"
      fill="#ffd850"
      stroke="#ffd850"
      strokeWidth="3"
    >
      <circle r="17" />
      <path
        d="M0 -27V-21 M0 21V27 M-27 0H-21 M21 0H27 M-19 -19L-15 -15 M19 19L15 15 M19 -19L15 -15 M-19 19L-15 15"
        strokeLinecap="round"
      />
    </g>
  )
}

export default function WaterExperiment({ position }) {
  let scene
  switch (position) {
    case 1:
      scene = (
        <Glass>
          <path
            className="mila-fill"
            d="M132 49 Q180 58 228 49 L221 116 Q180 126 139 116Z"
            fill="url(#wok-mila-blue)"
          />
        </Glass>
      )
      break
    case 2:
      scene = (
        <>
          <Glass>
            <path
              className="mila-vanish"
              d="M132 53 Q180 62 228 53 L221 116 Q180 126 139 116Z"
              fill="url(#wok-mila-blue)"
            />
            <Ice className="mila-appear" />
          </Glass>
          <g className="mila-frost" fill="#d7fbff" fontSize="26">
            <text x="105" y="40">
              ❄
            </text>
            <text x="239" y="80">
              ❄
            </text>
          </g>
        </>
      )
      break
    case 3:
      scene = (
        <>
          <Sun />
          <Glass>
            <path
              className="mila-fill"
              d="M132 78 Q180 87 228 78 L221 116 Q180 126 139 116Z"
              fill="url(#wok-mila-blue)"
            />
            <Ice className="mila-melt" />
          </Glass>
        </>
      )
      break
    case 4:
      scene = (
        <>
          <Sun />
          <ellipse
            className="mila-puddle"
            cx="175"
            cy="112"
            rx="68"
            ry="15"
            fill="url(#wok-mila-blue)"
          />
          <g
            className="mila-vapor"
            fill="none"
            stroke="#e4f9ff"
            strokeWidth="5"
            strokeLinecap="round"
          >
            <path
              d="M145 94Q125 80 145 60T145 22 M182 95Q162 80 182 60T182 22 M219 94Q199 80 219 60T219 22"
              strokeDasharray="8 8"
            />
          </g>
        </>
      )
      break
    case 5:
      scene = (
        <>
          <Cloud />
          <g className="mila-rain">
            <Drops x={135} y={68} />
            <Drops x={188} y={77} />
          </g>
          <ellipse
            cx="181"
            cy="122"
            rx="68"
            ry="10"
            fill="url(#wok-mila-blue)"
          />
        </>
      )
      break
    case 6:
      scene = (
        <>
          <path
            d="M67 29 L285 119 H67Z"
            fill="#76b843"
            stroke="#477b2b"
            strokeWidth="3"
          />
          <path
            d="M83 29 Q160 64 282 114"
            stroke="#31bff1"
            strokeWidth="15"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M83 29 Q160 64 282 114"
            stroke="#e4faff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="14 14"
            fill="none"
            className="mila-flow"
          />
          <path
            d="M270 96 L288 117 L263 119"
            fill="none"
            stroke="#e4faff"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      )
      break
    case 7:
      scene = (
        <>
          <path
            d="M112 109V47 Q112 27 133 27H220 Q244 27 244 52V61H220V52H136V109Z"
            fill="#b7d4df"
            stroke="#557c91"
            strokeWidth="4"
          />
          <path
            d="M166 27V11 M148 11H184"
            stroke="#d89b44"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <g className="mila-stop-water">
            <Drops x={210} y={66} />
          </g>
          <path
            d="M198 120Q220 128 264 120"
            fill="none"
            stroke="#98e5ff"
            strokeWidth="4"
          />
        </>
      )
      break
    case 8:
      scene = (
        <>
          <path
            d="M56 100 Q86 88 116 100T176 100T236 100L236 124H56Z"
            fill="url(#wok-mila-blue)"
          />
          <path
            d="M253 52H306L300 119H259Z"
            fill="#80b34b"
            stroke="#3e7a31"
            strokeWidth="3"
          />
          <rect x="248" y="45" width="64" height="10" rx="4" fill="#4f873b" />
          <g
            className="mila-litter"
            fill="#e7b54d"
            stroke="#895d32"
            strokeWidth="2"
          >
            <rect
              x="114"
              y="81"
              width="23"
              height="12"
              rx="2"
              transform="rotate(-14 126 87)"
            />
            <path d="M146 77H160V95H146Z" fill="#e5faff" />
          </g>
        </>
      )
      break
    case 9:
      scene = (
        <>
          <path
            d="M145 86 H215 L205 126 H155Z"
            fill="#c47736"
            stroke="#874922"
            strokeWidth="3"
          />
          <path d="M150 85H210" stroke="#603b1e" strokeWidth="8" />
          <g
            className="mila-grow"
            fill="#81c74c"
            stroke="#407b2c"
            strokeWidth="3"
          >
            <path d="M180 85V31 M180 64Q140 28 133 53Q145 80 180 69 M180 50Q212 14 230 37Q221 67 180 57" />
          </g>
          <g className="mila-rain">
            <Drops x={126} y={9} />
          </g>
        </>
      )
      break
    default:
      scene = (
        <>
          <path
            d="M54 59Q78 47 102 59T150 59V116H54Z"
            fill="url(#wok-mila-blue)"
            stroke="#d0f7ff"
            strokeWidth="2"
          />
          <g fill="#fff" opacity=".7">
            <circle cx="78" cy="85" r="2" />
            <circle cx="106" cy="96" r="2" />
            <circle cx="126" cy="75" r="2" />
          </g>
          <path
            d="M212 44H282L273 115H221Z"
            fill="#d7f8ff"
            stroke="#f1fdff"
            strokeWidth="3"
          />
          <path d="M218 74H276L272 115H222Z" fill="url(#wok-mila-blue)" />
          <g
            fill="#fff3cd"
            stroke="#80562d"
            strokeWidth=".7"
            fontSize="13"
            textAnchor="middle"
            fontWeight="bold"
          >
            <text x="102" y="37">
              MORE
            </text>
            <text x="247" y="37">
              PITKA VODA
            </text>
          </g>
        </>
      )
  }
  return (
    <span className="garden-water-workshop__experiment">
      <svg viewBox="0 0 360 140" role="img" aria-label={captions[position - 1]}>
        <defs>
          <linearGradient id="wok-mila-blue" x2="0" y2="1">
            <stop stopColor="#99f5ff" />
            <stop offset="1" stopColor="#137dbf" />
          </linearGradient>
          <linearGradient id="wok-mila-ice" x2="1" y2="1">
            <stop stopColor="#d8fbff" />
            <stop offset="1" stopColor="#429bd5" />
          </linearGradient>
          <linearGradient id="wok-mila-cloud" x2="0" y2="1">
            <stop stopColor="#fff" />
            <stop offset="1" stopColor="#9db8d8" />
          </linearGradient>
        </defs>
        {scene}
      </svg>
      <span>{captions[position - 1]}</span>
    </span>
  )
}
