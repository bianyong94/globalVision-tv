export interface VideoSummary {
  id: number | string
  title: string
  poster: string
  backdrop?: string
  remarks?: string
  year?: number | string
  rating?: number | string
  category?: string
  source_ref?: string
  season_label?: string
}

export interface VideoSource {
  source_key?: string
  source_name?: string
  vod_name?: string
  vod_id?: string
  remarks?: string
  health?: "good" | "unknown" | "bad"
  latency_ms?: number | null
  vod_play_url: string
}

export interface Episode {
  name: string
  link: string
}

export interface VideoDetail extends VideoSummary {
  actors?: string
  director?: string
  content?: string
  area?: string
  language?: string
  duration?: string
  category?: string
  sources: VideoSource[]
}

export interface HomeData {
  banners: VideoSummary[]
  sections: {
    title: string
    type: "scroll" | "grid"
    data: VideoSummary[]
  }[]
}

export interface SearchResult {
  list: VideoSummary[]
  total?: number
  pagecount?: number
}

export interface User {
  id: string
  username: string
}

export interface HistoryItem extends VideoSummary {
  episodeIndex: number
  progress: number
  viewedAt: string
  seasonLabel?: string
  sourceRef?: string
}
