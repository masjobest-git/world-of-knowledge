import illustratedApple from '../../assets/items/food/apple.webp'
import illustratedPear from '../../assets/items/food/pear.webp'
import illustratedBread from '../../assets/items/food/bread.webp'
import illustratedBasket from '../../assets/items/containers/basket.webp'

import './ActivityItem.css'

const ITEM_NAMES = {
  apple: 'Jabuka',
  pear: 'Kruška',
  carrot: 'Šargarepa',
  bread: 'Hljeb',
  basket: 'Korpa',
}

const ITEM_IMAGES = {
  apple: illustratedApple,
  pear: illustratedPear,
  bread: illustratedBread,
  basket: illustratedBasket,
}

export default function ActivityItem({ item, className = '' }) {
  const image = Object.hasOwn(ITEM_IMAGES, item) ? ITEM_IMAGES[item] : null

  if (image) {
    return (
      <img
        className={`activity-item ${className}`}
        src={image}
        alt={ITEM_NAMES[item]}
        draggable={false}
      />
    )
  }

  return (
    <svg
      className={`activity-item ${className}`}
      viewBox="0 0 100 100"
      role="img"
      aria-label={ITEM_NAMES[item] ?? 'Predmet'}
    >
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
    </svg>
  )
}
