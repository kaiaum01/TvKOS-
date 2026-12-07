export type WorkspaceTab = 'simulator' | 'releases' | 'fork-kit' | 'roadmap';

export type UpdateChannel = 'stable' | 'prerelease';

export interface ForkConfig {
  appName: string;
  githubOwner: string;
  githubRepo: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  upstreamRepo: string;
  upstreamTag: string;
  updateChannel: UpdateChannel;
  autoCheckHours: number;
  adbAutoInstall: boolean;
  verifySha256: boolean;
}

export interface GitHubReleaseAsset {
  name: string;
  size: number;
  downloadCount: number;
  browserDownloadUrl: string;
}

export interface GitHubRelease {
  id: number | string;
  tagName: string;
  name: string;
  body: string;
  publishedAt: string;
  prerelease: boolean;
  htmlUrl: string;
  isLocalDraft?: boolean;
  assets: GitHubReleaseAsset[];
}

export interface DepthScene {
  id: string;
  name: string;
  location: string;
  imageUrl: string;
  fallbackGradient: string;
}

export interface TvAppItem {
  id: string;
  name: string;
  packageName: string;
  category: 'Streaming' | 'Mídia' | 'Música' | 'Sistema';
  accentFrom: string;
  accentTo: string;
  shortGlyph: string;
  memoryMb: number;
  pinned: boolean;
}

export interface CinemaMovie {
  id: string;
  title: string;
  year: number;
  rating: string;
  duration: string;
  genre: string;
  synopsis: string;
  posterUrl?: string;
  fallbackGradient: string;
}

export interface TvNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface TvCalendarEvent {
  id: string;
  title: string;
  time: string;
  dayLabel: string;
}

export type RoadmapStatus = 'ativo' | 'em-progresso' | 'planejado';

export interface RoadmapFeature {
  id: string;
  flagKey: string;
  title: string;
  description: string;
  targetVersion: string;
  category: 'Interface' | 'Sistema' | 'Mídia' | 'OTA & Cloud';
  status: RoadmapStatus;
  enabledInBuild: boolean;
}

export interface GeneratedFile {
  path: string;
  label: string;
  language: 'bash' | 'java' | 'yaml' | 'markdown';
  summary: string;
  content: string;
}
