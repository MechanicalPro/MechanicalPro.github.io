/**
 * Hybrid EdgeOne CDN Media Accelerator (for github.io entry)
 * - Keeps top-level URL on `https://mechanicalpro.github.io/` so WeChat opens
 *   with zero unfiled-domain interstitials and a clean GitHub URL bar.
 * - Silently rewrites heavy media subresources (`./assets/...` images, WebP
 *   animations) to Tencent Cloud EdgeOne (`https://zex666.cloud/assets/...`),
 *   with secondary failover to the permanent `.edgeone.dev` mirror and final
 *   fallback to local GitHub Pages `./assets/...`.
 */

export const CDN_ORIGINS = [
  'https://mechanicalpro-github-io-yhxjyy3g.edgeone.dev',
  'https://zex666.cloud',
] as const;

const MEDIA_PATH_RE = /^(?:\.\/|\/)?(assets\/.+\.(?:webp|png|jpe?g|svg|gif|mp4|webm)(?:\?.*)?)$/i;

let hydrated = false;
const deadOrigins = new Set<string>();

export function isCdnEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('cdn') || '';
    if (mode === 'off') return false;
    if (mode === 'edgeone') return true;
  } catch {
    // ignore
  }
  return /\.github\.io$/i.test(window.location.hostname);
}

function getActiveOrigin(): string | null {
  for (const origin of CDN_ORIGINS) {
    if (!deadOrigins.has(origin)) return origin;
  }
  return null;
}

export function cdnAsset(rawPath: string): string {
  if (!hydrated || !rawPath || !isCdnEnabled()) return rawPath;
  const m = MEDIA_PATH_RE.exec(rawPath);
  if (!m) return rawPath;
  const origin = getActiveOrigin();
  if (!origin) return rawPath;
  return `${origin}/${m[1]}`;
}

function extractRelativeAsset(src: string): { originIndex: number; relPath: string } | null {
  for (let i = 0; i < CDN_ORIGINS.length; i++) {
    const prefix = `${CDN_ORIGINS[i]}/assets/`;
    if (src.startsWith(prefix)) {
      return { originIndex: i, relPath: `./assets/${src.slice(prefix.length)}` };
    }
  }
  return null;
}

function upgradeImgElement(img: HTMLImageElement) {
  if (img.dataset.cdnFallbackDone === '1') return;
  const attrSrc = img.getAttribute('src') || '';
  if (!attrSrc) return;
  const m = MEDIA_PATH_RE.exec(attrSrc);
  if (!m) return;
  const origin = getActiveOrigin();
  if (!origin) return;
  if (!img.dataset.localSrc) {
    img.dataset.localSrc = `./${m[1]}`;
  }
  const target = `${origin}/${m[1]}`;
  if (attrSrc !== target) {
    img.setAttribute('src', target);
  }
}

export function initCdnAccelerator() {
  if (typeof window === 'undefined') return;
  hydrated = true;
  if (!isCdnEnabled()) return;

  // Capture-phase error listener: automatic multi-tier failover
  window.addEventListener(
    'error',
    (ev) => {
      const target = ev.target;
      if (!(target instanceof HTMLImageElement)) return;
      const currentSrc = target.getAttribute('src') || '';
      const parsed = extractRelativeAsset(currentSrc);
      if (!parsed) return;

      const failedOrigin = CDN_ORIGINS[parsed.originIndex];
      const nextOrigin = CDN_ORIGINS[parsed.originIndex + 1];
      const relClean = parsed.relPath.replace(/^\.\//, '');

      if (nextOrigin && !deadOrigins.has(nextOrigin)) {
        deadOrigins.add(failedOrigin);
        target.setAttribute('src', `${nextOrigin}/${relClean}`);
      } else {
        target.dataset.cdnFallbackDone = '1';
        target.setAttribute('src', target.dataset.localSrc || parsed.relPath);
      }
    },
    true
  );

  const scanRoot = (root: ParentNode) => {
    const imgs = root.querySelectorAll('img');
    imgs.forEach((img) => upgradeImgElement(img));
  };

  // Run after hydration microtask settles so React hydration stays 100% clean
  queueMicrotask(() => {
    scanRoot(document);

    const observer = new MutationObserver((mutations) => {
      for (const mut of mutations) {
        if (mut.type === 'attributes' && mut.target instanceof HTMLImageElement) {
          upgradeImgElement(mut.target);
        } else if (mut.type === 'childList') {
          mut.addedNodes.forEach((node) => {
            if (node instanceof HTMLImageElement) {
              upgradeImgElement(node);
            } else if (node instanceof HTMLElement) {
              scanRoot(node);
            }
          });
        }
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src'],
    });
  });
}
