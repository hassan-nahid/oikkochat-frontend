package me.oikko.app;

import android.content.Context;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.PowerManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.List;

/**
 * Native Android call audio routing (Earpiece vs Loudspeaker) and hardware
 * proximity sensor screen-off wake lock for Oikko.me voice & video calls.
 */
@CapacitorPlugin(name = "OikkoCallAudio")
public class OikkoCallAudioPlugin extends Plugin {

    private PowerManager.WakeLock proximityWakeLock;
    private boolean speakerEnabled = false;
    private boolean callActive = false;

    @PluginMethod
    public void startCallAudio(PluginCall call) {
        boolean speaker = Boolean.TRUE.equals(call.getBoolean("speaker", false));
        boolean enableProximity = Boolean.TRUE.equals(call.getBoolean("proximity", !speaker));

        callActive = true;
        speakerEnabled = speaker;

        applyAudioRoute(speaker);
        updateProximityLock(enableProximity && !speaker);

        JSObject ret = new JSObject();
        ret.put("speaker", speakerEnabled);
        call.resolve(ret);
    }

    @PluginMethod
    public void setSpeaker(PluginCall call) {
        boolean speaker = Boolean.TRUE.equals(call.getBoolean("speaker", false));
        boolean allowProximity = Boolean.TRUE.equals(call.getBoolean("proximity", !speaker));

        speakerEnabled = speaker;
        if (callActive) {
            applyAudioRoute(speaker);
            updateProximityLock(allowProximity && !speaker);
        }

        JSObject ret = new JSObject();
        ret.put("speaker", speakerEnabled);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopCallAudio(PluginCall call) {
        cleanupAudioAndProximity();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        cleanupAudioAndProximity();
        super.handleOnDestroy();
    }

    @SuppressWarnings("deprecation")
    private void applyAudioRoute(boolean useSpeaker) {
        Context ctx = getContext();
        if (ctx == null) return;

        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;

        try {
            am.setMode(AudioManager.MODE_IN_COMMUNICATION);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                List<AudioDeviceInfo> devices = am.getAvailableCommunicationDevices();
                AudioDeviceInfo target = null;

                if (useSpeaker) {
                    for (AudioDeviceInfo d : devices) {
                        if (d.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) {
                            target = d;
                            break;
                        }
                    }
                } else {
                    // Prefer Bluetooth / wired headset if connected, otherwise built-in earpiece
                    AudioDeviceInfo earpiece = null;
                    for (AudioDeviceInfo d : devices) {
                        int t = d.getType();
                        if (t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO
                                || t == AudioDeviceInfo.TYPE_BLE_HEADSET
                                || t == AudioDeviceInfo.TYPE_WIRED_HEADSET
                                || t == AudioDeviceInfo.TYPE_USB_HEADSET) {
                            target = d;
                            break;
                        }
                        if (t == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE) {
                            earpiece = d;
                        }
                    }
                    if (target == null) {
                        target = earpiece;
                    }
                }

                if (target != null) {
                    am.setCommunicationDevice(target);
                } else {
                    am.setSpeakerphoneOn(useSpeaker);
                }
            } else {
                am.setSpeakerphoneOn(useSpeaker);
            }
        } catch (Exception ignored) {
            // Avoid crashing on vendor-specific AudioManager quirks
        }
    }

    private void updateProximityLock(boolean shouldAcquire) {
        Context ctx = getContext();
        if (ctx == null) return;

        try {
            if (shouldAcquire) {
                if (proximityWakeLock == null) {
                    PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                    if (pm != null && pm.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK)) {
                        proximityWakeLock = pm.newWakeLock(
                                PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK,
                                "oikko:call-proximity"
                        );
                        proximityWakeLock.setReferenceCounted(false);
                    }
                }
                if (proximityWakeLock != null && !proximityWakeLock.isHeld()) {
                    // Safety timeout (2 hours max) so lock can never leak permanently
                    proximityWakeLock.acquire(2 * 60 * 60 * 1000L);
                }
            } else {
                releaseProximityLock();
            }
        } catch (Exception ignored) {
            // Devices without a proximity sensor safely ignore this
        }
    }

    private void releaseProximityLock() {
        try {
            if (proximityWakeLock != null && proximityWakeLock.isHeld()) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    proximityWakeLock.release(PowerManager.RELEASE_FLAG_WAIT_FOR_NO_PROXIMITY);
                } else {
                    proximityWakeLock.release();
                }
            }
        } catch (Exception ignored) {
            // Ignore double-release
        }
    }

    @SuppressWarnings("deprecation")
    private void cleanupAudioAndProximity() {
        callActive = false;
        speakerEnabled = false;
        releaseProximityLock();

        Context ctx = getContext();
        if (ctx == null) return;

        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                am.clearCommunicationDevice();
            }
            am.setSpeakerphoneOn(false);
            am.setMode(AudioManager.MODE_NORMAL);
        } catch (Exception ignored) {
            // Ignore audio reset errors
        }
    }
}
