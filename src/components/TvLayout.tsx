import { NavLink } from "react-router-dom"
import type { PropsWithChildren } from "react"

const tabs = [
  { to: "/", label: "首页" },
  { to: "/search", label: "搜索" },
  { to: "/ai", label: "AI助手" },
  { to: "/history", label: "历史" },
  { to: "/profile", label: "我的" },
]

export const TvLayout = ({ children }: PropsWithChildren) => {
  return (
    <div className="tv-shell">
      <header className="tv-topbar">
        <div className="brand">Global Vision TV</div>
        <div className="hint">方向键移动 · Enter确认 · Back返回</div>
      </header>

      <nav className="tv-nav">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            data-tv-focusable="true"
            tabIndex={0}
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <main className="tv-main">{children}</main>
    </div>
  )
}
