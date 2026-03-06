import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useLocation, useParams } from "react-router-dom"
import { fetchHistory, fetchVideoDetail, saveHistory } from "../services/api"
import type { Episode, HistoryItem, VideoDetail, VideoSource } from "../types"
import { Player } from "../components/Player"
import { useAuth } from "../context/AuthContext"
import { useTvRemote } from "../hooks/useTvRemote"

const parseEpisodes = (vodPlayUrl = ""): Episode[] => {
  if (!vodPlayUrl) return []
  return vodPlayUrl.split("#").map((seg) => {
    const [name, url] = seg.split("$")
    return { name: url ? name : "正片", link: url || name }
  })
}

const toSourceRef = (s: VideoSource) => {
  if (s.source_key && s.vod_id) return `${s.source_key}::${s.vod_id}`
  return ""
}

export const DetailPage = () => {
  const { id } = useParams()
  const { search } = useLocation()
  const { user } = useAuth()

  const [detail, setDetail] = useState<VideoDetail | null>(null)
  const [sourceIndex, setSourceIndex] = useState(0)
  const [epIndex, setEpIndex] = useState(0)
  const [startTime, setStartTime] = useState(0)
  const [loading, setLoading] = useState(true)
  const [kernel, setKernel] = useState<"auto" | "native" | "hls">("auto")
  const timeRef = useRef(0)

  const preferred = useMemo(
    () => new URLSearchParams(search).get("source") || "",
    [search],
  )
  const preferredSeason = useMemo(
    () => new URLSearchParams(search).get("season") || "",
    [search],
  )

  useTvRemote([id, detail?.sources?.length || 0])

  const sources = useMemo(() => detail?.sources || [], [detail?.sources])
  const source = sources[sourceIndex] || null
  const episodes = useMemo(
    () => parseEpisodes(source?.vod_play_url || ""),
    [source],
  )

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)

    Promise.all([
      fetchVideoDetail(id),
      user ? fetchHistory(user.username) : Promise.resolve([]),
    ])
      .then(([d, history]: [VideoDetail, HistoryItem[]]) => {
        if (cancelled) return

        const list = d.sources || []
        let initialIndex = 0

        if (preferred) {
          const hit = list.findIndex((s) => toSourceRef(s) === preferred)
          initialIndex = hit >= 0 ? hit : 0
        } else if (preferredSeason) {
          const hit = list.findIndex((s) =>
            String(s.vod_name || s.source_name || "").includes(preferredSeason),
          )
          initialIndex = hit >= 0 ? hit : 0
        }

        setSourceIndex(initialIndex)
        setDetail(d)

        const currentRef = list[initialIndex]
          ? toSourceRef(list[initialIndex])
          : ""
        const record = history.find((h: HistoryItem) => {
          if (String(h.id) !== String(d.id)) return false
          if (preferred) return String(h.sourceRef || "") === preferred
          if (preferredSeason)
            return String(h.seasonLabel || "").includes(preferredSeason)
          if (currentRef) return String(h.sourceRef || "") === currentRef
          return true
        })

        if (record) {
          setEpIndex(record.episodeIndex || 0)
          setStartTime(record.progress || 0)
          timeRef.current = record.progress || 0
        } else {
          setEpIndex(0)
          setStartTime(0)
          timeRef.current = 0
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id, preferred, preferredSeason, user])

  const save = useCallback(() => {
    if (!user || !detail || timeRef.current <= 5) return
    const currentSourceRef = source ? toSourceRef(source) : ""
    saveHistory({
      username: user.username,
      video: {
        id: detail.id,
        title: detail.title,
        poster: detail.poster,
        type: detail.category || "tv",
        sourceRef: currentSourceRef,
      },
      episodeIndex: epIndex,
      progress: timeRef.current,
    }).catch(() => undefined)
  }, [user, detail, source, epIndex])

  useEffect(() => {
    return () => save()
  }, [save])

  if (loading) return <div className="state">详情加载中...</div>
  if (!detail) return <div className="state error">未找到资源</div>

  const current = episodes[epIndex]

  return (
    <div className="page detail-page premium-layout">
      {/* 顶部两列布局区域：左侧播放器，右侧信息 */}
      <div className="detail-hero">
        <div className="hero-player">
          {current?.link ? (
            <Player
              src={current.link}
              startTime={startTime}
              onTime={(sec) => {
                timeRef.current = sec
              }}
              autoPlay
              kernel={kernel}
              onKernelChange={setKernel}
              episodes={episodes}
              episodeIndex={epIndex}
              onEpisodeChange={(idx) => {
                save()
                setEpIndex(idx)
                setStartTime(0)
                timeRef.current = 0
              }}
              onSwitchSource={() => {
                save()
                setSourceIndex((prev) => {
                  if (sources.length <= 1) return prev
                  return (prev + 1) % sources.length
                })
                setEpIndex(0)
                setStartTime(0)
                timeRef.current = 0
              }}
            />
          ) : (
            <div className="state">暂无可播放链接</div>
          )}
        </div>

        <div className="hero-info">
          <h1 className="video-title">{detail.title}</h1>

          <div className="video-meta-tags">
            {detail.rating && (
              <span className="tag rating">
                <span className="star">★</span> {detail.rating}
              </span>
            )}
            {detail.year && <span className="tag year">{detail.year}</span>}
            {detail.category && (
              <span className="tag category">{detail.category}</span>
            )}
          </div>

          <div className="video-overview">
            {detail.content?.replace(/<[^>]+>/g, "") || "暂无简介"}
          </div>
        </div>
      </div>

      {/* 底部操作区域：线路/季数与选集 */}
      <div className="detail-controls">
        {sources.length > 0 && (
          <div className="control-section">
            <h2 className="section-title">版本 / 季数</h2>
            <div className="chip-row">
              {sources.map((s, idx) => (
                <button
                  key={`${s.vod_id || idx}_${s.vod_name || ""}`}
                  data-tv-focusable="true"
                  tabIndex={0}
                  className={`chip ${sourceIndex === idx ? "active" : ""}`}
                  onClick={() => {
                    save()
                    setSourceIndex(idx)
                    setEpIndex(0)
                    setStartTime(0)
                    timeRef.current = 0
                  }}
                >
                  {s.vod_name || s.source_name || `线路 ${idx + 1}`}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="control-section">
          <h2 className="section-title">选集</h2>
          <div className="episode-grid">
            {episodes.map((ep, idx) => (
              <button
                key={`${ep.name}_${idx}`}
                data-tv-focusable="true"
                tabIndex={0}
                className={`ep-btn ${idx === epIndex ? "active" : ""}`}
                onClick={() => {
                  save()
                  setEpIndex(idx)
                  setStartTime(0)
                  timeRef.current = 0
                }}
              >
                {ep.name || String(idx + 1).padStart(2, "0")}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
