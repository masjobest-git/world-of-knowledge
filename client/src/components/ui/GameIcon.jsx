import { useId } from 'react'
import './GameIcon.css'

export default function GameIcon({ name, size = 'medium', className = '' }) {
  const id = useId()

  const gold = `url(#${id}-gold)`
  const red = `url(#${id}-red)`
  const blue = `url(#${id}-blue)`
  const green = `url(#${id}-green)`
  const paper = `url(#${id}-paper)`
  const wood = `url(#${id}-wood)`
  const metal = `url(#${id}-metal)`

  const icons = {
    home: (
      <>
        <path
          d="M11 27 32 9 53 27V56H11Z"
          fill={paper}
          stroke="#9b6439"
          strokeWidth="2"
        />
        <path
          d="M5 29 32 5 59 29 52 34 32 16 12 34Z"
          fill={red}
          stroke="#a73520"
          strokeWidth="2"
        />
        <rect
          x="25"
          y="36"
          width="14"
          height="20"
          rx="3"
          fill={wood}
          stroke="#70421e"
          strokeWidth="2"
        />
        <rect x="14" y="35" width="9" height="11" rx="2" fill={blue} />
        <rect x="41" y="35" width="9" height="11" rx="2" fill={blue} />
      </>
    ),

    book: (
      <>
        <path
          d="M5 12Q20 5 32 14Q44 5 59 12V53Q45 47 32 57Q19 47 5 53Z"
          fill={red}
          stroke="#85351d"
          strokeWidth="2"
        />
        <path
          d="M9 8Q22 3 32 14V51Q21 42 9 47Z"
          fill={paper}
          stroke="#c89b50"
          strokeWidth="2"
        />
        <path
          d="M55 8Q42 3 32 14V51Q43 42 55 47Z"
          fill={paper}
          stroke="#c89b50"
          strokeWidth="2"
        />
        <path
          d="M15 18 25 21M15 26 25 29M15 34 25 37M39 21 49 18M39 29 49 26M39 37 49 34"
          stroke="#b89559"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    ),

    map: (
      <>
        <path
          d="M5 12 23 5 41 12 59 5V52L41 59 23 52 5 59Z"
          fill={paper}
          stroke="#ab7a39"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M23 5V52M41 12V59" stroke="#ba9457" strokeWidth="2" />
        <path
          d="M7 23Q19 13 27 24T43 28T57 18V36Q46 43 36 36T18 38L7 43Z"
          fill={blue}
        />
        <path
          d="M9 15 20 10 20 20 12 27ZM44 13 56 10V20L44 25ZM26 39 38 43V52L26 48Z"
          fill={green}
        />
        <path
          d="M15 47Q30 34 45 19"
          fill="none"
          stroke="#e44b2f"
          strokeWidth="3"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        <path d="m42 15 8 8m0-8-8 8" stroke="#c83721" strokeWidth="3" />
      </>
    ),

    star: (
      <path
        d="m32 4 8.5 17.5 19.5 2.8-14 13.7 3.3 19.4L32 48.2 14.7 57.4 18 38 4 24.3 19.5 21.5Z"
        fill={gold}
        stroke="#c17a12"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    ),

    check: (
      <>
        <circle
          cx="32"
          cy="32"
          r="27"
          fill={green}
          stroke="#337820"
          strokeWidth="3"
        />
        <path
          d="m18 32 10 10 20-22"
          fill="none"
          stroke="#ffffff"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 23Q21 8 38 10"
          fill="none"
          stroke="#d4ffad"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </>
    ),

    hammer: (
      <>
        <path
          d="M13 52 45 20 52 27 20 59Z"
          fill={wood}
          stroke="#805026"
          strokeWidth="2"
        />
        <path
          d="M28 9 38 3 58 23 51 34 42 25 35 25 21 11Z"
          fill={metal}
          stroke="#53616a"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="m31 10 8-4 15 16"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    ),

    trophy: (
      <>
        <path
          d="M18 10H6V20Q6 34 23 35M46 10H58V20Q58 34 41 35"
          fill="none"
          stroke="#c48418"
          strokeWidth="6"
        />
        <path
          d="M15 5H49V23Q49 39 32 42Q15 39 15 23Z"
          fill={gold}
          stroke="#b87916"
          strokeWidth="2"
        />
        <path d="M28 40H36V51H28Z" fill={gold} />
        <rect
          x="17"
          y="50"
          width="30"
          height="10"
          rx="3"
          fill={wood}
          stroke="#75431f"
          strokeWidth="2"
        />
        <path d="m32 12 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="#fff4af" />
      </>
    ),

    progress: (
      <>
        <rect
          x="7"
          y="37"
          width="13"
          height="21"
          rx="3"
          fill={green}
          stroke="#3e8230"
          strokeWidth="2"
        />
        <rect
          x="25"
          y="23"
          width="13"
          height="35"
          rx="3"
          fill={blue}
          stroke="#17688e"
          strokeWidth="2"
        />
        <rect
          x="43"
          y="7"
          width="13"
          height="51"
          rx="3"
          fill={gold}
          stroke="#bf7e19"
          strokeWidth="2"
        />
      </>
    ),

    coin: (
      <>
        <circle
          cx="32"
          cy="32"
          r="28"
          fill={gold}
          stroke="#b87915"
          strokeWidth="3"
        />
        <circle
          cx="32"
          cy="32"
          r="22"
          fill="none"
          stroke="#fff3a8"
          strokeWidth="3"
        />
        <path
          d="m32 16 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z"
          fill="#fff2a2"
          stroke="#db921a"
          strokeWidth="2"
        />
      </>
    ),

    lock: (
      <>
        <path
          d="M18 28V17A14 14 0 0 1 46 17V28"
          fill="none"
          stroke="#64727b"
          strokeWidth="7"
        />
        <rect
          x="10"
          y="25"
          width="44"
          height="34"
          rx="8"
          fill={gold}
          stroke="#b77d24"
          strokeWidth="2"
        />
        <circle cx="32" cy="39" r="6" fill="#65401f" />
        <path d="M29 42H35V51H29Z" fill="#65401f" />
      </>
    ),
  }

  if (!icons[name]) {
    return null
  }

  return (
    <svg
      className={`game-icon game-icon--${size} ${className}`}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff4a1" />
          <stop offset="45%" stopColor="#ffd044" />
          <stop offset="100%" stopColor="#e69a13" />
        </linearGradient>

        <linearGradient id={`${id}-red`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff9370" />
          <stop offset="100%" stopColor="#dc3922" />
        </linearGradient>

        <linearGradient id={`${id}-blue`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7ee3ff" />
          <stop offset="100%" stopColor="#087bbb" />
        </linearGradient>

        <linearGradient id={`${id}-green`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b3ed63" />
          <stop offset="100%" stopColor="#399b25" />
        </linearGradient>

        <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffdf0" />
          <stop offset="100%" stopColor="#efd39a" />
        </linearGradient>

        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#dea45c" />
          <stop offset="100%" stopColor="#895127" />
        </linearGradient>

        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#edf3f8" />
          <stop offset="100%" stopColor="#8999a7" />
        </linearGradient>
      </defs>

      {icons[name]}
    </svg>
  )
}
