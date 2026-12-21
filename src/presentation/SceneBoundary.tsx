import { Component, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  onFailure: () => void
}

/** WebGL や素材の読み込みでエラーが起きても、診察の UI は表示し続ける。 */
export class SceneBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFailure()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
