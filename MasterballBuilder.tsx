import React, { useState, useEffect, useMemo } from 'react';
import { GoogleGenerativeAI } from "@google/generative-ai";

// --- 1. DATA & CONFIGURATION ---
const GEN_AI = new GoogleGenerativeAI("YOUR_GEMINI_API_KEY");

const TEAM_ROSTER = [
  { id: 1, name: "Mega Glimmora", type: ["Rock", "Poison"], ability: "Adaptability", baseStats: { hp: 83, atk: 90, def: 105, spa: 150, spd: 96, spe: 101 } },
  { id: 2, name: "Wash Rotom", type: ["Electric", "Water"], ability: "Levitate", baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 } },
  { id: 3, name: "Pangoro", type: ["Fighting", "Dark"], ability: "Iron Fist", baseStats: { hp: 95, atk: 124, def: 78, spa: 69, spd: 71, spe: 58 } },
  { id: 4, name: "Runerigus", type: ["Ground", "Ghost"], ability: "Wandering Spirit", baseStats: { hp: 58, atk: 95, def: 145, spa: 50, spd: 105, spe: 30 } },
  { id: 5, name: "Mega Skarmory", type: ["Steel", "Flying"], ability: "Stalwart", baseStats: { hp: 65, atk: 120, def: 160, spa: 40, spd: 90, spe: 90 } },
  { id: 6, name: "Milotic", type: ["Water"], ability: "Competitive", baseStats: { hp: 95, atk: 60, def: 79, spa: 100, spd: 125, spe: 81 } }
];

const TYPE_CHART: Record<string, { weaknesses: string[], resistances: string[], immunes: string[] }> = {
  Water: { weaknesses: ["Electric", "Grass"], resistances: ["Fire", "Ice", "Steel", "Water"], immunes: [] },
  Fire: { weaknesses: ["Ground", "Rock", "Water"], resistances: ["Bug", "Fairy", "Fire", "Grass", "Ice", "Steel"], immunes: [] },
  Grass: { weaknesses: ["Bug", "Fire", "Flying", "Ice", "Poison"], resistances: ["Electric", "Grass", "Ground", "Water"], immunes: [] },
  Electric: { weaknesses: ["Ground"], resistances: ["Electric", "Flying", "Steel"], immunes: [] },
  Poison: { weaknesses: ["Ground", "Psychic"], resistances: ["Bug", "Fairy", "Fighting", "Grass", "Poison"], immunes: [] },
  Rock: { weaknesses: ["Fighting", "Grass", "Ground", "Steel", "Water"], resistances: ["Fire", "Flying", "Normal", "Poison"], immunes: [] },
  Ground: { weaknesses: ["Grass", "Ice", "Water"], resistances: ["Poison", "Rock"], immunes: ["Electric"] },
  Steel: { weaknesses: ["Fighting", "Fire", "Ground"], resistances: ["Bug", "Dragon", "Fairy", "Flying", "Grass", "Ice", "Normal", "Psychic", "Rock", "Steel"], immunes: ["Poison"] },
  Flying: { weaknesses: ["Electric", "Ice", "Rock"], resistances: ["Bug", "Fighting", "Grass"], immunes: ["Ground"] },
  Dark: { weaknesses: ["Bug", "Fairy", "Fighting"], resistances: ["Dark", "Ghost"], immunes: ["Psychic"] },
  Fighting: { weaknesses: ["Fairy", "Flying", "Psychic"], resistances: ["Bug", "Dark", "Rock"], immunes: [] },
  Ghost: { weaknesses: ["Dark", "Ghost"], resistances: ["Bug", "Poison"], immunes: ["Normal", "Fighting"] }
};

const META_THREATS = [
  { name: "Incineroar", threat: "Intimidate Cycle", counters: ["Milotic", "Pangoro"], reason: "Milotic punishes stat drops; Pangoro ignores Parting Shot." },
  { name: "Mega Charizard Y", threat: "Sun Sweeper", counters: ["Wash Rotom", "Mega Glimmora"], reason: "Water/Electric/Rock coverage is mandatory." },
  { name: "Flutter Mane", threat: "Speed Control", counters: ["Mega Skarmory"], reason: "Steel bulk handles Fairy/Ghost STAB." }
];

// --- 2. LOGIC FUNCTIONS ---

const calculateStat = (base: number, ticks: number, isHp: boolean = false) => {
  const ev = ticks * 8; // 32 ticks = 256 EVs
  const iv = 31;
  const level = 50;
  if (isHp) return Math.floor(((2 * base + iv + (ev / 4)) * level) / 100) + level + 10;
  return Math.floor(Math.floor(((2 * base + iv + (ev / 4)) * level) / 100) + 5);
};

// --- 3. MAIN COMPONENT ---

