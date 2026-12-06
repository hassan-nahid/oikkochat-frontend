package me.oikko.app;

import android.content.Context;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.List;

/**
 * Native Android call audio routing (Earpiece, Loudspeaker, Wired Earphones & Bluetooth TWS)
 * plus hardware proximity sensor screen-off wake lock for Oikko.me voice & video calls.
 */
@CapacitorPlugin(name = "OikkoCallAudio")
public class OikkoCallAudioPlugin extends Plugin {

    private PowerManager.WakeLock proximityWakeLock;
    private AudioDeviceCallback audioDeviceCallback;
    private boolean speakerEnabled = false;
    private boolean proximityAllowed = false;
    private boolean callActive = false;

    @PluginMethod
    public void startCallAudio(PluginCall call) {
        boolean requestedSpeaker = Boolean.TRUE.equals(call.getBoolean("speaker", false));
        boolean allowProximity = Boolean.TRUE.equals(call.getBoolean("proximity", !requestedSpeaker));

        callActive = true;
        proximityAllowed = allowProximity;

        // If wired earphones or Bluetooth TWS are already connected, prefer them over blasting loudspeaker
        boolean headsetConnected = isExternalHeadsetConnected();
        speakerEnabled = headsetConnected ? false : requestedSpeaker;

        registerAudioDeviceWatcher();
        applyAudioRoute(speakerEnabled);
        refreshProximityLock();

        JSObject ret = new JSObject();
        ret.put("speaker", speakerEnabled);
        call.resolve(ret);
    }

    @PluginMethod
    public void setSpeaker(PluginCall call) {
        boolean speaker = Boolean.TRUE.equals(call.getBoolean("speaker", false));
        boolean allowProximity = Boolean.TRUE.equals(call.getBoolean("proximity", !speaker));

        speakerEnabled = speaker;
        proximityAllowed = allowProximity;

        if (callActive) {
            applyAudioRoute(speakerEnabled);
            refreshProximityLock();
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

    private boolean isExternalHeadsetConnected() {
        Context ctx = getContext();
        if (ctx == null) return false;
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return false;

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                AudioDeviceInfo[] outputs = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS);
                for (AudioDeviceInfo d : outputs) {
                    if (isHeadsetOrTwsType(d.getType())) {
                        return true;
                    }
                }
            }
        } catch (Exception ignored) {
            // Fallback below
        }
        return false;
    }

    private boolean isBluetoothHeadsetConnected(AudioManager am) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                AudioDeviceInfo[] outputs = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS);
                for (AudioDeviceInfo d : outputs) {
                    int t = d.getType();
                    if (t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO
                            || t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP
                            || (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && t == AudioDeviceInfo.TYPE_BLE_HEADSET)) {
                        return true;
                    }
                }
            }
        } catch (Exception ignored) {
            // Ignore
        }
        return false;
    }

    private boolean isHeadsetOrTwsType(int type) {
        if (type == AudioDeviceInfo.TYPE_WIRED_HEADSET
                || type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES
                || type == AudioDeviceInfo.TYPE_USB_HEADSET
                || type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO
                || type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP) {
            return true;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && type == AudioDeviceInfo.TYPE_BLE_HEADSET) {
            return true;
        }
        return false;
    }

    private void registerAudioDeviceWatcher() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return;
        if (audioDeviceCallback != null) return;

        Context ctx = getContext();
        if (ctx == null) return;
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;

        audioDeviceCallback = new AudioDeviceCallback() {
            @Override
            public void onAudioDevicesAdded(AudioDeviceInfo[] addedDevices) {
                if (!callActive) return;
                for (AudioDeviceInfo d : addedDevices) {
                    if (isHeadsetOrTwsType(d.getType())) {
                        // Auto-switch to newly connected earphone / TWS
                        speakerEnabled = false;
                        applyAudioRoute(false);
                        refreshProximityLock();
                        return;
                    }
                }
            }

            @Override
            public void onAudioDevicesRemoved(AudioDeviceInfo[] removedDevices) {
                if (!callActive) return;
                for (AudioDeviceInfo d : removedDevices) {
                    if (isHeadsetOrTwsType(d.getType())) {
                        // Re-apply earpiece/speaker route & proximity when earphone / TWS disconnects
                        applyAudioRoute(speakerEnabled);
                        refreshProximityLock();
                        return;
                    }
                }
            }
        };

        try {
            am.registerAudioDeviceCallback(audioDeviceCallback, new Handler(Looper.getMainLooper()));
        } catch (Exception ignored) {
            audioDeviceCallback = null;
        }
    }

    private void unregisterAudioDeviceWatcher() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || audioDeviceCallback == null) return;
        Context ctx = getContext();
        if (ctx != null) {
            AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            if (am != null) {
                try {
                    am.unregisterAudioDeviceCallback(audioDeviceCallback);
                } catch (Exception ignored) {
                    // Ignore
                }
            }
        }
        audioDeviceCallback = null;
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
                    // Priority: Bluetooth TWS -> Wired / USB-C Earphone -> Built-in Earpiece
                    AudioDeviceInfo bluetooth = null;
                    AudioDeviceInfo wired = null;
                    AudioDeviceInfo earpiece = null;

                    for (AudioDeviceInfo d : devices) {
                        int t = d.getType();
                        if (t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == AudioDeviceInfo.TYPE_BLE_HEADSET) {
                            bluetooth = d;
                        } else if (t == AudioDeviceInfo.TYPE_WIRED_HEADSET
                                || t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES
                                || t == AudioDeviceInfo.TYPE_USB_HEADSET) {
                            wired = d;
                        } else if (t == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE) {
                            earpiece = d;
                        }
                    }

                    if (bluetooth != null) {
                        target = bluetooth;
                    } else if (wired != null) {
                        target = wired;
                    } else {
                        target = earpiece;
                    }
                }

                if (target != null) {
                    am.setCommunicationDevice(target);
                } else {
                    am.setSpeakerphoneOn(useSpeaker);
                }
            } else {
                // Android 8-11 legacy routing (supports Bluetooth TWS SCO + wired earphones + earpiece/speaker)
                if (useSpeaker) {
                    if (am.isBluetoothScoOn()) {
                        am.stopBluetoothSco();
                        am.setBluetoothScoOn(false);
                    }
                    am.setSpeakerphoneOn(true);
                } else {
                    am.setSpeakerphoneOn(false);
                    if (isBluetoothHeadsetConnected(am)) {
                        am.startBluetoothSco();
                        am.setBluetoothScoOn(true);
                    } else if (am.isBluetoothScoOn()) {
                        am.stopBluetoothSco();
                        am.setBluetoothScoOn(false);
                    }
                }
            }
        } catch (Exception ignored) {
            // Avoid crashing on vendor-specific AudioManager quirks
        }
    }

    private void refreshProximityLock() {
        // Only enable proximity screen-off when on earpiece (speaker OFF and no wired/TWS headset connected)
        boolean shouldAcquire = callActive && proximityAllowed && !speakerEnabled && !isExternalHeadsetConnected();
        updateProximityLock(shouldAcquire);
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
        proximityAllowed = false;
        unregisterAudioDeviceWatcher();
        releaseProximityLock();

        Context ctx = getContext();
        if (ctx == null) return;

        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                am.clearCommunicationDevice();
            } else if (am.isBluetoothScoOn()) {
                am.stopBluetoothSco();
                am.setBluetoothScoOn(false);
            }
            am.setSpeakerphoneOn(false);
            am.setMode(AudioManager.MODE_NORMAL);
        } catch (Exception ignored) {
            // Ignore audio reset errors
        }
    }
}
