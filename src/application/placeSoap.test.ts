import { beforeEach, describe, expect, it } from 'vitest'
import { useGame } from './gameStore'

describe('placeSoap', () => {
  beforeEach(() => useGame.setState({ soapS: [], soapO: [] }))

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
