import { useState, useEffect, useCallback } from 'react'
import './App.css'
import SettingsPanel from './components/SettingsPanel'
import Dashboard from './components/Dashboard'
import { ModalProvider, useModal } from './components/Modal'

// App version - update this when releasing new versions
const APP_VERSION = '1.0.8'

function AppContent({ settings, setSettings, ...props }) {
  const { alert, confirm } = useModal()
  const [updateChecked, setUpdateChecked] = useState(false)
  const [updateDownload, setUpdateDownload] = useState(null)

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
        if (result.canAutoUpdate) {
          const shouldUpdate = await confirm(
            `🎉 Update Available!\n\nA new version of ProxYoda is available.\n\nCurrent: v${result.currentVersion}\nLatest: v${result.latestVersion}\n\nWould you like to download and install the update now?`,
            'Update Available'
          )

          if (shouldUpdate) {
            setUpdateDownload({ status: 'downloading', version: result.latestVersion, percent: 0 })
            const dl = await window.electronAPI.downloadUpdate()
            if (!dl?.success) {
              setUpdateDownload(null)
              await alert(`⚠️ Could not download update.\n\n${dl?.error || 'Unknown error'}`, 'Update Error')
            }
          }
        } else {
          const shouldUpdate = await confirm(
            `🎉 Update Available!\n\nA new version of ProxYoda is available.\n\nCurrent: v${result.currentVersion}\nLatest: v${result.latestVersion}\n\nWould you like to download the update?`,
            'Update Available'
          )

          if (shouldUpdate) {
            await window.electronAPI.openExternal(result.releaseUrl)
          }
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

  // Listen for in-app auto-updater progress and completion events
  useEffect(() => {
    if (!window.electronAPI?.onUpdateStatus) return
    return window.electronAPI.onUpdateStatus(async (data) => {
      if (data.status === 'downloading') {
        setUpdateDownload(prev => ({
          status: 'downloading',
          version: prev?.version || '',
          percent: data.percent ?? 0,
        }))
      } else if (data.status === 'downloaded') {
        const version = data.version || ''
        setUpdateDownload({ status: 'downloaded', version })
        const shouldRestart = await confirm(
          `✅ Update Ready!\n\nProxYoda${version ? ` v${version}` : ''} has been downloaded.\n\nRestart now to install the update? (If you choose Cancel, it will install automatically when you quit.)`,
          'Install Update'
        )
        if (shouldRestart) {
          await window.electronAPI.installUpdate()
        }
      } else if (data.status === 'error') {
        setUpdateDownload(prev => {
          if (prev?.status === 'downloading') {
            alert(`⚠️ Update download failed.\n\n${data.message}`, 'Update Error')
            return null
          }
          return prev
        })
      }
    })
  }, [alert, confirm])

  const handleInstallUpdate = () => {
    window.electronAPI?.installUpdate()
  }

  return (
    <AppMain
      settings={settings}
      setSettings={setSettings}
      updateDownload={updateDownload}
      onInstallUpdate={handleInstallUpdate}
      {...props}
    />
  )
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
  setActiveTab,
  updateDownload,
  onInstallUpdate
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

      {updateDownload && (
        <div className="update-banner">
          {updateDownload.status === 'downloading' ? (
            <>
              <span className="update-banner-text">
                Downloading ProxYoda{updateDownload.version ? ` v${updateDownload.version}` : ''}... {updateDownload.percent}%
              </span>
              <div className="update-banner-bar">
                <div
                  className="update-banner-fill"
                  style={{ width: `${updateDownload.percent}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <span className="update-banner-text">
                ✅ ProxYoda{updateDownload.version ? ` v${updateDownload.version}` : ''} is ready to install.
              </span>
              <button className="update-banner-btn" onClick={onInstallUpdate}>
                Restart &amp; Install
              </button>
            </>
          )}
        </div>
      )}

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
