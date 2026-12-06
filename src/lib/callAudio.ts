import { Capacitor, registerPlugin } from '@capacitor/core';

interface OikkoCallAudioPluginInterface {
  startCallAudio(options: { speaker: boolean; proximity: boolean }): Promise<{ speaker: boolean }>;
  setSpeaker(options: { speaker: boolean; proximity: boolean }): Promise<{ speaker: boolean }>;
  stopCallAudio(): Promise<void>;
}

const OikkoCallAudio = registerPlugin<OikkoCallAudioPluginInterface>('OikkoCallAudio');

/**
 * Configure native Android call audio route + hardware proximity sensor.
 * - Audio calls: Earpiece by default + proximity sensor screen-off when held to ear.
 * - Video calls: Loudspeaker by default + proximity sensor disabled.
 * Safely no-ops on web/desktop browsers.
 */
export async function startNativeCallAudio(isVideo: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await OikkoCallAudio.startCallAudio({
      speaker: isVideo,
      proximity: !isVideo,
    });
  } catch {
    // Gracefully ignore on platforms without native plugin
  }
}

export async function setNativeSpeaker(speakerOn: boolean, isVideo: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await OikkoCallAudio.setSpeaker({
      speaker: speakerOn,
      proximity: !isVideo && !speakerOn,
    });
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
