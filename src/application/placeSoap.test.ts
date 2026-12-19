import { beforeEach, describe, expect, it } from 'vitest'
import { useGame } from './gameStore'

describe('placeSoap', () => {
  it('聞いていない・調べていないメモ（ドラッグで外から落とした文字など）は入らない', () => {
    useGame.getState().placeSoap('S', 'どこかの文字')
    expect(useGame.getState().soapS).toEqual([])
  })

  beforeEach(() => useGame.setState({ soapS: [], soapO: [], askedHistory: ['a', 'b', 'c'], doneExams: ['x', 'y'] }))

  it('S に入れ、O へ移し、外せる', () => {
    const { placeSoap } = useGame.getState()
    placeSoap('S', 'a')
    expect(useGame.getState().soapS).toEqual(['a'])
    placeSoap('O', 'a')
    expect(useGame.getState().soapS).toEqual([])
    expect(useGame.getState().soapO).toEqual(['a'])
    placeSoap(null, 'a')
    expect(useGame.getState().soapO).toEqual([])
  })

  it('同じ欄に二度入れても重複しない', () => {
    const { placeSoap } = useGame.getState()
    placeSoap('S', 'a')
    placeSoap('S', 'a')
    expect(useGame.getState().soapS).toEqual(['a'])
  })
})

describe('toggleSoap（チェックボックス）', () => {
  beforeEach(() =>
    useGame.setState({ soapS: [], soapO: [], flash: null, askedHistory: ['a', 'b', 'c'], doneExams: ['x', 'y'] }),
  )

  it('S にも O にも同時には入らない（片方に入れると、もう片方から外れる）', () => {
    const { toggleSoap } = useGame.getState()
    toggleSoap('S', 'a')
    toggleSoap('O', 'a')
    expect(useGame.getState().soapS).toEqual([])
    expect(useGame.getState().soapO).toEqual(['a'])
    toggleSoap('S', 'a')
    expect(useGame.getState().soapS).toEqual(['a'])
    expect(useGame.getState().soapO).toEqual([])
  })

  it('同じ欄をもう一度押すと外れる', () => {
    const { toggleSoap } = useGame.getState()
    toggleSoap('O', 'a')
    toggleSoap('O', 'a')
    expect(useGame.getState().soapO).toEqual([])
  })

  it('どんな順で操作しても、同じ id が S と O の両方に入らない', () => {
    const { toggleSoap, placeSoap } = useGame.getState()
    const ops = [() => toggleSoap('S', 'a'), () => placeSoap('O', 'a'), () => toggleSoap('O', 'a'), () => placeSoap('S', 'a')]
    for (const op of [...ops, ...ops]) {
      op()
      const { soapS, soapO } = useGame.getState()
      expect(soapS.filter((x) => soapO.includes(x))).toEqual([])
    }
  })

  it('振り分けると flash が更新され、外したときは変わらない', () => {
    const { placeSoap } = useGame.getState()
    placeSoap('S', 'a')
    expect(useGame.getState().flash).toMatchObject({ id: 'a', section: 'S', n: 1 })
    placeSoap('O', 'b')
    expect(useGame.getState().flash).toMatchObject({ id: 'b', section: 'O', n: 2 })
    placeSoap(null, 'b')
    expect(useGame.getState().flash?.n).toBe(2)
  })
})

describe('dismissTutorial', () => {
  it('閉じたことを覚える', () => {
    useGame.setState({ tutorialSeen: false })
    useGame.getState().dismissTutorial()
    expect(useGame.getState().tutorialSeen).toBe(true)
  })
})
