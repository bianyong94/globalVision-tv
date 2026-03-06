import { useEffect, useState } from "react"
import { fetchHomeData } from "../services/api"
import type { HomeData } from "../types"
import { VideoCard } from "../components/VideoCard"
import { useTvRemote } from "../hooks/useTvRemote"
import { getProxyUrl } from "../utils/common"

export const HomePage = () => {
  const [data, setData] = useState<HomeData>({ banners: [], sections: [] })
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState("")

  useTvRemote([loading, data.banners.length])

  useEffect(() => {
    setLoading(true)
    fetchHomeData()
      .then(setData)
      .catch((e: Error) => setErr(e.message || "首页加载失败"))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="state">首页加载中...</div>
  if (err) return <div className="state error">{err}</div>

  const banner = data.banners[0]

  return (
    <div className="page">
      {banner && (
        <section className="hero">
          <img
            className="hero-bg"
            src={getProxyUrl(banner.backdrop || banner.poster, { w: 1280, q: 72 })}
            alt={banner.title}
          />
          <div className="hero-mask" />
          <div className="hero-content">
            <h1>{banner.title}</h1>
            <p>{banner.remarks || banner.year || "推荐播放"}</p>
            <VideoCard item={banner} compact />
          </div>
        </section>
      )}

      {data.sections.map((section, idx) => (
        <section className="section" key={section.title}>
          <h2>{section.title}</h2>
          <div className={`rail ${idx === 0 ? "rail-wide" : ""}`}>
            {section.data.map((item) => (
              <VideoCard key={`${section.title}_${item.id}_${item.title}`} item={item} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
