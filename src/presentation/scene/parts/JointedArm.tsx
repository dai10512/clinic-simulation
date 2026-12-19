import type { RefObject } from 'react'
import type { Group } from 'three'

type Ref = RefObject<Group | null>

/**
 * 関節のある腕：肩（三角筋：腕のつけねを包む縦長のふくらみ。胴にめり込ませる）→ 上腕 → ひじ（ふくらみ）→ 前腕 → 手首 → ミトン形の手。
 * 階層は 肩の group（shoulderRef）→ ひじの group（elbowRef）→ 手首の group（handRef）。
 * 腕は、肩の group の原点から -y 方向にのびる。手の親指は、手のひらの内側（x の符号 side の逆）に付ける。
 * longSleeve のとき前腕も袖の色（白衣・長そで）。そうでなければ前腕は肌（スクラブの半そで）。
 */
export function JointedArm({
  side,
  sleeve,
  skin,
  longSleeve = true,
  r = 0.05,
  upperLen = 0.28,
  foreLen = 0.24,
  position,
  rotation,
  elbowRotation,
  shoulderRef,
  elbowRef,
  handRef,
}: {
  /** 右腕 +1 / 左腕 -1（親指の向き用） */
  side: 1 | -1
  sleeve: string
  skin: string
  longSleeve?: boolean
  r?: number
  upperLen?: number
  foreLen?: number
  position?: [number, number, number]
  rotation?: [number, number, number]
  elbowRotation?: [number, number, number]
  shoulderRef?: Ref
  elbowRef?: Ref
  handRef?: Ref
}) {
  const foreColor = longSleeve ? sleeve : skin
  const rf = r * 0.88
  return (
    <group ref={shoulderRef} position={position} rotation={rotation}>
      {/* 肩（三角筋） */}
      <mesh position={[0, -r * 0.9, 0]} scale={[1, 1.7, 1.05]} castShadow>
        <sphereGeometry args={[r * 1.08, 24, 16]} />
        <meshStandardMaterial color={sleeve} roughness={0.85} />
      </mesh>
      {/* 上腕 */}
      <mesh position={[0, -upperLen / 2, 0]} castShadow>
        <capsuleGeometry args={[r, upperLen - 2 * r, 6, 16]} />
        <meshStandardMaterial color={sleeve} roughness={0.85} />
      </mesh>
      <group ref={elbowRef} position={[0, -upperLen, 0]} rotation={elbowRotation}>
        {/* ひじ */}
        <mesh castShadow>
          <sphereGeometry args={[r * 0.98, 24, 16]} />
          <meshStandardMaterial color={foreColor} roughness={0.85} />
        </mesh>
        {/* 前腕（上腕より少し細い） */}
        <mesh position={[0, -foreLen / 2, 0]} castShadow>
          <capsuleGeometry args={[rf, foreLen - 2 * rf, 6, 16]} />
          <meshStandardMaterial color={foreColor} roughness={0.85} />
        </mesh>
        {/* 手首を支点に手を動かせる */}
        <group ref={handRef} position={[0, -foreLen, 0]}>
          {/* 手のひら（平たい丸み） */}
          <mesh position={[0, -r * 0.95, 0]} scale={[1, 1.25, 0.6]} castShadow>
            <sphereGeometry args={[r * 0.95, 24, 16]} />
            <meshStandardMaterial color={skin} roughness={0.8} />
          </mesh>
          {/* 親指 */}
          <mesh position={[-side * r * 0.95, -r * 0.7, r * 0.2]} castShadow>
            <sphereGeometry args={[r * 0.38, 16, 12]} />
            <meshStandardMaterial color={skin} roughness={0.8} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
