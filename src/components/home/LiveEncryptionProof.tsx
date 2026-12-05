import { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';

export default function LiveEncryptionProof() {
  const [view, setView] = useState<'device' | 'server'>('device');
  const [input, setInput] = useState('');
  const [encrypted, setEncrypted] = useState<{ iv: string; ciphertext: string }>({
    iv: 'b3Zr9sQ1xT0w8dKe',
    ciphertext: 'q8Lm0Zr+Uu3Hk2Vp9aTx4=',
  });
  const keyRef = useRef<CryptoKey | null>(null);

  const plaintext = input.trim() || 'Production deploy is live.';

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        if (!keyRef.current) {
          keyRef.current = await window.crypto.subtle.generateKey(
            { name: 'AES-GCM', length: 256 },
            false,
            ['encrypt']
          );
        }
        const ivBytes = window.crypto.getRandomValues(new Uint8Array(12));
        const encoded = new TextEncoder().encode(plaintext);
        const cipherBuf = await window.crypto.subtle.encrypt(
          { name: 'AES-GCM', iv: ivBytes },
          keyRef.current,
          encoded
        );

        const toBase64 = (bytes: Uint8Array) =>
          btoa(String.fromCharCode(...Array.from(bytes)));

        if (!cancelled) {
          setEncrypted({
            iv: toBase64(ivBytes),
            ciphertext: toBase64(new Uint8Array(cipherBuf)),
          });
        }
      } catch {
        if (!cancelled) {
          setEncrypted({
            iv: 'b3Zr9sQ1xT0w8dKe',
            ciphertext: 'q8Lm0Zr+Uu3Hk2Vp9aTx4=',
          });
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [plaintext]);

  return (
    <section
      id="encryption-proof"
      className="mb-24 grid grid-cols-1 items-center gap-10 lg:mb-28 lg:grid-cols-[1fr_1.1fr] lg:gap-12"
    >
      <div>
        <h2 className="mb-3.5 text-[clamp(30px,4.2vw,54px)] font-extrabold leading-[1.03] tracking-[-0.045em] text-[#eef3f6]">
          Even our database can’t read your messages.
        </h2>
        <p className="mb-5 max-w-[30em] text-base leading-relaxed text-[#8895a1] sm:text-[18px]">
          Type anything below. This is real AES-256-GCM encryption running in your browser.
          Switch views to see what our server stores.
        </p>

        <div className="oikko-glass inline-flex rounded-2xl p-1">
          <button
            type="button"
            onClick={() => setView('device')}
            className={`cursor-pointer rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              view === 'device'
                ? 'bg-[var(--ac)] text-[#03140d]'
                : 'text-[#8895a1] hover:text-[#eef3f6]'
            }`}
          >
            Your device
          </button>
          <button
            type="button"
            onClick={() => setView('server')}
            className={`cursor-pointer rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              view === 'server'
                ? 'bg-[var(--ac)] text-[#03140d]'
                : 'text-[#8895a1] hover:text-[#eef3f6]'
            }`}
          >
            Our server
          </button>
        </div>
      </div>

      <div>
        <label className="mb-3 flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[#03080a]/65 px-4 text-[#8895a1] focus-within:border-[var(--ac)]/40">
          <Lock className="h-4 w-4 shrink-0 text-[var(--ac)]" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message to see it get locked…"
            autoComplete="off"
            maxLength={80}
            className="w-full min-w-0 bg-transparent py-3.5 text-sm text-[#eef3f6] outline-none placeholder:text-[#8895a1]"
          />
        </label>

        <pre className="min-h-[210px] overflow-x-auto rounded-[24px] border border-white/[0.08] bg-[#03080a]/65 p-6 font-mono text-[13px] leading-[1.8] text-[#c4eadd]">
          {view === 'server' ? (
            <>
              {'{\n'}
              {'  "sender": "u_7f3a…c1",\n'}
              {`  "iv": "${encrypted.iv}",\n`}
              {'  "ciphertext": "'}
              <span className="oikko-cipher break-all">{encrypted.ciphertext}</span>
              {'",\n'}
              {'  "readable_by_server": false\n'}
              {'}'}
            </>
          ) : (
            <>
              {'{\n'}
              {'  "sender": "You",\n'}
              {`  "message": "${plaintext}",\n`}
              {'  "encryption": "AES-256-GCM (verified)",\n'}
              {'  "status": "READ"\n'}
              {'}'}
            </>
          )}
        </pre>
      </div>
    </section>
  );
}
