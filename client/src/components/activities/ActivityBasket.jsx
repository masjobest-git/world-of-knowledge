import basket from '../../assets/items/containers/basket.webp'
import front from '../../assets/items/containers/basket-front.webp'

import './ActivityBasket.css'

export default function ActivityBasket({ children }) {
  return (
    <div className="activity-basket">
      <img
        className="activity-basket__graphic"
        src={basket}
        alt="Pletena korpa"
        draggable="false"
      />
      <div className="activity-basket__contents">{children}</div>
      <img
        className="activity-basket__front"
        src={front}
        alt=""
        draggable="false"
        aria-hidden="true"
      />
    </div>
  )
}
