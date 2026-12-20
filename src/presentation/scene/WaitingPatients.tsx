import { useEffect, useMemo } from 'react'
import { useGame } from '../../application/gameStore'
import { Patient, type FaceAction, type Gait, type Pose, type SeatedAction } from './Patient'
import { usePatientPresence } from './patientPresence'
import { PATIENT_SEAT, WALK_START, benchSeat, lookFor, routeLeave, routeToRoom, type PatientStage } from './patientFlow'

type Staging = { pose: Pose; gait: Gait; tremor: boolean; action: SeatedAction; face: FaceAction }
const NO_STAGING: Staging = { pose: 'sit', gait: 'none', tremor: false, action: 'none', face: { kind: 'none', palsy: 0 } }

/**
 * 症例ごとに1人、待合の長椅子に座っている。始めた症例の患者だけが診察室へ歩き、
 * 結果の画面になると（判断の画面では座ったまま。カルテに戻っても同じ）受付で会計して帰る。ほかの患者は座ったまま。
 * 最初の画面に戻ると、全員が長椅子に座り直す。
 */
export function WaitingPatients({ staging }: { staging: Staging }) {
  const cases = useGame((s) => s.cases)
  const current = useGame((s) => s.caseData)
  const phase = useGame((s) => s.phase)

  const patients = useMemo(
    () =>
      cases.map((c, i) => {
        const seat = benchSeat(i)
        return { id: c.id, seat, look: lookFor(c), female: c.patient.sex.includes('女'), routeIn: routeToRoom(seat), routeOut: routeLeave() }
      }),
    [cases],
  )
  const setSeated = (seated: boolean) => usePatientPresence.setState({ seated })
  // 症例を選んでいないとき（最初の画面）は、座っていないことにする
  useEffect(() => {
    if (!current) usePatientPresence.setState({ seated: false })
  }, [current])
  const routeStage: PatientStage = phase === 'result' ? 'leaving' : phase === 'room' || phase === 'decision' ? 'called' : 'waiting'

  return (
    <>
      {patients.map((p) => {
        const mine = current?.id === p.id
        return (
          <Patient
            key={p.id}
            seat={PATIENT_SEAT}
            walkStart={WALK_START}
            bench={p.seat}
            routeIn={p.routeIn}
            routeOut={p.routeOut}
            stage={mine ? routeStage : 'waiting'}
            onSeated={mine ? setSeated : undefined}
            look={p.look}
            female={p.female}
            {...(mine ? staging : NO_STAGING)}
          />
        )
      })}
    </>
  )
}
