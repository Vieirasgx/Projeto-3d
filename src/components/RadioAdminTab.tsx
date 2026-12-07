import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  FileAudio,
  Link2,
  ListOrdered,
  Loader2,
  Pause,
  Play,
  Plus,
  Power,
  Radio,
  RefreshCw,
  Shuffle,
  SkipForward,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ALLOWED_AUDIO_EXTENSIONS,
  computeSyncedPositionMs,
  deriveTitleFromFilename,
  formatDurationMs,
  formatFileSizeBytes,
  MAX_RADIO_UPLOAD_BYTES,
  RADIO_SOURCE_LABELS,
  type RadioStateSnapshot,
  type RadioTrack,
} from '../shared/radioCatalog';
import type { DirectRadioPlayerStatusInfo } from '../scene/directRadioPlayer';

interface RadioAdminTabProps {
  radio: RadioStateSnapshot;
  playerStatus: DirectRadioPlayerStatusInfo;
  getAdminToken: () => string | null;
  onRadioAction: (action: string, payload?: Record<string, unknown>) => void;
  onNotify?: (msg: string) => void;
}

const ACCEPT_AUDIO_ATTR = ALLOWED_AUDIO_EXTENSIONS.map((e) => `.${e}`).join(',') + ',audio/*';

/** Reads duration in ms locally from an audio File before uploading so the server knows exact track length immediately. */
function probeLocalAudioDurationMs(file: File): Promise<number> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined' || !URL.createObjectURL) {
      resolve(0);
      return;
    }
    const objUrl = URL.createObjectURL(file);
    const el = new Audio();
    el.preload = 'metadata';
    const done = (ms: number) => {
      window.clearTimeout(timer);
      el.removeAttribute('src');
      URL.revokeObjectURL(objUrl);
      resolve(ms);
    };
    const timer = window.setTimeout(() => done(0), 2500);
    el.addEventListener('loadedmetadata', () => {
      const d = el.duration;
      done(Number.isFinite(d) && d > 0 && d < 6 * 3600 ? Math.round(d * 1000) : 0);
    });
    el.addEventListener('error', () => done(0));
    el.src = objUrl;
  });
}

