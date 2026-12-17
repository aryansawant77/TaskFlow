import { motion } from 'motion/react';
import { CalendarDays, Check, Clock, Sparkles } from 'lucide-react';

const SAMPLE_TASKS = [
  {
    title: 'Finish project proposal',
    meta: 'Completed · 10:30 AM',
    priority: 'High',
    priorityClass: 'bg-rose-500/20 text-rose-100 border-rose-300/30',
    completed: true,
  },
  {
    title: 'Review design updates',
    meta: 'Completed · 1:15 PM',
    priority: 'Medium',
    priorityClass: 'bg-amber-400/20 text-amber-100 border-amber-300/30',
    completed: true,
  },
  {
    title: "Plan tomorrow's schedule",
    meta: 'Due Today · 5:00 PM',
    priority: 'Low',
    priorityClass: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30',
    completed: false,
  },
];

/**
 * Original productivity-themed miniature workspace illustration
 * built with React, Tailwind CSS, SVG, and restrained Motion depth layers.
 */
export const AuthIllustration = () => {
  return (
    <div className="relative mx-auto w-full max-w-[440px] pt-16 pb-6 select-none" aria-hidden="true">
      {/* Top-right floating circular progress widget positioned cleanly above card */}
      <motion.div
        animate={{ y: [-3, 3, -3] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute right-2 top-0 z-20 flex items-center gap-2.5 rounded-[14px] border border-white/20 bg-white/15 px-3.5 py-2.5 text-white shadow-lg backdrop-blur-md"
      >
        <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
          <circle
            cx="18"
            cy="18"
            r="14"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="3.5"
          />
          <circle
            cx="18"
            cy="18"
            r="14"
            fill="none"
            stroke="#34D399"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="88"
            strokeDashoffset="29"
          />
        </svg>
        <div>
          <p className="text-xs font-semibold leading-tight">67% Done</p>
          <p className="text-[11px] text-indigo-100/85">Daily Goal</p>
        </div>
      </motion.div>

      {/* Main miniature task dashboard card */}
      <div className="relative z-10 rounded-[20px] border border-white/20 bg-slate-950/30 p-5 text-white shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-white/15 pb-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
            <span className="ml-2 text-xs font-semibold tracking-wide text-indigo-100">
              My Workspace
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-50">
            <Sparkles className="h-3 w-3 text-amber-300" />
            2 of 3 done
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          {SAMPLE_TASKS.map((task) => (
            <div
              key={task.title}
              className="flex items-center justify-between gap-3 rounded-[12px] border border-white/12 bg-white/10 px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={
                    task.completed
                      ? 'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white'
                      : 'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-indigo-200/70'
                  }
                >
                  {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                <div className="min-w-0">
                  <p
                    className={
                      task.completed
                        ? 'truncate text-xs font-medium text-indigo-100/75 line-through'
                        : 'truncate text-xs font-semibold text-white'
                    }
                  >
                    {task.title}
                  </p>
                  <p className="text-[11px] text-indigo-100/75">{task.meta}</p>
                </div>
              </div>

              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${task.priorityClass}`}
              >
                {task.priority}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom-left floating upcoming deadline badge */}
      <motion.div
        animate={{ y: [3, -3, 3] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-20 -mt-3 ml-3 inline-flex items-center gap-2.5 rounded-[12px] border border-white/20 bg-white/15 px-3.5 py-2 text-white shadow-lg backdrop-blur-md"
      >
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-indigo-500/50">
          <CalendarDays className="h-4 w-4 text-white" />
        </span>
        <div>
          <p className="text-xs font-semibold leading-tight">Upcoming Deadline</p>
          <p className="inline-flex items-center gap-1 text-[11px] text-indigo-100/90">
            <Clock className="h-3 w-3" />
            Tomorrow · 10:00 AM
          </p>
        </div>
      </motion.div>
    </div>
  );
};
