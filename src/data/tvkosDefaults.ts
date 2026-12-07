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

export const DEFAULT_FORK_CONFIG: ForkConfig = {
  appName: 'tvKOS',
  githubOwner: 'seu-usuario',
  githubRepo: 'tvKOS',
  packageId: 'com.tvkos.launcher',
  versionName: '0.0.1',
  versionCode: 1,
  upstreamRepo: 'techgenius1/tvOS-Launcher',
  upstreamTag: 'v2.3.0',
  updateChannel: 'stable',
  autoCheckHours: 6,
  adbAutoInstall: true,
  verifySha256: true,
};

export const DEPTH_SCENES: DepthScene[] = [
  {
    id: 'alpine-twilight',
    name: 'Fiordes do Norte',
    location: 'Noruega · Crepúsculo',
    imageUrl: '/src/assets/images/scene_alpine_twilight_1796610082682.jpg',
    fallbackGradient: 'linear-gradient(135deg, #10192b 0%, #1c314e 55%, #0b101b 100%)',
  },
  {
    id: 'coastal-mist',
    name: 'Baía de Cedro',
    location: 'Costa do Pacífico · Anoitecer',
    imageUrl: '/src/assets/images/scene_tokyo_rain_1796610082639.jpg',
    fallbackGradient: 'linear-gradient(135deg, #0d161f 0%, #1f2e3a 50%, #161d26 100%)',
  },
  {
    id: 'desert-dunes',
    name: 'Dunas de Atacama',
    location: 'Chile · Hora Azul',
    imageUrl: '/src/assets/images/scene_desert_dunes_1796610081721.jpg',
    fallbackGradient: 'linear-gradient(135deg, #131c33 0%, #3a2d34 55%, #0e1320 100%)',
  },
];

export const DEFAULT_TV_APPS: TvAppItem[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    packageName: 'com.google.android.youtube.tv',
    category: 'Streaming',
    accentFrom: '#DC2626',
    accentTo: '#991B1B',
    shortGlyph: 'YT',
    memoryMb: 284,
    pinned: true,
  },
  {
    id: 'stremio',
    name: 'Stremio',
    packageName: 'com.stremio.one',
    category: 'Mídia',
    accentFrom: '#5B4CE6',
    accentTo: '#312E81',
    shortGlyph: 'ST',
    memoryMb: 340,
    pinned: true,
  },
  {
    id: 'netflix',
    name: 'Netflix',
    packageName: 'com.netflix.ninja',
    category: 'Streaming',
    accentFrom: '#B91C1C',
    accentTo: '#450A0A',
    shortGlyph: 'NF',
    memoryMb: 412,
    pinned: true,
  },
  {
    id: 'prime',
    name: 'Prime Video',
    packageName: 'com.amazon.amazonvideo.livingroom',
    category: 'Streaming',
    accentFrom: '#0284C7',
    accentTo: '#0C4A6E',
    shortGlyph: 'PV',
    memoryMb: 256,
    pinned: true,
  },
  {
    id: 'kodi',
    name: 'Kodi',
    packageName: 'org.xbmc.kodi',
    category: 'Mídia',
    accentFrom: '#0EA5E9',
    accentTo: '#1E3A8A',
    shortGlyph: 'KD',
    memoryMb: 318,
    pinned: true,
  },
  {
    id: 'spotify',
    name: 'Spotify',
    packageName: 'com.spotify.tv.android',
    category: 'Música',
    accentFrom: '#16A34A',
    accentTo: '#14532D',
    shortGlyph: 'SP',
    memoryMb: 164,
    pinned: true,
  },
  {
    id: 'smarttube',
    name: 'SmartTube',
    packageName: 'com.teamsmart.videomanager.tv',
    category: 'Streaming',
    accentFrom: '#334155',
    accentTo: '#0F172A',
    shortGlyph: 'SM',
    memoryMb: 220,
    pinned: true,
  },
  {
    id: 'tvkos-updater',
    name: 'tvKOS OTA',
    packageName: 'com.tvkos.launcher.updater',
    category: 'Sistema',
    accentFrom: '#2563EB',
    accentTo: '#1E40AF',
    shortGlyph: 'OK',
    memoryMb: 48,
    pinned: true,
  },
];

export const DEFAULT_CINEMA_MOVIES: CinemaMovie[] = [
  {
    id: 'horizonte-orbital',
    title: 'Horizonte Orbital',
    year: 2026,
    rating: '8.4',
    duration: '2h 18m',
    genre: 'Ficção Científica',
    synopsis:
      'Uma engenheira de telemetria intercepta um sinal estacionário na órbita de um gigante gelado e lidera a última travessia de reconhecimento.',
    posterUrl: '/src/assets/images/cinema_poster_odyssey_1796610084711.jpg',
    fallbackGradient: 'linear-gradient(160deg, #1E293B 0%, #0F172A 100%)',
  },
  {
    id: 'chuva-de-inverno',
    title: 'Chuva de Inverno',
    year: 2026,
    rating: '7.9',
    duration: '1h 54m',
    genre: 'Suspense Noir',
    synopsis:
      'Durante uma madrugada chuvosa em Turim, um restaurador de carros antigos encontra uma gravação escondida no painel de um cupê de 1968.',
    posterUrl: '/src/assets/images/cinema_poster_nocturne_1796610084956.jpg',
    fallbackGradient: 'linear-gradient(160deg, #27201C 0%, #0E1117 100%)',
  },
  {
    id: 'ecos-do-fiorde',
    title: 'Ecos do Fiorde',
    year: 2026,
    rating: '8.1',
    duration: '2h 06m',
    genre: 'Drama',
    synopsis:
      'Dois irmãos oceanógrafos retornam a uma estação isolada no Ártico para resgatar registros acústicos antes do degelo da primavera.',
    fallbackGradient: 'linear-gradient(160deg, #162B3A 0%, #0A131C 100%)',
  },
];

