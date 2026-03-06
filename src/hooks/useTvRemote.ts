import { useEffect } from "react"
import { findNext, getFocusable, type Direction } from "../lib/focus"

const toDirection = (key: string): Direction | null => {
  if (key === "ArrowLeft") return "left"
  if (key === "ArrowRight") return "right"
  if (key === "ArrowUp") return "up"
  if (key === "ArrowDown") return "down"
  return null
}

export const useTvRemote = (deps: unknown[] = []) => {
  useEffect(() => {
    const ensureFocus = () => {
      if (document.fullscreenElement) return
      const active = document.activeElement as HTMLElement | null
      if (active && active !== document.body) return
      if (active && active.dataset.tvFocusable === "true") return
      const first = getFocusable(document)[0]
      first?.focus()
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const direction = toDirection(e.key)
      const active = document.activeElement as HTMLElement | null
      const all = getFocusable(document)
      const activeTag = active?.tagName?.toLowerCase()
      const typingField =
        activeTag === "input" || activeTag === "textarea" || activeTag === "select"
      if (document.fullscreenElement && (e.key === "Backspace" || e.key === "Escape")) {
        return
      }

      if (direction) {
        if (typingField) return
        e.preventDefault()
        if (!active) {
          all[0]?.focus()
          return
        }
        const next = findNext(active, all, direction)
        next?.focus()
        return
      }

      if ((e.key === "Enter" || e.key === " ") && active) {
        const clickable = active as HTMLElement & { click?: () => void }
        if (typeof clickable.click === "function") {
          e.preventDefault()
          clickable.click()
        }
      }

      if (e.key === "Backspace" || e.key === "Escape" || e.key === "GoBack") {
        if (window.history.length > 1) {
          e.preventDefault()
          window.history.back()
        }
      }
    }

    const timer = window.setTimeout(ensureFocus, 50)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("keydown", onKeyDown)
    }
  }, deps)
}
