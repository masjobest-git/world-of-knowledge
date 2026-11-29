
import { useState } from 'react'

import WorldMap from './WorldMap'
import MissionList from './MissionList'
import QuestionList from './QuestionList'
import './GameWorld.css'

export default function GameWorld() {
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [selectedMission, setSelectedMission] = useState(null)

  if (selectedMission) {
    return (
      <QuestionList
        mission={selectedMission}
        onBack={() => setSelectedMission(null)}
      />
    )
  }

  if (selectedLocation) {
    return (
      <MissionList
        location={selectedLocation}
        onSelectMission={setSelectedMission}
        onBack={() => setSelectedLocation(null)}
      />
    )
  }

  return (
    <WorldMap onSelectLocation={setSelectedLocation} />
  )
}
