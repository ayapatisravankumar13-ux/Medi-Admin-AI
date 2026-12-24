import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Captions,
  Download,
  Maximize2,
  Minimize2,
  Film,
} from 'lucide-react';
import {
  drawHealthcareVideoFrame,
  generateHealthcareVideoBlobUrl,
  HEALTHCARE_VIDEO_CHAPTERS,
  HealthcareVideoId,
  renderHealthcarePosterDataUrl,
} from './proceduralHealthcareVideos';

interface HealthcareVideoShowcaseProps {
  initialChapter?: HealthcareVideoId;
  compact?: boolean;
}

function formatTimeSec(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const HealthcareVideoShowcase: React.FC<HealthcareVideoShowcaseProps> = ({
  initialChapter = 'ai-triage',
  compact = false,
}) => {
  const [activeId, setActiveId] = useState<HealthcareVideoId>(initialChapter);
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1 | 1.5>(1);
  const [showCaptions, setShowCaptions] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [webmUrl, setWebmUrl] = useState<string | null>(null);
  const [encodingWebm, setEncodingWebm] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const isPlayingRef = useRef(isPlaying);
  const rateRef = useRef(playbackRate);
  const currentTimeRef = useRef(currentTime);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    rateRef.current = playbackRate;
  }, [playbackRate]);

  const activeChapter = useMemo(
    () =>
      HEALTHCARE_VIDEO_CHAPTERS.find((c) => c.id === activeId) ||
      HEALTHCARE_VIDEO_CHAPTERS[0],
    [activeId]
  );

  // Pre-render crisp poster thumbnails once on client
  const posters = useMemo(() => {
    const map: Partial<Record<HealthcareVideoId, string>> = {};
    HEALTHCARE_VIDEO_CHAPTERS.forEach((ch) => {
      map[ch.id] = renderHealthcarePosterDataUrl(ch.id);
    });
    return map;
  }, []);

  // Generate real playable WebM Blob URL in background for current chapter
  useEffect(() => {
    let cancelled = false;
    setWebmUrl(null);
    setEncodingWebm(true);
    generateHealthcareVideoBlobUrl(activeId).then((url) => {
      if (!cancelled) {
        setWebmUrl(url);
        setEncodingWebm(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Instant scrubbable 16:9 clinical video canvas renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const renderLoop = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.1);
      lastTs = now;

      if (isPlayingRef.current) {
        const next = (currentTimeRef.current + dt * rateRef.current) % activeChapter.durationSec;
        currentTimeRef.current = next;
        setCurrentTime(next);
      }

      drawHealthcareVideoFrame(
        ctx,
        activeChapter.id,
        currentTimeRef.current / activeChapter.durationSec,
        canvas.width,
        canvas.height
      );

      rafId = requestAnimationFrame(renderLoop);
    };

    drawHealthcareVideoFrame(
      ctx,
      activeChapter.id,
      currentTimeRef.current / activeChapter.durationSec,
      canvas.width,
      canvas.height
    );
    rafId = requestAnimationFrame(renderLoop);

    return () => cancelAnimationFrame(rafId);
  }, [activeChapter]);

  // Keep hidden/native <video> preview synced if user toggles play/pause or rate
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !webmUrl) return;
    vid.playbackRate = playbackRate;
    if (isPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [webmUrl, isPlaying, playbackRate]);

  const activeCaption = useMemo(() => {
    return (
      activeChapter.captions.find(
        (c) => currentTime >= c.startSec && currentTime < c.endSec
      )?.text || activeChapter.captions[0]?.text
    );
  }, [activeChapter, currentTime]);

  const handleSelectChapter = (id: HealthcareVideoId) => {
    setActiveId(id);
    currentTimeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleScrub = (val: number) => {
    currentTimeRef.current = val;
    setCurrentTime(val);
    if (videoRef.current && webmUrl && Number.isFinite(videoRef.current.duration)) {
      const ratio = val / activeChapter.durationSec;
      videoRef.current.currentTime = ratio * videoRef.current.duration;
    }
  };

  const handleRestart = () => {
    handleScrub(0);
    setIsPlaying(true);
  };

  const handleToggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="space-y-4">
      {/* Main 16:9 Theater Player */}
      <div
        ref={stageRef}
        className="bg-[#08172C] border border-slate-800 rounded-xl overflow-hidden flex flex-col"
      >
        <div className="relative aspect-video w-full bg-[#071426]">
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            className="w-full h-full object-contain block"
          />

          {/* Real encoded WebM HTML5 <video> element synchronized for native playback & download */}
          {webmUrl && (
            <video
              ref={videoRef}
              src={webmUrl}
              muted
              loop
              playsInline
              aria-label={activeChapter.title}
              className="sr-only"
            />
          )}

          {/* Synchronized Clinical Caption Bar */}
          {showCaptions && activeCaption && (
            <div className="absolute bottom-3 left-3 right-3 flex justify-center pointer-events-none">
              <div className="bg-[#08172C]/92 border border-white/15 rounded-lg px-3.5 py-2 max-w-2xl text-center">
                <p className="text-xs sm:text-[13px] text-slate-100 leading-snug">
                  {activeCaption}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Video Controls Bar */}
        <div className="bg-[#0B1F3A] border-t border-white/10 px-3.5 py-2.5 space-y-2">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={activeChapter.durationSec}
              step={0.05}
              value={currentTime}
              onChange={(e) => handleScrub(Number(e.target.value))}
              aria-label="Seek video timeline"
              className="flex-1 h-1.5 accent-[#0EA5E9] cursor-pointer"
            />
            <span className="text-[11px] font-mono tabular-nums text-slate-300 whitespace-nowrap">
              {formatTimeSec(currentTime)} / {formatTimeSec(activeChapter.durationSec)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium transition-colors whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                aria-label="Restart video"
                className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setPlaybackRate((r) => (r === 1 ? 1.5 : r === 1.5 ? 0.75 : 1))
                }
                className="px-2 py-1 rounded-md text-xs font-mono tabular-nums text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                {playbackRate}x
              </button>

              <button
                type="button"
                onClick={() => setShowCaptions((c) => !c)}
                aria-label="Toggle captions"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  showCaptions
                    ? 'bg-white/15 text-sky-300'
                    : 'text-slate-400 hover:text-white hover:bg-white/10'
                }`}
              >
                <Captions className="w-3.5 h-3.5" />
                <span>CC</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {webmUrl ? (
                <a
                  href={webmUrl}
                  download={`${activeChapter.id}.webm`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-sky-200 bg-white/10 hover:bg-white/15 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save WebM</span>
                </a>
              ) : (
                encodingWebm && (
                  <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                    Preparing WebM clip...
                  </span>
                )
              )}

              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen video' : 'Fullscreen video'}
                className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Chapter Playlist & Clinical Summary */}
      {compact ? (
        <div className="grid grid-cols-2 gap-2">
          {HEALTHCARE_VIDEO_CHAPTERS.map((chapter) => {
            const active = chapter.id === activeId;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => handleSelectChapter(chapter.id)}
                className={`text-left p-2.5 rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#EFF6FF] border-[#2563EB] text-slate-900'
                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#2563EB]">
                    {chapter.category}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-slate-400">
                    0:0{chapter.durationSec}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-900 mt-1 line-clamp-1">
                  {chapter.title}
                </p>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#2563EB]">
                <Film className="w-3.5 h-3.5" />
                <span>{activeChapter.category}</span>
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 mt-1">
                {activeChapter.title}
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {activeChapter.summary}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 shrink-0">
              {activeChapter.highlights.map((h) => (
                <div
                  key={h.label}
                  className="bg-[#F4F8FC] border border-slate-200 rounded-lg px-3 py-2"
                >
                  <p className="text-[10px] font-medium text-slate-500 whitespace-nowrap">
                    {h.label}
                  </p>
                  <p className="font-mono text-xs font-semibold text-slate-900 mt-0.5 whitespace-nowrap">
                    {h.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {HEALTHCARE_VIDEO_CHAPTERS.map((chapter) => {
              const active = chapter.id === activeId;
              const poster = posters[chapter.id];
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => handleSelectChapter(chapter.id)}
                  className={`text-left rounded-xl border overflow-hidden transition-colors bg-white ${
                    active
                      ? 'border-[#2563EB] ring-2 ring-blue-500/15'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="relative aspect-video bg-[#08172C]">
                    {poster && (
                      <img
                        src={poster}
                        alt={chapter.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-[#08172C]/90 text-[10px] font-mono tabular-nums text-white">
                      00:0{chapter.durationSec}
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#2563EB]">
                      {chapter.category}
                    </p>
                    <p className="text-xs font-semibold text-slate-900 mt-0.5 line-clamp-1">
                      {chapter.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
