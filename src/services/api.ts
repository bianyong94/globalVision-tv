import axios from "axios"
import type { HistoryItem, HomeData, SearchResult, User, VideoDetail } from "../types"

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").trim()

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
})

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(new Error(error?.response?.data?.message || error?.message || "请求失败")),
)

export const fetchHomeData = async (): Promise<HomeData> => {
  const res = await api.get("/v2/home")
  return res.data?.data || { banners: [], sections: [] }
}

export const fetchVideos = async (params: {
  pg?: number
  cat?: string
  tag?: string
  wd?: string
  sort?: string
  view?: "season"
}): Promise<SearchResult> => {
  const res = await api.get("/v2/videos", { params })
  return {
    list: res.data?.list || [],
    total: res.data?.total || 0,
    pagecount: res.data?.pagecount || 1,
  }
}

export const fetchVideoDetail = async (id: string | number): Promise<VideoDetail> => {
  const res = await api.get(`/detail/${id}`)
  return res.data?.data || res.data
}

export const askAI = async (question: string): Promise<string[]> => {
  const res = await api.post("/ai/ask", { question })
  return Array.isArray(res.data?.data) ? res.data.data : []
}

export const login = async (username: string, password: string): Promise<User> => {
  const res = await api.post("/auth/login", { username, password })
  if (res.data?.code !== 200) throw new Error(res.data?.message || "登录失败")
  return res.data.data
}

export const register = async (username: string, password: string): Promise<User> => {
  const res = await api.post("/auth/register", { username, password })
  if (res.data?.code !== 200) throw new Error(res.data?.message || "注册失败")
  return res.data.data
}

export const fetchHistory = async (username: string): Promise<HistoryItem[]> => {
  const res = await api.get("/user/history", { params: { username } })
  return Array.isArray(res.data?.data) ? res.data.data : []
}

export const saveHistory = async (payload: {
  username: string
  video: {
    id: string | number
    title: string
    poster: string
    type: string
    seasonLabel?: string
    sourceRef?: string
  }
  episodeIndex: number
  progress: number
}) => {
  await api.post("/user/history", payload)
}
