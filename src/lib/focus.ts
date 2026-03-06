export type Direction = "left" | "right" | "up" | "down"

const center = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 })

const directionalCheck = (from: DOMRect, to: DOMRect, direction: Direction) => {
  const a = center(from)
  const b = center(to)
  if (direction === "left") return b.x < a.x
  if (direction === "right") return b.x > a.x
  if (direction === "up") return b.y < a.y
  return b.y > a.y
}

const score = (from: DOMRect, to: DOMRect, direction: Direction) => {
  const a = center(from)
  const b = center(to)
  const dx = b.x - a.x
  const dy = b.y - a.y
  if (direction === "left" || direction === "right") {
    return Math.abs(dx) * 2 + Math.abs(dy) * 3
  }
  return Math.abs(dy) * 2 + Math.abs(dx) * 3
}

export const getFocusable = (root: ParentNode = document) => {
  return Array.from(root.querySelectorAll<HTMLElement>("[data-tv-focusable='true']"))
    .filter((el) => !el.hasAttribute("disabled") && el.tabIndex >= 0)
}

export const findNext = (current: HTMLElement, all: HTMLElement[], direction: Direction) => {
  const from = current.getBoundingClientRect()
  let best: { node: HTMLElement; score: number } | null = null

  for (const node of all) {
    if (node === current) continue
    const rect = node.getBoundingClientRect()
    if (!directionalCheck(from, rect, direction)) continue

    const s = score(from, rect, direction)
    if (!best || s < best.score) best = { node, score: s }
  }

  return best?.node || null
}
