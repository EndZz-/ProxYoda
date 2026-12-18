import { useState, useEffect, useCallback } from 'react'
import './App.css'
import SettingsPanel from './components/SettingsPanel'
import Dashboard from './components/Dashboard'
import { ModalProvider, useModal } from './components/Modal'

// App version - update this when releasing new versions
const APP_VERSION = '1.0.7'

function AppContent({ settings, setSettings, ...props }) {
  const { alert, confirm } = useModal()
  const [updateChecked, setUpdateChecked] = useState(false)

  const runUpdateCheck = useCallback(async (isManual = false) => {
    if (!window.electronAPI?.checkForUpdates) {
      if (isManual) {
        await alert('Update checking is only available in the desktop app.', 'Check for Updates')
      }
      return
    }

    try {
      const result = await window.electronAPI.checkForUpdates(APP_VERSION)

      if (result.error) {
        if (isManual) {
          await alert(`⚠️ Could not check for updates.\n\n${result.error}`, 'Check for Updates')
        }
        return
      }

      if (result.hasUpdate) {
        const shouldUpdate = await confirm(
          `🎉 Update Available!\n\nA new version of ProxYoda is available.\n\nCurrent: v${result.currentVersion}\nLatest: v${result.latestVersion}\n\nWould you like to download the update?`,
          'Update Available'
        )

        if (shouldUpdate) {
          await window.electronAPI.openExternal(result.releaseUrl)
        }
      } else if (isManual) {
        await alert(
          `✅ You are up to date!\n\nProxYoda v${APP_VERSION} is the latest version.`,
          'Check for Updates'
        )
      }
    } catch (error) {
      console.log('Update check failed:', error)
      if (isManual) {
        await alert(`⚠️ Could not check for updates.\n\n${error.message}`, 'Check for Updates')
      }
    }
  }, [alert, confirm])

  // Check for updates on startup
  useEffect(() => {
    if (updateChecked) return

    // Delay the check slightly to let the app load first
    const timer = setTimeout(async () => {
      await runUpdateCheck(false)
      setUpdateChecked(true)
    }, 1500)
    return () => clearTimeout(timer)
  }, [updateChecked, runUpdateCheck])

  // Listen for Help -> Check for Updates menu action
  useEffect(() => {
    if (!window.electronAPI?.onCheckForUpdates) return
    return window.electronAPI.onCheckForUpdates(() => {
      runUpdateCheck(true)
    })
  }, [runUpdateCheck])

  return <AppMain settings={settings} setSettings={setSettings} {...props} />
}

function AppMain({
  settings,
  setSettings,
  dirHandles,
  setDirHandles,
  files,
  setFiles,
  selectedFiles,
  setSelectedFiles,
  filter,
  setFilter,
  hiddenPresets,
  setHiddenPresets,
  searchQuery,
  setSearchQuery,
  lastRefresh,
  setLastRefresh,
  isScanning,
  setIsScanning,
  scanProgress,
  setScanProgress,
  activeTab,
  setActiveTab
}) {
  return (
    <>
      <header className="app-header">
        <div className="app-title">
          <h1>ProxYoda - Video Proxy Manager</h1>
          <span className="app-version">v{APP_VERSION}</span>
        </div>
        <nav className="app-nav">
          <button
            className={`nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          <button
            className={`nav-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            Settings
          </button>
        </nav>
      </header>

      <main className="app-main">
        {activeTab === 'dashboard' && (
          <Dashboard
            settings={settings}
            setSettings={setSettings}
            dirHandles={dirHandles}
            setDirHandles={setDirHandles}
            files={files}
            setFiles={setFiles}
            selectedFiles={selectedFiles}
            setSelectedFiles={setSelectedFiles}
            filter={filter}
            setFilter={setFilter}
            hiddenPresets={hiddenPresets}
            setHiddenPresets={setHiddenPresets}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            lastRefresh={lastRefresh}
            setLastRefresh={setLastRefresh}
            isScanning={isScanning}
            setIsScanning={setIsScanning}
            scanProgress={scanProgress}
            setScanProgress={setScanProgress}
          />
        )}
        {activeTab === 'settings' && <SettingsPanel settings={settings} setSettings={setSettings} />}
      </main>
    </>
  )
}

function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('proxySettings')
    return saved ? JSON.parse(saved) : {
      originalPath: '',
      proxyPath: '',
      resolutionMappings: {},
      presets: {},
      selectedAmeVersion: null, // Will be auto-detected on first load
    }
  })
  const [dirHandles, setDirHandles] = useState({
    original: null,
    proxy: null,
  })
  const [files, setFiles] = useState([])
  const [selectedFiles, setSelectedFiles] = useState(new Set())
  const [filter, setFilter] = useState('all')
  const [hiddenPresets, setHiddenPresets] = useState(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [lastRefresh, setLastRefresh] = useState(null)
  const [isScanning, setIsScanning] = useState(false)
  const [scanProgress, setScanProgress] = useState({ current: 0, total: 0 })

  useEffect(() => {
    localStorage.setItem('proxySettings', JSON.stringify(settings))
  }, [settings])

  return (
    <ModalProvider>
      <div className="app">
        <AppContent
          settings={settings}
          setSettings={setSettings}
          dirHandles={dirHandles}
          setDirHandles={setDirHandles}
          files={files}
          setFiles={setFiles}
          selectedFiles={selectedFiles}
          setSelectedFiles={setSelectedFiles}
          filter={filter}
          setFilter={setFilter}
          hiddenPresets={hiddenPresets}
          setHiddenPresets={setHiddenPresets}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          lastRefresh={lastRefresh}
          setLastRefresh={setLastRefresh}
          isScanning={isScanning}
          setIsScanning={setIsScanning}
          scanProgress={scanProgress}
          setScanProgress={setScanProgress}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />
      </div>
    </ModalProvider>
  )
}

export default App