export const DEFAULT_NOTES: TvNote[] = [
  {
    id: 'n-1',
    text: 'Testar atualização OTA v0.0.1 via ADB Wi-Fi na sala',
    createdAt: 'Hoje · 18:10',
  },
  {
    id: 'n-2',
    text: 'Configurar atalho 2x Home para abrir Stremio direto',
    createdAt: 'Ontem · 21:40',
  },
];

export const DEFAULT_CALENDAR_EVENTS: TvCalendarEvent[] = [
  {
    id: 'c-1',
    title: 'Publicar tag v0.0.1 do tvKOS no GitHub',
    time: '20:00',
    dayLabel: 'Hoje',
  },
  {
    id: 'c-2',
    title: 'Noite de cinema 4K HDR',
    time: '21:30',
    dayLabel: 'Amanhã',
  },
];

export const INITIAL_LOCAL_RELEASES: GitHubRelease[] = [
  {
    id: 'local-v0.0.1',
    tagName: 'v0.0.1',
    name: 'tvKOS v0.0.1 — Fork Inicial',
    body: [
      '### Base do Fork (tvOS-Launcher v2.3.0)',
      '- Rebrand completo para **tvKOS** com pacote independente `com.tvkos.launcher`',
      '- Suporte nativo a ADB Wi-Fi no Android 11–14+ com pareamento mDNS/TLS 1.3',
      '- Painel de Controle Liquid Glass, Limpador de Memória sincronizado com Apps Recentes e Busca Global',
      '- Novo motor `UpdateChecker.java` apontando exclusivamente para releases deste repositório `tvKOS`',
      '- Workflow GitHub Actions configurado para gerar e assinar APK automaticamente a cada tag `v*`',
    ].join('\n'),
    publishedAt: new Date().toISOString(),
    prerelease: false,
    htmlUrl: 'https://github.com/seu-usuario/tvKOS/releases/tag/v0.0.1',
    isLocalDraft: true,
    assets: [
      {
        name: 'tvKOS-v0.0.1-universal.apk',
        size: 3_420_160,
        downloadCount: 0,
        browserDownloadUrl: '',
      },
      {
        name: 'SHA256SUMS.txt',
        size: 128,
        downloadCount: 0,
        browserDownloadUrl: '',
      },
    ],
  },
];

export const DEFAULT_ROADMAP_FEATURES: RoadmapFeature[] = [
  {
    id: 'feat-ota-github',
    flagKey: 'FEATURE_TVKOS_GITHUB_OTA',
    title: 'Atualizador Automático GitHub Releases',
    description:
      'Verifica novas tags no repositório tvKOS, valida SHA-256 e instala silenciosamente via ADB Wi-Fi ou PackageInstaller.',
    targetVersion: 'v0.0.1',
    category: 'OTA & Cloud',
    status: 'ativo',
    enabledInBuild: true,
  },
  {
    id: 'feat-liquid-dock',
    flagKey: 'FEATURE_LIQUID_GLASS_DOCK',
    title: 'Dock Liquid Glass & Cenas de Profundidade',
    description:
      'Dock redimensionável (50%–150%), cenas rotativas em alta definição e controle completo via D-Pad.',
    targetVersion: 'v0.0.1',
    category: 'Interface',
    status: 'ativo',
    enabledInBuild: true,
  },
  {
    id: 'feat-ram-protection',
    flagKey: 'FEATURE_FOREGROUND_RAM_GUARD',
    title: 'Limpeza de Memória com Proteção de App Ativo',
    description:
      'Medidor circular sincronizado com Apps Recentes mantendo o aplicativo em primeiro plano protegido.',
    targetVersion: 'v0.0.1',
    category: 'Sistema',
    status: 'ativo',
    enabledInBuild: true,
  },
  {
    id: 'feat-custom-channels',
    flagKey: 'FEATURE_CUSTOM_MEDIA_SHELF',
    title: 'Prateleira M3U / IPTV e Favoritos Rápidos',
    description:
      'Widget dedicado na tela inicial para canais ao vivo e listas M3U locais com troca instantânea.',
    targetVersion: 'v0.0.2',
    category: 'Mídia',
    status: 'planejado',
    enabledInBuild: false,
  },
  {
    id: 'feat-user-profiles',
    flagKey: 'FEATURE_MULTI_PROFILES',
    title: 'Perfis da Casa (Adulto / Infantil)',
    description:
      'Alternância rápida no Painel de Controle com apps filtrados, tema próprio e bloqueio por PIN.',
    targetVersion: 'v0.1.0',
    category: 'Sistema',
    status: 'planejado',
    enabledInBuild: false,
  },
  {
    id: 'feat-cloud-backup',
    flagKey: 'FEATURE_CONFIG_BACKUP_SYNC',
    title: 'Backup e Restauração de Layout (JSON / Gist)',
    description:
      'Exporta ordem do Dock, mapeamento de botões e cenas para restaurar em outras Android TVs.',
    targetVersion: 'v0.1.0',
    category: 'OTA & Cloud',
    status: 'planejado',
    enabledInBuild: false,
  },
];
