declare module "react-katex" {
  import type { ComponentType } from "react"
  import type { KatexOptions } from "katex"

  interface KatexProps {
    math: string
    children?: string
    errorColor?: string
    renderError?: (error: Error) => React.ReactNode
    settings?: KatexOptions
  }

  export const InlineMath: ComponentType<KatexProps>
  export const BlockMath:  ComponentType<KatexProps>
}
