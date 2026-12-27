import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import PhoneFrame from './components/PhoneFrame'
import Layout from './components/Layout'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Analyze from './pages/Analyze'
import Coach from './pages/Coach'
import Library, { ExerciseDetail } from './pages/Library'
import Train from './pages/Train'
import Arena from './pages/Arena'
import Battle from './pages/Battle'
import Settings from './pages/Settings'

function Gate({ children }) {
  const { state } = useApp()
  if (!state.onboarded) return <Navigate to="/welcome" replace />
  return children
}

function AppRoutes() {
  const { state } = useApp()
  return (
    <Routes>
      <Route path="/welcome" element={state.onboarded ? <Navigate to="/" replace /> : <Onboarding />} />
      <Route
        element={
          <Gate>
            <Layout />
          </Gate>
        }
      >
        <Route path="/" element={<Home />} />
        <Route path="/lab" element={<Analyze />} />
        <Route path="/coach" element={<Coach />} />
        <Route path="/library" element={<Library />} />
        <Route path="/library/:id" element={<ExerciseDetail />} />
        <Route path="/train" element={<Train />} />
        <Route path="/progress" element={<Navigate to="/#home-stats" replace />} />
        <Route path="/arena" element={<Arena />} />
        <Route path="/arena/live" element={<Battle />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <PhoneFrame>
          <AppRoutes />
        </PhoneFrame>
      </BrowserRouter>
    </AppProvider>
  )
}
