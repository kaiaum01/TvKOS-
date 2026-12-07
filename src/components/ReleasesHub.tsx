import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Plus,
  RefreshCw,
  Rocket,
  RotateCcw,
} from 'lucide-react';
import { ForkConfig, GitHubRelease, RoadmapFeature, UpdateChannel } from '../types/tvkos';
import {
  compareSemver,
  FetchReleasesResult,
  formatBytes,
  formatShortDate,
} from '../utils/githubReleases';

interface ReleasesHubProps {
  config: ForkConfig;
  onUpdateConfig: (patch: Partial<ForkConfig>) => void;
  ownReleases: GitHubRelease[];
  ownFetchStatus: FetchReleasesResult['status'] | 'idle';
  ownFetchMessage?: string;
  upstreamReleases: GitHubRelease[];
  upstreamFetchStatus: FetchReleasesResult['status'] | 'idle';
  upstreamFetchMessage?: string;
  loadingOwn: boolean;
  loadingUpstream: boolean;
  onRefreshOwn: () => void;
  onRefreshUpstream: () => void;
  localDrafts: GitHubRelease[];
  onAddDraftRelease: (release: GitHubRelease) => void;
  onDeleteDraftRelease: (id: string | number) => void;
  onTestReleaseInSimulator: (release: GitHubRelease) => void;
  roadmapFeatures: RoadmapFeature[];
}

