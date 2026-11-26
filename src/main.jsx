import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { TrackerProvider } from './store.jsx'
import { TasksProvider } from './tasks.jsx'
import { MusicProvider } from './music.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <TrackerProvider>
        <TasksProvider>
          <MusicProvider>
            <App />
          </MusicProvider>
        </TasksProvider>
      </TrackerProvider>
    </BrowserRouter>
  </StrictMode>,
)
