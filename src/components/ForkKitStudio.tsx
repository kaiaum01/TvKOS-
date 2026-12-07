import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderArchive, Terminal } from 'lucide-react';
import { ForkConfig, RoadmapFeature } from '../types/tvkos';
import {
  createZipBlob,
  generateForkKitFiles,
  triggerFileDownload,
} from '../utils/forkGenerator';

interface ForkKitStudioProps {
  config: ForkConfig;
  roadmapFeatures: RoadmapFeature[];
}

export const ForkKitStudio: React.FC<ForkKitStudioProps> = ({ config, roadmapFeatures }) => {
  const files = useMemo(
    () => generateForkKitFiles(config, roadmapFeatures),
    [config, roadmapFeatures]
  );

  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path ?? 'fork-to-tvkos.sh');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  function handleCopyFile() {
    if (!activeFile) return;
    navigator.clipboard?.writeText(activeFile.content);
    setCopiedPath(activeFile.path);
    window.setTimeout(() => setCopiedPath(null), 1800);
  }

  function handleDownloadSingle() {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const filename = activeFile.path.split('/').pop() || activeFile.label;
    triggerFileDownload(blob, filename);
  }

  function handleDownloadZip() {
    const zipBlob = createZipBlob(files.map((f) => ({ path: f.path, content: f.content })));
    triggerFileDownload(zipBlob, `${config.appName}-v${config.versionName}-fork-kit.zip`);
  }

  return (
    <div className="space-y-6">
      {/* 4-Step Deployment Guide */}
      <section className="rounded-xl bg-[#13161F] border border-white/8 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Kit de Fork Android — {config.appName} v{config.versionName}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Arquivos prontos para clonar <span className="font-mono text-slate-300">{config.upstreamRepo}</span> ({config.upstreamTag}),
              renomear o pacote para <span className="font-mono text-slate-300">{config.packageId}</span> e ativar releases automáticas no GitHub.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadZip}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderArchive className="w-4 h-4" />
            <span>Baixar Kit Completo (.zip)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-white/8">
          {[
            {
              step: '01. Criar Repositório',
              desc: `Crie o repositório vazio "${config.githubRepo}" em github.com/${config.githubOwner}.`,
            },
            {
              step: '02. Rodar Script de Fork',
              desc: 'Extraia o .zip e execute ./fork-to-tvkos.sh para migrar pacote e URLs OTA.',
            },
            {
              step: '03. Publicar Tag v0.0.1',
              desc: `Faça git push origin main e git push origin v${config.versionName}.`,
            },
            {
              step: '04. OTA Automático',
              desc: 'O GitHub Actions compila o APK e todas as TVs recebem a atualização automaticamente.',
            },
          ].map((item) => (
            <div key={item.step} className="space-y-1">
              <p className="text-xs font-semibold text-white">{item.step}</p>
              <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Code Explorer Workspace */}
      <section className="grid grid-cols-12 rounded-xl bg-[#13161F] border border-white/8 overflow-hidden min-h-[540px]">
        {/* File List Sidebar */}
        <aside className="col-span-12 lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-white/8 p-4 space-y-1.5">
          <div className="flex items-center gap-2 px-2 pb-2 text-xs font-semibold text-slate-400">
            <Terminal className="w-3.5 h-3.5" />
            <span>Arquivos Gerados ({files.length})</span>
          </div>

          {files.map((file) => {
            const active = file.path === activeFile?.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1D2538] text-white'
                    : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <FileCode2
                    className={`w-4 h-4 shrink-0 ${active ? 'text-blue-400' : 'text-slate-500'}`}
                  />
                  <span className="text-xs font-mono font-medium truncate">{file.label}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-snug">
                  {file.summary}
                </p>
              </button>
            );
          })}
        </aside>

        {/* Active File Viewer */}
        {activeFile && (
          <div className="col-span-12 lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/8 bg-[#10131B]">
              <div className="min-w-0">
                <p className="text-xs font-mono font-semibold text-white truncate">
                  {activeFile.path}
                </p>
                <p className="text-xs text-slate-400 truncate mt-0.5">{activeFile.summary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyFile}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedPath === activeFile.path ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedPath === activeFile.path ? 'Copiado' : 'Copiar'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSingle}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1B2232] hover:bg-[#252E42] border border-white/10 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar arquivo</span>
                </button>
              </div>
            </div>

            <pre className="flex-1 p-5 overflow-auto text-xs font-mono leading-relaxed text-slate-200 bg-[#0B0D12] max-h-[560px]">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        )}
      </section>
    </div>
  );
};
