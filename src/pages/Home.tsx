import { useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  FileUp,
  KeyRound,
  Lock,
  Mic,
  ShieldCheck,
  Smartphone,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import { useAppSelector } from '../hooks/useRedux';
import Hero3DStage from '../components/motion/Hero3DStage';
import TiltCard from '../components/motion/TiltCard';

const FEATURES = [
  {
    icon: Lock,
    title: 'Zero-Knowledge E2EE',
    desc: 'ECDH P-256 key exchange and AES-256-GCM encryption happen natively inside your browser. Private keys never leave your device.',
  },
  {
    icon: Users,
    title: 'Direct & Group Rooms',
    desc: 'Spin up encrypted group channels with per-member wrapped keys, admin controls, typing indicators, reactions, and replies.',
  },
  {
    icon: Video,
    title: 'HD WebRTC Calls',
    desc: 'Peer-to-peer video and voice calls with STUN/TURN traversal, screen sharing, and floating Picture-in-Picture.',
  },
  {
    icon: FileUp,
    title: 'Media & Voice Notes',
    desc: 'Drag-and-drop images, videos, PDFs, or paste screenshots directly — plus one-tap voice notes with inline playback.',
  },
  {
    icon: KeyRound,
    title: 'PIN Key Backup',
    desc: 'Optionally back up your private key encrypted with PBKDF2 + your 6-digit PIN to restore chat history on new devices.',
  },
  {
    icon: Smartphone,
    title: 'Mobile-First PWA',
    desc: 'Installable web app with keyboard-safe 100dvh layouts, smooth single-pane navigation, and multi-device real-time sync.',
  },
];

export default function Home() {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const [inspectMode, setInspectMode] = useState<'device' | 'server'>('device');

  return (
    <div className="min-h-screen bg-[#0B0E14] text-zinc-100 font-['Plus_Jakarta_Sans',system-ui,sans-serif]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        {/* Subtle Architectural Dot Grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 md:pt-24 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 text-left"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>End-to-End Encrypted Messaging Platform</span>
              </div>

              <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                Private messaging,{' '}
                <span className="text-emerald-400">built for real speed.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
                Single & group chat, HD video calls, voice notes, and file sharing — engineered
                with Web Crypto E2EE so only you and your recipients can read what you send.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                {isAuthenticated ? (
                  <Link
                    to="/chat"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                  >
                    <span>Open Chat Workspace</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                    >
                      <span>Start Messaging Free</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.02] px-6 py-3.5 text-sm font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.05]"
                    >
                      Sign In
                    </Link>
                  </>
                )}
              </div>

              {/* Technical Proof Bar */}
              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/[0.07] pt-6">
                <div>
                  <p className="text-lg font-bold text-white tabular-nums">AES-256</p>
                  <p className="text-xs text-zinc-500">GCM Cipher</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-white tabular-nums">&lt; 50ms</p>
                  <p className="text-xs text-zinc-500">Socket Delivery</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-white tabular-nums">WebRTC</p>
                  <p className="text-xs text-zinc-500">HD Audio & Video</p>
                </div>
              </div>
            </motion.div>

            {/* Right 3D Interactive Stage */}
            <div className="lg:col-span-6">
              <Hero3DStage />
            </div>
          </div>
        </div>
      </section>

      {/* 3D Tilt Bento Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="max-w-2xl"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Capabilities
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Everything a modern messenger needs, without the bloat.
          </h2>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
              >
                <TiltCard className="p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{feat.desc}</p>
                </TiltCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Interactive Zero-Knowledge Architecture Inspector */}
      <section className="border-y border-white/[0.06] bg-[#0E121B]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Verifiable Privacy</span>
              </div>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white">
                Even our database can&apos;t read your messages.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-zinc-400">
                Toggle between your device view and the raw MongoDB document stored on our server.
                Every message carries a unique 96-bit IV and is decrypted locally using your ECDH
                shared secret.
              </p>

              <div className="mt-6 inline-flex rounded-xl border border-white/[0.08] bg-[#0B0E14] p-1">
                <button
                  type="button"
                  onClick={() => setInspectMode('device')}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    inspectMode === 'device'
                      ? 'bg-emerald-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Your Device
                </button>
                <button
                  type="button"
                  onClick={() => setInspectMode('server')}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    inspectMode === 'server'
                      ? 'bg-emerald-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Server Database
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <TiltCard maxTilt={4} className="p-5 sm:p-6">
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                  <span className="font-mono text-xs text-zinc-400">
                    {inspectMode === 'device'
                      ? 'client://decrypted-message'
                      : 'mongodb://messages/67b4...9a2e'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                    <Zap className="h-3 w-3" />
                    {inspectMode === 'device' ? 'Plaintext in RAM' : 'Ciphertext at Rest'}
                  </span>
                </div>

                <motion.pre
                  key={inspectMode}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="mt-4 overflow-x-auto font-mono text-xs leading-relaxed text-zinc-300"
                >
                  {inspectMode === 'device'
                    ? JSON.stringify(
                        {
                          sender: 'Tanvir Ahmed',
                          conversation: 'Core Launch (Group)',
                          message: 'Production deployment is live. Zero downtime.',
                          encryption: 'AES-256-GCM (Verified)',
                          status: 'READ',
                        },
                        null,
                        2
                      )
                    : JSON.stringify(
                        {
                          _id: '67b4c891e2f90a4c112b9a2e',
                          isEncrypted: true,
                          content: 'k8V2mQ9xL0pR7nZ4wT1yB6sF3jH5dG8aU2cE9vX4qM==',
                          encryption: {
                            algorithm: 'AES-GCM',
                            iv: 'r9X4nK2pL7vQ1mB8',
                            keyVersion: 1,
                          },
                        },
                        null,
                        2
                      )}
                </motion.pre>
              </TiltCard>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#131720] px-6 py-14 text-center sm:px-12">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-[80px]" />
          <div className="relative">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
              <Mic className="h-5 w-5" />
            </div>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to move your conversations to Oikko.me?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-400">
              Create your encrypted account in under 30 seconds. Works seamlessly across desktop
              and mobile browsers.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to={isAuthenticated ? '/chat' : '/register'}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
              >
                <span>{isAuthenticated ? 'Go to Chat' : 'Create Free Account'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
