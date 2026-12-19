import case01 from './cases/case-01-parkinsonism.json'
import { parseCase, type CaseRepository } from '../domain/case'

/**
 * 症例データの置き場。今はアプリに同梱した JSON を読み、形を検証して返す。
 * あとでバックエンド（API）から取るときは、同じ CaseRepository を満たす実装を足して差し替える。
 */
export const bundledCaseRepository: CaseRepository = {
  list: () => [parseCase(case01)],
}
