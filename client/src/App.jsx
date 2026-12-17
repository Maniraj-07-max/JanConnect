import LoginPage from './pages/LoginPage.jsx'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Map from './pages/map.jsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/map" element={<Map />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
