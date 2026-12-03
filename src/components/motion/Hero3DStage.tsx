import { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { CheckCheck, Lock, Mic, Phone, ShieldCheck, Users, Video } from 'lucide-react';

export default function Hero3DStage() {
  const containerRef = useRef<HTMLDivElement>(null);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const springX = useSpring(mx, { stiffness: 150, damping: 22 });
  const springY = useSpring(my, { stiffness: 150, damping: 22 });

  const rotateX = useTransform(springY, [-0.5, 0.5], [10, -10]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-12, 12]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: 1300 }}
      className="relative mx-auto w-full max-w-2xl py-4 select-none"
    >
      {/* Subtle architectural emerald backlight */}
      <div className="pointer-events-none absolute inset-x-10 top-1/2 -z-10 h-56 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-[90px]" />

      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        initial={{ opacity: 0, y: 24, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-2xl border border-white/[0.1] bg-[#11151E] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)]"
      >
        {/* Window Chrome */}
        <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
          </div>
          <div className="flex items-center gap-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
            <Lock className="h-3 w-3" />
            <span>AES-256-GCM Verified</span>
          </div>
          <div className="flex items-center gap-2 text-zinc-500">
            <Phone className="h-3.5 w-3.5" />
            <Video className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* App Body Preview */}
        <div className="grid grid-cols-12 min-h-[300px] sm:min-h-[330px]">
          {/* Left mini-sidebar */}
          <div className="hidden sm:flex col-span-4 flex-col gap-2 border-r border-white/[0.06] bg-[#0D1017] p-3">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600/30 text-emerald-400">
                  <Users className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-zinc-100">Core Launch</p>
                  <p className="truncate text-[10px] text-emerald-400">Rahim is typing...</p>
                </div>
              </div>
            </div>

            {[
              { name: 'Tanvir Ahmed', msg: 'Keys synced on mobile', time: '2m' },
              { name: 'Nadia Islam', msg: 'Sent a voice note (0:18)', time: '14m' },
              { name: 'Design Ops', msg: 'Uploaded release.pdf', time: '1h' },
            ].map((item) => (
              <div key={item.name} className="rounded-xl p-2 hover:bg-white/[0.03]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">{item.name}</span>
                  <span className="text-[10px] text-zinc-500 tabular-nums">{item.time}</span>
                </div>
                <p className="mt-0.5 truncate text-[10px] text-zinc-500">{item.msg}</p>
              </div>
            ))}
          </div>

          {/* Right active chat preview */}
          <div className="col-span-12 sm:col-span-8 flex flex-col justify-between p-4">
            <div className="space-y-3">
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25, duration: 0.45 }}
                className="max-w-[82%] rounded-2xl rounded-bl-sm border border-white/[0.07] bg-[#171C28] px-3.5 py-2.5"
              >
                <p className="text-[10px] font-semibold text-emerald-400">Tanvir</p>
                <p className="mt-0.5 text-xs text-zinc-200 leading-relaxed">
                  Are the production builds ready for tonight&apos;s release?
                </p>
                <p className="mt-1 text-right text-[10px] text-zinc-500 tabular-nums">10:42 PM</p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.45, duration: 0.45 }}
                className="ml-auto max-w-[82%] rounded-2xl rounded-br-sm bg-emerald-600 px-3.5 py-2.5 text-white"
              >
                <p className="text-xs leading-relaxed">
                  All green. E2EE keys, group rooms, and TURN video relay verified.
                </p>
                <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-emerald-100/80 tabular-nums">
                  <Lock className="h-2.5 w-2.5" />
                  <span>10:43 PM</span>
                  <CheckCheck className="h-3 w-3 text-sky-200" />
                </div>
              </motion.div>

              {/* Inline voice note preview */}
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.65, duration: 0.45 }}
                className="flex max-w-[75%] items-center gap-2.5 rounded-2xl rounded-bl-sm border border-white/[0.07] bg-[#171C28] px-3 py-2"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Mic className="h-3.5 w-3.5" />
                </div>
                <div className="flex flex-1 items-center gap-0.5">
                  {[35, 65, 90, 50, 80, 45, 70, 95, 60, 40, 75, 55, 30].map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${Math.round(h * 0.22)}px` }}
                      className="w-1 rounded-full bg-emerald-400/70"
                    />
                  ))}
                </div>
                <span className="text-[10px] text-zinc-400 tabular-nums">0:14</span>
              </motion.div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#0B0E14] px-3 py-2 text-xs text-zinc-500">
              <Lock className="h-3.5 w-3.5 text-emerald-500" />
              <span>Write an encrypted message...</span>
            </div>
          </div>
        </div>

        {/* Floating 3D Layer 1: Live HD Call Card */}
        <motion.div
          style={{ transform: 'translateZ(55px)' }}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden sm:flex absolute -right-6 -top-5 items-center gap-2.5 rounded-xl border border-white/[0.12] bg-[#161B26]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <div>
            <p className="text-[11px] font-semibold text-zinc-100">HD WebRTC Call</p>
            <p className="text-[10px] text-zinc-400 tabular-nums">04:18 • Encrypted</p>
          </div>
        </motion.div>

        {/* Floating 3D Layer 2: Zero-Knowledge Badge */}
        <motion.div
          style={{ transform: 'translateZ(45px)' }}
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden sm:flex absolute -bottom-5 -left-6 items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-[#121821]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-zinc-100">Zero-Knowledge Server</p>
            <p className="font-mono text-[10px] text-zinc-400">ECDH P-256 • Local Keys</p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
