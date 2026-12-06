import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

export interface CallAudioRouteState {
  speaker: boolean;
  headset?: boolean;
}

interface OikkoCallAudioPluginInterface {
  startCallAudio(options: { speaker: boolean; proximity: boolean }): Promise<CallAudioRouteState>;
  setSpeaker(options: { speaker: boolean; proximity: boolean }): Promise<CallAudioRouteState>;
  reapplyCallAudio(): Promise<CallAudioRouteState>;
  stopCallAudio(): Promise<void>;
  addListener(
    eventName: 'audioRouteChanged',
    listenerFunc: (state: CallAudioRouteState) => void
  ): Promise<PluginListenerHandle>;
}

const OikkoCallAudio = registerPlugin<OikkoCallAudioPluginInterface>('OikkoCallAudio');

/**
 * Configure native Android call audio route + hardware proximity sensor.
 * - Audio calls: Earpiece (or connected TWS/earphone) by default + proximity sensor screen-off.
 * - Video calls: Loudspeaker (or connected TWS/earphone) by default + proximity sensor disabled.
 * Safely no-ops on web/desktop browsers.
 */
export async function startNativeCallAudio(isVideo: boolean): Promise<CallAudioRouteState | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    return await OikkoCallAudio.startCallAudio({
      speaker: isVideo,
      proximity: !isVideo,
    });
  } catch {
    return null;
  }
}

export async function setNativeSpeaker(
  speakerOn: boolean,
  isVideo: boolean
): Promise<CallAudioRouteState | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    return await OikkoCallAudio.setSpeaker({
      speaker: speakerOn,
      proximity: !isVideo,
    });
  } catch {
    return null;
  }
}

export async function reapplyNativeCallAudio(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await OikkoCallAudio.reapplyCallAudio();
  } catch {
    // Ignore errors
  }
}

export async function stopNativeCallAudio(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await OikkoCallAudio.stopCallAudio();
  } catch {
    // Ignore errors
  }
}

export function onNativeAudioRouteChange(
  callback: (state: CallAudioRouteState) => void
): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;

  let removed = false;
  let handle: PluginListenerHandle | null = null;

  void OikkoCallAudio.addListener('audioRouteChanged', callback)
    .then((h) => {
      if (removed) {
        void h.remove();
      } else {
        handle = h;
      }
    })
    .catch(() => undefined);

  return () => {
    removed = true;
    if (handle) {
      void handle.remove();
    }
  };
}