export const ReleasesHub: React.FC<ReleasesHubProps> = ({
  config,
  onUpdateConfig,
  ownReleases,
  ownFetchStatus,
  ownFetchMessage,
  upstreamReleases,
  upstreamFetchStatus,
  upstreamFetchMessage,
  loadingOwn,
  loadingUpstream,
  onRefreshOwn,
  onRefreshUpstream,
  localDrafts,
  onAddDraftRelease,
  onDeleteDraftRelease,
  onTestReleaseInSimulator,
  roadmapFeatures,
}) => {
  const [sourceView, setSourceView] = useState<'own' | 'upstream'>('own');
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftTag, setDraftTag] = useState('v0.0.2');
  const [draftTitle, setDraftTitle] = useState('tvKOS v0.0.2 — Novos Módulos');
  const [draftBody, setDraftBody] = useState('');
  const [draftPrerelease, setDraftPrerelease] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const combinedOwnReleases = useMemo(() => {
    const merged = [...localDrafts, ...ownReleases];
    return merged.sort((a, b) => compareSemver(b.tagName, a.tagName));
  }, [localDrafts, ownReleases]);

  function handleFillFromRoadmap() {
    const matching = roadmapFeatures.filter(
      (f) => f.targetVersion.toLowerCase() === draftTag.trim().toLowerCase() || f.enabledInBuild
    );
    const lines = [
      `### Novidades da ${draftTag.trim()}`,
      ...matching.map((f) => `- **${f.title}**: ${f.description}`),
      `- Compatível com atualização automática via GitHub Releases (${config.githubOwner}/${config.githubRepo})`,
    ];
    setDraftBody(lines.join('\n'));
  }

  function handleCreateDraft(e: React.FormEvent) {
    e.preventDefault();
    const cleanTag = draftTag.trim().startsWith('v') ? draftTag.trim() : `v${draftTag.trim()}`;
    const newRel: GitHubRelease = {
      id: `draft-${Date.now()}`,
      tagName: cleanTag,
      name: draftTitle.trim() || `${config.appName} ${cleanTag}`,
      body:
        draftBody.trim() ||
        `### ${config.appName} ${cleanTag}\n- Atualização OTA gerada pelo tvKOS Studio.`,
      publishedAt: new Date().toISOString(),
      prerelease: draftPrerelease,
      htmlUrl: `https://github.com/${config.githubOwner}/${config.githubRepo}/releases/tag/${cleanTag}`,
      isLocalDraft: true,
      assets: [
        {
          name: `${config.appName}-${cleanTag}-universal.apk`,
          size: 3_485_696,
          downloadCount: 0,
          browserDownloadUrl: '',
        },
        {
          name: 'SHA256SUMS.txt',
          size: 132,
          downloadCount: 0,
          browserDownloadUrl: '',
        },
      ],
    };
    onAddDraftRelease(newRel);
    setComposerOpen(false);
    setDraftBody('');
  }

  const releaseCliSnippet = `git tag -a v${config.versionName} -m "${config.appName} v${config.versionName}"\ngit push origin main --tags`;

  function handleCopyCli() {
    navigator.clipboard?.writeText(releaseCliSnippet);
    setCopiedCmd(true);
    window.setTimeout(() => setCopiedCmd(false), 1800);
  }

  const displayedReleases = sourceView === 'own' ? combinedOwnReleases : upstreamReleases;
  const isLoading = sourceView === 'own' ? loadingOwn : loadingUpstream;

  return (
    <div className="space-y-8">
      {/* Section 1: Fork Identity & OTA Settings */}
      <section className="rounded-xl bg-[#13161F] border border-white/8 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Configuração do Repositório e Motor OTA
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Defina o destino do seu novo fork. Todos os scripts, código Java e o simulador de TV
              atualizam instantaneamente.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {config.versionName !== '0.0.1' && (
              <button
                type="button"
                onClick={() => onUpdateConfig({ versionName: '0.0.1', versionCode: 1 })}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B202C] hover:bg-[#232A3A] text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Voltar para v0.0.1</span>
              </button>
            )}
            <button
              type="button"
              onClick={onRefreshOwn}
              disabled={loadingOwn}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingOwn ? 'animate-spin' : ''}`} />
              <span>Sincronizar GitHub</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-slate-300">Usuário / Organização GitHub</span>
            <input
              type="text"
              value={config.githubOwner}
              onChange={(e) => onUpdateConfig({ githubOwner: e.target.value })}
              placeholder="seu-usuario"
              className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#3B82F6]"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-slate-300">Nome do Repositório</span>
            <input
              type="text"
              value={config.githubRepo}
              onChange={(e) => onUpdateConfig({ githubRepo: e.target.value })}
              placeholder="tvKOS"
              className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#3B82F6]"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-slate-300">Pacote Android (applicationId)</span>
            <input
              type="text"
              value={config.packageId}
              onChange={(e) => onUpdateConfig({ packageId: e.target.value })}
              placeholder="com.tvkos.launcher"
              className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#3B82F6]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-slate-300">Versão Atual</span>
              <input
                type="text"
                value={config.versionName}
                onChange={(e) => onUpdateConfig({ versionName: e.target.value })}
                placeholder="0.0.1"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-[#3B82F6]"
              />
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-slate-300">Version Code</span>
              <input
                type="number"
                min={1}
                value={config.versionCode}
                onChange={(e) =>
                  onUpdateConfig({ versionCode: Math.max(1, Number(e.target.value) || 1) })
                }
                className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-[#3B82F6]"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/8 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Canal:</span>
              <select
                value={config.updateChannel}
                onChange={(e) =>
                  onUpdateConfig({ updateChannel: e.target.value as UpdateChannel })
                }
                className="bg-[#0B0D12] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
              >
                <option value="stable">Estável (releases)</option>
                <option value="prerelease">Beta (inclui pre-releases)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">Intervalo OTA:</span>
              <select
                value={config.autoCheckHours}
                onChange={(e) => onUpdateConfig({ autoCheckHours: Number(e.target.value) })}
                className="bg-[#0B0D12] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white tabular-nums focus:outline-none focus:border-[#3B82F6]"
              >
                <option value={1}>A cada 1 hora</option>
                <option value={6}>A cada 6 horas</option>
                <option value={12}>A cada 12 horas</option>
                <option value={24}>Diariamente</option>
              </select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.adbAutoInstall}
                onChange={(e) => onUpdateConfig({ adbAutoInstall: e.target.checked })}
                className="accent-[#3B82F6]"
              />
              <span>Instalação silenciosa ADB Wi-Fi</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.verifySha256}
                onChange={(e) => onUpdateConfig({ verifySha256: e.target.checked })}
                className="accent-[#3B82F6]"
              />
              <span>Validar SHA-256</span>
            </label>
          </div>

          <button
            type="button"
            onClick={handleCopyCli}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0D12] border border-white/10 hover:border-white/25 text-xs font-mono text-slate-300 transition-colors cursor-pointer"
          >
            {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCmd ? 'Comando copiado' : `Copiar git tag v${config.versionName}`}</span>
          </button>
        </div>
      </section>

      {/* Section 2: Releases Explorer (Own Repo vs Upstream techgenius1/tvOS-Launcher) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#13161F] border border-white/8">
            <button
              type="button"
              onClick={() => setSourceView('own')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceView === 'own'
                  ? 'bg-[#222838] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Releases do {config.githubRepo} ({combinedOwnReleases.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSourceView('upstream');
                if (upstreamFetchStatus === 'idle') {
                  onRefreshUpstream();
                }
              }}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceView === 'upstream'
                  ? 'bg-[#222838] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Base Upstream · {config.upstreamRepo}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {sourceView === 'own' ? (
              <button
                type="button"
                onClick={() => setComposerOpen((prev) => !prev)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B2232] hover:bg-[#252E42] border border-white/10 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Release / Rascunho OTA</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onRefreshUpstream}
                disabled={loadingUpstream}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B2232] hover:bg-[#252E42] border border-white/10 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingUpstream ? 'animate-spin' : ''}`} />
                <span>Atualizar Upstream</span>
              </button>
            )}
          </div>
        </div>

        {/* Status notice when user hasn't created their GitHub repo yet */}
        {sourceView === 'own' && ownFetchStatus !== 'idle' && ownFetchStatus !== 'ok' && ownFetchMessage && (
          <div className="px-4 py-3 rounded-xl bg-[#13161F] border border-amber-500/30 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-semibold text-amber-400">GitHub API: </span>
              <span>{ownFetchMessage}</span>{' '}
              <span className="text-slate-400">
                Use a aba <strong>Kit de Fork</strong> para criar o repositório e publicar sua
                primeira tag <span className="font-mono">v0.0.1</span>.
              </span>
            </div>
            <a
              href={`https://github.com/new?name=${encodeURIComponent(config.githubRepo)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 font-medium whitespace-nowrap shrink-0"
            >
              <span>Criar repo no GitHub</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {sourceView === 'upstream' &&
          upstreamFetchStatus !== 'idle' &&
          upstreamFetchStatus !== 'ok' &&
          upstreamFetchMessage && (
            <div className="px-4 py-3 rounded-xl bg-[#13161F] border border-rose-500/30 text-xs text-rose-200">
              {upstreamFetchMessage}
            </div>
          )}

        {/* Release Draft Composer */}
        {composerOpen && sourceView === 'own' && (
          <form
            onSubmit={handleCreateDraft}
            className="rounded-xl bg-[#13161F] border border-blue-500/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                Criar Rascunho de Release para Testar OTA
              </h3>
              <button
                type="button"
                onClick={handleFillFromRoadmap}
                className="text-xs text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
              >
                Preencher changelog do Roadmap
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs text-slate-300">Tag Semver</span>
                <input
                  type="text"
                  required
                  value={draftTag}
                  onChange={(e) => setDraftTag(e.target.value)}
                  placeholder="v0.0.2"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#3B82F6]"
                />
              </label>

              <label className="space-y-1.5 block md:col-span-2">
                <span className="text-xs text-slate-300">Título da Release</span>
                <input
                  type="text"
                  required
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="tvKOS v0.0.2 — Novos recursos"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-sm text-white focus:outline-none focus:border-[#3B82F6]"
                />
              </label>
            </div>

            <label className="space-y-1.5 block">
              <span className="text-xs text-slate-300">Notas de Lançamento (Markdown)</span>
              <textarea
                rows={4}
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                placeholder="- Nova prateleira de canais&#10;- Correção de foco no D-Pad"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-xs font-mono text-slate-200 focus:outline-none focus:border-[#3B82F6]"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftPrerelease}
                  onChange={(e) => setDraftPrerelease(e.target.checked)}
                  className="accent-[#3B82F6]"
                />
                <span>Marcar como pre-release (canal beta)</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
                >
                  Salvar Rascunho
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Releases List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-24 rounded-xl bg-[#13161F] border border-white/8 animate-pulse"
              />
            ))}
          </div>
        ) : displayedReleases.length === 0 ? (
          <div className="rounded-xl bg-[#13161F] border border-white/8 p-10 text-center space-y-3">
            <p className="text-sm font-medium text-white">Nenhuma release encontrada ainda.</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Crie um rascunho local para testar o atualizador OTA agora ou publique a primeira tag{' '}
              <span className="font-mono">v0.0.1</span> no GitHub.
            </p>
            {sourceView === 'own' && (
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
              >
                Criar Primeiro Rascunho
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-white/8 rounded-xl bg-[#13161F] border border-white/8 overflow-hidden">
            {displayedReleases.map((rel) => {
              const cmp = compareSemver(rel.tagName, config.versionName);
              const apk = rel.assets.find((a) => a.name.endsWith('.apk')) ?? rel.assets[0];

              return (
                <article key={rel.id} className="p-5 hover:bg-white/[0.02] transition-colors">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono font-semibold text-blue-400">
                          {rel.tagName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatShortDate(rel.publishedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {rel.isLocalDraft
                            ? 'Rascunho Local'
                            : rel.prerelease
                              ? 'Pre-release'
                              : 'GitHub Release'}
                        </span>
                        {sourceView === 'own' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                cmp > 0
                                  ? 'text-emerald-400 font-medium'
                                  : cmp === 0
                                    ? 'text-slate-300'
                                    : 'text-slate-500'
                              }
                            >
                              {cmp > 0
                                ? 'Dispara OTA automático'
                                : cmp === 0
                                  ? 'Versão instalada no simulador'
                                  : 'Anterior à instalada'}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-base font-semibold text-white">
                        {rel.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {sourceView === 'own' && (
                        <button
                          type="button"
                          onClick={() => onTestReleaseInSimulator(rel)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1B2232] hover:bg-[#252E42] border border-white/10 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Rocket className="w-3.5 h-3.5 text-blue-400" />
                          <span>Testar OTA na TV</span>
                        </button>
                      )}

                      {!rel.isLocalDraft && (
                        <a
                          href={rel.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-200 transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Ver no GitHub</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      {rel.isLocalDraft && rel.id !== 'local-v0.0.1' && (
                        <button
                          type="button"
                          onClick={() => onDeleteDraftRelease(rel.id)}
                          className="px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-300 whitespace-pre-line leading-relaxed max-w-4xl">
                    {rel.body.length > 520 ? `${rel.body.slice(0, 520)}...` : rel.body}
                  </p>

                  {apk && (
                    <div className="mt-3 pt-3 border-t border-white/6 flex flex-wrap items-center gap-4 text-xs text-slate-400 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1.5 text-slate-300">
                        <Download className="w-3.5 h-3.5 text-slate-400" />
                        {apk.name}
                      </span>
                      <span>{formatBytes(apk.size)}</span>
                      {!rel.isLocalDraft && <span>{apk.downloadCount} downloads</span>}
                      {sourceView === 'upstream' && (
                        <span className="inline-flex items-center gap-1 text-slate-400 font-sans">
                          <GitBranch className="w-3.5 h-3.5" />
                          Base de referência do fork
                        </span>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
