import { useEffect, useMemo, useRef, useState, useCallback } from "react"
import Hls from "hls.js"

type KernelMode = "auto" | "native" | "hls"

type Props = {
  src: string
  onTime?: (sec: number) => void
  startTime?: number
  autoPlay?: boolean
  kernel?: KernelMode
  onKernelChange?: (mode: KernelMode) => void
  onPlaying?: () => void
  onWaiting?: () => void
  onError?: (reason: string) => void
  episodes?: Array<{ name: string; link: string }>
  episodeIndex?: number
  onEpisodeChange?: (idx: number) => void
  onSwitchSource?: () => void
}

export const Player = ({
  src,
  onTime,
  startTime = 0,
  autoPlay = true,
  kernel = "auto",
  onKernelChange,
  onPlaying,
  onWaiting,
  onError,
  episodes = [],
  episodeIndex = 0,
  onEpisodeChange,
  onSwitchSource,
}: Props) => {
  const ref = useRef<HTMLVideoElement | null>(null)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [fitMode, setFitMode] = useState<"contain" | "cover">("contain")
  const [showFullscreenPanel, setShowFullscreenPanel] = useState(false)
  const [seekHint, setSeekHint] = useState("")

  const onTimeRef = useRef(onTime)
  const onPlayingRef = useRef(onPlaying)
  const onWaitingRef = useRef(onWaiting)
  const onErrorRef = useRef(onError)
  const hidePanelTimerRef = useRef<number | null>(null)

  useEffect(() => {
    onTimeRef.current = onTime
    onPlayingRef.current = onPlaying
    onWaitingRef.current = onWaiting
    onErrorRef.current = onError
  }, [onTime, onPlaying, onWaiting, onError])

  // 重置/启动控制面板的自动隐藏定时器 (TV端常见交互)
  const resetHideTimer = useCallback(() => {
    if (hidePanelTimerRef.current)
      window.clearTimeout(hidePanelTimerRef.current)
    hidePanelTimerRef.current = window.setTimeout(() => {
      setShowFullscreenPanel(false)
    }, 8000) // 8秒无操作自动隐藏
  }, [])

  useEffect(() => {
    const video = ref.current
    if (!video || !src) return

    let hls: Hls | null = null
    const isM3u8 = /\.m3u8($|\?)/i.test(src)
    const shouldUseNative =
      kernel === "native" ||
      !isM3u8 ||
      (kernel === "auto" &&
        video.canPlayType("application/vnd.apple.mpegurl") !== "")

    video.preload = "auto"
    video.src = ""
    video.load()

    if (shouldUseNative) {
      video.src = src
    } else if (Hls.isSupported()) {
      hls = new Hls({
        lowLatencyMode: true,
        enableWorker: true,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        backBufferLength: 30,
        manifestLoadingTimeOut: 8000,
        levelLoadingTimeOut: 8000,
        fragLoadingTimeOut: 12000,
      })
      hls.loadSource(src)
      hls.attachMedia(video)
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) onErrorRef.current?.(`hls_fatal_${data.type}`)
      })
    } else {
      video.src = src
    }

    const onLoaded = () => {
      if (startTime > 0) video.currentTime = startTime
      if (autoPlay) {
        const p = video.play()
        if (p && typeof p.catch === "function") p.catch(() => undefined)
      }
    }
    const onTick = () => onTimeRef.current?.(video.currentTime)
    const onPlay = () => {
      setIsPlaying(true)
      onPlayingRef.current?.()
    }
    const onPause = () => setIsPlaying(false)
    const onWait = () => onWaitingRef.current?.()
    const onMediaError = () => onErrorRef.current?.("media_error")

    video.addEventListener("loadedmetadata", onLoaded)
    video.addEventListener("timeupdate", onTick)
    video.addEventListener("playing", onPlay)
    video.addEventListener("pause", onPause)
    video.addEventListener("waiting", onWait)
    video.addEventListener("stalled", onWait)
    video.addEventListener("error", onMediaError)

    return () => {
      video.removeEventListener("loadedmetadata", onLoaded)
      video.removeEventListener("timeupdate", onTick)
      video.removeEventListener("playing", onPlay)
      video.removeEventListener("pause", onPause)
      video.removeEventListener("waiting", onWait)
      video.removeEventListener("stalled", onWait)
      video.removeEventListener("error", onMediaError)
      hls?.destroy()
    }
  }, [src, startTime, autoPlay, kernel])

  useEffect(() => {
    const onFullscreen = () =>
      setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", onFullscreen)
    return () => document.removeEventListener("fullscreenchange", onFullscreen)
  }, [])

  useEffect(() => {
    if (!isFullscreen) setShowFullscreenPanel(false)
  }, [isFullscreen])

  // 监听全屏下的遥控器按键
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // 坑1：必须是全屏状态。如果你想在非全屏下也能测试，可以暂时把这行注释掉
      if (!document.fullscreenElement) return

      const video = ref.current
      if (!video) return

      const active = document.activeElement as HTMLElement | null
      const tag = active?.tagName?.toLowerCase()
      if (tag === "input" || tag === "textarea" || tag === "select") return

      // 坑2：兼容老旧 TV 内核的键值识别
      const isDown =
        e.key === "ArrowDown" || e.key === "Down" || e.keyCode === 40
      const isLeft =
        e.key === "ArrowLeft" || e.key === "Left" || e.keyCode === 37
      const isRight =
        e.key === "ArrowRight" || e.key === "Right" || e.keyCode === 39
      const isEnter = e.key === "Enter" || e.keyCode === 13
      const isBack =
        e.key === "Escape" ||
        e.key === "Backspace" ||
        e.keyCode === 27 ||
        e.keyCode === 8

      // 面板已经显示时的逻辑
      if (showFullscreenPanel) {
        resetHideTimer()

        // 按返回键关闭控制面板
        if (isBack) {
          e.preventDefault()
          setShowFullscreenPanel(false)
        }
        return
      }

      // ---------------- 面板未显示时的逻辑 ----------------

      // 按下或确认键呼出面板
      if (isDown || isEnter) {
        e.preventDefault()
        setShowFullscreenPanel(true)
        resetHideTimer()
        return
      }

      // 左右快进/快退
      if (isLeft || isRight) {
        e.preventDefault()
        const delta = isRight ? 10 : -10
        const next = Math.max(
          0,
          Math.min(
            video.duration || Number.MAX_SAFE_INTEGER,
            video.currentTime + delta,
          ),
        )
        video.currentTime = next
        setSeekHint(`${delta > 0 ? "快进" : "快退"} ${Math.abs(delta)}s`)
        window.setTimeout(() => setSeekHint(""), 800)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [showFullscreenPanel, resetHideTimer])

  const togglePlay = () => {
    const video = ref.current
    if (!video) return
    if (video.paused) {
      const p = video.play()
      if (p && typeof p.catch === "function") p.catch(() => undefined)
    } else {
      video.pause()
    }
  }

  const toggleFullscreen = async () => {
    const wrap = wrapRef.current
    if (!wrap) return
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }
    await wrap.requestFullscreen()
  }

  return (
    <div className="player-box" ref={wrapRef}>
      {/* 非全屏时，除了原生video的controls，不再显示额外的 toolbar */}
      <video
        ref={ref}
        controls={!isFullscreen} // 全屏时建议隐藏原生controls，使用你的定制面板
        playsInline
        controlsList="nodownload"
        className={`player-video fit-${fitMode}`}
      />

      {seekHint && <div className="seek-hint">{seekHint}</div>}

      {/* 仅在全屏且激活时显示控制面板 */}
      {isFullscreen && showFullscreenPanel && (
        <div className="fullscreen-panel">
          <div className="player-kernel-group">
            <button
              data-tv-focusable="true"
              tabIndex={0}
              className="chip"
              onClick={togglePlay}
            >
              {isPlaying ? "暂停" : "播放"}
            </button>
            <button
              data-tv-focusable="true"
              tabIndex={0}
              className={`chip ${kernel === "auto" ? "active" : ""}`}
              onClick={() => onKernelChange?.("auto")}
            >
              自动内核
            </button>
            <button
              data-tv-focusable="true"
              tabIndex={0}
              className={`chip ${kernel === "native" ? "active" : ""}`}
              onClick={() => onKernelChange?.("native")}
            >
              原生内核
            </button>
            <button
              data-tv-focusable="true"
              tabIndex={0}
              className={`chip ${kernel === "hls" ? "active" : ""}`}
              onClick={() => onKernelChange?.("hls")}
            >
              HLS内核
            </button>
            <button
              data-tv-focusable="true"
              tabIndex={0}
              className="chip"
              onClick={() => onSwitchSource?.()}
            >
              切换线路
            </button>
            <button
              data-tv-focusable="true"
              tabIndex={0}
              className="chip"
              onClick={() =>
                setFitMode((prev) => (prev === "contain" ? "cover" : "contain"))
              }
            >
              {fitMode === "contain" ? "铺满" : "原比例"}
            </button>
            <button
              data-tv-focusable="true"
              tabIndex={0}
              className="chip"
              onClick={toggleFullscreen}
            >
              退出全屏
            </button>
          </div>

          {episodes.length > 1 && (
            <div className="episode-strip">
              {episodes.map((ep, idx) => (
                <button
                  key={`${ep.name}_${idx}`}
                  data-tv-focusable="true"
                  tabIndex={0}
                  className={`ep-btn ${idx === episodeIndex ? "active" : ""}`}
                  onClick={() => onEpisodeChange?.(idx)}
                >
                  {ep.name || String(idx + 1).padStart(2, "0")}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
