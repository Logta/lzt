// 生成物。tokens/tokens.json を変えて `pnpm --filter @logta/lzt tokens` を実行する。

/** 公開しているトークンの、CSS 変数の名前と既定値。用途は docs/design/tokens.md にある。 */
export const tokens = {
  color: {
    bg: { name: '--lzt-color-bg', light: '#ffffff', dark: '#111827' },
    surface: { name: '--lzt-color-surface', light: '#f9fafb', dark: '#1f2937' },
    'surface-strong': { name: '--lzt-color-surface-strong', light: '#e5e7eb', dark: '#374151' },
    fg: { name: '--lzt-color-fg', light: '#111827', dark: '#f9fafb' },
    'fg-subtle': { name: '--lzt-color-fg-subtle', light: '#4b5563', dark: '#d1d5db' },
    'fg-muted': { name: '--lzt-color-fg-muted', light: '#6b7280', dark: '#9ca3af' },
    border: { name: '--lzt-color-border', light: '#d1d5db', dark: '#374151' },
    'border-strong': { name: '--lzt-color-border-strong', light: '#6b7280', dark: '#6b7280' },
    accent: { name: '--lzt-color-accent', light: '#2563eb', dark: '#60a5fa' },
    'accent-soft': { name: '--lzt-color-accent-soft', light: '#eff6ff', dark: '#172554' },
    'on-accent': { name: '--lzt-color-on-accent', light: '#ffffff', dark: '#111827' },
    danger: { name: '--lzt-color-danger', light: '#dc2626', dark: '#f87171' },
    'on-danger': { name: '--lzt-color-on-danger', light: '#ffffff', dark: '#111827' },
    success: { name: '--lzt-color-success', light: '#15803d', dark: '#4ade80' },
    'on-success': { name: '--lzt-color-on-success', light: '#ffffff', dark: '#111827' },
    warning: { name: '--lzt-color-warning', light: '#b45309', dark: '#fbbf24' },
    'on-warning': { name: '--lzt-color-on-warning', light: '#ffffff', dark: '#111827' },
    focus: { name: '--lzt-color-focus', light: '#2563eb', dark: '#60a5fa' }
  },
  font: {
    body: { name: '--lzt-font-body', value: 'inherit' },
    mono: { name: '--lzt-font-mono', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' }
  },
  space: {
    xxs: { name: '--lzt-space-xxs', value: '0.25rem' },
    xs: { name: '--lzt-space-xs', value: '0.375rem' },
    sm: { name: '--lzt-space-sm', value: '0.5rem' },
    md: { name: '--lzt-space-md', value: '0.75rem' },
    lg: { name: '--lzt-space-lg', value: '1rem' },
    xl: { name: '--lzt-space-xl', value: '1.25rem' },
    '2xl': { name: '--lzt-space-2xl', value: '1.5rem' },
    '3xl': { name: '--lzt-space-3xl', value: '2rem' },
    '4xl': { name: '--lzt-space-4xl', value: '2.5rem' },
    '5xl': { name: '--lzt-space-5xl', value: '3rem' },
    '6xl': { name: '--lzt-space-6xl', value: '4rem' }
  },
  radius: {
    ui: { name: '--lzt-radius-ui', value: '0.375rem' },
    panel: { name: '--lzt-radius-panel', value: '0.5rem' },
    full: { name: '--lzt-radius-full', value: '9999px' }
  },
  control: {
    xs: { name: '--lzt-control-xs', value: '1.5rem' },
    sm: { name: '--lzt-control-sm', value: '2rem' },
    md: { name: '--lzt-control-md', value: '2.5rem' },
    lg: { name: '--lzt-control-lg', value: '3rem' }
  },
  container: {
    narrow: { name: '--lzt-container-narrow', value: '32rem' },
    prose: { name: '--lzt-container-prose', value: '48rem' },
    wide: { name: '--lzt-container-wide', value: '64rem' }
  },
  text: {
    xs: { name: '--lzt-text-xs', value: '0.75rem' },
    sm: { name: '--lzt-text-sm', value: '0.875rem' },
    md: { name: '--lzt-text-md', value: '1rem' },
    lg: { name: '--lzt-text-lg', value: '1.125rem' },
    xl: { name: '--lzt-text-xl', value: '1.25rem' },
    '2xl': { name: '--lzt-text-2xl', value: '1.5rem' },
    '3xl': { name: '--lzt-text-3xl', value: '1.875rem' },
    '4xl': { name: '--lzt-text-4xl', value: '2.25rem' },
    '5xl': { name: '--lzt-text-5xl', value: '3rem' }
  },
  leading: {
    tight: { name: '--lzt-leading-tight', value: '1.25' },
    normal: { name: '--lzt-leading-normal', value: '1.5' }
  },
  weight: {
    normal: { name: '--lzt-weight-normal', value: '400' },
    medium: { name: '--lzt-weight-medium', value: '500' },
    bold: { name: '--lzt-weight-bold', value: '700' }
  },
  focus: {
    width: { name: '--lzt-focus-width', value: '2px' },
    offset: { name: '--lzt-focus-offset', value: '2px' }
  },
  shadow: {
    panel: { name: '--lzt-shadow-panel', value: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)' }
  },
  duration: {
    fast: { name: '--lzt-duration-fast', value: '150ms' }
  },
  easing: {
    standard: { name: '--lzt-easing-standard', value: 'cubic-bezier(0.4, 0, 0.2, 1)' }
  }
} as const

export type TokenGroup = keyof typeof tokens

/** 公開しているトークンの CSS 変数の名前。例: `--lzt-color-accent` */
export type TokenName = {
  [Group in TokenGroup]: `--lzt-${Group}-${Extract<keyof typeof tokens[Group], string>}`
}[TokenGroup]
