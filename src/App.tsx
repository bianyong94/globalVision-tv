import { Navigate, Route, Routes } from "react-router-dom"
import { TvLayout } from "./components/TvLayout"
import { HomePage } from "./pages/HomePage"
import { SearchPage } from "./pages/SearchPage"
import { DetailPage } from "./pages/DetailPage"
import { HistoryPage } from "./pages/HistoryPage"
import { AiPage } from "./pages/AiPage"
import { ProfilePage } from "./pages/ProfilePage"

export default function App() {
  return (
    <TvLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/detail/:id" element={<DetailPage />} />
        <Route path="/ai" element={<AiPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </TvLayout>
  )
}
