// 生成物。tokens/tokens.json を変えて `pnpm --filter @logta/lzt tokens` を実行する。

/**
 * Panda CSS の preset。`lzt.accent` のような名前で、トークンを参照できる。
 * 値は CSS 変数なので、アプリで `@logta/lzt/tokens.css` も読み込む。
 *
 * Panda は値を :root の変数に写す。色と書体は、テーマが変わる要素でも写し直して、一部だけのテーマに追従させる。
 */
const preset = {
  name: '@logta/lzt',
  conditions: { extend: { lztTheme: '[data-lzt-theme] &' } },
  theme: {
    extend: {
      semanticTokens: {
        colors: {
          lzt: {
            'bg': { value: { base: 'var(--lzt-color-bg)', _lztTheme: 'var(--lzt-color-bg)' } },
            'surface': { value: { base: 'var(--lzt-color-surface)', _lztTheme: 'var(--lzt-color-surface)' } },
            'surface-strong': { value: { base: 'var(--lzt-color-surface-strong)', _lztTheme: 'var(--lzt-color-surface-strong)' } },
            'fg': { value: { base: 'var(--lzt-color-fg)', _lztTheme: 'var(--lzt-color-fg)' } },
            'fg-subtle': { value: { base: 'var(--lzt-color-fg-subtle)', _lztTheme: 'var(--lzt-color-fg-subtle)' } },
            'fg-muted': { value: { base: 'var(--lzt-color-fg-muted)', _lztTheme: 'var(--lzt-color-fg-muted)' } },
            'border': { value: { base: 'var(--lzt-color-border)', _lztTheme: 'var(--lzt-color-border)' } },
            'border-strong': { value: { base: 'var(--lzt-color-border-strong)', _lztTheme: 'var(--lzt-color-border-strong)' } },
            'accent': { value: { base: 'var(--lzt-color-accent)', _lztTheme: 'var(--lzt-color-accent)' } },
            'accent-soft': { value: { base: 'var(--lzt-color-accent-soft)', _lztTheme: 'var(--lzt-color-accent-soft)' } },
            'on-accent': { value: { base: 'var(--lzt-color-on-accent)', _lztTheme: 'var(--lzt-color-on-accent)' } },
            'danger': { value: { base: 'var(--lzt-color-danger)', _lztTheme: 'var(--lzt-color-danger)' } },
            'on-danger': { value: { base: 'var(--lzt-color-on-danger)', _lztTheme: 'var(--lzt-color-on-danger)' } },
            'success': { value: { base: 'var(--lzt-color-success)', _lztTheme: 'var(--lzt-color-success)' } },
            'on-success': { value: { base: 'var(--lzt-color-on-success)', _lztTheme: 'var(--lzt-color-on-success)' } },
            'warning': { value: { base: 'var(--lzt-color-warning)', _lztTheme: 'var(--lzt-color-warning)' } },
            'on-warning': { value: { base: 'var(--lzt-color-on-warning)', _lztTheme: 'var(--lzt-color-on-warning)' } },
            'focus': { value: { base: 'var(--lzt-color-focus)', _lztTheme: 'var(--lzt-color-focus)' } }
          }
        },
        fonts: {
          lzt: {
            'body': { value: { base: 'var(--lzt-font-body, inherit)', _lztTheme: 'var(--lzt-font-body, inherit)' } },
            'mono': { value: { base: 'var(--lzt-font-mono)', _lztTheme: 'var(--lzt-font-mono)' } }
          }
        },
        spacing: {
          lzt: {
            'xxs': { value: { base: 'var(--lzt-space-xxs)' } },
            'xs': { value: { base: 'var(--lzt-space-xs)' } },
            'sm': { value: { base: 'var(--lzt-space-sm)' } },
            'md': { value: { base: 'var(--lzt-space-md)' } },
            'lg': { value: { base: 'var(--lzt-space-lg)' } },
            'xl': { value: { base: 'var(--lzt-space-xl)' } },
            '2xl': { value: { base: 'var(--lzt-space-2xl)' } },
            '3xl': { value: { base: 'var(--lzt-space-3xl)' } },
            '4xl': { value: { base: 'var(--lzt-space-4xl)' } },
            '5xl': { value: { base: 'var(--lzt-space-5xl)' } },
            '6xl': { value: { base: 'var(--lzt-space-6xl)' } },
            'focus-offset': { value: { base: 'var(--lzt-focus-offset)' } }
          }
        },
        radii: {
          lzt: {
            'ui': { value: { base: 'var(--lzt-radius-ui)' } },
            'panel': { value: { base: 'var(--lzt-radius-panel)' } },
            'full': { value: { base: 'var(--lzt-radius-full)' } }
          }
        },
        sizes: {
          lzt: {
            'control-xs': { value: { base: 'var(--lzt-control-xs)' } },
            'control-sm': { value: { base: 'var(--lzt-control-sm)' } },
            'control-md': { value: { base: 'var(--lzt-control-md)' } },
            'control-lg': { value: { base: 'var(--lzt-control-lg)' } },
            'container-narrow': { value: { base: 'var(--lzt-container-narrow)' } },
            'container-prose': { value: { base: 'var(--lzt-container-prose)' } },
            'container-wide': { value: { base: 'var(--lzt-container-wide)' } }
          }
        },
        fontSizes: {
          lzt: {
            'xs': { value: { base: 'var(--lzt-text-xs)' } },
            'sm': { value: { base: 'var(--lzt-text-sm)' } },
            'md': { value: { base: 'var(--lzt-text-md)' } },
            'lg': { value: { base: 'var(--lzt-text-lg)' } },
            'xl': { value: { base: 'var(--lzt-text-xl)' } },
            '2xl': { value: { base: 'var(--lzt-text-2xl)' } },
            '3xl': { value: { base: 'var(--lzt-text-3xl)' } },
            '4xl': { value: { base: 'var(--lzt-text-4xl)' } },
            '5xl': { value: { base: 'var(--lzt-text-5xl)' } }
          }
        },
        lineHeights: {
          lzt: {
            'tight': { value: { base: 'var(--lzt-leading-tight)' } },
            'normal': { value: { base: 'var(--lzt-leading-normal)' } }
          }
        },
        fontWeights: {
          lzt: {
            'normal': { value: { base: 'var(--lzt-weight-normal)' } },
            'medium': { value: { base: 'var(--lzt-weight-medium)' } },
            'bold': { value: { base: 'var(--lzt-weight-bold)' } }
          }
        },
        borderWidths: {
          lzt: {
            'focus-width': { value: { base: 'var(--lzt-focus-width)' } }
          }
        },
        shadows: {
          lzt: {
            'panel': { value: { base: 'var(--lzt-shadow-panel)' } }
          }
        },
        durations: {
          lzt: {
            'fast': { value: { base: 'var(--lzt-duration-fast)' } }
          }
        },
        easings: {
          lzt: {
            'standard': { value: { base: 'var(--lzt-easing-standard)' } }
          }
        }
      },
      textStyles: {
        lzt: {
          'xs': { value: { fontSize: 'lzt.xs', lineHeight: 'lzt.normal', fontWeight: 'lzt.normal' } },
          'sm': { value: { fontSize: 'lzt.sm', lineHeight: 'lzt.normal', fontWeight: 'lzt.normal' } },
          'md': { value: { fontSize: 'lzt.md', lineHeight: 'lzt.normal', fontWeight: 'lzt.normal' } },
          'lg': { value: { fontSize: 'lzt.lg', lineHeight: 'lzt.normal', fontWeight: 'lzt.normal' } },
          'xl': { value: { fontSize: 'lzt.xl', lineHeight: 'lzt.tight', fontWeight: 'lzt.bold' } },
          '2xl': { value: { fontSize: 'lzt.2xl', lineHeight: 'lzt.tight', fontWeight: 'lzt.bold' } },
          '3xl': { value: { fontSize: 'lzt.3xl', lineHeight: 'lzt.tight', fontWeight: 'lzt.bold' } },
          '4xl': { value: { fontSize: 'lzt.4xl', lineHeight: 'lzt.tight', fontWeight: 'lzt.bold' } },
          '5xl': { value: { fontSize: 'lzt.5xl', lineHeight: 'lzt.tight', fontWeight: 'lzt.bold' } }
        }
      }
    }
  }
}

export default preset
