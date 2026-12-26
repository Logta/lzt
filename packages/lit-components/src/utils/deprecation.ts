const reported = new Set<string>()

/** Reports the use of a deprecated name, once per page. */
export function warnDeprecated(tag: string, old: string, current: string) {
  const message = `<${tag}>: ${old} は非推奨です。${current} を使ってください。`
  if (reported.has(message)) return
  reported.add(message)
  console.warn(message)
}
