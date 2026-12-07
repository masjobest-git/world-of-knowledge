import { useId } from 'react'
import leaf from '../../assets/scenes/garden/plants/leaf.webp'
import roots from '../../assets/scenes/garden/plants/root.webp'
import seeds from '../../assets/scenes/garden/plants/seed.webp'
import bee from '../../assets/scenes/garden/plants/bee.webp'
import sun from '../../assets/scenes/garden/plants/sun.webp'
import basket from '../../assets/scenes/garden/plants/basket.webp'
import rake from '../../assets/scenes/garden/plants/rake.webp'
import water from '../../assets/scenes/garden/plants/water.webp'

function Tomato({ x, y, color, size = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path
        d="M0 -16C-25 -27 -35 -5 -28 15C-21 35 21 35 28 15C35 -5 24 -27 0 -16Z"
        fill={color}
        stroke="#654521"
        strokeWidth="1.1"
      />
      <ellipse
        cx="-12"
        cy="-5"
        rx="7"
        ry="10"
        fill="#fff6c8"
        opacity=".5"
        transform="rotate(35 -12 -5)"
      />
      <path
        d="M0 -15 -20 -24 -9 -12 -16 -4 0 -11 15 -4 9 -13 23 -21 2 -16 3 -28Z"
        fill="#397a26"
        stroke="#28551a"
      />
    </g>
  )
}

function Flower({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: 5 }, (_, i) => (
        <ellipse
          key={i}
          cx="0"
          cy="-8"
          rx="6"
          ry="10"
          fill="#ffdb53"
          stroke="#c68820"
          transform={`rotate(${i * 72})`}
        />
      ))}
      <circle r="5" fill="#d58c16" />
    </g>
  )
}

export default function GardenPlant({
  stage,
  inspectRoots = false,
  action = null,
}) {
  const id = useId()
  const height =
    stage < 4 ? 0 : [0, 0, 0, 0, 42, 81, 116, 155, 174, 174, 174][stage]
  const top = 257 - height
  const count = Math.min(5, Math.max(1, stage - 3))
  return (
    <svg
      className="garden-plant"
      viewBox="0 0 600 300"
      role="img"
      aria-label={
        stage === 0
          ? 'Gredica prije pripreme'
          : stage < 4
            ? 'Pripremljena zemlja i sjeme'
            : stage < 7
              ? 'Mlada biljka paradajza'
              : stage < 9
                ? 'Cvjetovi i zeleni plodovi'
                : stage === 10
                  ? 'Ubrani paradajz'
                  : 'Zreli paradajz'
      }
    >
      <defs>
        <radialGradient id={`${id}-fruit`} cx="32%" cy="24%" r="80%">
          <stop stopColor={stage >= 9 ? '#ffad5e' : '#e4ee94'} />
          <stop offset=".55" stopColor={stage >= 9 ? '#f04422' : '#85b93c'} />
          <stop offset="1" stopColor={stage >= 9 ? '#a72416' : '#39752c'} />
        </radialGradient>
      </defs>
      {stage >= 1 && stage <= 3 && (
        <g fill="none" strokeLinecap="round">
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M${170 + i * 118} 222L${136 + i * 153} 272`}
              stroke="#4d2c14"
              strokeWidth="9"
              opacity=".68"
            />
          ))}
        </g>
      )}
      {stage === 2 &&
        [0, 1, 2].map((i) => (
          <image
            key={i}
            href={seeds}
            x={140 + i * 130}
            y="222"
            width="44"
            height="44"
          />
        ))}
      {stage >= 4 && (
        <g>
          <ellipse
            cx="300"
            cy="260"
            rx="89"
            ry="11"
            fill="#46240c"
            opacity=".38"
          />
          <path
            d={`M300 257Q286 ${top + height * 0.46} 300 ${top}`}
            fill="none"
            stroke="#347326"
            strokeWidth={stage < 6 ? 5 : 9}
            strokeLinecap="round"
          />
          <path
            d={`M299 254Q288 ${top + height * 0.46} 299 ${top}`}
            fill="none"
            stroke="#b6d65d"
            strokeWidth="2.1"
          />
          {Array.from({ length: count }, (_, i) => {
            const y = 240 - ((height - 18) * (i + 1)) / (count + 1)
            const size = stage < 6 ? 54 : 80
            return (
              <g key={i} transform={`translate(300 ${y})`}>
                <path
                  d="M0 0Q-18 -8 -43 -14M0 0Q20 -13 42 -20"
                  fill="none"
                  stroke="#46812b"
                  strokeWidth="4"
                />
                <image
                  href={leaf}
                  x={-size * 0.85}
                  y={-size * 0.76}
                  width={size}
                  height={size}
                  transform="rotate(-20)"
                />
                <image
                  href={leaf}
                  x="-9"
                  y={-size * 0.76}
                  width={size}
                  height={size}
                  transform="rotate(22)"
                />
              </g>
            )
          })}
          <image href={leaf} x="269" y={top - 44} width="62" height="62" />
        </g>
      )}
      {stage === 7 && (
        <g>
          <Flower x={300} y={top - 10} />
          <Flower x={248} y={top + 40} />
          <Flower x={350} y={top + 60} />
        </g>
      )}
      {stage >= 8 && (
        <g stroke="#387026" strokeWidth="4" fill="none">
          <path
            d={`M298 ${top + 35}Q259 ${top + 37} 248 ${top + 60}M300 ${top + 55}Q347 ${top + 54} 350 ${top + 81}`}
          />
          {stage !== 10 && (
            <>
              <Tomato x={248} y={top + 84} color={`url(#${id}-fruit)`} />
              <Tomato
                x={350}
                y={top + 105}
                color={`url(#${id}-fruit)`}
                size={0.88}
              />
            </>
          )}
        </g>
      )}
      {inspectRoots && (
        <g transform="translate(405 142)">
          <rect
            width="140"
            height="127"
            rx="13"
            fill="#fff0c9"
            stroke="#b57935"
            strokeWidth="3"
          />
          <image href={roots} x="12" y="6" width="116" height="112" />
        </g>
      )}
      {action === 1 && (
        <image
          className="garden-plant__rake"
          href={rake}
          x="245"
          y="185"
          width="110"
          height="110"
        />
      )}
      {action === 4 && (
        <g className="garden-plant__water">
          <image
            href={water}
            x="174"
            y="128"
            width="106"
            height="106"
            transform="rotate(-15 227 181)"
          />
          <g fill="#58c6ec" stroke="#e7fbff" strokeWidth="1.2">
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                d={`M${242 + i * 13} ${201 + (i % 2) * 9}q-10 13 0 17q10 -4 0 -17Z`}
              />
            ))}
          </g>
        </g>
      )}
      {action === 5 && (
        <image
          className="garden-plant__sun"
          href={sun}
          x="390"
          y="34"
          width="92"
          height="92"
        />
      )}
      {action === 8 && (
        <image
          className="garden-plant__bee"
          href={bee}
          x="380"
          y="61"
          width="102"
          height="102"
        />
      )}
      {stage === 10 && (
        <image href={basket} x="380" y="171" width="130" height="130" />
      )}
    </svg>
  )
}
