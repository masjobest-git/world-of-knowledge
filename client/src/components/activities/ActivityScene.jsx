import ActivityRenderer from './ActivityRenderer'

import './ActivityScene.css'

export default function ActivityScene({
  quest,
  npcName,
  npcSymbol,
  npcImage,
  backgroundImage,
  totalQuestions,
  onComplete,
}) {
  return (
    <section className="activity-scene">
      <div className="activity-scene__environment">
        {backgroundImage && (
          <img
            className="activity-scene__background"
            src={backgroundImage}
            alt=""
            draggable="false"
          />
        )}

        <div className="activity-scene__awning" />

        <div className="activity-scene__task-number">
          Zadatak {quest.position}/{totalQuestions}
        </div>

        <div className="activity-scene__conversation">
          <div className="activity-scene__npc">
            {npcImage ? (
              <img src={npcImage} alt={npcName} draggable="false" />
            ) : (
              <span aria-hidden="true">{npcSymbol}</span>
            )}

            <strong>{npcName}</strong>
          </div>

          <div className="activity-scene__speech">
            <h2>{npcName}</h2>
            <p>{quest.dialogue}</p>
          </div>
        </div>

        <div className="activity-scene__table">
          <ActivityRenderer
            key={quest.id}
            activity={quest.activity}
            onComplete={onComplete}
          />
        </div>
      </div>
    </section>
  )
}
