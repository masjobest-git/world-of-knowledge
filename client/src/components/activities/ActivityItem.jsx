import './ActivityItem.css'

const ITEM_NAMES = {
  apple: 'Jabuka',
  pear: 'Kruška',
  carrot: 'Šargarepa',
  bread: 'Hljeb',
  basket: 'Korpa',
}

export default function ActivityItem({ item, className = '' }) {
  return (
    <svg
      className={`activity-item ${className}`}
      viewBox="0 0 100 100"
      role="img"
      aria-label={ITEM_NAMES[item] ?? 'Predmet'}
    >
      {item === 'apple' && (
        <>
          <ellipse cx="50" cy="90" rx="28" ry="5" fill="#00000018" />
          <path
            d="M50 29C23 9 7 40 17 64C23 83 38 93 50 84C63 93 79 82 85 62C95 32 71 15 50 29Z"
            fill="#e84132"
            stroke="#a52624"
            strokeWidth="3"
          />
          <path
            d="M50 29C47 18 51 10 55 6"
            fill="none"
            stroke="#79502c"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M54 20C63 3 79 8 84 10C81 24 66 28 54 20Z"
            fill="#65a83d"
            stroke="#427c29"
            strokeWidth="2"
          />
          <path
            d="M30 34C23 39 23 49 26 55"
            fill="none"
            stroke="#ffb3a0"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M61 79Q83 64 81 47"
            fill="none"
            stroke="#bd3029"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      )}

      {item === 'pear' && (
        <>
          <ellipse cx="50" cy="91" rx="28" ry="5" fill="#00000018" />
          <path
            d="M48 20C30 20 34 38 21 52C-1 80 29 93 50 92C72 92 98 77 79 53C66 37 70 20 48 20Z"
            fill="#a9cb49"
            stroke="#65872a"
            strokeWidth="3"
          />
          <path
            d="M49 23Q44 10 55 5"
            fill="none"
            stroke="#79502c"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M51 16Q73 0 83 17Q66 31 51 16Z"
            fill="#438e3c"
            stroke="#326c30"
            strokeWidth="2"
          />
          <path
            d="M35 42Q19 61 27 72"
            fill="none"
            stroke="#e4efaa"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M56 85Q78 82 81 64"
            fill="none"
            stroke="#83a934"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      )}

      {item === 'carrot' && (
        <>
          <ellipse cx="43" cy="92" rx="27" ry="4" fill="#00000018" />
          <path
            d="M43 31Q17 24 14 90Q14 96 21 92Q82 67 75 43Q67 26 43 31Z"
            fill="#f28a29"
            stroke="#bc541b"
            strokeWidth="3"
          />
          <path
            d="M55 32Q32 8 48 5Q62 12 60 29"
            fill="#4c9539"
            stroke="#36732a"
            strokeWidth="2"
          />
          <path
            d="M60 32Q62 2 78 8Q83 21 66 36"
            fill="#6db447"
            stroke="#36732a"
            strokeWidth="2"
          />
          <path
            d="M66 35Q86 14 94 29Q88 43 72 43"
            fill="#4c9539"
            stroke="#36732a"
            strokeWidth="2"
          />
          <path
            d="M34 40L46 48M24 58L35 64M47 68L55 74"
            stroke="#c96723"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M32 43Q24 57 21 72"
            fill="none"
            stroke="#ffc174"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      )}

      {item === 'bread' && (
        <>
          <ellipse cx="50" cy="87" rx="39" ry="7" fill="#00000018" />
          <path
            d="M11 59C7 24 29 12 58 14C82 15 95 30 92 58L88 75Q49 99 14 76Z"
            fill="#c98031"
            stroke="#92511e"
            strokeWidth="3"
          />
          <path
            d="M14 55C10 27 31 15 58 17C81 18 93 31 89 54Q50 78 14 55Z"
            fill="#edb65b"
          />
          <path
            d="M29 28L40 47M48 24L59 44M67 27L78 46"
            stroke="#a96d2d"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M29 25L40 44M48 21L59 41M67 24L78 43"
            stroke="#ffe0a0"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M21 70Q52 87 81 69"
            fill="none"
            stroke="#ad6728"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      )}

      {item === 'basket' && (
        <>
          <ellipse cx="50" cy="92" rx="42" ry="5" fill="#00000018" />
          <path
            d="M24 40Q24 0 50 6Q76 0 76 40"
            fill="none"
            stroke="#865123"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M24 40Q24 0 50 6Q76 0 76 40"
            fill="none"
            stroke="#d8a357"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M7 43L18 78Q50 96 82 78L93 43Z"
            fill="#c88a42"
            stroke="#865123"
            strokeWidth="3"
          />
          <ellipse
            cx="50"
            cy="43"
            rx="43"
            ry="13"
            fill="#80512e"
            stroke="#d9a35f"
            strokeWidth="5"
          />
          <path
            d="M12 56Q50 74 88 56M16 67Q50 85 84 67M20 78Q50 92 80 78"
            fill="none"
            stroke="#91602e"
            strokeWidth="4"
          />
          <path
            d="M25 55L30 83M40 59L42 88M57 59L56 88M74 55L69 83"
            fill="none"
            stroke="#e8b66f"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  )
}
