import React, { useEffect, useRef, useState } from 'react';
import { Coins, FlaskConical, Heart, Shield, Sparkles, Swords, Trophy } from 'lucide-react';
import {
  ANIMAL_SPECIES,
  BossDef,
  CharacterConfig,
  DUNGEON_BOSSES,
  OffspringAnimal,
} from '../types/game';
import { AnimalSprite, BossSprite } from './AnimalArtwork';
import { CharacterAvatar } from './CharacterArtwork';

interface CombatUnit {
  id: string;
  name: string;
  species: OffspringAnimal['species'];
  rarity: OffspringAnimal['rarity'];
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
}

interface DungeonArenaProps {
  character: CharacterConfig;
  offspring: OffspringAnimal[];
  selectedPartyIds: string[];
  bossClears: Record<string, number>;
  onTogglePartyMember: (id: string) => void;
  onGoToRanch: () => void;
  onBattleVictory: (boss: BossDef, participantIds: string[]) => void;
  onPlayHit: () => void;
  onPlayHeal: () => void;
  onPlayVictory: () => void;
  onPlayFail: () => void;
}

export const DungeonArena: React.FC<DungeonArenaProps> = ({
  character,
  offspring,
  selectedPartyIds,
  bossClears,
  onTogglePartyMember,
  onGoToRanch,
  onBattleVictory,
  onPlayHit,
  onPlayHeal,
  onPlayVictory,
  onPlayFail,
}) => {
  const [selectedBossId, setSelectedBossId] = useState<string>(DUNGEON_BOSSES[0].id);
  const [phase, setPhase] = useState<'PREP' | 'BATTLE' | 'VICTORY' | 'DEFEAT'>('PREP');
  const [bossHp, setBossHp] = useState<number>(DUNGEON_BOSSES[0].maxHp);
  const [party, setParty] = useState<CombatUnit[]>([]);
  const [energy, setEnergy] = useState<number>(0);
  const [isBossTurn, setIsBossTurn] = useState<boolean>(false);
  const [combatLog, setCombatLog] = useState<string[]>([]);
  const [bossHitPulse, setBossHitPulse] = useState<boolean>(false);
  const [teamHitPulse, setTeamHitPulse] = useState<boolean>(false);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const selectedBoss =
    DUNGEON_BOSSES.find((b) => b.id === selectedBossId) ?? DUNGEON_BOSSES[0];

  const activePartySource = offspring.filter((o) => selectedPartyIds.includes(o.id));
  const totalPartyAtk = activePartySource.reduce((sum, u) => sum + u.atk, 0);

  const startBattle = () => {
    if (activePartySource.length === 0) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const units: CombatUnit[] = activePartySource.map((o) => ({
      id: o.id,
      name: o.name,
      species: o.species,
      rarity: o.rarity,
      hp: o.maxHp,
      maxHp: o.maxHp,
      atk: o.atk,
      def: o.def,
    }));

    setParty(units);
    setBossHp(selectedBoss.maxHp);
    setEnergy(1);
    setIsBossTurn(false);
    setCombatLog([`เข้าสู่ดันเจียน! ทีมลูกสัตว์ ${units.length} ตัว เผชิญหน้ากับ ${selectedBoss.nameTh}`]);
    setPhase('BATTLE');
  };

  const triggerBossTurn = (currentParty: CombatUnit[], currentBossHp: number) => {
    if (currentBossHp <= 0) return;
    setIsBossTurn(true);

    timerRef.current = window.setTimeout(() => {
      const aliveUnits = currentParty.filter((u) => u.hp > 0);
      if (aliveUnits.length === 0) {
        setIsBossTurn(false);
        setPhase('DEFEAT');
        onPlayFail();
        return;
      }

      const target = aliveUnits[Math.floor(Math.random() * aliveUnits.length)];
      const variance = 0.9 + Math.random() * 0.2;
      const rawDmg = selectedBoss.atk * variance;
      const finalDmg = Math.max(4, Math.round(rawDmg - target.def * 0.45));

      onPlayHit();
      setTeamHitPulse(true);
      window.setTimeout(() => setTeamHitPulse(false), 220);

      const nextParty = currentParty.map((u) =>
        u.id === target.id ? { ...u, hp: Math.max(0, u.hp - finalDmg) } : u
      );

      setParty(nextParty);
      setCombatLog((prev) => [
        `${selectedBoss.nameTh} โจมตี ${target.name} เสียหาย ${finalDmg} หน่วย`,
        ...prev.slice(0, 3),
      ]);

      const stillAlive = nextParty.some((u) => u.hp > 0);
      setIsBossTurn(false);
      if (!stillAlive) {
        setPhase('DEFEAT');
        onPlayFail();
      }
    }, 520);
  };

  const handlePlayerAttack = (isSpecial: boolean) => {
    if (phase !== 'BATTLE' || isBossTurn) return;
    if (isSpecial && energy < 2) return;

    const alive = party.filter((u) => u.hp > 0);
    if (alive.length === 0) return;

    const baseSumAtk = alive.reduce((sum, u) => sum + u.atk, 0);
    const mult = isSpecial ? 1.85 : 1;
    const isCrit = Math.random() < 0.18;
    const critMult = isCrit ? 1.35 : 1;
    const dmg = Math.max(
      6,
      Math.round(baseSumAtk * mult * critMult * (0.94 + Math.random() * 0.12))
    );

    onPlayHit();
    setBossHitPulse(true);
    window.setTimeout(() => setBossHitPulse(false), 220);

    const nextBossHp = Math.max(0, bossHp - dmg);
    setBossHp(nextBossHp);
    setEnergy((prev) => (isSpecial ? Math.max(0, prev - 2) : Math.min(3, prev + 1)));

    const msg = isSpecial
      ? `ท่าไม้ตายทีม! สร้างความเสียหาย ${dmg} หน่วย${isCrit ? ' (คริติคอล!)' : ''}`
      : `ทีมลูกสัตว์โจมตี ${dmg} หน่วย${isCrit ? ' (คริติคอล!)' : ''}`;
    setCombatLog((prev) => [msg, ...prev.slice(0, 3)]);

    if (nextBossHp <= 0) {
      setPhase('VICTORY');
      onPlayVictory();
      onBattleVictory(
        selectedBoss,
        party.map((u) => u.id)
      );
      return;
    }

    triggerBossTurn(party, nextBossHp);
  };

  const handleTeamHeal = () => {
    if (phase !== 'BATTLE' || isBossTurn || energy < 1) return;

    onPlayHeal();
    const nextParty = party.map((u) => {
      if (u.hp <= 0) return u;
      const healAmount = Math.round(u.maxHp * 0.35);
      return { ...u, hp: Math.min(u.maxHp, u.hp + healAmount) };
    });

    setParty(nextParty);
    setEnergy((prev) => Math.max(0, prev - 1));
    setCombatLog((prev) => ['ฟื้นพลังทีม +35% HP!', ...prev.slice(0, 3)]);

    triggerBossTurn(nextParty, bossHp);
  };

  return (
    <section aria-label="ดันเจียนตีบอส" className="space-y-6">
      {phase === 'PREP' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
          {/* Left: Boss Stage Picker & Offspring Party Setup */}
          <div className="space-y-6">
            {/* Boss Selection */}
            <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-2.5 border-b border-[#EFE3D2] pb-4">
                <Swords className="h-5 w-5 text-purple-700" />
                <div>
                  <h1 className="font-display text-lg font-bold text-[#3B2818]">
                    ดันเจียนล่าบอส
                  </h1>
                  <p className="text-xs text-[#7A5E42]">
                    นำลูกสัตว์ที่ผสมพันธุ์ได้ออกไปปราบบอสเพื่อรับเหรียญและน้ำยาผสมพันธุ์เพิ่ม
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {DUNGEON_BOSSES.map((boss) => {
                  const isSelected = selectedBossId === boss.id;
                  const clears = bossClears[boss.id] ?? 0;
                  return (
                    <button
                      key={boss.id}
                      type="button"
                      onClick={() => setSelectedBossId(boss.id)}
                      className={`flex flex-col items-center rounded-2xl border p-4 text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'border-purple-600 bg-purple-50/70 ring-2 ring-purple-400/60 shadow-xs'
                          : 'border-[#EFE3D2] bg-[#FAF4EA] hover:bg-[#F3E7D4]'
                      }`}
                    >
                      <BossSprite bossId={boss.id} size={92} className="animate-bob-soft" />
                      <h2 className="mt-2 font-display text-sm font-bold text-[#3B2818]">
                        {boss.nameTh}
                      </h2>
                      <p className="text-[11px] text-[#7A5E42]">{boss.subtitleTh}</p>
                      <div className="mt-2 text-xs text-[#4A3525] tabular-nums">
                        HP {boss.maxHp} · ATK {boss.atk}
                      </div>
                      <div className="mt-1.5 text-xs font-semibold text-amber-800 tabular-nums">
                        รางวัล: +{boss.rewardCoins} เหรียญ · +{boss.rewardPotions} น้ำยา
                      </div>
                      {clears > 0 && (
                        <p className="mt-1 text-[11px] font-semibold text-emerald-700 tabular-nums">
                          ชนะแล้ว {clears} ครั้ง
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Offspring Party Selector */}
            <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D2] pb-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#3B2818]">
                    เลือกลูกสัตว์เข้าทีมต่อสู้ ({activePartySource.length}/3 ตัว)
                  </h2>
                  <p className="text-xs text-[#7A5E42] tabular-nums">
                    พลังโจมตีรวมของทีม: <strong className="text-[#3B2818]">{totalPartyAtk}</strong>{' '}
                    (แนะนำ {selectedBoss.recommendedAtk}+ สำหรับด่านนี้)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onGoToRanch}
                  className="min-h-[38px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap"
                >
                  ไปผสมพันธุ์เพิ่ม
                </button>
              </div>

              {offspring.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="font-display text-sm font-semibold text-[#5C4028]">
                    คุณยังไม่มีลูกสัตว์สำหรับเข้าดันเจียน
                  </p>
                  <p className="mt-1 text-xs text-[#7A5E42]">
                    ไปที่หน้า “เลี้ยงสัตว์” เพื่อเลือกพ่อแม่พันธุ์และใช้น้ำยาผสมลูกสัตว์ออกมาก่อนนะ
                  </p>
                  <button
                    type="button"
                    onClick={onGoToRanch}
                    className="mt-4 min-h-[42px] rounded-xl bg-amber-500 px-5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-400 cursor-pointer"
                  >
                    ไปหน้าเลี้ยงสัตว์และผสมพันธุ์
                  </button>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {offspring.map((child) => {
                    const selected = selectedPartyIds.includes(child.id);
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => onTogglePartyMember(child.id)}
                        className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-purple-600 bg-purple-50 ring-2 ring-purple-300/60'
                            : 'border-[#EFE3D2] bg-[#FAF4EA] hover:bg-[#F3E7D4]'
                        }`}
                      >
                        <AnimalSprite
                          species={child.species}
                          size={48}
                          rarity={child.rarity}
                          isBaby
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-display text-xs font-bold text-[#3B2818] truncate">
                            {child.name}
                          </p>
                          <p className="text-[11px] text-[#7A5E42]">
                            {ANIMAL_SPECIES[child.species].nameTh} · {child.rarity}
                          </p>
                          <p className="text-[11px] font-semibold text-[#4A3525] tabular-nums">
                            HP {child.maxHp} · ATK {child.atk}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Battle Launch Summary */}
          <aside className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 shadow-sm">
            <h2 className="font-display text-base font-bold text-[#3B2818]">
              เตรียมพร้อมก่อนเข้าดันเจียน
            </h2>
            <p className="mt-1 text-xs text-[#7A5E42]">
              ผู้ฝึกสัตว์: {character.name}
            </p>

            <div className="mt-4 flex items-center justify-center rounded-2xl border border-[#EFE3D2] bg-gradient-to-b from-[#2E2540] to-[#1E192B] p-5 text-white">
              <div className="flex items-center gap-4">
                <CharacterAvatar character={character} size={96} />
                <span className="font-display text-sm font-bold text-amber-300">VS</span>
                <BossSprite bossId={selectedBoss.id} size={96} />
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs text-[#4A3525]">
              <div className="flex justify-between">
                <span>ด่านเป้าหมาย</span>
                <span className="font-semibold text-[#3B2818]">{selectedBoss.nameTh}</span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span>จำนวนลูกสัตว์ในทีม</span>
                <span className="font-semibold text-[#3B2818]">{activePartySource.length} / 3 ตัว</span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span>รางวัลเมื่อชนะ</span>
                <span className="font-semibold text-amber-700">
                  +{selectedBoss.rewardCoins} เหรียญ · +{selectedBoss.rewardPotions} น้ำยา
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={activePartySource.length === 0}
              onClick={startBattle}
              className={`mt-5 inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                activePartySource.length > 0
                  ? 'bg-purple-600 text-white hover:bg-purple-700 cursor-pointer'
                  : 'bg-stone-100 text-stone-400 cursor-not-allowed'
              }`}
            >
              <Swords className="h-4 w-4" />
              <span>เริ่มต่อสู้กับบอส!</span>
            </button>
          </aside>
        </div>
      ) : (
        /* Active 2.5D Dungeon Combat Arena */
        <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm space-y-5">
          {/* Arena Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#3B2818]">
                {selectedBoss.nameTh}
              </h2>
              <p className="text-xs text-[#7A5E42]">{selectedBoss.subtitleTh}</p>
            </div>
            <button
              type="button"
              onClick={() => setPhase('PREP')}
              className="min-h-[38px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3.5 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
            >
              กลับหน้าเตรียมทีม
            </button>
          </div>

          {/* 2.5D Stone Dungeon Stage */}
          <div className="relative overflow-hidden rounded-3xl border-2 border-[#3E3554] bg-gradient-to-b from-[#332B47] via-[#272038] to-[#1D182B] p-5 sm:p-8 text-white">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-6">
              {/* Player's Offspring Team */}
              <div
                className={`space-y-3 transition-transform duration-150 ${
                  teamHitPulse ? '-translate-x-2' : ''
                }`}
              >
                <p className="text-xs font-semibold text-purple-200">
                  ทีมลูกสัตว์ของ {character.name}
                </p>
                <div className="space-y-2.5">
                  {party.map((unit) => {
                    const hpPct = Math.max(0, Math.round((unit.hp / unit.maxHp) * 100));
                    const isDead = unit.hp <= 0;
                    return (
                      <div
                        key={unit.id}
                        className={`flex items-center gap-3 rounded-2xl border p-2.5 transition-opacity ${
                          isDead
                            ? 'border-white/10 bg-black/30 opacity-45'
                            : 'border-white/15 bg-white/10'
                        }`}
                      >
                        <AnimalSprite
                          species={unit.species}
                          size={48}
                          rarity={unit.rarity}
                          isBaby
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-display font-semibold truncate">
                              {unit.name}
                            </span>
                            <span className="tabular-nums text-emerald-200">
                              {unit.hp}/{unit.maxHp}
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/40">
                            <div
                              className="h-full rounded-full bg-emerald-400 transition-[width] duration-200"
                              style={{ width: `${hpPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Center VS divider */}
              <div className="hidden md:flex flex-col items-center justify-center px-2">
                <span className="font-display text-lg font-bold text-amber-300">VS</span>
              </div>

              {/* Boss Display */}
              <div
                className={`flex flex-col items-center text-center transition-transform duration-150 ${
                  bossHitPulse ? 'translate-x-2 scale-95' : ''
                }`}
              >
                <div className="w-full max-w-[260px]">
                  <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                    <span className="text-rose-200">{selectedBoss.nameTh}</span>
                    <span className="tabular-nums text-rose-100">
                      {bossHp}/{selectedBoss.maxHp} HP
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-black/45 border border-white/15">
                    <div
                      className="h-full rounded-full bg-rose-500 transition-[width] duration-200"
                      style={{
                        width: `${Math.max(0, Math.round((bossHp / selectedBoss.maxHp) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <BossSprite
                    bossId={selectedBoss.id}
                    size={150}
                    className={bossHp > 0 ? 'animate-bob-soft' : 'opacity-40'}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Victory / Defeat Result OR Combat Controls */}
          {phase === 'VICTORY' ? (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                <Trophy className="h-6 w-6" />
              </div>
              <h3 className="mt-3 font-display text-lg font-bold text-emerald-950">
                ชัยชนะ! ปราบ {selectedBoss.nameTh} สำเร็จ
              </h3>
              <p className="mt-1 text-sm text-emerald-900 tabular-nums">
                ได้รับรางวัล +{selectedBoss.rewardCoins} เหรียญ และ +
                {selectedBoss.rewardPotions} น้ำยาผสมพันธุ์!
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={startBattle}
                  className="min-h-[42px] rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  ท้าสู้บอสนี้อีกครั้ง
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('PREP')}
                  className="min-h-[42px] rounded-xl border border-emerald-300 bg-white px-5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                >
                  เลือกบอสตัวอื่น
                </button>
              </div>
            </div>
          ) : phase === 'DEFEAT' ? (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 p-6 text-center">
              <h3 className="font-display text-lg font-bold text-rose-950">
                ทีมลูกสัตว์หมดแรงแล้ว!
              </h3>
              <p className="mt-1 text-sm text-rose-900">
                ลองสู้ใหม่อีกครั้ง หรือกลับไปผสมพันธุ์ลูกสัตว์ระดับหายาก/ตำนานเพิ่มเติม
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={startBattle}
                  className="min-h-[42px] rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                >
                  สู้ใหม่อีกครั้ง
                </button>
                <button
                  type="button"
                  onClick={onGoToRanch}
                  className="min-h-[42px] rounded-xl border border-rose-300 bg-white px-5 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100 cursor-pointer"
                >
                  ไปผสมพันธุ์สัตว์เพิ่ม
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_300px] items-center">
              {/* Action Buttons */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#6F553C]">
                  <span>
                    {isBossTurn ? 'บอสกำลังโจมตี...' : 'ตาของคุณ: เลือกคำสั่งให้ทีมลูกสัตว์'}
                  </span>
                  <span className="font-semibold text-purple-800 tabular-nums">
                    พลังงานท่าไม้ตาย: {energy} / 3
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={isBossTurn}
                    onClick={() => handlePlayerAttack(false)}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-amber-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Swords className="h-4 w-4" />
                    <span>โจมตีปกติ (+1 พลัง)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBossTurn || energy < 2}
                    onClick={() => handlePlayerAttack(true)}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-purple-700 disabled:bg-stone-200 disabled:text-stone-400 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>ท่าไม้ตาย (ใช้ 2 พลัง)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBossTurn || energy < 1}
                    onClick={handleTeamHeal}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 disabled:border-stone-200 disabled:bg-stone-100 disabled:text-stone-400 cursor-pointer whitespace-nowrap"
                  >
                    <Heart className="h-4 w-4" />
                    <span>ฟื้นพลังทีม (ใช้ 1 พลัง)</span>
                  </button>
                </div>
              </div>

              {/* Recent Combat Log */}
              <div className="rounded-2xl border border-[#EFE3D2] bg-[#FAF4EA] p-3.5 text-xs text-[#5C4028]">
                <p className="font-semibold text-[#3B2818] mb-1">บันทึกการต่อสู้</p>
                <div className="space-y-1">
                  {combatLog.slice(0, 3).map((line, i) => (
                    <p key={i} className={i === 0 ? 'font-semibold text-[#3B2818]' : 'opacity-75'}>
                      • {line}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
