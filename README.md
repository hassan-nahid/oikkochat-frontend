# Oikko.me — Frontend

> **Messages that stay only yours.**  
> End-to-end encrypted real-time direct & group messaging, HD peer-to-peer audio/video calls, voice notes, and installable PWA built with React 19, TypeScript, Tailwind CSS v4, Redux Toolkit, Socket.IO, and Web Crypto API.

Live App: **[oikkochat.vercel.app](https://oikkochat.vercel.app)**

---

## Key Features

- **Zero-Knowledge End-to-End Encryption (E2EE)**
  - Client-side **ECDH P-256** key exchange + **AES-256-GCM** message encryption via Web Crypto API.
  - Private keys stored locally in **IndexedDB** with optional **PBKDF2 + AES-256-GCM PIN backup & multi-device restore**.
  - Interactive **5×5 Visual Safety Code Grid** + numeric fingerprint verification per conversation.
  - Live browser AES-256-GCM encryption proof demo on the landing page.
- **Real-Time Direct & Group Messaging**
  - Instant Socket.IO messaging with optimistic UI, delivery/read ticks (`Sent`, `Delivered`, `Seen`), typing indicators, replies, edits, pins, forwarding, reactions, and delete-for-everyone.
  - Group chat admin controls (edit info, add/remove members, leave group), disappearing message timers (`Off`, `24h`, `7d`), and shareable invite links (`/join/:inviteCode`, `/u/:username`).
- **HD Peer-to-Peer Audio & Video Calls**
  - WebRTC calls backed by dynamic **Cloudflare Realtime TURN** relay credentials, 48kHz HD audio, screen sharing, draggable PiP self-view, 56-bar radial audio equalizer, live floating reactions, and call history cards.
- **Voice Notes & Rich Media**
  - Mobile-responsive live waveform voice recorder + seekable waveform voice player.
  - Client-side image compression, drag-and-drop / clipboard paste upload, caption preview modal, and full-screen media lightbox.
- **Handcrafted Obsidian Glass UI & Per-Chat Themes**
  - 3-panel floating glass workspace with `Ctrl+K` / `Cmd+K` Command Palette.
  - **Per-conversation customization**: 8 accent color themes + 8 opaque chat background wallpapers scoped individually per chat.
- **Installable PWA & Resilient Sessions**
  - Service Worker (`public/sw.js`) with Web Push notification support and mobile install prompt.
  - Automatic JWT refresh on 401 and Socket.IO auto-reconnect on tab/PWA resume (`visibilitychange`, `online`, `focus`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React 19, TypeScript, Vite 7 |
| Styling | Tailwind CSS v4, Framer Motion, Lucide React |
| State & Routing | Redux Toolkit, React Router v7 (lazy-loaded routes) |
| Realtime & Calls | Socket.IO Client, Native WebRTC (`RTCPeerConnection`) |
| Cryptography | Web Crypto API (ECDH P-256, AES-256-GCM, PBKDF2) + IndexedDB |
| Deployment | Vercel |

---

## Getting Started

### Prerequisites

- Node.js `>= 20`
- Running instance of [oikkochat-backend](https://github.com/hassan-nahid/oikkochat-backend)

### Installation

```bash
git clone https://github.com/hassan-nahid/oikkochat-frontend.git
cd oikkochat-frontend
npm install
```

### Environment Variables

Create a `.env` file in the `frontend/` root:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_SOCKET_URL=http://localhost:5000
```

### Development

```bash
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build production bundle |
| `npm run lint` | Run ESLint across `src/` |
| `npm run preview` | Preview production build locally |

---

## Project Structure

```text
frontend/
├── public/                 # PWA manifest, Service Worker (sw.js), icons, oikko.svg
└── src/
    ├── components/
    │   ├── call/           # RadialAudioEqualizer, DraggablePipView
    │   ├── chat/           # CommandPalette, ChatInfoDrawer, SafetyCodeGrid, ChatThemePicker, VoiceRecorder, etc.
    │   ├── home/           # HeroSection, HeroPhoneMockup, BentoFeaturesGrid, LiveEncryptionProof, FinalCtaSection
    │   └── ui/             # AmbientMesh, BrandLogo, GlassModal, UserAvatar, Button
    ├── config/             # Axios API client (with auto-refresh) & reactive Socket.IO client
    ├── context/            # AccentThemeContext (global + per-chat themes & wallpapers)
    ├── hooks/              # useRedux, useSocket, useVideoCall
    ├── layouts/            # MainLayout
    ├── lib/                # Web Crypto E2EE engine, image compression, notifications & Web Push
    ├── pages/              # Home, Chat, Login, Register, VerifyEmail, GoogleAuthCallback, JoinInvite
    ├── routes/             # Lazy-loaded React Router configuration
    └── store/              # Redux Toolkit slices (auth, chat, friends)
```

---

## License

MIT © Oikko.me
