import { useState } from 'react';
import { Shield, Trophy, Users, X } from 'lucide-react';
import {
  FOOTBALL_POSITIONS,
  FootballPosition,
  FootballScores,
  FootballTeam,
} from '../scene/data';

interface FootballModalProps {
  open: boolean;
  initialCourt: 0 | 1;
  currentTeam: FootballTeam;
  currentPosition: FootballPosition;
  scores: FootballScores;
  onConfirm: (courtIndex: 0 | 1, team: FootballTeam, position: FootballPosition) => void;
  onClose: () => void;
}

export function FootballModal({
  open,
  initialCourt,
  currentTeam,
  currentPosition,
  scores,
  onConfirm,
  onClose,
}: FootballModalProps) {
  const [courtIndex, setCourtIndex] = useState<0 | 1>(initialCourt);
  const [team, setTeam] = useState<FootballTeam>(currentTeam);
  const [position, setPosition] = useState<FootballPosition>(currentPosition);

  if (!open) return null;

  const activeScore = courtIndex === 0 ? scores.quadra : scores.mini;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="football-modal-title"
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-[#fafcf6] dark:bg-[#182215] text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#3f7a2a] dark:text-[#8fce6a]">
              Partida da Escola
            </p>
            <h2 id="football-modal-title" className="font-[var(--font-display)] font-bold text-lg">
              Escolher Time e Posição
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel de futebol"
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Placar Ao Vivo */}
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#e6eedb] dark:bg-[#23321f] text-xs font-bold tabular-nums">
          <span className="flex items-center gap-1.5 text-[#1f7a38] dark:text-[#86efac]">
            <Trophy className="w-4 h-4" aria-hidden="true" />
            <span>Time Verde</span>
          </span>
          <span className="font-[var(--font-mono)] text-base">
            {activeScore[0]} x {activeScore[1]}
          </span>
          <span className="flex items-center gap-1.5 text-[#a16207] dark:text-[#fde047]">
            <span>Time Amarelo</span>
            <Trophy className="w-4 h-4" aria-hidden="true" />
          </span>
        </div>

        {/* Quadra */}
        <div className="space-y-1.5">
          <span className="text-xs font-semibold block">Qual quadra?</span>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#e6eedb] dark:bg-[#23321f] text-xs font-semibold">
            <button
              type="button"
              onClick={() => setCourtIndex(0)}
              className={`py-2 px-2 rounded-lg cursor-pointer transition-colors ${
                courtIndex === 0
                  ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                  : 'hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              Quadra Coberta
            </button>
            <button
              type="button"
              onClick={() => setCourtIndex(1)}
              className={`py-2 px-2 rounded-lg cursor-pointer transition-colors ${
                courtIndex === 1
                  ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                  : 'hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              Mini Quadra
            </button>
          </div>
        </div>

        {/* Time */}
        <div className="space-y-1.5">
          <span className="text-xs font-semibold block">Time</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTeam('verde')}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                team === 'verde'
                  ? 'bg-[#22c55e] text-[#052e16] border-[#16a34a]'
                  : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Time Verde</span>
            </button>
            <button
              type="button"
              onClick={() => setTeam('amarelo')}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                team === 'amarelo'
                  ? 'bg-[#facc15] text-[#422006] border-[#ca8a04]'
                  : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Time Amarelo</span>
            </button>
          </div>
        </div>

        {/* Posição */}
        <div className="space-y-1.5">
          <span className="text-xs font-semibold block">Sua posição em campo</span>
          <div className="grid grid-cols-1 gap-1.5">
            {FOOTBALL_POSITIONS.map((pos) => (
              <button
                key={pos.id}
                type="button"
                onClick={() => setPosition(pos.id)}
                className={`flex items-start gap-2.5 p-2.5 rounded-xl text-left border cursor-pointer transition-colors ${
                  position === pos.id
                    ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                    : 'border-[#3f7a2a]/20 dark:border-[#8fce6a]/20 hover:bg-[#e6eedb] dark:hover:bg-[#23321f]'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="text-xs font-bold">{pos.label}</div>
                  <div className="text-[11px] opacity-80 leading-snug">{pos.description}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onConfirm(courtIndex, team, position);
            onClose();
          }}
          className="w-full py-3 rounded-xl text-sm font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 cursor-pointer"
        >
          Entrar em Campo na Posição
        </button>
      </div>
    </div>
  );
}
