import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Film,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Search,
  Shield,
  SlidersHorizontal,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import {
  CinemaMovie,
  DepthScene,
  ForkConfig,
  GitHubRelease,
  RoadmapFeature,
  TvAppItem,
  TvCalendarEvent,
  TvNote,
} from '../types/tvkos';
import {
  DEFAULT_CALENDAR_EVENTS,
  DEFAULT_CINEMA_MOVIES,
  DEFAULT_NOTES,
  DEFAULT_TV_APPS,
  DEPTH_SCENES,
} from '../data/tvkosDefaults';
import { compareSemver, formatBytes } from '../utils/githubReleases';

interface TvLauncherSimulatorProps {
  config: ForkConfig;
  latestRelease: GitHubRelease | null;
  checkingUpdates: boolean;
  onCheckUpdates: () => void;
  onTriggerDemoRelease: () => void;
  onAppliedSimulatedUpdate: (newVersion: string) => void;
  onOpenReleasesTab: () => void;
  roadmapFeatures: RoadmapFeature[];
  autoOpenOtaModal?: boolean;
  onConsumeAutoOpenOta?: () => void;
}

type SearchTab = 'all' | 'apps' | 'cinema' | 'youtube';
type OtaStage = 'idle' | 'downloading' | 'verifying' | 'adb-pipe' | 'restoring' | 'done';

const TOTAL_RAM_MB = 4096;
const BASE_SYSTEM_RAM_MB = 980;

