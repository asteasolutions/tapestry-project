export type LiteralColor = `#${string}`

export function nthIndexOf(str: string, char: string, count: number, from = 0, backwards = false) {
  let i
  if (backwards) {
    let startIndex = 0
    let matchCount = 0
    for (i = from; i >= 0; --i) {
      if (str[i] === char) {
        startIndex = i
        ++matchCount
      }
      if (matchCount === count) {
        break
      }
    }
    if (i === -1) {
      startIndex = 0
    }
    return startIndex
  }

  let matchCount = 0
  const len = str.length
  let endIndex = len - 1
  for (i = from; i < len; ++i) {
    if (str[i] === char) {
      endIndex = i
      ++matchCount
    }
    if (matchCount === count) {
      break
    }
  }
  if (i === len) {
    endIndex = len - 1
  }

  return endIndex
}

export function formatMediaTime(seconds: number) {
  const total = Math.floor(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}
