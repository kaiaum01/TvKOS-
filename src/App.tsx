import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Code2,
  FolderArchive,
  GitBranch,
  Layers,
  Menu,
  MonitorPlay,
  X,
} from 'lucide-react';
import {
  ForkConfig,
  GitHubRelease,
  RoadmapFeature,
  RoadmapStatus,
  WorkspaceTab,
} from './types/tvkos';
import {
  DEFAULT_FORK_CONFIG,
  DEFAULT_ROADMAP_FEATURES,
  INITIAL_LOCAL_RELEASES,
} from './data/tvkosDefaults';
import {
  compareSemver,
  fetchGitHubReleases,
  FetchReleasesResult,
} from './utils/githubReleases';
import {
  createZipBlob,
  generateForkKitFiles,
  triggerFileDownload,
} from './utils/forkGenerator';
import { TvLauncherSimulator } from './components/TvLauncherSimulator';
import { ReleasesHub } from './components/ReleasesHub';
import { ForkKitStudio } from './components/ForkKitStudio';
import { RoadmapPlanner } from './components/RoadmapPlanner';

const STORAGE_KEYS = {
  config: 'tvkos_studio_config_v1',
  drafts: 'tvkos_studio_drafts_v1',
  roadmap: 'tvkos_studio_roadmap_v1',
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const TAB_META: Record<WorkspaceTab, { label: string; breadcrumb: string }> = {
  simulator: { label: 'Simulador TV', breadcrumb: 'Simulador tvKOS' },
  releases: { label: 'Releases e OTA', breadcrumb: 'Releases e OTA' },
  'fork-kit': { label: 'Kit de Fork', breadcrumb: 'Kit de Fork Android' },
  roadmap: { label: 'Roadmap', breadcrumb: 'Módulos e Roadmap' },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('simulator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [config, setConfig] = useState<ForkConfig>(() =>
    loadStored(STORAGE_KEYS.config, DEFAULT_FORK_CONFIG)
  );
  const [localDrafts, setLocalDrafts] = useState<GitHubRelease[]>(() =>
    loadStored(STORAGE_KEYS.drafts, INITIAL_LOCAL_RELEASES)
  );
  const [roadmapFeatures, setRoadmapFeatures] = useState<RoadmapFeature[]>(() =>
    loadStored(STORAGE_KEYS.roadmap, DEFAULT_ROADMAP_FEATURES)
  );

  // Live GitHub API states
  const [ownReleases, setOwnReleases] = useState<GitHubRelease[]>([]);
  const [ownFetchStatus, setOwnFetchStatus] = useState<FetchReleasesResult['status'] | 'idle'>(
    'idle'
  );
  const [ownFetchMessage, setOwnFetchMessage] = useState<string | undefined>();
  const [loadingOwn, setLoadingOwn] = useState(false);

  const [upstreamReleases, setUpstreamReleases] = useState<GitHubRelease[]>([]);
  const [upstreamFetchStatus, setUpstreamFetchStatus] = useState<
    FetchReleasesResult['status'] | 'idle'
  >('idle');
  const [upstreamFetchMessage, setUpstreamFetchMessage] = useState<string | undefined>();
  const [loadingUpstream, setLoadingUpstream] = useState(false);

  const [autoOpenOtaModal, setAutoOpenOtaModal] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.drafts, JSON.stringify(localDrafts));
    } catch {
      // Ignore storage quota errors
    }
  }, [localDrafts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.roadmap, JSON.stringify(roadmapFeatures));
    } catch {
      // Ignore storage quota errors
    }
  }, [roadmapFeatures]);

  const handleUpdateConfig = useCallback((patch: Partial<ForkConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleRefreshOwn = useCallback(async () => {
    setLoadingOwn(true);
    const result = await fetchGitHubReleases(config.githubOwner, config.githubRepo);
    setOwnReleases(result.releases);
    setOwnFetchStatus(result.status);
    setOwnFetchMessage(result.message);
    setLoadingOwn(false);
  }, [config.githubOwner, config.githubRepo]);

  const handleRefreshUpstream = useCallback(async () => {
    const [upOwner, upRepo] = config.upstreamRepo.split('/');
    if (!upOwner || !upRepo) return;
    setLoadingUpstream(true);
    const result = await fetchGitHubReleases(upOwner, upRepo);
    setUpstreamReleases(result.releases);
    setUpstreamFetchStatus(result.status);
    setUpstreamFetchMessage(result.message);
    setLoadingUpstream(false);
  }, [config.upstreamRepo]);

  // Select latest applicable release (real GitHub + local drafts) for OTA engine
  const latestAvailableRelease = useMemo(() => {
    const candidates = [...ownReleases, ...localDrafts].filter(
      (r) => config.updateChannel === 'prerelease' || !r.prerelease
    );
    if (candidates.length === 0) return null;
    return candidates.sort((a, b) => compareSemver(b.tagName, a.tagName))[0];
  }, [ownReleases, localDrafts, config.updateChannel]);

  const handleTriggerDemoRelease = useCallback(() => {
    const currentParts = config.versionName
      .replace(/^v/i, '')
      .split('.')
      .map((n) => parseInt(n, 10) || 0);
    const nextPatch = `${currentParts[0] ?? 0}.${currentParts[1] ?? 0}.${(currentParts[2] ?? 1) + 1}`;
    const tag = `v${nextPatch}`;

    const demoRelease: GitHubRelease = {
      id: `demo-${Date.now()}`,
      tagName: tag,
      name: `${config.appName} ${tag} — Atualização Automática`,
      body: [
        `### Novidades da ${tag}`,
        '- Melhoria na transição das Cenas de Profundidade em 60fps',
        '- Novo suporte a atalhos personalizados no Dock Liquid Glass',
        `- Verificação SHA-256 e instalação silenciosa via ADB Wi-Fi (${config.githubOwner}/${config.githubRepo})`,
      ].join('\n'),
      publishedAt: new Date().toISOString(),
      prerelease: false,
      htmlUrl: `https://github.com/${config.githubOwner}/${config.githubRepo}/releases/tag/${tag}`,
      isLocalDraft: true,
      assets: [
        {
          name: `${config.appName}-${tag}-universal.apk`,
          size: 3_512_320,
          downloadCount: 0,
          browserDownloadUrl: '',
        },
      ],
    };

    setLocalDrafts((prev) => [demoRelease, ...prev.filter((r) => r.tagName !== tag)]);
    setActiveTab('simulator');
    setAutoOpenOtaModal(true);
  }, [config.appName, config.githubOwner, config.githubRepo, config.versionName]);

  const handleDownloadFullKit = useCallback(() => {
    const files = generateForkKitFiles(config, roadmapFeatures);
    const zipBlob = createZipBlob(files.map((f) => ({ path: f.path, content: f.content })));
    triggerFileDownload(zipBlob, `${config.appName}-v${config.versionName}-fork-kit.zip`);
  }, [config, roadmapFeatures]);

  const handleTestReleaseInSimulator = useCallback((release: GitHubRelease) => {
    if (compareSemver(release.tagName, config.versionName) <= 0) {
      // Lower simulator version temporarily to v0.0.0 if user wants to test installing v0.0.1
      setConfig((prev) => ({ ...prev, versionName: '0.0.0' }));
    }
    setActiveTab('simulator');
    setAutoOpenOtaModal(true);
  }, [config.versionName]);

  const handleToggleFeatureBuild = useCallback((id: string) => {
    setRoadmapFeatures((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              enabledInBuild: !f.enabledInBuild,
              status: !f.enabledInBuild ? 'ativo' : f.status === 'ativo' ? 'planejado' : f.status,
            }
          : f
      )
    );
  }, []);

  const handleChangeFeatureStatus = useCallback((id: string, status: RoadmapStatus) => {
    setRoadmapFeatures((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, status, enabledInBuild: status === 'ativo' ? true : f.enabledInBuild } : f
      )
    );
  }, []);

  const navItems: { id: WorkspaceTab; label: string; icon: typeof MonitorPlay }[] = [
    { id: 'simulator', label: 'Simulador TV', icon: MonitorPlay },
    { id: 'releases', label: 'Releases e OTA', icon: GitBranch },
    { id: 'fork-kit', label: 'Kit de Fork', icon: Code2 },
    { id: 'roadmap', label: 'Roadmap', icon: Layers },
  ];

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F1F5F9] flex">
      {/* Desktop Left Sidebar (240px workspace canvas) */}
      <aside className="hidden lg:flex lg:w-[248px] lg:shrink-0 flex-col justify-between border-r border-white/8 bg-[#0E1118] px-4 py-5">
        <div className="space-y-6">
          <div className="px-2">
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
              {config.appName}
            </span>
          </div>

          <nav aria-label="Navegação principal" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#1A2233] text-white'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#60A5FA]' : ''}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Clean fork summary footer inside sidebar */}
        <div className="pt-4 border-t border-white/8 px-2 space-y-1.5 text-xs text-slate-400">
          <p className="font-mono text-slate-300 truncate">
            {config.githubOwner}/{config.githubRepo}
          </p>
          <p className="tabular-nums">
            v{config.versionName} · base {config.upstreamTag}
          </p>
          <p className="font-mono text-[11px] text-slate-500 truncate">{config.packageId}</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-[#0E1118] border-r border-white/10 p-5 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-bold text-white">{config.appName}</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Fechar menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#1A2233] text-white'
                          : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="pt-4 border-t border-white/8 text-xs text-slate-400 font-mono">
              {config.githubOwner}/{config.githubRepo} · v{config.versionName}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Strict Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="h-16 px-6 lg:px-8 border-b border-white/8 flex items-center justify-between gap-8 bg-[#0B0D12]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:bg-white/5 cursor-pointer"
              aria-label="Abrir navegação"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav
              aria-label="Caminho atual"
              className="flex items-center gap-2 text-sm whitespace-nowrap truncate"
            >
              <span className="text-slate-400">{config.appName}</span>
              <span className="text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-white truncate">
                {TAB_META[activeTab].breadcrumb}
              </span>
            </nav>
          </div>

          <button
            type="button"
            onClick={handleDownloadFullKit}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderArchive className="w-4 h-4" />
            <span>Baixar Kit Fork v{config.versionName}</span>
          </button>
        </header>

        {/* Active Workspace Viewport */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeTab === 'simulator' && (
            <TvLauncherSimulator
              config={config}
              latestRelease={latestAvailableRelease}
              checkingUpdates={loadingOwn}
              onCheckUpdates={handleRefreshOwn}
              onTriggerDemoRelease={handleTriggerDemoRelease}
              onAppliedSimulatedUpdate={(nextVersion) =>
                handleUpdateConfig({
                  versionName: nextVersion,
                  versionCode: config.versionCode + 1,
                })
              }
              onOpenReleasesTab={() => setActiveTab('releases')}
              roadmapFeatures={roadmapFeatures}
              autoOpenOtaModal={autoOpenOtaModal}
              onConsumeAutoOpenOta={() => setAutoOpenOtaModal(false)}
            />
          )}

          {activeTab === 'releases' && (
            <ReleasesHub
              config={config}
              onUpdateConfig={handleUpdateConfig}
              ownReleases={ownReleases}
              ownFetchStatus={ownFetchStatus}
              ownFetchMessage={ownFetchMessage}
              upstreamReleases={upstreamReleases}
              upstreamFetchStatus={upstreamFetchStatus}
              upstreamFetchMessage={upstreamFetchMessage}
              loadingOwn={loadingOwn}
              loadingUpstream={loadingUpstream}
              onRefreshOwn={handleRefreshOwn}
              onRefreshUpstream={handleRefreshUpstream}
              localDrafts={localDrafts}
              onAddDraftRelease={(rel) => setLocalDrafts((prev) => [rel, ...prev])}
              onDeleteDraftRelease={(id) =>
                setLocalDrafts((prev) => prev.filter((r) => r.id !== id))
              }
              onTestReleaseInSimulator={handleTestReleaseInSimulator}
              roadmapFeatures={roadmapFeatures}
            />
          )}

          {activeTab === 'fork-kit' && (
            <ForkKitStudio config={config} roadmapFeatures={roadmapFeatures} />
          )}

          {activeTab === 'roadmap' && (
            <RoadmapPlanner
              appName={config.appName}
              features={roadmapFeatures}
              onToggleFeatureBuild={handleToggleFeatureBuild}
              onChangeFeatureStatus={handleChangeFeatureStatus}
              onAddFeature={(feat) => setRoadmapFeatures((prev) => [...prev, feat])}
              onDeleteFeature={(id) =>
                setRoadmapFeatures((prev) => prev.filter((f) => f.id !== id))
              }
              onOpenForkKit={() => setActiveTab('fork-kit')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