export default function MasterballBuilder() {
  const [evTicks, setEvTicks] = useState<Record<string, number>>({});
  const [aiAnalysis, setAiAnalysis] = useState("Awaiting command, Coach...");

  // Generate Type Coverage Heatmap
  const coverage = useMemo(() => {
    let scores: Record<string, number> = {};
    TEAM_ROSTER.forEach(mon => {
      mon.type.forEach(t => {
        const data = TYPE_CHART[t];
        if (!data) return;
        data.weaknesses.forEach(w => scores[w] = (scores[w] || 0) - 1);
        data.resistances.forEach(r => scores[r] = (scores[r] || 0) + 1);
        data.immunes.forEach(i => scores[i] = (scores[i] || 0) + 2);
      });
    });
    return scores;
  }, []);

  // Smart EV Recommendation Logic
  const optimizeEvs = (mon: typeof TEAM_ROSTER[0]) => {
    const { spa, atk, spe, hp } = mon.baseStats;
    let newTicks = { ...evTicks };
    if (spe > 90) {
      newTicks[`${mon.id}-spe`] = 32;
      newTicks[`${mon.id}-${spa > atk ? 'spa' : 'atk'}`] = 32;
    } else {
      newTicks[`${mon.id}-hp`] = 32;
      newTicks[`${mon.id}-${spa > atk ? 'spa' : 'atk'}`] = 32;
    }
    setEvTicks(newTicks);
  };

  const runAiStrategist = async () => {
    setAiAnalysis("Syncing with Global Battle Data...");
    try {
      const model = GEN_AI.getGenerativeModel({ model: "gemini-1.5-pro" });
      const prompt = `Analyze: ${JSON.stringify(TEAM_ROSTER)}. Focus on Regulation M-A counters.`;
      const result = await model.generateContent(prompt);
      setAiAnalysis(result.response.text());
    } catch {
      setAiAnalysis("Error: AI node offline. Check API connectivity.");
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white p-6 font-sans">
      <header className="mb-8 border-b border-white/10 pb-4">
        <h1 className="text-3xl font-black italic tracking-tighter text-yellow-500">MASTERBALL BUILDER <span className="text-white opacity-30 text-lg">PRO</span></h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* LEFT: TEAM & EVS */}
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
          {TEAM_ROSTER.map(mon => (
            <div key={mon.id} className="bg-slate-900/50 border border-slate-800 p-5 rounded-xl hover:border-teal-500/40 transition-all">
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-xl font-bold text-teal-400">{mon.name}</h3>
                <button onClick={() => optimizeEvs(mon)} className="text-[10px] bg-teal-500/10 text-teal-400 px-2 py-1 rounded border border-teal-500/20 uppercase font-black hover:bg-teal-500 hover:text-black">🪄 Smart EV</button>
              </div>
              
              {/* Sliders for Primary Stats */}
              {['hp', 'spa'].map(stat => (
                <div key={stat} className="mb-4">
                  <div className="flex justify-between text-[10px] uppercase font-bold text-gray-500 mb-1">
                    <span>{stat}</span>
                    <span className="text-white">{calculateStat(mon.baseStats[stat as keyof typeof mon.baseStats], evTicks[`${mon.id}-${stat}`] || 0, stat === 'hp')}</span>
                  </div>
                  <input type="range" min="0" max="32" value={evTicks[`${mon.id}-${stat}`] || 0} onChange={(e) => setEvTicks({...evTicks, [`${mon.id}-${stat}`]: parseInt(e.target.value)})} className="w-full h-1 appearance-none bg-slate-800 accent-teal-500 cursor-pointer" />
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* RIGHT: ANALYSIS */}
        <aside className="space-y-6">
          {/* TYPE COVERAGE */}
          <div className="bg-slate-900 p-6 rounded-2xl border border-white/5">
            <h2 className="text-xs font-black uppercase text-gray-500 mb-4 tracking-widest">Defensive Heatmap</h2>
            <div className="flex flex-wrap gap-2">
              {Object.entries(coverage).map(([type, val]) => (
                <div key={type} className={`text-[9px] px-2 py-1 rounded font-bold border ${val < 0 ? 'bg-red-500/10 border-red-500 text-red-500' : 'bg-teal-500/10 border-teal-500 text-teal-400'}`}>
                  {type}: {val > 0 ? `+${val}` : val}
                </div>
              ))}
            </div>
          </div>

          {/* META ALERTS */}
          <div className="bg-red-950/20 p-6 rounded-2xl border border-red-900/50">
            <h2 className="text-red-500 text-xs font-black uppercase mb-4">Meta Threat Detection</h2>
            {META_THREATS.map(t => (
              <div key={t.name} className="mb-3 last:mb-0">
                <p className="text-[10px] font-bold text-white uppercase">{t.name}</p>
                <p className="text-[9px] text-gray-500 leading-tight">{t.reason}</p>
              </div>
            ))}
          </div>

          {/* AI CHAT */}
          <div className="bg-slate-900 p-6 rounded-2xl border border-yellow-500/20">
            <button onClick={runAiStrategist} className="w-full py-2 bg-yellow-500 text-black font-black text-xs uppercase rounded mb-4">Run AI Strategist</button>
            <div className="text-[10px] text-gray-400 font-mono h-40 overflow-y-auto italic">{aiAnalysis}</div>
          </div>
        </aside>
      </div>
    </div>
  );
}
