package me.oikko.app;

import android.app.KeyguardManager;
import android.content.Context;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Native Android Fingerprint / Face Unlock / Device Credential prompt for optional Oikko.me App Lock.
 * Handles Android 8-10 (setDeviceCredentialAllowed) and Android 11+ (setAllowedAuthenticators) safely.
 */
@CapacitorPlugin(name = "OikkoBiometric")
public class OikkoBiometricPlugin extends Plugin {

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("available", checkDeviceBiometricOrCredential());
        call.resolve(ret);
    }

    @PluginMethod
    public void authenticate(PluginCall call) {
        String title = call.getString("title", "Unlock Oikko.me");
        String subtitle = call.getString("subtitle", "Verify your identity to open your encrypted chats");

        AppCompatActivity activity = getActivity();
        if (activity == null) {
            JSObject ret = new JSObject();
            ret.put("verified", false);
            call.resolve(ret);
            return;
        }

        if (!checkDeviceBiometricOrCredential()) {
            JSObject ret = new JSObject();
            ret.put("verified", false);
            ret.put("unavailable", true);
            call.resolve(ret);
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                BiometricPrompt prompt = new BiometricPrompt(
                        activity,
                        ContextCompat.getMainExecutor(activity),
                        new BiometricPrompt.AuthenticationCallback() {
                            @Override
                            public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                                JSObject ret = new JSObject();
                                ret.put("verified", true);
                                call.resolve(ret);
                            }

                            @Override
                            public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                                JSObject ret = new JSObject();
                                ret.put("verified", false);
                                ret.put("error", errString.toString());
                                call.resolve(ret);
                            }

                            @Override
                            public void onAuthenticationFailed() {
                                // System prompt stays open for retry
                            }
                        }
                );

                BiometricPrompt.PromptInfo promptInfo = buildPromptInfo(title, subtitle);
                prompt.authenticate(promptInfo);
            } catch (Exception e) {
                JSObject ret = new JSObject();
                ret.put("verified", false);
                ret.put("error", e.getMessage());
                call.resolve(ret);
            }
        });
    }

    @SuppressWarnings("deprecation")
    private BiometricPrompt.PromptInfo buildPromptInfo(String title, String subtitle) {
        BiometricPrompt.PromptInfo.Builder builder = new BiometricPrompt.PromptInfo.Builder()
                .setTitle(title)
                .setSubtitle(subtitle);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            builder.setAllowedAuthenticators(
                    BiometricManager.Authenticators.BIOMETRIC_STRONG
                            | BiometricManager.Authenticators.BIOMETRIC_WEAK
                            | BiometricManager.Authenticators.DEVICE_CREDENTIAL
            );
        } else {
            builder.setDeviceCredentialAllowed(true);
        }

        return builder.build();
    }

    private boolean checkDeviceBiometricOrCredential() {
        Context ctx = getContext();
        if (ctx == null) return false;

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                BiometricManager bm = BiometricManager.from(ctx);
                int status = bm.canAuthenticate(
                        BiometricManager.Authenticators.BIOMETRIC_STRONG
                                | BiometricManager.Authenticators.BIOMETRIC_WEAK
                                | BiometricManager.Authenticators.DEVICE_CREDENTIAL
                );
                return status == BiometricManager.BIOMETRIC_SUCCESS;
            } else {
                KeyguardManager km = (KeyguardManager) ctx.getSystemService(Context.KEYGUARD_SERVICE);
                return km != null && km.isDeviceSecure();
            }
        } catch (Exception ignored) {
            return false;
        }
    }
}
