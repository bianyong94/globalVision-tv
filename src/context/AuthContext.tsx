import { createContext, useContext, useMemo, useState } from "react"
import type { PropsWithChildren } from "react"
import type { User } from "../types"

type AuthContextValue = {
  user: User | null
  login: (u: User) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)
const STORAGE_KEY = "GV_TV_USER"

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? (JSON.parse(raw) as User) : null
    } catch {
      return null
    }
  })

  const value = useMemo<AuthContextValue>(() => ({
    user,
    login: (u) => {
      setUser(u)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(u))
    },
    logout: () => {
      setUser(null)
      localStorage.removeItem(STORAGE_KEY)
    },
  }), [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider")
  return ctx
}
