package me.oikko.app;

import android.app.KeyguardManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;

import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * Custom FirebaseMessagingService extending Capacitor's MessagingService.
 * Intercepts high-priority data-only incoming call pushes (`type == "call"`),
 * wakes the screen, launches MainActivity full-screen over the lock screen / home screen,
 * and shows a native Android CallStyle incoming call notification (Answer / Decline).
 */
public class OikkoMessagingService extends MessagingService {

    private static final String CALL_CHANNEL_ID = "oikko_incoming_calls_v2";
    private static final int CALL_NOTIFICATION_ID = 9091;

    @Override
    public void onMessageReceived(@NonNull RemoteMessage remoteMessage) {
        Map<String, String> data = remoteMessage.getData();

        if ("call".equals(data.get("type"))) {
            String callerName = data.get("callerName");
            if (callerName == null || callerName.isEmpty()) {
                callerName = data.get("title") != null ? data.get("title") : "Oikko.me Caller";
            }
            String callType = "audio".equals(data.get("callType")) ? "audio" : "video";
            String title = data.get("title") != null ? data.get("title") : "Incoming Call";
            String body = data.get("body") != null ? data.get("body") : callerName + " is calling you on Oikko.me";
            showFullScreenCall(callerName, callType, title, body);
            return;
        }

        super.onMessageReceived(remoteMessage);
    }

    private void showFullScreenCall(String callerName, String callType, String title, String body) {
        NotificationManager manager =
                (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;

        Uri ringtoneUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CALL_CHANNEL_ID,
                    "Oikko.me Incoming Calls",
                    NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Full-screen incoming audio & video call alerts");
            channel.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
            channel.enableVibration(true);
            channel.setVibrationPattern(new long[]{0, 400, 250, 400, 250, 400});

            AudioAttributes audioAttributes = new AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                    .build();
            channel.setSound(ringtoneUri, audioAttributes);
            manager.createNotificationChannel(channel);
        }

        // Wake the screen if off
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        boolean isScreenOff = pm != null && !pm.isInteractive();
        KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        boolean isLocked = km != null && km.isKeyguardLocked();

        if (isScreenOff) {
            try {
                PowerManager.WakeLock wl = pm.newWakeLock(
                        PowerManager.FULL_WAKE_LOCK
                                | PowerManager.ACQUIRE_CAUSES_WAKEUP
                                | PowerManager.ON_AFTER_RELEASE,
                        "oikko:IncomingCallWakeLock"
                );
                wl.acquire(10_000L);
            } catch (Exception ignored) {
                // Non-fatal
            }
        }

        Intent fullScreenIntent = new Intent(this, MainActivity.class);
        fullScreenIntent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_CLEAR_TOP
                        | Intent.FLAG_ACTIVITY_SINGLE_TOP
                        | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
        );
        fullScreenIntent.putExtra("incomingCall", true);

        int pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            pendingFlags |= PendingIntent.FLAG_IMMUTABLE;
        }

        PendingIntent fullScreenPendingIntent = PendingIntent.getActivity(
                this,
                CALL_NOTIFICATION_ID,
                fullScreenIntent,
                pendingFlags
        );

        Person caller = new Person.Builder()
                .setName(callerName)
                .setImportant(true)
                .build();

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CALL_CHANNEL_ID)
                .setSmallIcon(getApplicationInfo().icon)
                .setContentTitle(title)
                .setContentText(body)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setAutoCancel(true)
                .setSound(ringtoneUri)
                .setVibrate(new long[]{0, 400, 250, 400, 250, 400})
                .setTimeoutAfter(45_000L)
                .setContentIntent(fullScreenPendingIntent)
                .setFullScreenIntent(fullScreenPendingIntent, true)
                .setStyle(
                        NotificationCompat.CallStyle.forIncomingCall(
                                caller,
                                fullScreenPendingIntent,
                                fullScreenPendingIntent
                        ).setIsVideo("video".equals(callType))
                );

        manager.notify(CALL_NOTIFICATION_ID, builder.build());

        // If user granted "Appear on top" (SYSTEM_ALERT_WINDOW) OR phone is locked,
        // launch the full-screen Oikko.me incoming call screen immediately!
        boolean canDrawOverlays =
                Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this);
        if (canDrawOverlays || isScreenOff || isLocked) {
            try {
                startActivity(fullScreenIntent);
            } catch (Exception ignored) {
                // Fallback to FullScreenIntent notification above
            }
        }
    }
}
