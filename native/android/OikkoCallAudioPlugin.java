package me.oikko.app;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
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

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private PowerManager.WakeLock proximityWakeLock;
    private PowerManager.WakeLock cpuWakeLock;
    private Object audioFocusRequest;
    private AudioDeviceCallback audioDeviceCallback;
    private Runnable pendingReapplyShort;
    private Runnable pendingReapplyLong;
    private boolean speakerEnabled = false;
    private boolean proximityAllowedForCall = false;
    private boolean callActive = false;

    private final AudioManager.OnAudioFocusChangeListener audioFocusListener = focusChange -> {
        if (this.callActive && focusChange == AudioManager.AUDIOFOCUS_GAIN) {
            applyAudioRoute(this.speakerEnabled);
        }
    };

    @PluginMethod
    public void startCallAudio(PluginCall call) {
        boolean requestedSpeaker = Boolean.TRUE.equals(call.getBoolean("speaker", false));
        boolean allowProximity = Boolean.TRUE.equals(call.getBoolean("proximity", !requestedSpeaker));

        callActive = true;
        proximityAllowedForCall = allowProximity;

        // If wired earphones or Bluetooth TWS are already connected, prefer them over loudspeaker
        boolean headsetConnected = isExternalHeadsetConnected();
        speakerEnabled = !headsetConnected && requestedSpeaker;

        registerAudioDeviceWatcher();
        requestCallAudioFocus();
        acquireCpuWakeLock();
        applyAudioRoute(speakerEnabled);
        scheduleWebRtcRouteGuard();
        refreshProximityLock();

        JSObject ret = new JSObject();
        ret.put("speaker", speakerEnabled);
        ret.put("headset", headsetConnected);
        call.resolve(ret);
    }

    @PluginMethod
    public void setSpeaker(PluginCall call) {
        boolean speaker = Boolean.TRUE.equals(call.getBoolean("speaker", false));
        Boolean allowProximity = call.getBoolean("proximity");
        if (allowProximity != null) {
            proximityAllowedForCall = allowProximity;
        }

        speakerEnabled = speaker;

        if (callActive) {
            applyAudioRoute(speakerEnabled);
            refreshProximityLock();
        }

        JSObject ret = new JSObject();
        ret.put("speaker", speakerEnabled);
        ret.put("headset", isExternalHeadsetConnected());
        call.resolve(ret);
    }

    @PluginMethod
    public void reapplyCallAudio(PluginCall call) {
        if (callActive) {
            applyAudioRoute(speakerEnabled);
            refreshProximityLock();
        }
        JSObject ret = new JSObject();
        ret.put("speaker", speakerEnabled);
        ret.put("headset", isExternalHeadsetConnected());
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

    /**
     * Chromium WebView's WebRTC audio layer often resets AudioManager routing ~300-1000ms
     * after getUserMedia() or remote <audio>.play() starts. Re-applying twice ensures
     * Earpiece / TWS / Earphone routing sticks reliably on all Android OEMs.
     */
    private void scheduleWebRtcRouteGuard() {
        cancelRouteGuards();
        pendingReapplyShort = () -> {
            if (callActive) {
                applyAudioRoute(speakerEnabled);
                refreshProximityLock();
            }
        };
        pendingReapplyLong = () -> {
            if (callActive) {
                applyAudioRoute(speakerEnabled);
                refreshProximityLock();
            }
        };
        mainHandler.postDelayed(pendingReapplyShort, 500L);
        mainHandler.postDelayed(pendingReapplyLong, 1300L);
    }

    private void cancelRouteGuards() {
        if (pendingReapplyShort != null) {
            mainHandler.removeCallbacks(pendingReapplyShort);
            pendingReapplyShort = null;
        }
        if (pendingReapplyLong != null) {
            mainHandler.removeCallbacks(pendingReapplyLong);
            pendingReapplyLong = null;
        }
    }

    private void emitRouteChanged() {
        JSObject data = new JSObject();
        data.put("speaker", speakerEnabled);
        data.put("headset", isExternalHeadsetConnected());
        notifyListeners("audioRouteChanged", data);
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
            // Ignore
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
                        emitRouteChanged();
                        return;
                    }
                }
            }

            @Override
            public void onAudioDevicesRemoved(AudioDeviceInfo[] removedDevices) {
                if (!callActive) return;
                for (AudioDeviceInfo d : removedDevices) {
                    if (isHeadsetOrTwsType(d.getType())) {
                        // If a video call loses headset, restore loudspeaker; audio call stays on earpiece
                        if (!proximityAllowedForCall && !isExternalHeadsetConnected()) {
                            speakerEnabled = true;
                        }
                        applyAudioRoute(speakerEnabled);
                        refreshProximityLock();
                        emitRouteChanged();
                        return;
                    }
                }
            }
        };

        try {
            am.registerAudioDeviceCallback(audioDeviceCallback, mainHandler);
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
                // Android 8-11 legacy routing (Bluetooth TWS SCO + wired earphones + earpiece/speaker)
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
        // Only enable proximity screen-off when on earpiece (audio call, speaker OFF, no headset/TWS)
        boolean shouldAcquire = callActive
                && proximityAllowedForCall
                && !speakerEnabled
                && !isExternalHeadsetConnected();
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

    private void acquireCpuWakeLock() {
        Context ctx = getContext();
        if (ctx == null) return;
        try {
            if (cpuWakeLock == null) {
                PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    cpuWakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "oikko:call-cpu");
                    cpuWakeLock.setReferenceCounted(false);
                }
            }
            if (cpuWakeLock != null && !cpuWakeLock.isHeld()) {
                // Prevents Android Doze/CPU sleep from freezing WebRTC audio when screen turns black at ear
                cpuWakeLock.acquire(2 * 60 * 60 * 1000L);
            }
        } catch (Exception ignored) {
            // Ignore
        }
    }

    private void releaseCpuWakeLock() {
        try {
            if (cpuWakeLock != null && cpuWakeLock.isHeld()) {
                cpuWakeLock.release();
            }
        } catch (Exception ignored) {
            // Ignore
        }
    }

    @SuppressWarnings("deprecation")
    private void requestCallAudioFocus() {
        Context ctx = getContext();
        if (ctx == null) return;
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (audioFocusRequest == null) {
                    AudioAttributes attrs = new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                            .build();
                    audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                            .setAudioAttributes(attrs)
                            .setOnAudioFocusChangeListener(audioFocusListener, mainHandler)
                            .build();
                }
                am.requestAudioFocus((AudioFocusRequest) audioFocusRequest);
            } else {
                am.requestAudioFocus(
                        audioFocusListener,
                        AudioManager.STREAM_VOICE_CALL,
                        AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
                );
            }
        } catch (Exception ignored) {
            // Ignore
        }
    }

    @SuppressWarnings("deprecation")
    private void abandonCallAudioFocus() {
        Context ctx = getContext();
        if (ctx == null) return;
        AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (audioFocusRequest != null) {
                    am.abandonAudioFocusRequest((AudioFocusRequest) audioFocusRequest);
                }
            } else {
                am.abandonAudioFocus(audioFocusListener);
            }
        } catch (Exception ignored) {
            // Ignore
        }
    }

    @SuppressWarnings("deprecation")
    private void cleanupAudioAndProximity() {
        callActive = false;
        speakerEnabled = false;
        proximityAllowedForCall = false;
        cancelRouteGuards();
        unregisterAudioDeviceWatcher();
        releaseProximityLock();
        releaseCpuWakeLock();
        abandonCallAudioFocus();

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
