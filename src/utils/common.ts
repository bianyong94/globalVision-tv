interface ProxyOptions {
  w?: number
  q?: number
}

const resolveApiBase = () => {
  const raw = (import.meta.env.VITE_API_BASE_URL || "/api").trim()
  if (raw.endsWith("/api")) return raw
  if (raw.endsWith("/api/")) return raw.slice(0, -1)
  return `${raw.replace(/\/+$/, "")}/api`
}

export const getProxyUrl = (url?: string, options: ProxyOptions = {}) => {
  if (!url) return ""
  if (url.includes("/api/image/proxy?url=")) return url

  const normalized = url.startsWith("//") ? `https:${url}` : url
  const directUrl = normalized.startsWith("http://")
    ? normalized.replace("http://", "https://")
    : normalized

  const apiBase = resolveApiBase()
  const params = new URLSearchParams({ url: directUrl })

  if (options.w && Number.isFinite(options.w)) params.set("w", String(Math.floor(options.w)))
  if (options.q && Number.isFinite(options.q)) params.set("q", String(Math.floor(options.q)))

  return `${apiBase}/image/proxy?${params.toString()}`
}
