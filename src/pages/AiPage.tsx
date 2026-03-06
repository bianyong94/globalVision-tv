import { FormEvent, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { askAI } from "../services/api"
import { useTvRemote } from "../hooks/useTvRemote"

const splitTitles = (arr: string[]) => {
  const set = new Set<string>()
  for (const line of arr) {
    const quoted = line.match(/《(.*?)》/g)
    if (quoted?.length) {
      for (const q of quoted) set.add(q.replace(/[《》]/g, "").trim())
      continue
    }
    for (const p of line.split(/[，,、;；]/)) {
      const t = p.trim()
      if (t.length >= 2 && t.length <= 40 && !/无法|联网|实时|推测|根据|没有|空/.test(t)) {
        set.add(t)
      }
    }
  }
  return Array.from(set)
}

export const AiPage = () => {
  const [q, setQ] = useState("")
  const [loading, setLoading] = useState(false)
  const [raw, setRaw] = useState<string[]>([])
  const [err, setErr] = useState("")

  const titles = useMemo(() => splitTitles(raw), [raw])
  useTvRemote([titles.length, loading])

  const run = async (e: FormEvent) => {
    e.preventDefault()
    if (!q.trim()) return
    setErr("")
    setLoading(true)
    try {
      const data = await askAI(q.trim())
      setRaw(data)
      if (!data.length) setErr("暂无结果，建议换个问法")
    } catch (error: any) {
      setErr(error.message || "AI请求失败")
      setRaw([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <h1>AI影视助手</h1>
      <form className="search-box" onSubmit={run}>
        <input
          data-tv-focusable="true"
          tabIndex={0}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="例如：推荐几部杨幂的剧"
        />
        <button data-tv-focusable="true" tabIndex={0} type="submit">提问</button>
      </form>

      {loading && <div className="state">AI分析中...</div>}
      {err && <div className="state error">{err}</div>}

      <div className="card-grid">
        {titles.map((name) => (
          <Link
            key={name}
            to={`/search?q=${encodeURIComponent(name)}`}
            className="card-item"
            data-tv-focusable="true"
            tabIndex={0}
          >
            <div>
              <div className="h-title">{name}</div>
              <div className="h-sub">点击进入搜索页查看可播放资源</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
