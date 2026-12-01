"use client"

import React from "react"

interface Props {
  onError: (error: unknown) => void
  fallback: React.ReactNode
  children: React.ReactNode
}

/** Captura falha de chunk/render do mapa para o fluxo cair no formulário manual. */
export class MapErrorBoundary extends React.Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    this.props.onError(error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