export function RadioAdminTab({
  radio,
  playerStatus,
  getAdminToken,
  onRadioAction,
  onNotify,
}: RadioAdminTabProps) {
  const [tickNow, setTickNow] = useState(() => Date.now());
  const clockOffsetRef = useRef(0);

  // Upload file form state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadArtist, setUploadArtist] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  // Add link form state
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkArtist, setLinkArtist] = useState('');
  const [resolvingLink, setResolvingLink] = useState(false);
  const [linkErr, setLinkErr] = useState<string | null>(null);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editArtist, setEditArtist] = useState('');
  const [editUrl, setEditUrl] = useState('');

  // Two-click delete confirmations (no window.confirm)
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    if (Number.isFinite(radio.serverNow) && radio.serverNow > 0) {
      clockOffsetRef.current = radio.serverNow - Date.now();
    }
  }, [radio.serverNow]);

  useEffect(() => {
    if (!radio.isPlaying) return;
    const id = window.setInterval(() => setTickNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [radio.isPlaying]);

  useEffect(() => {
    if (!confirmRemoveId) return;
    const t = window.setTimeout(() => setConfirmRemoveId(null), 5000);
    return () => window.clearTimeout(t);
  }, [confirmRemoveId]);

  useEffect(() => {
    if (!confirmClearAll) return;
    const t = window.setTimeout(() => setConfirmClearAll(false), 5000);
    return () => window.clearTimeout(t);
  }, [confirmClearAll]);

  const currentTrack = radio.catalog.find((t) => t.id === radio.currentTrackId) ?? null;
  const activeTracksCount = radio.catalog.filter((t) => t.enabled).length;
  const posMs = computeSyncedPositionMs(radio, tickNow + clockOffsetRef.current);
  const durationMs = currentTrack?.durationMs ?? 0;

  const handleFilePicked = (file: File | null) => {
    setUploadErr(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_RADIO_UPLOAD_BYTES) {
      setUploadErr('Arquivo muito grande. O limite máximo por música é 25 MB.');
      setSelectedFile(null);
      return;
    }
    if (file.size < 16) {
      setUploadErr('O arquivo selecionado está vazio.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    if (!uploadTitle.trim()) {
      setUploadTitle(deriveTitleFromFilename(file.name));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || uploading) return;
    const token = getAdminToken();
    if (!token) {
      setUploadErr('Sessão de administrador não conectada ao servidor. Tente novamente.');
      return;
    }

    setUploading(true);
    setUploadErr(null);
    try {
      const detectedMs = await probeLocalAudioDurationMs(selectedFile);
      const params = new URLSearchParams();
      params.set('filename', selectedFile.name.slice(0, 140));
      if (uploadTitle.trim()) params.set('title', uploadTitle.trim().slice(0, 80));
      if (uploadArtist.trim()) params.set('artist', uploadArtist.trim().slice(0, 80));
      if (detectedMs > 0) params.set('durationMs', String(detectedMs));

      const res = await fetch(`/api/admin/radio/upload?${params.toString()}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': selectedFile.type || 'application/octet-stream',
        },
        body: selectedFile,
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        track?: RadioTrack;
      };

      if (!res.ok || !data.ok) {
        setUploadErr(data.error || 'Não foi possível enviar o arquivo de áudio.');
        return;
      }

      onNotify?.(`Música enviada para a rádio: ${data.track?.title || selectedFile.name}`);
      setSelectedFile(null);
      setUploadTitle('');
      setUploadArtist('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch {
      setUploadErr('Erro de conexão ao enviar o arquivo de áudio.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = linkUrl.trim();
    if (!raw || resolvingLink) return;
    setLinkErr(null);

    const token = getAdminToken();
    let finalTitle = linkTitle.trim();
    let finalArtist = linkArtist.trim();
    let finalUrl = raw;

    if (token) {
      setResolvingLink(true);
      try {
        const params = new URLSearchParams({ url: raw });
        const res = await fetch(`/api/admin/radio/resolve-link?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          title?: string;
          artist?: string;
          externalUrl?: string;
          audioUrl?: string;
        };
        if (!res.ok || !data.ok) {
          setLinkErr(data.error || 'Link inválido. Use um link direto HTTPS de áudio ou YouTube.');
          setResolvingLink(false);
          return;
        }
        if (!finalTitle && data.title) finalTitle = data.title;
        if (!finalArtist && data.artist) finalArtist = data.artist;
        finalUrl = data.audioUrl || data.externalUrl || raw;
      } catch {
        setLinkErr('Não foi possível validar o link agora.');
        setResolvingLink(false);
        return;
      } finally {
        setResolvingLink(false);
      }
    }

    onRadioAction('add_link', {
      url: finalUrl,
      title: finalTitle || undefined,
      artist: finalArtist || undefined,
    });
    setLinkUrl('');
    setLinkTitle('');
    setLinkArtist('');
    onNotify?.(`Link adicionado à rádio: ${finalTitle || 'Nova música'}`);
  };

  const startEdit = (t: RadioTrack) => {
    setEditingId(t.id);
    setEditTitle(t.title);
    setEditArtist(t.artist);
    setEditUrl(t.externalUrl || t.audioUrl || '');
    setConfirmRemoveId(null);
  };

  const saveEdit = (track: RadioTrack) => {
    onRadioAction('edit_track', {
      id: track.id,
      title: editTitle.trim() || track.title,
      artist: editArtist.trim() || track.artist,
      ...(track.source !== 'file' && editUrl.trim() ? { url: editUrl.trim() } : {}),
    });
    setEditingId(null);
  };

  const statusBadge =
    radio.catalog.length === 0
      ? { label: 'Sem músicas', cls: 'bg-white/10 text-[#cbd5e1] border-white/15' }
      : radio.isPlaying
        ? { label: 'No ar para todos', cls: 'bg-[#166534]/45 text-[#86efac] border-[#4ade80]/50' }
        : { label: 'Pausada', cls: 'bg-[#854d0e]/35 text-[#fde68a] border-[#facc15]/45' };

  return (
    <div className="space-y-4">
      {/* Header & global playback controls */}
      <section className="rounded-2xl bg-[#0b1b2e]/95 border border-[#7dd3fc]/25 p-3.5 space-y-3 text-[#f1f5f9]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#166534]/40 border border-[#4ade80]/45 flex items-center justify-center shrink-0">
              <Radio className="w-4 h-4 text-[#86efac]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold tracking-tight text-white truncate">
                {radio.stationName} · Rádio da Sala
              </h3>
              <p className="text-[11px] text-[#94a3b8]">
                {activeTracksCount} ativa{activeTracksCount === 1 ? '' : 's'} de{' '}
                {radio.catalog.length} · toca automaticamente para quem entra no site
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border shrink-0 ${statusBadge.cls}`}
          >
            {statusBadge.label}
          </span>
        </div>

        {/* Now playing bar */}
        <div className="rounded-xl bg-[#071220] border border-[#7dd3fc]/15 p-3 space-y-2">
          {currentTrack ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-extrabold text-white truncate">
                      {currentTrack.title}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-[#1e3a5f] text-[#bae6fd]">
                      {RADIO_SOURCE_LABELS[currentTrack.source]}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#94a3b8] truncate">
                    {currentTrack.artist}
                    {currentTrack.fileSizeBytes
                      ? ` · ${formatFileSizeBytes(currentTrack.fileSizeBytes)}`
                      : ''}
                  </p>
                </div>
                <span className="font-[var(--font-mono)] text-[11px] text-[#bae6fd] tabular-nums shrink-0">
                  {formatDurationMs(posMs)} / {durationMs > 0 ? formatDurationMs(durationMs) : 'AO VIVO'}
                </span>
              </div>

              {durationMs > 0 && (
                <progress
                  value={Math.min(posMs, durationMs)}
                  max={durationMs}
                  aria-label="Progresso da música atual"
                  className="w-full h-1.5 rounded-full overflow-hidden accent-[#4ade80] bg-white/10"
                />
              )}

              {playerStatus.status === 'error' && (
                <p className="text-[11px] text-[#fca5a5] leading-snug">{playerStatus.message}</p>
              )}
              {playerStatus.status === 'needs_interaction' && (
                <p className="text-[11px] text-[#fde68a] leading-snug">{playerStatus.message}</p>
              )}
            </>
          ) : (
            <p className="text-xs text-[#94a3b8]">
              Envie um arquivo de áudio ou cole um link abaixo. Assim que a primeira música for
              adicionada, a rádio entra no ar automaticamente para todos.
            </p>
          )}
        </div>

        {/* Admin playback action buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={activeTracksCount === 0}
            onClick={() => onRadioAction(radio.isPlaying ? 'pause' : 'resume')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-[#3f7a2a] hover:bg-[#4c8f34] disabled:opacity-40 disabled:cursor-not-allowed text-white cursor-pointer"
          >
            {radio.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{radio.isPlaying ? 'Pausar' : 'Tocar'}</span>
          </button>

          <button
            type="button"
            disabled={activeTracksCount === 0}
            onClick={() => onRadioAction('next')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#142a47] hover:bg-[#1c3a61] disabled:opacity-40 disabled:cursor-not-allowed text-[#e0f2fe] border border-[#7dd3fc]/25 cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Próxima</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onRadioAction('mode', {
                mode: radio.mode === 'shuffle' ? 'sequential' : 'shuffle',
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#142a47] hover:bg-[#1c3a61] text-[#e0f2fe] border border-[#7dd3fc]/25 cursor-pointer"
          >
            {radio.mode === 'shuffle' ? (
              <>
                <Shuffle className="w-3.5 h-3.5 text-[#86efac]" />
                <span>Aleatório</span>
              </>
            ) : (
              <>
                <ListOrdered className="w-3.5 h-3.5 text-[#fde68a]" />
                <span>Sequencial</span>
              </>
            )}
          </button>

          {radio.mode === 'shuffle' && activeTracksCount > 1 && (
            <button
              type="button"
              onClick={() => onRadioAction('reshuffle')}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold bg-[#142a47] hover:bg-[#1c3a61] text-[#cbd5e1] border border-[#7dd3fc]/20 cursor-pointer"
              title="Gerar nova ordem aleatória"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reembaralhar</span>
            </button>
          )}
        </div>

        <p className="text-[10.5px] text-[#94a3b8]">
          Visitantes e alunos ouvem a rádio automaticamente ao entrar e possuem apenas o botão
          individual de silenciar no topo da tela.
          {radio.storageMode === 'persistent' && (
            <span className="text-[#86efac] font-semibold"> · Disco persistente ativo.</span>
          )}
        </p>

        {radio.storageMode === 'ephemeral' && (
          <div className="rounded-xl bg-[#422006]/65 border border-[#f59e0b]/45 px-3 py-2 text-[11px] text-[#fef3c7] leading-snug">
            <strong className="font-bold text-[#fde68a]">Armazenamento temporário no Render:</strong>{' '}
            músicas enviadas podem ser apagadas após reinicializações ou novos deploys. Para manter
            os arquivos salvos permanentemente, ative um Persistent Disk no Render (
            <span className="font-[var(--font-mono)] text-[10px]">/var/data</span>) com{' '}
            <span className="font-[var(--font-mono)] text-[10px]">
              RADIO_DATA_DIR=/var/data/cultivando-fm
            </span>
            .
          </div>
        )}
      </section>

      {/* Upload audio file from device */}
      <section className="rounded-2xl bg-[#0f213b]/85 border border-[#4ade80]/30 p-3.5 space-y-2.5 text-[#f1f5f9]">
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-[#4ade80] shrink-0" />
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#dcfce7]">
            Enviar Arquivo de Música
          </h4>
          <span className="ml-auto text-[10px] text-[#94a3b8]">MP3, WAV, OGG, M4A · até 25 MB</span>
        </div>

        <form onSubmit={handleUploadSubmit} className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPT_AUDIO_ATTR}
              onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
              className="hidden"
              id="admin-radio-file-input"
            />
            <label
              htmlFor="admin-radio-file-input"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-[#132f22] hover:bg-[#1a402e] text-[#bbf7d0] border border-[#4ade80]/45 cursor-pointer"
            >
              <FileAudio className="w-4 h-4 shrink-0" />
              <span>{selectedFile ? 'Trocar arquivo' : 'Escolher arquivo de áudio'}</span>
            </label>
            {selectedFile && (
              <span className="text-[11px] text-[#cbd5e1] truncate max-w-[260px]">
                {selectedFile.name} ({formatFileSizeBytes(selectedFile.size)})
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={80}
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="Título da música (opcional)"
              className="w-full px-3 py-2 rounded-xl bg-[#071220] border border-[#7dd3fc]/25 text-xs text-white placeholder:text-[#64748b] focus:outline-none focus:border-[#4ade80]"
            />
            <input
              type="text"
              maxLength={80}
              value={uploadArtist}
              onChange={(e) => setUploadArtist(e.target.value)}
              placeholder="Artista ou turma (opcional)"
              className="w-full px-3 py-2 rounded-xl bg-[#071220] border border-[#7dd3fc]/25 text-xs text-white placeholder:text-[#64748b] focus:outline-none focus:border-[#4ade80]"
            />
          </div>

          {uploadErr && <p className="text-[11px] font-semibold text-[#fca5a5]">{uploadErr}</p>}

          <button
            type="submit"
            disabled={!selectedFile || uploading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[#4ade80] hover:bg-[#22c55e] disabled:opacity-40 disabled:cursor-not-allowed text-[#052e16] cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>{uploading ? 'Enviando áudio...' : 'Enviar para a rádio'}</span>
          </button>
        </form>
      </section>

      {/* Add music via direct HTTPS link or YouTube link */}
      <section className="rounded-2xl bg-[#0f213b]/85 border border-[#7dd3fc]/25 p-3.5 space-y-2.5 text-[#f1f5f9]">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-[#38bdf8] shrink-0" />
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#e0f2fe]">
            Adicionar por Link
          </h4>
        </div>

        <form onSubmit={handleAddLinkSubmit} className="space-y-2">
          <input
            type="url"
            maxLength={1000}
            value={linkUrl}
            onChange={(e) => {
              setLinkUrl(e.target.value);
              if (linkErr) setLinkErr(null);
            }}
            placeholder="https://exemplo.com/musica.mp3 ou link do YouTube"
            className="w-full px-3 py-2 rounded-xl bg-[#071220] border border-[#7dd3fc]/25 text-xs text-white placeholder:text-[#64748b] focus:outline-none focus:border-[#38bdf8]"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={80}
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="Título da música (opcional)"
              className="w-full px-3 py-2 rounded-xl bg-[#071220] border border-[#7dd3fc]/25 text-xs text-white placeholder:text-[#64748b] focus:outline-none focus:border-[#38bdf8]"
            />
            <input
              type="text"
              maxLength={80}
              value={linkArtist}
              onChange={(e) => setLinkArtist(e.target.value)}
              placeholder="Artista (opcional)"
              className="w-full px-3 py-2 rounded-xl bg-[#071220] border border-[#7dd3fc]/25 text-xs text-white placeholder:text-[#64748b] focus:outline-none focus:border-[#38bdf8]"
            />
          </div>

          <p className="text-[10.5px] text-[#94a3b8]">
            Aceita links diretos HTTPS de áudio (.mp3, .ogg, .wav, .m4a ou rádio online) e links do
            YouTube. Arquivos enviados e links diretos tocam em sincronia para todos.
          </p>

          {linkErr && <p className="text-[11px] font-semibold text-[#fca5a5]">{linkErr}</p>}

          <button
            type="submit"
            disabled={!linkUrl.trim() || resolvingLink}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[#38bdf8] hover:bg-[#0ea5e9] disabled:opacity-40 disabled:cursor-not-allowed text-[#04182b] cursor-pointer"
          >
            {resolvingLink ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>{resolvingLink ? 'Validando link...' : 'Adicionar link à rádio'}</span>
          </button>
        </form>
      </section>

      {/* Playlist */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-semibold uppercase tracking-wider opacity-75 text-[11px]">
            Playlist da Rádio ({radio.catalog.length})
          </h4>
          {radio.catalog.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (confirmClearAll) {
                  onRadioAction('clear_all');
                  setConfirmClearAll(false);
                } else {
                  setConfirmClearAll(true);
                }
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                confirmClearAll
                  ? 'bg-[#991b1b] text-white border-[#fca5a5]'
                  : 'border-[#ef4444]/40 text-[#fca5a5] hover:bg-[#ef4444]/15'
              }`}
            >
              {confirmClearAll ? 'Confirmar limpar tudo' : 'Limpar playlist'}
            </button>
          )}
        </div>

        {radio.catalog.length === 0 ? (
          <div className="rounded-xl bg-[#0f213b]/55 border border-[#7dd3fc]/15 px-4 py-5 text-center text-xs text-[#94a3b8]">
            A playlist está vazia. Envie um arquivo de áudio ou cole um link acima para colocar a
            CULTIVANDO FM no ar.
          </div>
        ) : (
          <div className="space-y-1.5">
            {radio.catalog.map((track) => {
              const isCurrent = track.id === radio.currentTrackId;
              const isEditing = editingId === track.id;
              const confirmingDelete = confirmRemoveId === track.id;

              return (
                <div
                  key={track.id}
                  className={`rounded-xl border px-3 py-2.5 transition-colors text-[#f1f5f9] ${
                    isCurrent
                      ? 'bg-[#0e2a1f]/90 border-[#4ade80]/60'
                      : track.enabled
                        ? 'bg-[#0f213b]/80 border-[#7dd3fc]/20'
                        : 'bg-[#0b1526]/65 border-white/10 opacity-65'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          maxLength={80}
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Título"
                          className="px-2.5 py-1.5 rounded-lg bg-[#071220] border border-[#7dd3fc]/30 text-xs text-white"
                        />
                        <input
                          type="text"
                          maxLength={80}
                          value={editArtist}
                          onChange={(e) => setEditArtist(e.target.value)}
                          placeholder="Artista"
                          className="px-2.5 py-1.5 rounded-lg bg-[#071220] border border-[#7dd3fc]/30 text-xs text-white"
                        />
                      </div>
                      {track.source !== 'file' && (
                        <input
                          type="url"
                          maxLength={1000}
                          value={editUrl}
                          onChange={(e) => setEditUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#071220] border border-[#7dd3fc]/30 text-xs text-white"
                        />
                      )}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => saveEdit(track)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#3f7a2a] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Salvar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Cancelar</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="font-[var(--font-mono)] text-[11px] text-[#94a3b8] w-5 text-right tabular-nums shrink-0">
                          {track.order}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-white truncate">
                              {track.title}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-white/10 text-[#bae6fd] shrink-0">
                              {RADIO_SOURCE_LABELS[track.source]}
                            </span>
                            {isCurrent && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider bg-[#4ade80] text-[#052e16] shrink-0">
                                {radio.isPlaying ? 'No ar' : 'Selecionada'}
                              </span>
                            )}
                          </div>
                          <p className="text-[10.5px] text-[#94a3b8] truncate">
                            {track.artist}
                            {track.durationMs > 0 ? ` · ${formatDurationMs(track.durationMs)}` : ''}
                            {track.fileSizeBytes
                              ? ` · ${formatFileSizeBytes(track.fileSizeBytes)}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRadioAction('select', { trackId: track.id })}
                          title="Tocar agora para todos"
                          aria-label={`Tocar ${track.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#3f7a2a] hover:bg-[#4c8f34] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Tocar</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onRadioAction('edit_track', {
                              id: track.id,
                              enabled: !track.enabled,
                            })
                          }
                          title={track.enabled ? 'Desativar da rotação' : 'Reativar na rotação'}
                          aria-label={track.enabled ? 'Desativar música' : 'Reativar música'}
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            track.enabled
                              ? 'border-[#4ade80]/35 text-[#86efac] hover:bg-white/10'
                              : 'border-white/15 text-[#94a3b8] hover:bg-white/10'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => startEdit(track)}
                          title="Editar título e artista"
                          aria-label={`Editar ${track.title}`}
                          className="p-1.5 rounded-lg border border-[#7dd3fc]/20 text-[#bae6fd] hover:bg-white/10 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (confirmingDelete) {
                              onRadioAction('remove_track', { id: track.id });
                              setConfirmRemoveId(null);
                            } else {
                              setConfirmRemoveId(track.id);
                            }
                          }}
                          title={confirmingDelete ? 'Clique de novo para remover' : 'Remover'}
                          aria-label={`Remover ${track.title}`}
                          className={`px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 ${
                            confirmingDelete
                              ? 'bg-[#991b1b] text-white'
                              : 'text-[#fca5a5] hover:bg-[#ef4444]/15'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {confirmingDelete && <span>OK</span>}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
