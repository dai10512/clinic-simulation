/**
 * 患者の動線：待合の席・診察室への道すじ・会計して帰る道すじ（床の上の x・z、メートル）。
 * 道すじは layout.ts の歩ける場所と障害物を避けて引いてある（patientFlow.test.ts で確かめる）。
 */
import { EXAM_DOOR } from './layout'
import type { CaseData } from '../../domain/case'

/** 床の上の場所と向き（ローカルの +z を向ける回転） */
export type Spot = { x: number; z: number; yaw: number }
/** 道すじの点。wait は、そこで立ち止まる秒数。door は、通るときに診察室のドアを開ける印。closeDoor は、通り抜けたあとに閉める印 */
export type Waypoint = Spot & { wait?: number; door?: boolean; closeDoor?: boolean }
/** 患者の段階：待合で待つ → 診察室に呼ばれて座る → 診察のあと会計して帰る */
export type PatientStage = 'waiting' | 'called' | 'leaving'

/**
 * 診察室の患者の椅子（医師と向かい合う）と、歩いてもらうときの出発点。
 * 歩く道は、丸椅子とドアの壁のあいだを東（+x）へ 1.4m 行って戻る。座った医師の正面 2.3m 先を横切るので、
 * サイドバーに隠れず、足元も丸椅子の上から見える（前は医師の左真横を前後に歩き、サイドバーの裏に隠れていた）
 */
export const PATIENT_SEAT: Spot = { x: -1.7, z: 0.35, yaw: Math.PI }
export const WALK_START: Spot = { x: -2.4, z: 1.7, yaw: Math.PI / 2 }

/** 玄関の外で姿を消す場所（ガラス戸の少し外） */
const OUTSIDE: Spot = { x: -6, z: 9.5, yaw: 0 }

/**
 * 待合の席。長椅子は2つ（前 z≈1.6、後ろ z≈3.0）で、どちらも -z（受付側）を向いて座る。
 * 座る順は、前と後ろ・左と右が偏らないように並べてある。6人を超えたら、また最初から
 */
type BenchSeat = Spot & { row: 'front' | 'back' }
const BENCH_SEATS: BenchSeat[] = [
  { x: -5.6, z: 1.48, yaw: Math.PI, row: 'front' },
  { x: -6.8, z: 2.88, yaw: Math.PI, row: 'back' },
  { x: -6.8, z: 1.48, yaw: Math.PI, row: 'front' },
  { x: -5.6, z: 2.88, yaw: Math.PI, row: 'back' },
  { x: -6.2, z: 1.48, yaw: Math.PI, row: 'front' },
  { x: -6.2, z: 2.88, yaw: Math.PI, row: 'back' },
]

export function benchSeat(index: number): BenchSeat {
  return BENCH_SEATS[index % BENCH_SEATS.length]
}

/** 診察室の椅子に座り終えているか（mode は Patient の段階、sit は座り具合 0〜1） */
export function isSeatedInRoom(mode: string, sit: number) {
  return mode === 'inRoom' && sit >= 1
}

/** 医師の体にこれ以上近づかない距離（m） */
export const DOCTOR_CLEARANCE = 0.5

/**
 * 患者が (x,z) から (nx,nz) へ進むとき、医師の体（dx,dz）に近づきすぎるか。
 * 近づきすぎる一歩だけ止める（すでに近くても、離れる向きなら進める）
 */
export function blockedByDoctor(x: number, z: number, nx: number, nz: number, dx: number, dz: number, r = DOCTOR_CLEARANCE) {
  const next = Math.hypot(nx - dx, nz - dz)
  return next < r && next < Math.hypot(x - dx, z - dz)
}

const p = (x: number, z: number, extra: Partial<Waypoint> = {}): Waypoint => ({ x, z, yaw: 0, ...extra })

/** 長椅子の前に出るまで（前列は前へ、後列は2つの長椅子のあいだの通路 z≈2.3 へ） */
function leaveBench(seat: BenchSeat): Waypoint[] {
  return seat.row === 'front' ? [p(seat.x, 0.9), p(-3.9, 0.9)] : [p(seat.x, 2.3), p(-4.2, 2.3)]
}

/** 待合の席 → 廊下 → ドア → 診察室の椅子 */
export function routeToRoom(seat: BenchSeat): Waypoint[] {
  return [
    ...leaveBench(seat),
    p(-3.3, 3.5),
    p(-1.6, 3.5, { door: true }),
    p(EXAM_DOOR.x, 1.9),
    // 入ったら、話が外に漏れないようドアを閉める（ドアの開く範囲の外に出てから）
    p(-0.5, 1.6, { closeDoor: true }),
    p(-0.5, PATIENT_SEAT.z),
    PATIENT_SEAT,
  ]
}

/** 診察室の椅子 → ドア → 受付で会計（約3秒）→ 玄関の外 */
export function routeLeave(): Waypoint[] {
  return [
    p(-0.5, PATIENT_SEAT.z),
    p(-0.5, 1.6),
    p(EXAM_DOOR.x, 1.9),
    p(EXAM_DOOR.x, 3.5, { door: true }),
    p(-3.3, 3.5, { closeDoor: true }),
    p(-3.9, 0.9),
    { x: -5.4, z: -0.15, yaw: Math.PI, wait: 3 },
    p(-4.2, 0.5),
    p(-4.2, 4.8),
    p(-5.8, 5.8),
    p(OUTSIDE.x, OUTSIDE.z),
  ]
}

/** 症例ごとの見た目。症例の id から決まる（同じ症例はいつも同じ見た目） */
export type Look = { skin: string; shirt: string; pants: string; hair: string; scale: number }

const SKINS = ['#e8c4a0', '#f0d2b4', '#d9ae88', '#c99a76']
const SHIRTS = ['#7d9cc0', '#c27c7c', '#7fa88a', '#d2b265', '#9a86b8', '#d9d4c7', '#5f8f9a']
const PANTS = ['#4a4a5a', '#5a4a3f', '#3e5063', '#6b6b6b', '#4f5d4a']
const HAIRS = ['#2b2420', '#4a3426', '#6b5a48', '#1c1c1c']
export const GRAY_HAIR = '#d8d8d8'

/** 文字列から、安定した数を作る（FNV-1a） */
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function lookFor(c: CaseData): Look {
  const h = hash(c.id)
  const pick = <T,>(list: T[], shift: number) => list[((h >>> shift) ^ (h >>> (shift + 7))) % list.length]
  return {
    skin: pick(SKINS, 0),
    shirt: pick(SHIRTS, 3),
    pants: pick(PANTS, 6),
    // 高齢の患者は白髪。ほかは症例ごとの髪色
    hair: c.patient.age >= 60 ? GRAY_HAIR : pick(HAIRS, 9),
    scale: 0.96 + ((h >>> 12) % 9) * 0.01,
  }
}
