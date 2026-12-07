import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { RoadmapFeature, RoadmapStatus } from '../types/tvkos';

interface RoadmapPlannerProps {
  appName: string;
  features: RoadmapFeature[];
  onToggleFeatureBuild: (id: string) => void;
  onChangeFeatureStatus: (id: string, status: RoadmapStatus) => void;
  onAddFeature: (feature: RoadmapFeature) => void;
  onDeleteFeature: (id: string) => void;
  onOpenForkKit: () => void;
}

const STATUS_LABELS: Record<RoadmapStatus, string> = {
  ativo: 'Ativo na Build',
  'em-progresso': 'Em Progresso',
  planejado: 'Planejado',
};

export const RoadmapPlanner: React.FC<RoadmapPlannerProps> = ({
  appName,
  features,
  onToggleFeatureBuild,
  onChangeFeatureStatus,
  onAddFeature,
  onDeleteFeature,
  onOpenForkKit,
}) => {
  const [versionFilter, setVersionFilter] = useState<string>('all');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetVersion, setTargetVersion] = useState('v0.0.2');
  const [category, setCategory] = useState<RoadmapFeature['category']>('Interface');

  const versions = useMemo(() => {
    const unique = Array.from(new Set(features.map((f) => f.targetVersion)));
    return unique.sort();
  }, [features]);

  const filtered = useMemo(() => {
    if (versionFilter === 'all') return features;
    return features.filter((f) => f.targetVersion === versionFilter);
  }, [features, versionFilter]);

  const activeFlagsCount = features.filter((f) => f.enabledInBuild).length;

  function toFlagKey(rawTitle: string): string {
    const slug = rawTitle
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 28);
    return `FEATURE_${slug || 'CUSTOM_MODULE'}`;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const ver = targetVersion.trim().startsWith('v')
      ? targetVersion.trim()
      : `v${targetVersion.trim()}`;

    onAddFeature({
      id: `feat-${Date.now()}`,
      flagKey: toFlagKey(title),
      title: title.trim(),
      description:
        description.trim() || 'Módulo personalizado planejado para futuras releases do fork.',
      targetVersion: ver,
      category,
      status: 'planejado',
      enabledInBuild: false,
    });

    setTitle('');
    setDescription('');
  }

  return (
    <div className="space-y-6">
      {/* Header & Add New Feature Form */}
      <section className="rounded-xl bg-[#13161F] border border-white/8 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Módulos e Roadmap do {appName}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Planeje novas funções para suas próximas versões. Cada flag ativada é injetada
              automaticamente no <span className="font-mono text-slate-300">FeatureRegistry.java</span> do Kit de Fork.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 tabular-nums">
              {activeFlagsCount} de {features.length} flags ativas na build
            </span>
            <button
              type="button"
              onClick={onOpenForkKit}
              className="px-3.5 py-2 rounded-lg bg-[#1B2232] hover:bg-[#252E42] border border-white/10 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ver FeatureRegistry.java
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-4 border-t border-white/8"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nome da nova função (ex: Tela de Favoritos IPTV)"
            className="md:col-span-4 px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#3B82F6]"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrição curta do recurso..."
            className="md:col-span-4 px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#3B82F6]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as RoadmapFeature['category'])}
            className="md:col-span-2 px-3 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
          >
            <option value="Interface">Interface</option>
            <option value="Mídia">Mídia</option>
            <option value="Sistema">Sistema</option>
            <option value="OTA & Cloud">OTA & Cloud</option>
          </select>
          <div className="md:col-span-2 flex items-center gap-2">
            <input
              type="text"
              value={targetVersion}
              onChange={(e) => setTargetVersion(e.target.value)}
              placeholder="v0.0.2"
              className="w-20 px-2.5 py-2 rounded-lg bg-[#0B0D12] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-[#3B82F6]"
            />
            <button
              type="submit"
              className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar</span>
            </button>
          </div>
        </form>
      </section>

      {/* Filter Bar + Feature Table */}
      <section className="space-y-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#13161F] border border-white/8 w-fit">
          <button
            type="button"
            onClick={() => setVersionFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              versionFilter === 'all'
                ? 'bg-[#222838] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Todas as versões ({features.length})
          </button>
          {versions.map((ver) => (
            <button
              key={ver}
              type="button"
              onClick={() => setVersionFilter(ver)}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                versionFilter === ver
                  ? 'bg-[#222838] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {ver}
            </button>
          ))}
        </div>

        <div className="rounded-xl bg-[#13161F] border border-white/8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/8 text-xs text-slate-400">
                  <th className="py-3 px-5 font-medium">Módulo e Feature Flag</th>
                  <th className="py-3 px-4 font-medium">Versão Alvo</th>
                  <th className="py-3 px-4 font-medium">Estado</th>
                  <th className="py-3 px-4 font-medium text-right">Na Build Java</th>
                  <th className="py-3 px-4 font-medium text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-sm">
                {filtered.map((feat) => (
                  <tr key={feat.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-5 max-w-xl">
                      <div className="font-medium text-white">{feat.title}</div>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        {feat.description}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-mono text-slate-400">{feat.flagKey}</span>
                        <span aria-hidden="true">·</span>
                        <span>{feat.category}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-blue-400 tabular-nums whitespace-nowrap">
                      {feat.targetVersion}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <select
                        value={feat.status}
                        onChange={(e) =>
                          onChangeFeatureStatus(feat.id, e.target.value as RoadmapStatus)
                        }
                        className="bg-[#0B0D12] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-[#3B82F6]"
                      >
                        {(Object.keys(STATUS_LABELS) as RoadmapStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleFeatureBuild(feat.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          feat.enabledInBuild
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-white/5 text-slate-400 border border-white/10 hover:text-white'
                        }`}
                      >
                        {feat.enabledInBuild ? 'Ativada' : 'Desativada'}
                      </button>
                    </td>
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onDeleteFeature(feat.id)}
                        aria-label={`Excluir ${feat.title}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
