import { Link } from "react-router-dom"
import type { VideoSummary } from "../types"
import { getProxyUrl } from "../utils/common"

type Props = {
  item: VideoSummary
  compact?: boolean
}

export const VideoCard = ({ item, compact = false }: Props) => {
  const score = Number(item.rating || 0)
  return (
    <Link
      to={`/detail/${item.id}${item.source_ref ? `?source=${encodeURIComponent(item.source_ref)}` : ""}${item.season_label ? `${item.source_ref ? "&" : "?"}season=${encodeURIComponent(item.season_label)}` : ""}`}
      className={`video-card ${compact ? "compact" : ""}`}
      data-tv-focusable="true"
      tabIndex={0}
    >
      <div className="poster-wrap">
        <img
          src={getProxyUrl(item.poster, { w: 360, q: 74 })}
          alt={item.title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.opacity = "0.2"
            e.currentTarget.style.objectFit = "contain"
          }}
        />
        {score > 0 && <span className="score">{score.toFixed(1)}</span>}
      </div>
      <div className="title" title={item.title}>{item.title}</div>
      <div className="meta">{item.year || "--"} {item.remarks ? `· ${item.remarks}` : ""}</div>
    </Link>
  )
}
