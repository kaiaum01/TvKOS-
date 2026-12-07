import { ForkConfig, GeneratedFile, RoadmapFeature } from '../types/tvkos';

function sanitizeIdentifier(value: string, fallback: string): string {
  const cleaned = value.trim().replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || fallback;
}

export function generateForkKitFiles(
  config: ForkConfig,
  features: RoadmapFeature[]
): GeneratedFile[] {
  const owner = sanitizeIdentifier(config.githubOwner, 'seu-usuario');
  const repo = sanitizeIdentifier(config.githubRepo, 'tvKOS');
  const pkg = sanitizeIdentifier(config.packageId, 'com.tvkos.launcher');
  const pkgPath = pkg.replace(/\./g, '/');
  const appName = config.appName.trim() || 'tvKOS';
  const verName = config.versionName.trim().replace(/^v/i, '') || '0.0.1';
  const verCode = Math.max(1, Math.floor(config.versionCode || 1));
  const upstream = config.upstreamRepo.trim() || 'techgenius1/tvOS-Launcher';
  const upstreamTag = config.upstreamTag.trim() || 'v2.3.0';

  const forkScript = `#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# ${appName} v${verName} — Script de Fork Automatizado
# Base upstream: https://github.com/${upstream} (${upstreamTag})
# Novo repositório: https://github.com/${owner}/${repo}
# ==============================================================================

UPSTREAM_URL="https://github.com/${upstream}.git"
UPSTREAM_TAG="${upstreamTag}"
NEW_REPO_URL="https://github.com/${owner}/${repo}.git"
OLD_PKG="com.techgenius.tvoslauncher"
NEW_PKG="${pkg}"
OLD_PKG_PATH="com/techgenius/tvoslauncher"
NEW_PKG_PATH="${pkgPath}"
APP_NAME="${appName}"
VERSION_NAME="${verName}"
VERSION_CODE="${verCode}"

echo "[1/6] Clonando base upstream (${upstream} @ ${upstreamTag})..."
rm -rf "${repo}"
git clone --branch "\${UPSTREAM_TAG}" --depth 1 "\${UPSTREAM_URL}" "${repo}"
cd "${repo}"

echo "[2/6] Reinicializando histórico Git para o novo repositório ${owner}/${repo}..."
rm -rf .git
git init -b main
git remote add origin "\${NEW_REPO_URL}"
git remote add upstream "\${UPSTREAM_URL}"

echo "[3/6] Migrando pacote Java (\${OLD_PKG} -> \${NEW_PKG})..."
if [ -d "src/\${OLD_PKG_PATH}" ]; then
  mkdir -p "src/\${NEW_PKG_PATH}"
  mv "src/\${OLD_PKG_PATH}"/* "src/\${NEW_PKG_PATH}/"
  rmdir -p "src/\${OLD_PKG_PATH}" 2>/dev/null || true
fi

# Atualiza referências de pacote, URL do repositório e nome do app
grep -rl "\${OLD_PKG}" . --exclude-dir=.git | xargs -r sed -i.bak "s|\${OLD_PKG}|\${NEW_PKG}|g"
grep -rl "${upstream}" . --exclude-dir=.git | xargs -r sed -i.bak "s|${upstream}|${owner}/${repo}|g"
grep -rl "tvOS Launcher" res/ AndroidManifest.xml 2>/dev/null | xargs -r sed -i.bak "s|tvOS Launcher|\${APP_NAME}|g" || true
find . -name "*.bak" -delete

echo "[4/6] Instalando UpdateChecker.java e FeatureRegistry.java do ${appName}..."
mkdir -p "src/\${NEW_PKG_PATH}/tvkos"
cp ../UpdateChecker.java "src/\${NEW_PKG_PATH}/tvkos/UpdateChecker.java"
cp ../FeatureRegistry.java "src/\${NEW_PKG_PATH}/tvkos/FeatureRegistry.java"

echo "[5/6] Configurando GitHub Actions para Releases e APKs automáticos..."
mkdir -p .github/workflows
cp ../.github/workflows/release-apk.yml .github/workflows/release-apk.yml
cp ../build-tvkos.sh ./build-tvkos.sh
chmod +x ./build-tvkos.sh

echo "[6/6] Criando commit inicial e tag v\${VERSION_NAME}..."
git add .
git commit -m "chore: iniciar fork ${appName} v\${VERSION_NAME} (base ${upstream} \${UPSTREAM_TAG})"
git tag -a "v\${VERSION_NAME}" -m "${appName} v\${VERSION_NAME} — Release Inicial"

echo ""
echo "Pronto! Agora crie o repositório '${repo}' no GitHub e execute:"
echo "  cd ${repo}"
echo "  git push -u origin main"
echo "  git push origin v\${VERSION_NAME}"
`;

  const updateCheckerJava = `package ${pkg}.tvkos;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Motor OTA zero-dependências (Android SDK Java puro) para o ${appName}.
 * Consulta diretamente https://api.github.com/repos/${owner}/${repo}/releases
 */
public final class UpdateChecker {

    private static final String TAG = "${appName}OTA";
    public static final String GITHUB_OWNER = "${owner}";
    public static final String GITHUB_REPO = "${repo}";
    public static final String CURRENT_VERSION = "${verName}";
    public static final boolean ALLOW_PRERELEASE = ${config.updateChannel === 'prerelease' ? 'true' : 'false'};
    public static final boolean VERIFY_SHA256 = ${config.verifySha256 ? 'true' : 'false'};
    public static final boolean PREFER_ADB_INSTALL = ${config.adbAutoInstall ? 'true' : 'false'};
    public static final long AUTO_CHECK_INTERVAL_MS = ${config.autoCheckHours}L * 60L * 60L * 1000L;

    private static final String RELEASES_ENDPOINT =
            "https://api.github.com/repos/" + GITHUB_OWNER + "/" + GITHUB_REPO + "/releases?per_page=5";

    private static final ExecutorService IO_EXECUTOR = Executors.newSingleThreadExecutor();
    private static final Handler MAIN_HANDLER = new Handler(Looper.getMainLooper());

    public static final class ReleaseInfo {
        public final String tagName;
        public final String title;
        public final String changelog;
        public final String apkDownloadUrl;
        public final String sha256Url;
        public final long apkSizeBytes;

        public ReleaseInfo(String tagName, String title, String changelog,
                           String apkDownloadUrl, String sha256Url, long apkSizeBytes) {
            this.tagName = tagName;
            this.title = title;
            this.changelog = changelog;
            this.apkDownloadUrl = apkDownloadUrl;
            this.sha256Url = sha256Url;
            this.apkSizeBytes = apkSizeBytes;
        }
    }

    public interface Callback {
        void onUpdateAvailable(ReleaseInfo release);
        void onUpToDate(String currentVersion);
        void onError(String reason);
    }

    public static void checkForUpdates(final Callback callback) {
        IO_EXECUTOR.execute(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(RELEASES_ENDPOINT);
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(10_000);
                conn.setReadTimeout(12_000);
                conn.setRequestProperty("Accept", "application/vnd.github+json");
                conn.setRequestProperty("User-Agent", "${appName}/" + CURRENT_VERSION + " (AndroidTV)");

                int code = conn.getResponseCode();
                if (code != HttpURLConnection.HTTP_OK) {
                    postError(callback, "GitHub API retornou HTTP " + code);
                    return;
                }

                StringBuilder sb = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        sb.append(line);
                    }
                }

                JSONArray releases = new JSONArray(sb.toString());
                ReleaseInfo latest = selectCandidateRelease(releases);
                if (latest == null) {
                    postUpToDate(callback);
                    return;
                }

                if (compareSemver(latest.tagName, CURRENT_VERSION) > 0) {
                    MAIN_HANDLER.post(() -> callback.onUpdateAvailable(latest));
                } else {
                    postUpToDate(callback);
                }
            } catch (Exception e) {
                Log.w(TAG, "Falha ao checar atualizações", e);
                postError(callback, e.getMessage() != null ? e.getMessage() : "Erro de rede");
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    private static ReleaseInfo selectCandidateRelease(JSONArray releases) throws Exception {
        for (int i = 0; i < releases.length(); i++) {
            JSONObject rel = releases.getJSONObject(i);
            boolean isDraft = rel.optBoolean("draft", false);
            boolean isPre = rel.optBoolean("prerelease", false);
            if (isDraft) continue;
            if (isPre && !ALLOW_PRERELEASE) continue;

            String apkUrl = null;
            String shaUrl = null;
            long apkSize = 0L;

            JSONArray assets = rel.optJSONArray("assets");
            if (assets != null) {
                for (int a = 0; a < assets.length(); a++) {
                    JSONObject asset = assets.getJSONObject(a);
                    String name = asset.optString("name", "");
                    if (name.endsWith(".apk") && apkUrl == null) {
                        apkUrl = asset.optString("browser_download_url", null);
                        apkSize = asset.optLong("size", 0L);
                    } else if (name.equalsIgnoreCase("SHA256SUMS.txt")) {
                        shaUrl = asset.optString("browser_download_url", null);
                    }
                }
            }

            if (apkUrl != null) {
                return new ReleaseInfo(
                        rel.optString("tag_name", "v0.0.0"),
                        rel.optString("name", "${appName} Update"),
                        rel.optString("body", ""),
                        apkUrl,
                        shaUrl,
                        apkSize
                );
            }
        }
        return null;
    }

    public static File downloadApk(Context context, String downloadUrl, String tagName) throws Exception {
        File outFile = new File(context.getExternalCacheDir(), "${appName}-" + tagName + ".apk");
        HttpURLConnection conn = (HttpURLConnection) new URL(downloadUrl).openConnection();
        conn.setInstanceFollowRedirects(true);
        conn.setConnectTimeout(15_000);
        conn.setReadTimeout(30_000);
        try (InputStream in = conn.getInputStream();
             FileOutputStream out = new FileOutputStream(outFile)) {
            byte[] buf = new byte[16 * 1024];
            int len;
            while ((len = in.read(buf)) != -1) {
                out.write(buf, 0, len);
            }
        } finally {
            conn.disconnect();
        }
        return outFile;
    }

    public static String computeSha256(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (FileInputStream fis = new FileInputStream(file)) {
            byte[] buf = new byte[16 * 1024];
            int n;
            while ((n = fis.read(buf)) > 0) {
                digest.update(buf, 0, n);
            }
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : digest.digest()) {
            hex.append(String.format("%02x", b));
        }
        return hex.toString();
    }

    public static void triggerFallbackInstaller(Context context, Uri apkContentUri) {
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(apkContentUri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            intent.putExtra(Intent.EXTRA_NOT_UNKNOWN_SOURCE, true);
        }
        context.startActivity(intent);
    }

    public static int compareSemver(String remoteTag, String localVersion) {
        String[] a = remoteTag.replaceFirst("^[vV]", "").split("-")[0].split("\\\\.");
        String[] b = localVersion.replaceFirst("^[vV]", "").split("-")[0].split("\\\\.");
        int len = Math.max(Math.max(a.length, b.length), 3);
        for (int i = 0; i < len; i++) {
            int va = i < a.length ? parseIntSafe(a[i]) : 0;
            int vb = i < b.length ? parseIntSafe(b[i]) : 0;
            if (va != vb) return Integer.compare(va, vb);
        }
        return 0;
    }

    private static int parseIntSafe(String s) {
        try {
            return Integer.parseInt(s.trim());
        } catch (NumberFormatException ignored) {
            return 0;
        }
    }

    private static void postUpToDate(Callback callback) {
        MAIN_HANDLER.post(() -> callback.onUpToDate(CURRENT_VERSION));
    }

    private static void postError(Callback callback, String msg) {
        MAIN_HANDLER.post(() -> callback.onError(msg));
    }
}
`;

  const workflowYaml = `name: Build & Release ${appName} APK

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:
    inputs:
      version_name:
        description: 'Versão da release (ex: 0.0.1)'
        required: true
        default: '${verName}'
      version_code:
        description: 'Android versionCode numérico'
        required: true
        default: '${verCode}'

permissions:
  contents: write

jobs:
  build-and-release:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout ${appName}
        uses: actions/checkout@v4

      - name: Configurar JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Instalar Android SDK Build-Tools 34
        uses: android-actions/setup-android@v3
        with:
          packages: 'platforms;android-34 build-tools;34.0.0'

      - name: Resolver versão a partir da tag
        id: meta
        run: |
          if [ "\${{ github.event_name }}" = "workflow_dispatch" ]; then
            VER="\${{ github.event.inputs.version_name }}"
            CODE="\${{ github.event.inputs.version_code }}"
          else
            TAG="\${GITHUB_REF#refs/tags/}"
            VER="\${TAG#v}"
            CODE="\$(git rev-list --count HEAD)"
          fi
          echo "version_name=\${VER}" >> "\$GITHUB_OUTPUT"
          echo "version_code=\${CODE}" >> "\$GITHUB_OUTPUT"
          echo "tag_name=v\${VER}" >> "\$GITHUB_OUTPUT"

      - name: Compilar APK zero-dependências (${appName})
        env:
          VERSION_NAME: \${{ steps.meta.outputs.version_name }}
          VERSION_CODE: \${{ steps.meta.outputs.version_code }}
          ANDROID_HOME: \${{ env.ANDROID_SDK_ROOT }}
        run: |
          chmod +x ./build.sh ./build-tvkos.sh
          ./build-tvkos.sh

      - name: Gerar checksum SHA-256
        run: |
          mkdir -p dist
          APK_FILE=\$(find . -maxdepth 3 -name "*.apk" | head -n 1)
          FINAL_APK="dist/${appName}-\${{ steps.meta.outputs.tag_name }}-universal.apk"
          cp "\$APK_FILE" "\$FINAL_APK"
          sha256sum "\$FINAL_APK" | sed 's|dist/||' > dist/SHA256SUMS.txt

      - name: Publicar GitHub Release automática
        uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ steps.meta.outputs.tag_name }}
          name: "${appName} \${{ steps.meta.outputs.tag_name }}"
          generate_release_notes: true
          prerelease: ${config.updateChannel === 'prerelease' ? 'true' : 'false'}
          files: |
            dist/${appName}-\${{ steps.meta.outputs.tag_name }}-universal.apk
            dist/SHA256SUMS.txt
`;

  const buildScript = `#!/usr/bin/env bash
set -euo pipefail

# Wrapper de build do ${appName} (usa o pipeline leve aapt2 + javac + d8 + apksigner)
export VERSION_NAME="\${VERSION_NAME:-${verName}}"
export VERSION_CODE="\${VERSION_CODE:-${verCode}}"

echo "Compilando ${appName} v\${VERSION_NAME} (code \${VERSION_CODE}) — pacote ${pkg}"
./build.sh
`;

  const featureFlagsBody = features
    .map(
      (f) =>
        `    /** ${f.title} (${f.targetVersion}) — ${f.description} */\n    public static final boolean ${f.flagKey} = ${f.enabledInBuild ? 'true' : 'false'};`
    )
    .join('\n\n');

  const featureRegistryJava = `package ${pkg}.tvkos;

/**
 * Registro central de módulos do ${appName}.
 * Ative ou desative novas funções de forma isolada para facilitar merges futuros
 * com o repositório upstream (${upstream}).
 */
public final class FeatureRegistry {

    public static final String FORK_NAME = "${appName}";
    public static final String FORK_VERSION = "${verName}";
    public static final String UPSTREAM_BASE = "${upstream}@${upstreamTag}";

${featureFlagsBody}

    private FeatureRegistry() {
        // Utilitário estático
    }
}
`;

  const readmeMd = `# ${appName} (v${verName})

Fork independente do [${upstream}](https://github.com/${upstream}) baseado na tag \`${upstreamTag}\`, preparado para releases próprias e atualizações OTA automáticas diretamente do repositório \`${owner}/${repo}\`.

## Identidade do Fork
- **App:** ${appName}
- **Pacote Android:** \`${pkg}\`
- **Versão inicial:** \`v${verName}\` (\`versionCode=${verCode}\`)
- **Canal OTA:** \`${config.updateChannel}\`
- **Repositório:** \`https://github.com/${owner}/${repo}\`

## Como inicializar seu fork em 3 passos
1. Crie um repositório vazio chamado **\`${repo}\`** em \`https://github.com/new\`.
2. Extraia este kit em uma pasta local e execute:
   \`\`\`bash
   chmod +x fork-to-tvkos.sh
   ./fork-to-tvkos.sh
   \`\`\`
3. Envie o código e a primeira tag para disparar a primeira release automática com APK assinado:
   \`\`\`bash
   cd ${repo}
   git push -u origin main
   git push origin v${verName}
   \`\`\`

## Como lançar novas versões no futuro
Sempre que adicionar novas funções no \`FeatureRegistry.java\` ou novas telas:
\`\`\`bash
git add .
git commit -m "feat: novas funções na v0.0.2"
git tag v0.0.2
git push origin main --tags
\`\`\`
O GitHub Actions compilará o APK automaticamente e todos os dispositivos com **${appName}** instalado receberão a notificação de atualização OTA.
`;

  return [
    {
      path: 'fork-to-tvkos.sh',
      label: 'fork-to-tvkos.sh',
      language: 'bash',
      summary: 'Clona o v2.3.0, renomeia pacote para com.tvkos.launcher e cria a tag v0.0.1.',
      content: forkScript,
    },
    {
      path: 'UpdateChecker.java',
      label: 'UpdateChecker.java',
      language: 'java',
      summary: 'Cliente OTA nativo em Java puro consultando releases de ' + owner + '/' + repo + '.',
      content: updateCheckerJava,
    },
    {
      path: '.github/workflows/release-apk.yml',
      label: 'release-apk.yml',
      language: 'yaml',
      summary: 'Pipeline CI/CD que compila o APK e publica GitHub Release a cada git tag v*.',
      content: workflowYaml,
    },
    {
      path: 'FeatureRegistry.java',
      label: 'FeatureRegistry.java',
      language: 'java',
      summary: 'Feature flags geradas automaticamente a partir do seu Roadmap modular.',
      content: featureRegistryJava,
    },
    {
      path: 'build-tvkos.sh',
      label: 'build-tvkos.sh',
      language: 'bash',
      summary: 'Script de build local com VERSION_NAME e VERSION_CODE do tvKOS.',
      content: buildScript,
    },
    {
      path: 'README.md',
      label: 'README.md',
      language: 'markdown',
      summary: 'Guia rápido de inicialização e publicação de releases do tvKOS.',
      content: readmeMd,
    },
  ];
}

// ============================================================================
// Pure-JS Uncompressed ZIP Archive Builder (Store method 0, valid CRC32)
// ============================================================================
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZipBlob(files: { path: string; content: string }[]): Blob {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array<ArrayBuffer>[] = [];
  const centralChunks: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = new Uint8Array(encoder.encode(file.path));
    const dataBytes = new Uint8Array(encoder.encode(file.content));
    const crc = crc32(dataBytes);

    // Local file header (30 bytes + name)
    const localHeader = new Uint8Array(new ArrayBuffer(30 + nameBytes.length));
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // Store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, dataBytes);

    // Central directory header (46 bytes + name)
    const centralHeader = new Uint8Array(new ArrayBuffer(46 + nameBytes.length));
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
  const endRecord = new Uint8Array(new ArrayBuffer(22));
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localChunks, ...centralChunks, endRecord], {
    type: 'application/zip',
  });
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