export const TvLauncherSimulator: React.FC<TvLauncherSimulatorProps> = ({
  config,
  latestRelease,
  checkingUpdates,
  onCheckUpdates,
  onTriggerDemoRelease,
  onAppliedSimulatedUpdate,
  onOpenReleasesTab,
  roadmapFeatures,
  autoOpenOtaModal,
  onConsumeAutoOpenOta,
}) => {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [dockScale, setDockScale] = useState(100);
  const [focusedAppIdx, setFocusedAppIdx] = useState(0);
  const [activeForegroundApp, setActiveForegroundApp] = useState<TvAppItem | null>(null);
  const [recentAppIds, setRecentAppIds] = useState<string[]>([
    'youtube',
    'stremio',
    'netflix',
    'spotify',
  ]);
  const [protectForeground, setProtectForeground] = useState(true);
  const [cleaningRam, setCleaningRam] = useState(false);
  const [ramFreedNotice, setRamFreedNotice] = useState<string | null>(null);

  // Overlays inside TV
  const [controlPanelOpen, setControlPanelOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [recentOpen, setRecentOpen] = useState(false);
  const [otaModalOpen, setOtaModalOpen] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<CinemaMovie | null>(null);
  const [trailerPlaying, setTrailerPlaying] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTab, setSearchTab] = useState<SearchTab>('all');

  // Notes & Calendar
  const [notes, setNotes] = useState<TvNote[]>(DEFAULT_NOTES);
  const [newNoteText, setNewNoteText] = useState('');
  const [calendarEvents] = useState<TvCalendarEvent[]>(DEFAULT_CALENDAR_EVENTS);

  // OTA installer simulator
  const [otaStage, setOtaStage] = useState<OtaStage>('idle');
  const [otaProgress, setOtaProgress] = useState(0);

  // Clock
  const [clockText, setClockText] = useState(() =>
    new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date())
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(
        new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date())
      );
    }, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (autoOpenOtaModal && latestRelease) {
      setOtaModalOpen(true);
      setOtaStage('idle');
      setOtaProgress(0);
      onConsumeAutoOpenOta?.();
    }
  }, [autoOpenOtaModal, latestRelease, onConsumeAutoOpenOta]);

  const currentScene: DepthScene = DEPTH_SCENES[sceneIndex] ?? DEPTH_SCENES[0];

  const hasUpdateAvailable = useMemo(() => {
    if (!latestRelease) return false;
    return compareSemver(latestRelease.tagName, config.versionName) > 0;
  }, [latestRelease, config.versionName]);

  const recentApps = useMemo(
    () =>
      recentAppIds
        .map((id) => DEFAULT_TV_APPS.find((a) => a.id === id))
        .filter((a): a is TvAppItem => Boolean(a)),
    [recentAppIds]
  );

  const usedRamMb = useMemo(() => {
    const appsMb = recentApps.reduce((acc, app) => acc + app.memoryMb, 0);
    return Math.min(TOTAL_RAM_MB - 240, BASE_SYSTEM_RAM_MB + appsMb);
  }, [recentApps]);

  const ramPercent = Math.round((usedRamMb / TOTAL_RAM_MB) * 100);
  const ramCircumference = 2 * Math.PI * 26;
  const ramDashOffset = ramCircumference * (1 - ramPercent / 100);

  const enabledCustomModulesCount = useMemo(
    () => roadmapFeatures.filter((f) => f.enabledInBuild).length,
    [roadmapFeatures]
  );

  // Keyboard D-Pad support on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') {
          setSearchOpen(false);
        }
        return;
      }

      if (e.key === 'Escape') {
        setControlPanelOpen(false);
        setSearchOpen(false);
        setRecentOpen(false);
        setOtaModalOpen(false);
        setSelectedMovie(null);
        setTrailerPlaying(false);
        return;
      }

      if (controlPanelOpen || searchOpen || recentOpen || otaModalOpen || selectedMovie) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setFocusedAppIdx((prev) => (prev + 1) % DEFAULT_TV_APPS.length);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setFocusedAppIdx((prev) => (prev - 1 + DEFAULT_TV_APPS.length) % DEFAULT_TV_APPS.length);
      } else if (e.key === 'Enter') {
        const app = DEFAULT_TV_APPS[focusedAppIdx];
        if (app) {
          handleLaunchApp(app);
        }
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setControlPanelOpen((prev) => !prev);
      } else if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    controlPanelOpen,
    focusedAppIdx,
    otaModalOpen,
    recentOpen,
    searchOpen,
    selectedMovie,
  ]);

  function handleLaunchApp(app: TvAppItem) {
    if (app.id === 'tvkos-updater') {
      setOtaStage('idle');
      setOtaProgress(0);
      setOtaModalOpen(true);
      return;
    }
    setActiveForegroundApp(app);
    setRecentAppIds((prev) => [app.id, ...prev.filter((id) => id !== app.id)]);
  }

  function handleCleanMemory() {
    if (cleaningRam) return;
    setCleaningRam(true);

    const protectedId = protectForeground && activeForegroundApp ? activeForegroundApp.id : null;
    const clearedApps = recentApps.filter((a) => a.id !== protectedId);
    const freedMb = clearedApps.reduce((acc, a) => acc + a.memoryMb, 0);

    window.setTimeout(() => {
      setRecentAppIds(protectedId ? [protectedId] : []);
      setCleaningRam(false);
      setRamFreedNotice(
        freedMb > 0
          ? `${freedMb} MB liberados${protectedId ? ` (${activeForegroundApp?.name} protegido)` : ''}`
          : 'Memória já otimizada'
      );
      window.setTimeout(() => setRamFreedNotice(null), 3200);
    }, 450);
  }

  function handleRemoveRecentApp(appId: string) {
    setRecentAppIds((prev) => prev.filter((id) => id !== appId));
    if (activeForegroundApp?.id === appId) {
      setActiveForegroundApp(null);
    }
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newNoteText.trim();
    if (!trimmed) return;
    setNotes((prev) => [
      {
        id: `note-${Date.now()}`,
        text: trimmed,
        createdAt: `Agora · ${clockText}`,
      },
      ...prev,
    ]);
    setNewNoteText('');
  }

  function handleDeleteNote(id: string) {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  function handleStartOtaInstall() {
    if (!latestRelease || otaStage !== 'idle') return;
    setOtaStage('downloading');
    setOtaProgress(22);

    window.setTimeout(() => {
      setOtaStage('verifying');
      setOtaProgress(52);
    }, 650);

    window.setTimeout(() => {
      setOtaStage('adb-pipe');
      setOtaProgress(80);
    }, 1300);

    window.setTimeout(() => {
      setOtaStage('restoring');
      setOtaProgress(94);
    }, 2000);

    window.setTimeout(() => {
      setOtaStage('done');
      setOtaProgress(100);
      const nextVer = latestRelease.tagName.replace(/^v/i, '');
      onAppliedSimulatedUpdate(nextVer);
    }, 2600);
  }

  // Search filtering
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredApps = DEFAULT_TV_APPS.filter(
    (app) =>
      !normalizedQuery ||
      app.name.toLowerCase().includes(normalizedQuery) ||
      app.category.toLowerCase().includes(normalizedQuery)
  );
  const filteredMovies = DEFAULT_CINEMA_MOVIES.filter(
    (m) =>
      !normalizedQuery ||
      m.title.toLowerCase().includes(normalizedQuery) ||
      m.genre.toLowerCase().includes(normalizedQuery)
  );

  const apkAsset = latestRelease?.assets.find((a) => a.name.endsWith('.apk')) ?? latestRelease?.assets[0];

  return (
    <div className="space-y-6">
      {/* 16:9 Interactive Android TV Viewport */}
      <section
        aria-label="Simulador interativo do launcher tvKOS"
        className="relative w-full aspect-[16/9] min-h-[540px] rounded-2xl overflow-hidden border border-white/10 bg-[#080B11] shadow-2xl select-none"
      >
        {/* Depth Scene Backdrop */}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{ background: currentScene.fallbackGradient }}
        >
          {!failedImages[currentScene.id] && (
            <img
              src={currentScene.imageUrl}
              alt={currentScene.name}
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedImages((prev) => ({ ...prev, [currentScene.id]: true }))
              }
              className="w-full h-full object-cover scale-[1.01] transition-transform duration-700"
            />
          )}
          {/* Measured contrast scrims */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-black/82" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-black/35" />
        </div>

        {/* TV Content Layer */}
        <div className="relative z-10 h-full flex flex-col justify-between p-6 lg:p-8">
          {/* TV Top Status Bar */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-lg font-bold tracking-tight text-white">
                {config.appName}
              </span>
              <span className="text-xs font-mono text-white/65 tabular-nums">
                v{config.versionName} · {config.packageId}
              </span>
              {activeForegroundApp && (
                <span className="hidden md:inline text-xs text-blue-300/90">
                  · Em primeiro plano: {activeForegroundApp.name}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="tv-glass-subtle flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-white/90 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Busca Global (/)"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Busca</span>
              </button>

              <button
                type="button"
                onClick={() => setRecentOpen(true)}
                className="tv-glass-subtle flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-white/90 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="tabular-nums">Recentes ({recentApps.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setControlPanelOpen(true)}
                className="tv-glass-subtle flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-white/90 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Painel de Controle (C)"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Painel</span>
              </button>

              <div className="pl-2 flex items-center gap-2 text-sm font-medium text-white/90 tabular-nums">
                <Wifi className="w-3.5 h-3.5 text-white/75" />
                <span>{clockText}</span>
              </div>
            </div>
          </div>

          {/* Center Dashboard Widgets (v2.3.0 + tvKOS OTA) */}
          <div className="grid grid-cols-12 gap-4 my-auto py-3">
            {/* Widget 1: Memory Cleanup + OTA Update */}
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
              {/* Memory Cleanup Widget */}
              <div className="tv-glass rounded-2xl p-4 flex items-center gap-4">
                <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      fill="none"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="5"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      fill="none"
                      stroke={ramPercent > 70 ? '#F59E0B' : '#60A5FA'}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={ramCircumference}
                      strokeDashoffset={ramDashOffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <span className="absolute text-xs font-mono font-semibold text-white tabular-nums">
                    {ramPercent}%
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white truncate">
                      Memória do Sistema
                    </h3>
                  </div>
                  <p className="text-xs text-white/70 tabular-nums mt-0.5">
                    {usedRamMb} MB / {TOTAL_RAM_MB} MB · {TOTAL_RAM_MB - usedRamMb} MB livres
                  </p>
                  {ramFreedNotice ? (
                    <p className="text-xs text-emerald-300 mt-1.5 truncate">{ramFreedNotice}</p>
                  ) : (
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        onClick={handleCleanMemory}
                        disabled={cleaningRam}
                        className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {cleaningRam ? 'Limpando...' : 'Limpar RAM'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecentOpen(true)}
                        className="text-xs text-white/70 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Ver recentes
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* tvKOS OTA Update Widget */}
              <div className="tv-glass rounded-2xl p-4 flex-1 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Atualizações OTA · {config.githubRepo}
                    </h3>
                    <p className="text-xs text-white/65 font-mono mt-0.5 truncate">
                      {config.githubOwner}/{config.githubRepo}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCheckUpdates}
                    disabled={checkingUpdates}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/85 transition-colors cursor-pointer disabled:opacity-50"
                    title="Verificar releases no GitHub agora"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${checkingUpdates ? 'animate-spin' : ''}`}
                    />
                  </button>
                </div>

                <div className="mt-3 pt-3 border-t border-white/10">
                  {hasUpdateAvailable && latestRelease ? (
                    <div className="space-y-2">
                      <p className="text-xs text-blue-200 font-medium">
                        Nova release disponível: <span className="font-mono">{latestRelease.tagName}</span>
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setOtaStage('idle');
                            setOtaProgress(0);
                            setOtaModalOpen(true);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Instalar {latestRelease.tagName}</span>
                        </button>
                        <button
                          type="button"
                          onClick={onOpenReleasesTab}
                          className="text-xs text-white/75 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Detalhes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs text-white/75">
                        <span className="text-emerald-300 font-medium">Atualizado</span> · v
                        {config.versionName} · {enabledCustomModulesCount} módulos
                      </div>
                      <button
                        type="button"
                        onClick={onTriggerDemoRelease}
                        className="text-xs text-blue-300 hover:text-blue-200 font-medium whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Testar OTA
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Widget 2: Now in Cinemas (v2.3.0) */}
            <div className="col-span-12 lg:col-span-5 tv-glass rounded-2xl p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-white/80" />
                  <h3 className="text-sm font-semibold text-white">Em Cartaz nos Cinemas</h3>
                </div>
                <span className="text-xs text-white/60">Trailer em tela cheia</span>
              </div>

              <div className="grid grid-cols-3 gap-3 flex-1">
                {DEFAULT_CINEMA_MOVIES.map((movie) => (
                  <button
                    key={movie.id}
                    type="button"
                    onClick={() => {
                      setSelectedMovie(movie);
                      setTrailerPlaying(false);
                    }}
                    className="group relative rounded-xl overflow-hidden text-left border border-white/10 hover:border-white/40 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 cursor-pointer min-h-[146px]"
                    style={{ background: movie.fallbackGradient }}
                  >
                    {movie.posterUrl && !failedImages[movie.id] ? (
                      <img
                        src={movie.posterUrl}
                        alt={movie.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [movie.id]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full p-3 flex flex-col justify-between">
                        <span className="text-[11px] font-mono text-white/60">{movie.year}</span>
                        <span className="font-display text-sm font-semibold text-white leading-tight">
                          {movie.title}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    <div className="absolute bottom-2 left-2 right-2">
                      <p className="text-xs font-semibold text-white truncate">{movie.title}</p>
                      <p className="text-[11px] text-white/75 tabular-nums">
                        IMDb {movie.rating} · {movie.duration}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Widget 3: Notes & Calendar (v2.3.0) */}
            <div className="col-span-12 lg:col-span-3 tv-glass rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white mb-2">Notas e Agenda</h3>
                <div className="space-y-2 mb-3">
                  {calendarEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-2 text-xs text-white/85 pb-1.5 border-b border-white/10"
                    >
                      <span className="truncate">{ev.title}</span>
                      <span className="font-mono text-[11px] text-blue-300 shrink-0 tabular-nums">
                        {ev.dayLabel} {ev.time}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 max-h-[84px] overflow-y-auto pr-1">
                  {notes.map((note) => (
                    <div
                      key={note.id}
                      className="group flex items-start justify-between gap-2 text-xs text-white/80"
                    >
                      <span className="leading-snug">{note.text}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(note.id)}
                        aria-label="Remover nota"
                        className="opacity-60 hover:opacity-100 text-white/60 hover:text-rose-300 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleAddNote} className="mt-3 flex items-center gap-1.5">
                <input
                  type="text"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder="Nova nota na TV..."
                  className="w-full bg-white/10 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-blue-400"
                />
                <button
                  type="submit"
                  aria-label="Adicionar nota"
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Bottom Liquid Glass Dock */}
          <div className="flex flex-col items-center gap-2">
            <div
              className="tv-glass rounded-2xl px-4 py-3 flex items-center gap-3 transition-transform duration-200 origin-bottom"
              style={{ transform: `scale(${0.75 + (dockScale - 50) * 0.004})` }}
            >
              {DEFAULT_TV_APPS.map((app, index) => {
                const isFocused = index === focusedAppIdx;
                const isRunning = recentAppIds.includes(app.id);
                const isOtaApp = app.id === 'tvkos-updater';

                return (
                  <button
                    key={app.id}
                    type="button"
                    onMouseEnter={() => setFocusedAppIdx(index)}
                    onFocus={() => setFocusedAppIdx(index)}
                    onClick={() => handleLaunchApp(app)}
                    className={`group relative flex flex-col items-center gap-1.5 rounded-xl p-1 transition-transform duration-150 focus-visible:outline-none cursor-pointer ${
                      isFocused ? '-translate-y-1.5 scale-105' : 'hover:-translate-y-1'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center font-display text-sm font-bold text-white shadow-lg transition-all ${
                        isFocused
                          ? 'ring-2 ring-white shadow-blue-500/30'
                          : 'ring-1 ring-white/15'
                      }`}
                      style={{
                        background: `linear-gradient(145deg, ${app.accentFrom}, ${app.accentTo})`,
                      }}
                    >
                      {isOtaApp ? <Download className="w-5 h-5" /> : app.shortGlyph}
                    </div>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap transition-colors ${
                        isFocused ? 'text-white' : 'text-white/70'
                      }`}
                    >
                      {app.name}
                    </span>
                    {isRunning && (
                      <span
                        className="w-1 h-1 rounded-full bg-white/80"
                        aria-label="Em execução"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-white/55">
              {currentScene.name} · {currentScene.location} · Use ← → Enter, C (Painel) ou / (Busca)
            </p>
          </div>
        </div>

        {/* Universal Control Panel Overlay (Right Drawer inside TV) */}
        {controlPanelOpen && (
          <div className="absolute inset-0 z-30 flex justify-end bg-black/45 backdrop-blur-sm">
            <div className="w-full max-w-[340px] h-full tv-glass border-l border-white/15 p-5 flex flex-col justify-between overflow-y-auto">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Painel de Controle
                    </h3>
                    <p className="text-xs text-white/60">
                      {config.appName} v{config.versionName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setControlPanelOpen(false)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    aria-label="Fechar painel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Memory Ring Tile + Foreground Guard */}
                <div className="p-3.5 rounded-xl bg-white/8 border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white">Memória e Proteção</span>
                    <span className="text-xs font-mono text-blue-300 tabular-nums">
                      {ramPercent}% usada
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleCleanMemory}
                      className="flex-1 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium text-white transition-colors cursor-pointer"
                    >
                      Limpar Agora
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setControlPanelOpen(false);
                        setRecentOpen(true);
                      }}
                      className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white/85 transition-colors cursor-pointer"
                    >
                      Recentes
                    </button>
                  </div>
                  <label className="flex items-center justify-between gap-2 text-xs text-white/80 cursor-pointer pt-1">
                    <span className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-blue-300" />
                      Proteger app em primeiro plano
                    </span>
                    <input
                      type="checkbox"
                      checked={protectForeground}
                      onChange={(e) => setProtectForeground(e.target.checked)}
                      className="accent-blue-500"
                    />
                  </label>
                </div>

                {/* Android 11+ ADB Wi-Fi Status */}
                <div className="p-3.5 rounded-xl bg-white/8 border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white">ADB Wi-Fi (Android 11–14+)</span>
                    <span className="text-xs text-emerald-300 font-medium">Pareado</span>
                  </div>
                  <p className="text-[11px] text-white/65 font-mono tabular-nums">
                    mDNS TLS 1.3 · 192.168.1.42:37841
                  </p>
                  <p className="text-[11px] text-white/60">
                    Instalação OTA automática via <span className="font-mono">pm install-write</span>
                  </p>
                </div>

                {/* Depth Scene Switcher */}
                <div className="space-y-2">
                  <span className="text-xs font-medium text-white/80">Cena de Profundidade</span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {DEPTH_SCENES.map((scene, idx) => (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => setSceneIndex(idx)}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                          idx === sceneIndex
                            ? 'bg-[#3B82F6] text-white font-medium'
                            : 'bg-white/8 text-white/80 hover:bg-white/15'
                        }`}
                      >
                        <span>{scene.name}</span>
                        <span className="text-[11px] opacity-80">{scene.location.split(' · ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setControlPanelOpen(false);
                  setOtaStage('idle');
                  setOtaProgress(0);
                  setOtaModalOpen(true);
                }}
                className="mt-4 w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <span>Verificar Atualizações {config.appName}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* System-Wide Tabbed Search Overlay (v2.3.0) */}
        {searchOpen && (
          <div className="absolute inset-0 z-30 flex items-start justify-center pt-10 px-6 bg-black/60 backdrop-blur-md">
            <div className="w-full max-w-2xl tv-glass rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-3 border-b border-white/12 pb-3">
                <Search className="w-4 h-4 text-white/70 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Buscar apps, filmes ou YouTube no ${config.appName}...`}
                  className="w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/15 text-white/75 cursor-pointer"
                  aria-label="Fechar busca"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 bg-white/8 rounded-lg w-fit">
                {(
                  [
                    ['all', 'Todos'],
                    ['apps', 'Apps'],
                    ['cinema', 'Filmes e TV'],
                    ['youtube', 'YouTube'],
                  ] as const
                ).map(([tabId, label]) => (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => setSearchTab(tabId)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      searchTab === tabId
                        ? 'bg-white text-[#0B0D12]'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="max-h-[240px] overflow-y-auto space-y-3">
                {(searchTab === 'all' || searchTab === 'apps') && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {filteredApps.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          handleLaunchApp(app);
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-white/8 hover:bg-white/15 text-left transition-colors cursor-pointer"
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{
                            background: `linear-gradient(145deg, ${app.accentFrom}, ${app.accentTo})`,
                          }}
                        >
                          {app.shortGlyph}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate">{app.name}</p>
                          <p className="text-[11px] text-white/55 truncate">{app.category}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {(searchTab === 'all' || searchTab === 'cinema') && (
                  <div className="space-y-1.5">
                    {filteredMovies.map((movie) => (
                      <button
                        key={movie.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setSelectedMovie(movie);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/8 hover:bg-white/15 text-left transition-colors cursor-pointer"
                      >
                        <div>
                          <p className="text-xs font-semibold text-white">{movie.title}</p>
                          <p className="text-[11px] text-white/60">
                            {movie.genre} · {movie.year} · IMDb {movie.rating}
                          </p>
                        </div>
                        <span className="text-xs text-blue-300">Ver detalhes</span>
                      </button>
                    ))}
                  </div>
                )}

                {searchTab === 'youtube' && (
                  <div className="p-3 rounded-xl bg-white/8 text-xs text-white/80 flex items-center justify-between">
                    <span>
                      Busca profunda no YouTube TV para:{' '}
                      <strong className="text-white">
                        {searchQuery.trim() || '4K HDR Ambient'}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        const yt = DEFAULT_TV_APPS.find((a) => a.id === 'youtube');
                        if (yt) handleLaunchApp(yt);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#3B82F6] text-white font-medium whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Abrir no YouTube
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Recent Apps Switcher Overlay */}
        {recentOpen && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-black/65 backdrop-blur-md">
            <div className="w-full max-w-2xl tv-glass rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-white">Apps Recentes</h3>
                  <p className="text-xs text-white/65">
                    Sincronizado com o Limpador de Memória · {usedRamMb} MB em uso
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCleanMemory}
                    className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium text-white cursor-pointer"
                  >
                    Limpar em segundo plano
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecentOpen(false)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    aria-label="Fechar apps recentes"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {recentApps.length === 0 ? (
                <div className="py-10 text-center text-xs text-white/65">
                  Nenhum aplicativo em segundo plano. Memória limpa.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {recentApps.map((app) => {
                    const isProtected =
                      protectForeground && activeForegroundApp?.id === app.id;
                    return (
                      <div
                        key={app.id}
                        className="rounded-xl p-3 bg-white/8 border border-white/10 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                            style={{
                              background: `linear-gradient(145deg, ${app.accentFrom}, ${app.accentTo})`,
                            }}
                          >
                            {app.shortGlyph}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveRecentApp(app.id)}
                            aria-label={`Fechar ${app.name}`}
                            className="p-1 rounded hover:bg-white/15 text-white/60 hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-white truncate">{app.name}</p>
                          <p className="text-[11px] text-white/60 font-mono tabular-nums">
                            {app.memoryMb} MB {isProtected ? '· Protegido' : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Movie Details & Trailer Overlay */}
        {selectedMovie && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-black/75 backdrop-blur-md">
            <div className="w-full max-w-xl tv-glass rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {selectedMovie.title}
                  </h3>
                  <p className="text-xs text-white/65 tabular-nums mt-0.5">
                    {selectedMovie.genre} · {selectedMovie.year} · {selectedMovie.duration} · IMDb{' '}
                    {selectedMovie.rating}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMovie(null);
                    setTrailerPlaying(false);
                  }}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  aria-label="Fechar filme"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {trailerPlaying ? (
                <div className="relative aspect-video rounded-xl overflow-hidden border border-white/15 bg-black flex flex-col items-center justify-center p-6 text-center">
                  <p className="font-display text-base font-semibold text-white">
                    Reproduzindo Trailer 4K HDR — {selectedMovie.title}
                  </p>
                  <p className="text-xs text-white/60 mt-1 tabular-nums">
                    00:14 / 02:28 · Reprodutor integrado do {config.appName}
                  </p>
                  <div className="w-2/3 h-1.5 bg-white/15 rounded-full overflow-hidden mt-4">
                    <div className="w-1/4 h-full bg-[#3B82F6] rounded-full" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setTrailerPlaying(false)}
                    className="mt-4 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs text-white cursor-pointer"
                  >
                    Voltar à sinopse
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-white/85 leading-relaxed">
                    {selectedMovie.synopsis}
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setTrailerPlaying(true)}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Reproduzir Trailer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedMovie(null)}
                      className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* In-App OTA Update Modal (tvKOS GitHub Auto-Updater) */}
        {otaModalOpen && (
          <div className="absolute inset-0 z-40 flex items-center justify-center p-6 bg-black/75 backdrop-blur-md">
            <div className="w-full max-w-lg tv-glass rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Atualizador OTA · {config.appName}
                  </h3>
                  <p className="text-xs font-mono text-white/65 mt-0.5">
                    github.com/{config.githubOwner}/{config.githubRepo}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOtaModalOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  aria-label="Fechar atualizador"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {hasUpdateAvailable && latestRelease ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-white/80 py-2 border-y border-white/10 font-mono tabular-nums">
                    <span>Instalada: v{config.versionName}</span>
                    <span>Nova release: {latestRelease.tagName}</span>
                    <span>{apkAsset ? formatBytes(apkAsset.size) : '3.4 MB'}</span>
                  </div>

                  <div className="max-h-[120px] overflow-y-auto text-xs text-white/80 whitespace-pre-line leading-relaxed bg-black/25 rounded-xl p-3 border border-white/10">
                    {latestRelease.body}
                  </div>

                  {otaStage !== 'idle' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-blue-200 font-medium">
                          {otaStage === 'downloading' && '1/4 Baixando APK da GitHub Release...'}
                          {otaStage === 'verifying' && '2/4 Validando assinatura e SHA-256...'}
                          {otaStage === 'adb-pipe' &&
                            '3/4 Instalando via ADB Wi-Fi (pm install-write)...'}
                          {otaStage === 'restoring' &&
                            '4/4 Restaurando launcher padrão e acessibilidade...'}
                          {otaStage === 'done' &&
                            `Atualização ${latestRelease.tagName} concluída com sucesso!`}
                        </span>
                        <span className="font-mono text-white/80 tabular-nums">
                          {otaProgress}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            otaStage === 'done' ? 'bg-emerald-400' : 'bg-[#3B82F6]'
                          }`}
                          style={{ width: `${otaProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    {otaStage === 'done' ? (
                      <button
                        type="button"
                        onClick={() => setOtaModalOpen(false)}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Voltar ao {config.appName}</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setOtaModalOpen(false)}
                          className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                        >
                          Depois
                        </button>
                        <button
                          type="button"
                          onClick={handleStartOtaInstall}
                          disabled={otaStage !== 'idle'}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>
                            {otaStage === 'idle'
                              ? `Atualizar para ${latestRelease.tagName}`
                              : 'Instalando...'}
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-white/8 border border-white/10 text-xs text-white/80 space-y-1.5">
                    <p className="font-semibold text-white">
                      Seu {config.appName} já está na versão v{config.versionName}.
                    </p>
                    <p className="text-white/65">
                      Assim que você publicar uma tag mais nova (ex: v0.0.2) em{' '}
                      <span className="font-mono">
                        {config.githubOwner}/{config.githubRepo}
                      </span>
                      , o launcher exibirá este diálogo automaticamente na TV.
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={onTriggerDemoRelease}
                      className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
                    >
                      Simular release v0.0.2 agora
                    </button>
                    <button
                      type="button"
                      onClick={onCheckUpdates}
                      disabled={checkingUpdates}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${checkingUpdates ? 'animate-spin' : ''}`}
                      />
                      <span>Consultar GitHub</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Simulator Controls Bar below TV frame */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 rounded-xl bg-[#13161F] border border-white/8">
        <div className="flex flex-wrap items-center gap-4">
          {/* Scene selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 whitespace-nowrap">Cena:</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0D12] border border-white/8">
              {DEPTH_SCENES.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setSceneIndex(idx)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    idx === sceneIndex
                      ? 'bg-[#222838] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {scene.name}
                </button>
              ))}
            </div>
          </div>

          {/* Dock scale slider (50% - 150%) */}
          <div className="flex items-center gap-2.5">
            <label htmlFor="dock-scale" className="text-xs text-slate-400 whitespace-nowrap">
              Dock:
            </label>
            <input
              id="dock-scale"
              type="range"
              min={50}
              max={150}
              step={5}
              value={dockScale}
              onChange={(e) => setDockScale(Number(e.target.value))}
              className="w-24 accent-[#3B82F6] cursor-pointer"
            />
            <span className="text-xs font-mono text-slate-300 w-10 tabular-nums">
              {dockScale}%
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            Checagem OTA a cada {config.autoCheckHours}h
          </span>
          <button
            type="button"
            onClick={onTriggerDemoRelease}
            className="px-3.5 py-2 rounded-lg bg-[#1B2232] hover:bg-[#242D42] border border-white/10 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Simular Release OTA
          </button>
        </div>
      </div>
    </div>
  );
};
