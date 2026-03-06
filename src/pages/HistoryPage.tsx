import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { fetchHistory } from "../services/api"
import type { HistoryItem } from "../types"
import { useTvRemote } from "../hooks/useTvRemote"
import { getProxyUrl } from "../utils/common"

export const HistoryPage = () => {
  const { user } = useAuth()
  const [list, setList] = useState<HistoryItem[]>([])
  const [loading, setLoading] = useState(false)

  useTvRemote([list.length, user?.username || ""])

  useEffect(() => {
    if (!user) return
    setLoading(true)
    fetchHistory(user.username)
      .then(setList)
      .finally(() => setLoading(false))
  }, [user])

  if (!user) return <div className="state">请先到“我的”页面登录</div>
  if (loading) return <div className="state">历史加载中...</div>

  return (
    <div className="page">
      <h1>观看历史</h1>
      <div className="card-grid">
        {list.map((item) => {
          const qs = new URLSearchParams()
          if (item.sourceRef) qs.set("source", item.sourceRef)
          if (item.seasonLabel) qs.set("season", item.seasonLabel)

          return (
            <Link
              key={`${item.id}_${item.viewedAt}_${item.sourceRef || ""}`}
              to={`/detail/${item.id}${qs.toString() ? `?${qs.toString()}` : ""}`}
              className="card-item"
              data-tv-focusable="true"
              tabIndex={0}
            >
              <img
                src={getProxyUrl(item.poster, { w: 260, q: 72 })}
                alt={item.title}
                onError={(e) => {
                  e.currentTarget.style.opacity = "0.2"
                }}
              />
              <div>
                <div className="card-title">{item.title}</div>
                <div className="card-sub">{item.seasonLabel || "默认版本"} · 第{(item.episodeIndex || 0) + 1}集</div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
