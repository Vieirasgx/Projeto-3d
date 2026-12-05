import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Disc3,
  ListMusic,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Radio,
  Repeat,
  Volume2,
  X,
} from 'lucide-react';
import {
  isTrustedArtworkUrl,
  isTrustedPreviewAudioUrl,
  RoomMusicState,
  SpotifyStation,
} from '../scene/data';

interface SpotifyPlayerDockProps {
  station: SpotifyStation | null;
  roomMusic?: RoomMusicState | null;
  expanded: boolean;
  hideChip?: boolean;
  onSetExpanded: (expanded: boolean) => void;
  onPrevStation: () => void;
  onNextStation: () => void;
  onOpenCatalog: () => void;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<SpotifyStation['category'], string> = {
  mpb: 'MPB',
  rock: 'Rock',
  sertanejo: 'Sertanejo',
  virais: 'Virais BR',
};

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/**
 * Persistent Media Player Dock supporting:
 * - Official Spotify Embeds (personal station OR admin-broadcast room track/playlist)
 * - Official YouTube Privacy-Enhanced Embeds (admin-broadcast link)
 * - Native <audio> preview player for real searched songs (admin-broadcast)
 *
 * Keeps iframes & audio mounted while minimized so playback never drops during 3D exploration.
 */
export function SpotifyPlayerDock({
  station,
  roomMusic = null,
  expanded,
  hideChip = false,
  onSetExpanded,
  onPrevStation,
  onNextStation,
  onOpenCatalog,
  onClose,
}: SpotifyPlayerDockProps) {
  const [tallList, setTallList] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioLoop, setAudioLoop] = useState(true);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(30);
  const [audioVolume, setAudioVolume] = useState(0.8);
  const [audioAutoplayBlocked, setAudioAutoplayBlocked] = useState(false);

  // Active mode: personal Spotify station takes precedence if chosen; otherwise admin roomMusic
  const usingRoom = !station && Boolean(roomMusic);
  const activeSource: 'spotify' | 'youtube' | 'audio' | null = station
    ? 'spotify'
    : roomMusic
      ? roomMusic.source
      : null;

  const activeTitle = station ? station.label : roomMusic?.title || '';
  const activeSubtitle = station
    ? station.subtitle
    : roomMusic
      ? `${roomMusic.subtitle} · DJ ${roomMusic.setBy}`
      : '';
  const badgeLabel = station
    ? CATEGORY_LABELS[station.category]
    : roomMusic?.source === 'youtube'
      ? 'YouTube'
      : roomMusic?.source === 'audio'
        ? 'Prévia DJ'
        : 'Spotify DJ';

  const spotifyEmbedType = station
    ? station.embedType
    : roomMusic?.source === 'spotify'
      ? roomMusic.embedType
      : undefined;
  const spotifyId = station
    ? station.spotifyId
    : roomMusic?.source === 'spotify'
      ? roomMusic.mediaId
      : undefined;
  const safeSpotifyId =
    spotifyId && /^[a-zA-Z0-9]{22}$/.test(spotifyId) ? spotifyId : null;

  const safeYouTubeId =
    usingRoom &&
    roomMusic?.source === 'youtube' &&
    roomMusic.mediaId &&
    /^[a-zA-Z0-9_-]{11}$/.test(roomMusic.mediaId)
      ? roomMusic.mediaId
      : null;

  const safeAudioUrl =
    usingRoom &&
    roomMusic?.source === 'audio' &&
    roomMusic.audioUrl &&
    isTrustedPreviewAudioUrl(roomMusic.audioUrl)
      ? roomMusic.audioUrl
      : null;

  const safeArtworkUrl =
    usingRoom && roomMusic?.artworkUrl && isTrustedArtworkUrl(roomMusic.artworkUrl)
      ? roomMusic.artworkUrl
      : null;

