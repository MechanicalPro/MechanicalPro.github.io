import { useEffect, useRef, useState } from 'react';
import {
  Boxes,
  Layers,
  Loader2,
  Maximize2,
  MousePointerClick,
  Move3d,
  ZoomIn,
} from 'lucide-react';

export interface ModelTab {
  id: string;
  label: string;
  sublabel?: string;
  src: string;
  supportsExplosion: boolean;
  supportsZoom: boolean;
}

interface ModelViewerFrameProps {
  models: ModelTab[];
  heightClass?: string;
}

declare global {
  interface Window {
    MechanicalViewer?: {
      setExplosion: (value: number) => void;
    };
  }
}

export function ModelViewerFrame({
  models,
  heightClass = 'h-[450px] sm:h-[520px]',
}: ModelViewerFrameProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [exploded, setExploded] = useState(false);
  const [shouldMount, setShouldMount] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const current = models[activeIndex];
  const isLauncher = current.id === 'r1-robot';

  // The R1 viewer can switch modes via its own dock, double-click or double-tap.
  useEffect(() => {
    if (!iframeLoaded || !isLauncher) return;
    const detail = iframeRef.current?.contentDocument?.getElementById('detail');
    if (!detail) return;
    const sync = () => setExploded(detail.getAttribute('aria-pressed') === 'true');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(detail, { attributes: true, attributeFilter: ['aria-pressed'] });
    return () => observer.disconnect();
  }, [iframeLoaded, isLauncher]);

  // Defer mounting heavy 5MB WebGL iframe until entrance animation finishes & section approaches viewport
  useEffect(() => {
    let settled = false;
    let inView = false;

    const tryMount = () => {
      if (settled && inView) {
        setShouldMount(true);
      }
    };

    const timer = setTimeout(() => {
      settled = true;
      tryMount();
    }, 550);

    const el = containerRef.current;
    if (!el) return () => clearTimeout(timer);

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          inView = true;
          tryMount();
          observer.disconnect();
        }
      },
      { rootMargin: '260px' }
    );
    observer.observe(el);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  const handleSelectModel = (idx: number) => {
    if (idx === activeIndex) return;
    setActiveIndex(idx);
    setExploded(false);
    setIframeLoaded(false);
    setShouldMount(true);
  };

  const toggleExplosion = () => {
    const next = !exploded;
    setExploded(next);
    try {
      const win = iframeRef.current?.contentWindow as Window | null;
      win?.MechanicalViewer?.setExplosion(next ? 1 : 0);
    } catch {
      // User can also double-click inside the canvas
    }
  };

  const openFullscreen = () => {
    const el = iframeRef.current;
    if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div
      ref={containerRef}
      className="overflow-hidden rounded-3xl border border-black/[0.09] bg-white shadow-[0_14px_40px_-16px_rgba(15,23,42,0.14)]"
    >
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.07] bg-[#F5F6F9] px-5 py-3">
        <div className="flex flex-wrap items-center gap-3">
          {models.length > 1 ? (
            <div className="segmented-dock inline-flex flex-wrap items-center gap-1 rounded-xl p-1">
              {models.map((m, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectModel(idx)}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm cursor-pointer ${
                      active
                        ? 'bg-[#161920] text-white shadow-sm'
                        : 'text-[#5C6370] hover:bg-white/80 hover:text-[#14171F]'
                    }`}
                  >
                    <Move3d className={`h-4 w-4 ${active ? 'text-[#4DA3FF]' : ''}`} />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0066CC]/10 text-[#0066CC]">
                <Move3d className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#14171F]">{current.label}</div>
                {current.sublabel && (
                  <div className="text-[11px] text-[#5C6370]">{current.sublabel}</div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {current.supportsExplosion && (
            <button
              type="button"
              disabled={!iframeLoaded}
              onClick={toggleExplosion}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition sm:text-sm cursor-pointer ${
                exploded
                  ? 'bg-[#161920] text-white hover:bg-[#242936]'
                  : 'bg-[#0066CC] text-white shadow-sm hover:bg-[#0071E3]'
              }`}
            >
              {exploded ? (
                <>
                  <Boxes className="h-4 w-4" />
                  <span>{isLauncher ? '返回整车' : '装配复原'}</span>
                </>
              ) : (
                <>
                  <Layers className="h-4 w-4" />
                  <span>{isLauncher ? '发射端爆炸图' : '爆炸视图'}</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={openFullscreen}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-bold text-[#14171F] transition hover:border-[#0066CC] hover:text-[#0066CC] sm:text-sm cursor-pointer"
          >
            <Maximize2 className="h-4 w-4" />
            <span>全屏</span>
          </button>
        </div>
      </div>

      {/* Seamless Light-Silver CAD Canvas with non-blocking deferred load */}
      <div className={`relative w-full bg-[#F3F5F7] ${heightClass}`}>
        {(!shouldMount || !iframeLoaded) && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-[#F3F5F7] text-[#5C6370]">
            <Loader2 className="h-6 w-6 animate-spin text-[#0066CC]" />
            <span className="text-xs font-medium">正在加载三维交互模型...</span>
          </div>
        )}

        {shouldMount && (
          <iframe
            key={current.id}
            ref={iframeRef}
            src={`${current.src}?embed=1`}
            title={current.label}
            onLoad={() => setIframeLoaded(true)}
            className="h-full w-full border-0"
            allowFullScreen
          />
        )}
      </div>

      {/* Clean Desktop Mouse Interaction Guide */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.07] bg-white px-5 py-2.5 text-xs text-[#5C6370]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#14171F]">
            <Move3d className="h-4 w-4 text-[#0066CC]" />
            拖动旋转
          </span>
          {current.supportsZoom ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-[#14171F]">
              <ZoomIn className="h-4 w-4 text-[#0066CC]" />
              {isLauncher ? '滚轮或双指缩放' : '滚轮缩放'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#5C6370]">
              <ZoomIn className="h-4 w-4" />
              整车全景定焦旋转
            </span>
          )}
          {current.supportsExplosion && (
            <span className="inline-flex items-center gap-1.5 font-bold text-[#0066CC]">
              <MousePointerClick className="h-4 w-4" />
              {isLauncher ? '双击切换整车与双电机爆炸图' : '双击拆解或复原'}
            </span>
          )}
        </div>
        <span className="hidden font-mono-tech text-[10px] font-semibold tracking-wider text-[#8C93A0] sm:inline">
          
        </span>
      </div>
    </div>
  );
}
