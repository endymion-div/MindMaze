import React from 'react';
import { Check, Crown, Eye, Lock, Sparkles, Unlock } from 'lucide-react';
import { PuzzleSpec } from '../game/types';
import {
  getSecretRooms,
  getWorldRooms,
  isRoomUnlocked,
  isWorldUnlocked,
  WORLDS,
} from '../game/worlds';
import { soundEngine } from '../audio/soundEngine';

interface MazeMapProps {
  solvedRoomIds: string[];
  discoveredSecretIds: string[];
  activeRoomId: string;
  onSelectRoom: (room: PuzzleSpec) => void;
  onDiscoverSecret: (secretRoom: PuzzleSpec) => void;
}

export const MazeMap: React.FC<MazeMapProps> = ({
  solvedRoomIds,
  discoveredSecretIds,
  activeRoomId,
  onSelectRoom,
  onDiscoverSecret,
}) => {
  const secretRooms = getSecretRooms();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-wide text-white sm:text-3xl">
            Labyrinth Cartography
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Select any illuminated chamber to enter. Hidden sigils conceal secret rooms off the main path.
          </p>
        </div>
        <div className="font-mono-num text-xs text-slate-300">
          Rooms Solved: <strong className="text-indigo-300">{solvedRoomIds.length}</strong> / 54
        </div>
      </div>

      <div className="space-y-6">
        {WORLDS.map((world) => {
          const worldUnlocked = isWorldUnlocked(world.id, solvedRoomIds);
          const rooms = getWorldRooms(world.id);
          const solvedCount = rooms.filter((r) => solvedRoomIds.includes(r.id)).length;
          const worldComplete = solvedCount >= rooms.length;
          const secretForWorld = secretRooms.find((s) => s.worldId === world.id);
          const secretDiscovered = secretForWorld
            ? discoveredSecretIds.includes(secretForWorld.id)
            : false;

          return (
            <section
              key={world.id}
              className={`rounded-2xl border p-5 transition-all ${
                worldUnlocked
                  ? 'border-slate-800 bg-[#0D121E]/95'
                  : 'border-slate-900 bg-[#090C14]/80 opacity-65'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/70 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono-num font-semibold text-indigo-300">
                      WORLD {String(world.id).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{world.focus}</span>
                  </div>
                  <h3 className="font-display mt-1 text-xl font-semibold text-white">
                    {world.name} — {world.subtitle}
                  </h3>
                  <p className="mt-1 text-xs italic text-slate-400">
                    {worldUnlocked
                      ? worldComplete
                        ? world.completionFragment
                        : world.openingFragment
                      : `Complete ${world.requiredRoomsToUnlockNext} chambers in World ${world.id - 1} to unseal.`}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {secretForWorld && worldUnlocked && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playSecretFound();
                        if (!secretDiscovered) {
                          onDiscoverSecret(secretForWorld);
                        } else {
                          onSelectRoom(secretForWorld);
                        }
                      }}
                      title="Inspect faint wall inscription"
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-all ${
                        secretDiscovered
                          ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                          : 'border-slate-800 bg-[#111624] text-slate-400 hover:border-amber-400/50 hover:text-amber-200'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>{secretDiscovered ? secretForWorld.title : 'Faint Sigil?'}</span>
                    </button>
                  )}

                  <span className="font-mono-num text-xs font-semibold text-slate-300">
                    {solvedCount}/{rooms.length}
                  </span>
                </div>
              </div>

              {/* Connected Path */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-5">
                {rooms.map((room, idx) => {
                  const unlocked = isRoomUnlocked(room, solvedRoomIds);
                  const solved = solvedRoomIds.includes(room.id);
                  const isActive = activeRoomId === room.id;

                  return (
                    <div key={room.id} className="relative flex items-stretch">
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          soundEngine.playClick();
                          onSelectRoom(room);
                        }}
                        className={`group relative flex min-h-[96px] w-full flex-col justify-between rounded-xl border p-3.5 text-left transition-all duration-150 ${
                          isActive
                            ? 'border-indigo-400 bg-indigo-500/20 ring-2 ring-indigo-400/35'
                            : solved
                              ? 'border-emerald-500/40 bg-emerald-950/20 hover:border-emerald-400/70'
                              : unlocked
                                ? 'border-slate-700 bg-[#121829] hover:border-indigo-400'
                                : 'cursor-not-allowed border-slate-900 bg-[#0A0E17] text-slate-600'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between text-xs">
                          <span className="font-mono-num font-semibold text-slate-400">
                            {room.isBoss ? 'BOSS' : `R${String(room.roomNumber).padStart(2, '0')}`}
                          </span>
                          {solved ? (
                            <Check className="h-4 w-4 text-emerald-400" />
                          ) : room.isBoss ? (
                            <Crown className={`h-4 w-4 ${unlocked ? 'text-amber-300' : 'text-slate-600'}`} />
                          ) : unlocked ? (
                            <Unlock className="h-3.5 w-3.5 text-indigo-300" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-slate-600" />
                          )}
                        </div>

                        <div className="mt-2">
                          <div className="text-xs font-semibold text-slate-100 line-clamp-2">
                            {unlocked ? room.title : 'Sealed Chamber'}
                          </div>
                          <div className="mt-1 text-[11px] capitalize text-slate-400">
                            {unlocked ? room.category : `Step ${idx + 1}`}
                          </div>
                        </div>
                      </button>
                      {idx < rooms.length - 1 && (
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none hidden sm:flex items-center justify-center pl-1 text-xs font-bold ${
                            solved ? 'text-emerald-400' : 'text-slate-700'
                          }`}
                        >
                          →
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Discovered Secret Chambers Summary */}
        {discoveredSecretIds.length > 0 && (
          <section className="rounded-2xl border border-amber-500/35 bg-[#12111D] p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-200">
              <Sparkles className="h-4 w-4" />
              <span>Uncovered Secret Chambers ({discoveredSecretIds.length}/{secretRooms.length})</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {secretRooms
                .filter((s) => discoveredSecretIds.includes(s.id))
                .map((s) => {
                  const solved = solvedRoomIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectRoom(s)}
                      className="flex flex-col justify-between rounded-xl border border-amber-500/30 bg-[#171526] p-3.5 text-left hover:border-amber-300"
                    >
                      <div className="flex items-center justify-between text-xs text-amber-300">
                        <span>World {s.worldId} Secret</span>
                        {solved && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                      </div>
                      <div className="mt-2 text-sm font-semibold text-white">{s.title}</div>
                    </button>
                  );
                })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