  // Auto-play native audio when admin picks a new searched song
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!safeAudioUrl) {
      el.pause();
      setAudioPlaying(false);
      return;
    }
    el.volume = audioVolume;
    el.loop = audioLoop;
    setAudioTime(0);
    setAudioAutoplayBlocked(false);
    const p = el.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        setAudioPlaying(true);
        setAudioAutoplayBlocked(false);
      }).catch(() => {
        setAudioPlaying(false);
        setAudioAutoplayBlocked(true);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeAudioUrl, roomMusic?.id]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = audioVolume;
    }
  }, [audioVolume]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = audioLoop;
    }
  }, [audioLoop]);

  if (!activeSource) return null;

  const isSpotifyTrack = spotifyEmbedType === 'track';
  const spotifyIframeHeight = isSpotifyTrack ? 152 : tallList ? 352 : 152;
  const spotifyEmbedSrc =
    activeSource === 'spotify' && spotifyEmbedType && safeSpotifyId
      ? `https://open.spotify.com/embed/${spotifyEmbedType}/${safeSpotifyId}?utm_source=generator&theme=0`
      : null;

  const youtubeEmbedSrc =
    activeSource === 'youtube' && safeYouTubeId
      ? `https://www.youtube-nocookie.com/embed/${safeYouTubeId}?autoplay=1&rel=0`
      : null;

  const accentBorder =
    activeSource === 'youtube'
      ? 'border-[#f87171]/65'
      : activeSource === 'audio'
        ? 'border-[#38bdf8]/70'
        : 'border-[#1db954]/65';
  const accentText =
    activeSource === 'youtube'
      ? 'text-[#f87171]'
      : activeSource === 'audio'
        ? 'text-[#38bdf8]'
        : 'text-[#1db954]';

  const toggleAudioPlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => {
          setAudioPlaying(true);
          setAudioAutoplayBlocked(false);
        })
        .catch(() => setAudioAutoplayBlocked(true));
    } else {
      el.pause();
      setAudioPlaying(false);
    }
  };

  return (
    <>
      {/* Hidden/persistent audio tag for searched songs */}
      {safeAudioUrl && (
        <audio
          ref={audioRef}
          src={safeAudioUrl}
          preload="auto"
          onPlay={() => setAudioPlaying(true)}
          onPause={() => setAudioPlaying(false)}
          onTimeUpdate={(e) => setAudioTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) =>
            setAudioDuration(e.currentTarget.duration || 30)
          }
        />
      )}

      {/* Minimized top bar chip (positioned right of Chat button, clear of joysticks & menus) */}
      {!expanded && !hideChip && (
        <div
          className={`fixed top-[calc(0.7rem+env(safe-area-inset-top))] left-[6.3rem] sm:left-[6.7rem] z-30 flex items-center gap-1 rounded-full bg-[#0a1526]/88 text-white border-2 ${accentBorder} shadow-[0_4px_16px_rgba(0,0,0,0.45)] pl-2.5 pr-1 py-1 max-w-[calc(100vw-13.5rem)]`}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onSetExpanded(true)}
            className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer py-0.5 pr-1"
            title="Expandir player de música"
          >
            {usingRoom ? (
              <Radio className={`w-4 h-4 shrink-0 ${accentText}`} aria-hidden="true" />
            ) : (
              <Disc3 className={`w-4 h-4 shrink-0 ${accentText}`} aria-hidden="true" />
            )}
            <span className="text-xs font-bold truncate max-w-[120px] sm:max-w-[175px]">
              {activeTitle}
            </span>
          </button>

          {activeSource === 'audio' ? (
            <button
              type="button"
              onClick={toggleAudioPlay}
              aria-label={audioPlaying ? 'Pausar música' : 'Tocar música'}
              className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-white/10 text-[#38bdf8] cursor-pointer shrink-0"
            >
              {audioPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
            </button>
          ) : (
            station && (
              <button
                type="button"
                onClick={onNextStation}
                aria-label="Próxima playlist do Spotify"
                className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-white/10 text-white/80 hover:text-white cursor-pointer shrink-0"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar player de música"
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-white/10 text-white/70 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Persistent Player Container (kept mounted when minimized so playback never drops) */}
      <section
        aria-label="Player de Música"
        aria-hidden={!expanded}
        onPointerDown={(e) => e.stopPropagation()}
        className={
          expanded
            ? `fixed z-40 left-3 top-[calc(3.75rem+env(safe-area-inset-top))] sm:top-auto sm:bottom-4 sm:left-4 w-[min(354px,calc(100vw-24px))] rounded-3xl bg-[#0a1526]/96 text-white border-2 ${accentBorder} shadow-[0_18px_46px_rgba(2,8,20,0.75)] overflow-hidden`
            : 'fixed -left-[4000px] -top-[4000px] w-[320px] h-[180px] opacity-0 pointer-events-none'
        }
      >
        {/* Header bar */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#0d1c33] border-b border-[#7dd3fc]/20">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                activeSource === 'youtube'
                  ? 'bg-[#f87171]'
                  : activeSource === 'audio'
                    ? 'bg-[#38bdf8]'
                    : 'bg-[#1db954]'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold truncate">{activeTitle}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide shrink-0 ${
                    activeSource === 'youtube'
                      ? 'bg-[#f87171]/20 text-[#fca5a5]'
                      : activeSource === 'audio'
                        ? 'bg-[#38bdf8]/20 text-[#7dd3fc]'
                        : 'bg-[#1db954]/20 text-[#4ade80]'
                  }`}
                >
                  {badgeLabel}
                </span>
              </div>
              <p className="text-[10px] text-[#94a3b8] truncate">{activeSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {station && (
              <>
                <button
                  type="button"
                  onClick={onPrevStation}
                  title="Estação anterior"
                  aria-label="Estação anterior"
                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 text-white/80 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onNextStation}
                  title="Próxima estação"
                  aria-label="Próxima estação"
                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 text-white/80 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            {activeSource === 'spotify' && !isSpotifyTrack && (
              <button
                type="button"
                onClick={() => setTallList((v) => !v)}
                title={tallList ? 'Modo compacto' : 'Ver lista de músicas'}
                aria-label={tallList ? 'Modo compacto' : 'Ver lista de músicas'}
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 text-white/80 cursor-pointer"
              >
                {tallList ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCatalog}
              title="Abrir catálogo de músicas"
              aria-label="Abrir catálogo de músicas"
              className={`w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer ${accentText}`}
            >
              <ListMusic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSetExpanded(false)}
              title="Minimizar (continua tocando)"
              aria-label="Minimizar player"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/10 text-white/80 cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Fechar player"
              aria-label="Fechar player"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-500/20 text-white/70 hover:text-red-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-2.5 bg-[#060f1d]">
          {spotifyEmbedSrc && (
            <iframe
              key={`sp-${spotifyEmbedType}-${safeSpotifyId}`}
              title={`Spotify: ${activeTitle}`}
              src={spotifyEmbedSrc}
              width="100%"
              height={spotifyIframeHeight}
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              className="rounded-2xl block bg-[#0f172a]"
            />
          )}

          {youtubeEmbedSrc && (
            <iframe
              key={`yt-${safeYouTubeId}`}
              title={`YouTube: ${activeTitle}`}
              src={youtubeEmbedSrc}
              width="100%"
              height={192}
              frameBorder="0"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="rounded-2xl block bg-black"
            />
          )}

          {activeSource === 'audio' && safeAudioUrl && (
            <div className="rounded-2xl bg-[#0f213b]/85 border border-[#7dd3fc]/28 p-3 space-y-3">
              <div className="flex items-center gap-3">
                {safeArtworkUrl ? (
                  <img
                    src={safeArtworkUrl}
                    alt={`Capa de ${activeTitle}`}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-xl object-cover border border-[#7dd3fc]/30 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-[#060f1d] border border-[#7dd3fc]/30 flex items-center justify-center shrink-0">
                    <Disc3 className="w-7 h-7 text-[#38bdf8]" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-white truncate">
                    {activeTitle}
                  </div>
                  <div className="text-[11px] text-[#bae6fd]/80 truncate">
                    {roomMusic?.subtitle}
                  </div>
                  <div className="text-[10px] text-[#7dd3fc] font-semibold mt-0.5">
                    {audioAutoplayBlocked
                      ? 'Toque em Play para ouvir'
                      : 'Prévia oficial (30s) · Repetição ' + (audioLoop ? 'ligada' : 'desligada')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleAudioPlay}
                  aria-label={audioPlaying ? 'Pausar' : 'Tocar'}
                  className="w-11 h-11 rounded-full bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-[#041221] shadow-[0_0_16px_rgba(56,189,248,0.45)] flex items-center justify-center shrink-0 cursor-pointer hover:brightness-110 active:scale-95 transition-all"
                >
                  {audioPlaying ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>
              </div>

              {/* Scrubber */}
              <div className="space-y-1">
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, audioDuration)}
                  step={0.25}
                  value={Math.min(audioTime, audioDuration)}
                  aria-label="Posição da música"
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setAudioTime(next);
                    if (audioRef.current) audioRef.current.currentTime = next;
                  }}
                  className="w-full accent-[#38bdf8] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[10px] font-[var(--font-mono)] text-[#94a3b8] tabular-nums">
                  <span>{formatSeconds(audioTime)}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAudioLoop((l) => !l)}
                      title="Alternar repetição"
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold cursor-pointer ${
                        audioLoop
                          ? 'border-[#38bdf8] text-[#38bdf8] bg-[#38bdf8]/15'
                          : 'border-white/15 text-[#94a3b8]'
                      }`}
                    >
                      <Repeat className="w-2.5 h-2.5" />
                      <span>Loop</span>
                    </button>
                    <label className="inline-flex items-center gap-1">
                      <Volume2 className="w-3 h-3 text-[#7dd3fc]" />
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={audioVolume}
                        aria-label="Volume do player"
                        onChange={(e) => setAudioVolume(Number(e.target.value))}
                        className="w-14 accent-[#38bdf8] cursor-pointer"
                      />
                    </label>
                  </div>
                  <span>{formatSeconds(audioDuration)}</span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[10px] text-[#94a3b8]">
            <span>
              {activeSource === 'audio'
                ? 'Minimize para continuar ouvindo enquanto explora'
                : 'Aperte Play e minimize para continuar ouvindo no jogo'}
            </span>
            <button
              type="button"
              onClick={() => onSetExpanded(false)}
              className={`shrink-0 font-bold hover:underline cursor-pointer ${accentText}`}
            >
              Minimizar
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
