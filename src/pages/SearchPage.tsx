import { FormEvent, useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { fetchVideos } from "../services/api"
import type { VideoSummary } from "../types"
import { VideoCard } from "../components/VideoCard"
import { useTvRemote } from "../hooks/useTvRemote"

const CATS = [
  { key: "all", label: "全局" },
  { key: "movie", label: "电影" },
  { key: "tv", label: "剧集" },
  { key: "anime", label: "动漫" },
  { key: "variety", label: "综艺" },
  { key: "sports", label: "体育" },
]

export const SearchPage = () => {
  const [params] = useSearchParams()
  const [kw, setKw] = useState("")
  const [cat, setCat] = useState("all")
  const [list, setList] = useState<VideoSummary[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState("")
  const pendingFocusIndexRef = useRef<number | null>(null)

  useTvRemote([list.length, cat])
  const pageSize = useMemo(() => 20, [])

  useEffect(() => {
    const q = params.get("q") || ""
    if (!q) return
    setKw(q)
    setLoading(true)
    fetchVideos({
      wd: q,
      cat: cat === "all" ? undefined : cat,
      sort: "time",
      view: "season",
      pg: 1,
    })
      .then((res) => {
        const items = res.list || []
        setList(items)
        setPage(1)
        setHasMore(items.length >= pageSize)
      })
      .catch((e: any) => setErr(e.message || "搜索失败"))
      .finally(() => setLoading(false))
  }, [params, cat])

  const runSearch = async () => {
    setLoading(true)
    setErr("")
    try {
      const res = await fetchVideos({
        wd: kw.trim() || undefined,
        cat: cat === "all" ? undefined : cat,
        sort: "time",
        view: kw.trim() ? "season" : undefined,
        pg: 1,
      })
      const items = res.list || []
      setList(items)
      setPage(1)
      setHasMore(items.length >= pageSize)
    } catch (e: any) {
      setErr(e.message || "搜索失败")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    runSearch()
  }, [cat])

  const loadMore = async () => {
    if (loading || !hasMore) return
    setLoading(true)
    setErr("")
    try {
      const nextPage = page + 1
      const res = await fetchVideos({
        wd: kw.trim() || undefined,
        cat: cat === "all" ? undefined : cat,
        sort: "time",
        view: kw.trim() ? "season" : undefined,
        pg: nextPage,
      })
      const items = res.list || []
      setList((prev) => [...prev, ...items])
      setPage(nextPage)
      setHasMore(items.length >= pageSize)
    } catch (e: any) {
      setErr(e.message || "加载更多失败")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const getGridCards = () =>
      Array.from(document.querySelectorAll<HTMLElement>(".grid .video-card"))

    const getColumns = (cards: HTMLElement[]) => {
      if (cards.length <= 1) return 1
      const top0 = cards[0].getBoundingClientRect().top
      let cols = 1
      for (let i = 1; i < cards.length; i += 1) {
        const top = cards[i].getBoundingClientRect().top
        if (Math.abs(top - top0) < 8) cols += 1
        else break
      }
      return Math.max(1, cols)
    }

    const hasCardBelow = (current: HTMLElement, cards: HTMLElement[]) => {
      const rect = current.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      return cards.some((card) => {
        if (card === current) return false
        const r = card.getBoundingClientRect()
        const withinX = cx >= r.left && cx <= r.right
        return withinX && r.top > rect.top + 8
      })
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null
      const tag = active?.tagName?.toLowerCase()
      const typing =
        tag === "input" || tag === "textarea" || tag === "select"
      if (typing) return
      if (e.key === "PageDown" || e.key === "End") {
        if (hasMore && !loading) {
          e.preventDefault()
          loadMore()
        }
      }
      if (e.key === "ArrowDown" && active && hasMore && !loading) {
        const cards = getGridCards()
        const idx = cards.indexOf(active)
        if (idx === -1) return
        if (hasCardBelow(active, cards)) return
        const cols = getColumns(cards)
        pendingFocusIndexRef.current = idx + cols
        e.preventDefault()
        loadMore()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [hasMore, loading, page, kw, cat, pageSize])

  useEffect(() => {
    const target = pendingFocusIndexRef.current
    if (target === null) return
    const cards = Array.from(
      document.querySelectorAll<HTMLElement>(".grid .video-card"),
    )
    const next = cards[target]
    if (next) {
      next.focus()
      pendingFocusIndexRef.current = null
      return
    }
    if (!loading) pendingFocusIndexRef.current = null
  }, [list.length, loading])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    runSearch()
  }

  return (
    <div className="page">
      <form className="search-box" onSubmit={onSubmit}>
        <input
          data-tv-focusable="true"
          tabIndex={0}
          value={kw}
          onChange={(e) => setKw(e.target.value)}
          placeholder="搜索影片、剧集、演员"
        />
        <button data-tv-focusable="true" tabIndex={0} type="submit">搜索</button>
      </form>

      <div className="chip-row">
        {CATS.map((c) => (
          <button
            key={c.key}
            data-tv-focusable="true"
            tabIndex={0}
            className={`chip ${cat === c.key ? "active" : ""}`}
            onClick={() => setCat(c.key)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {loading && <div className="state">搜索中...</div>}
      {err && <div className="state error">{err}</div>}

      <div className="grid">
        {list.map((item) => (
          <VideoCard key={`${item.id}_${item.title}_${item.source_ref || ""}`} item={item} />
        ))}
      </div>

      {hasMore && (
        <div className="load-more">
          <button
            data-tv-focusable="true"
            tabIndex={0}
            className="chip"
            onClick={loadMore}
            disabled={loading}
          >
            {loading ? "加载中..." : "加载更多"}
          </button>
        </div>
      )}
    </div>
  )
}
