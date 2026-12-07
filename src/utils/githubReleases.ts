import { GitHubRelease } from '../types/tvkos';

export interface FetchReleasesResult {
  releases: GitHubRelease[];
  status: 'ok' | 'not-found' | 'rate-limited' | 'error';
  message?: string;
}

interface RawGitHubAsset {
  name?: string;
  size?: number;
  download_count?: number;
  browser_download_url?: string;
}

interface RawGitHubRelease {
  id: number;
  tag_name: string;
  name?: string;
  body?: string;
  published_at?: string;
  created_at?: string;
  prerelease?: boolean;
  html_url?: string;
  assets?: RawGitHubAsset[];
}

export function normalizeVersion(tag: string): string {
  return tag.trim().replace(/^v/i, '');
}

/**
 * Compares two semver strings (e.g. "0.0.2" vs "0.0.1").
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const cleanA = normalizeVersion(a).split('-')[0];
  const cleanB = normalizeVersion(b).split('-')[0];
  const partsA = cleanA.split('.').map((n) => parseInt(n, 10) || 0);
  const partsB = cleanB.split('.').map((n) => parseInt(n, 10) || 0);
  const maxLen = Math.max(partsA.length, partsB.length, 3);

  for (let i = 0; i < maxLen; i += 1) {
    const numA = partsA[i] ?? 0;
    const numB = partsB[i] ?? 0;
    if (numA > numB) return 1;
    if (numA < numB) return -1;
  }
  return 0;
}

export async function fetchGitHubReleases(
  owner: string,
  repo: string
): Promise<FetchReleasesResult> {
  const cleanOwner = owner.trim();
  const cleanRepo = repo.trim();

  if (!cleanOwner || !cleanRepo) {
    return {
      releases: [],
      status: 'error',
      message: 'Informe o usuário e o nome do repositório no GitHub.',
    };
  }

  try {
    const response = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}/releases?per_page=10`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
        },
      }
    );

    if (response.status === 404) {
      return {
        releases: [],
        status: 'not-found',
        message: `Repositório "${cleanOwner}/${cleanRepo}" ainda não foi encontrado ou não possui releases públicas no GitHub.`,
      };
    }

    if (response.status === 403) {
      return {
        releases: [],
        status: 'rate-limited',
        message: 'Limite da API pública do GitHub atingido temporariamente. Tente novamente em alguns minutos.',
      };
    }

    if (!response.ok) {
      return {
        releases: [],
        status: 'error',
        message: `GitHub retornou HTTP ${response.status}.`,
      };
    }

    const raw = (await response.json()) as RawGitHubRelease[];
    const releases: GitHubRelease[] = raw.map((item) => ({
      id: item.id,
      tagName: item.tag_name,
      name: item.name || item.tag_name,
      body: item.body || 'Sem notas de lançamento.',
      publishedAt: item.published_at || item.created_at || new Date().toISOString(),
      prerelease: Boolean(item.prerelease),
      htmlUrl: item.html_url || `https://github.com/${cleanOwner}/${cleanRepo}/releases/tag/${item.tag_name}`,
      assets: (item.assets || []).map((asset) => ({
        name: asset.name || 'app.apk',
        size: asset.size || 0,
        downloadCount: asset.download_count || 0,
        browserDownloadUrl: asset.browser_download_url || '',
      })),
    }));

    return { releases, status: 'ok' };
  } catch {
    return {
      releases: [],
      status: 'error',
      message: 'Não foi possível conectar à API do GitHub. Verifique sua conexão.',
    };
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`;
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
