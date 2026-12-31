import { describe, expect, it } from 'vitest'
import preset from './panda-preset'
import { tokens } from './tokens'

const { semanticTokens } = preset.theme.extend

describe('panda-preset', () => {
  it('has every public token under lzt, which refers to its variable', () => {
    const values = Object.values(semanticTokens).flatMap(
      ({ lzt }) => Object.values(lzt) as { value: { base: string } }[]
    )
    const names = Object.values(tokens).flatMap(group => Object.values(group).map(token => token.name as string))
    const actual = values.map(({ value }) => value.base.match(/^var\((--lzt-[\w-]+)/)?.[1] ?? '').toSorted()
    expect(actual).toEqual(names.toSorted())
  })

  // Panda copies the value into a variable at the root, which would keep the color of the page
  it('declares the colors again where a theme or the colors of the app begin', () => {
    expect(preset.conditions.extend.lztTheme).toBe('[data-lzt-theme] &')
    for (const { value } of Object.values(semanticTokens.colors.lzt)) expect(value._lztTheme).toBe(value.base)
  })

  it('defines textStyles for every text size with lineHeight and fontWeight', () => {
    const { textStyles } = preset.theme.extend
    const sizes = Object.keys(tokens.text)
    expect(Object.keys(textStyles.lzt)).toEqual(sizes)
    for (const size of sizes) {
      const style = textStyles.lzt[size as keyof typeof textStyles.lzt].value
      expect(style.fontSize).toBe(`lzt.${size}`)
      expect(['lzt.tight', 'lzt.normal']).toContain(style.lineHeight)
      expect(['lzt.normal', 'lzt.bold']).toContain(style.fontWeight)
    }
  })
})
