import { FormEvent, useState } from "react"
import { useAuth } from "../context/AuthContext"
import { login, register } from "../services/api"
import { useTvRemote } from "../hooks/useTvRemote"

export const ProfilePage = () => {
  const { user, login: loginCtx, logout } = useAuth()
  const [isLogin, setIsLogin] = useState(true)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [err, setErr] = useState("")
  const [loading, setLoading] = useState(false)

  useTvRemote([isLogin, user?.username || "", loading])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) return
    setLoading(true)
    setErr("")
    try {
      const u = isLogin
        ? await login(username.trim(), password)
        : await register(username.trim(), password)
      loginCtx(u)
      setPassword("")
    } catch (error: any) {
      setErr(error.message || "操作失败")
    } finally {
      setLoading(false)
    }
  }

  // 已登录状态的精致卡片
  if (user) {
    return (
      <div className="page auth-page">
        <div className="auth-card">
          <div className="avatar-placeholder">👤</div>
          <h2 className="welcome-text">{user.username}</h2>
          <p className="hint">已登录</p>
          <button
            data-tv-focusable="true"
            tabIndex={0}
            className="auth-btn danger"
            onClick={logout}
          >
            退出登录
          </button>
        </div>
      </div>
    )
  }

  // 登录/注册表单卡片
  return (
    <div className="page auth-page">
      <div className="auth-card">
        <h2 className="auth-title">{isLogin ? "欢迎回来" : "创建账号"}</h2>

        <form className="auth-form" onSubmit={onSubmit}>
          <input
            data-tv-focusable="true"
            tabIndex={0}
            className="auth-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="用户名"
          />
          <input
            data-tv-focusable="true"
            tabIndex={0}
            className="auth-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="密码"
          />

          {err && <div className="state error">{err}</div>}

          <button
            data-tv-focusable="true"
            tabIndex={0}
            type="submit"
            className="auth-btn primary"
          >
            {loading ? "处理中..." : isLogin ? "登录" : "注册"}
          </button>
        </form>

        <button
          data-tv-focusable="true"
          tabIndex={0}
          className="auth-toggle"
          onClick={() => setIsLogin((v) => !v)}
        >
          {isLogin ? "没有账号？按此注册" : "已有账号？返回登录"}
        </button>
      </div>
    </div>
  )
}
