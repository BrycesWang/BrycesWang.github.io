import type { FC } from 'react';
import { skills } from '../data/skills';

const SkillsSection: FC = () => {
  const grouped = skills.reduce<Record<string, typeof skills>>((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = [];
    acc[skill.category].push(skill);
    return acc;
  }, {});

  const categories = Object.entries(grouped);

  return (
    <section className="space-y-4">
      <header className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-[0.18em] uppercase text-slate-300">
          Skills &amp; Stack
        </h2>
        <span className="text-[11px] text-slate-500">
          技能熟练度概览
        </span>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {categories.map(([category, items]) => (
          <div
            key={category}
            className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 space-y-3"
          >
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-medium">{category}</span>
              <span className="text-slate-500">{items.length} skills</span>
            </div>
            <div className="space-y-2">
              {items.map((skill) => (
                <div key={skill.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{skill.name}</span>
                    <span className="tabular-nums text-slate-500">
                      {skill.level}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-sky-400 transition-[width] duration-700 ease-out"
                      style={{ width: `${skill.level}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default SkillsSection;

