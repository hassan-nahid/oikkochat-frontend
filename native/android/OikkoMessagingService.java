package me.oikko.app;

import android.app.ActivityManager;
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

import java.util.List;
import java.util.Map;

/**
 * Custom FirebaseMessagingService extending Capacitor's MessagingService.
 * - Handles `type == "call-ended"` to immediately cancel ringing notifications.
 * - Skips redundant top notification when Oikko.me is already open in foreground.
 * - Triggers native CallStyle notification (with working Answer / Decline deep links)
 *   + FullScreenIntent when backgrounded or locked.
 */
public class OikkoMessagingService extends MessagingService {

    private static final String CALL_CHANNEL_ID = "oikko_incoming_calls_v2";
    private static final int CALL_NOTIFICATION_ID = 9091;
    private static final int REQ_FULLSCREEN = 9091;
    private static final int REQ_ANSWER = 9092;
    private static final int REQ_DECLINE = 9093;

    @Override
    public void onMessageReceived(@NonNull RemoteMessage remoteMessage) {
        Map<String, String> data = remoteMessage.getData();
        String type = data.get("type");

        if ("call-ended".equals(type)) {
            cancelIncomingCallNotification();
            return;
        }

        if ("call".equals(type)) {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            boolean isScreenOff = pm != null && !pm.isInteractive();
            KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            boolean isLocked = km != null && km.isKeyguardLocked();

            // If user is already inside the open Oikko.me app and screen is unlocked,
            // Socket.IO already shows the in-app VideoCall screen — don't stack a top banner!
            if (isAppInForeground() && !isScreenOff && !isLocked) {
                return;
            }

            String callerName = data.get("callerName");
            if (callerName == null || callerName.isEmpty()) {
                callerName = data.get("title") != null ? data.get("title") : "Oikko.me Caller";
            }
            String callType = "audio".equals(data.get("callType")) ? "audio" : "video";
            String title = data.get("title") != null ? data.get("title") : "Incoming Call";
            String body = data.get("body") != null ? data.get("body") : callerName + " is calling you on Oikko.me";
            showFullScreenCall(callerName, callType, title, body, isScreenOff, isLocked, pm);
            return;
        }

        super.onMessageReceived(remoteMessage);
    }

    private void cancelIncomingCallNotification() {
        NotificationManager manager =
                (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) {
            manager.cancel(CALL_NOTIFICATION_ID);
        }
    }

    private boolean isAppInForeground() {
        try {
            ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
            if (am == null) return false;
            List<ActivityManager.RunningAppProcessInfo> procs = am.getRunningAppProcesses();
            if (procs == null) return false;
            String pkg = getPackageName();
            for (ActivityManager.RunningAppProcessInfo p : procs) {
                if (pkg.equals(p.processName)
                        && p.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND) {
                    return true;
                }
            }
        } catch (Exception ignored) {
            // fallback false
        }
        return false;
    }

    private PendingIntent buildDeepLinkIntent(String uriString, int requestCode) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(uriString), this, MainActivity.class);
        intent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_CLEAR_TOP
                        | Intent.FLAG_ACTIVITY_SINGLE_TOP
                        | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
        );
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(this, requestCode, intent, flags);
    }

    private void showFullScreenCall(
            String callerName,
            String callType,
            String title,
            String body,
            boolean isScreenOff,
            boolean isLocked,
            PowerManager pm
    ) {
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

        if (isScreenOff && pm != null) {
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

        PendingIntent fullScreenPendingIntent = buildDeepLinkIntent("me.oikko.app://call/open", REQ_FULLSCREEN);
        PendingIntent answerPendingIntent = buildDeepLinkIntent("me.oikko.app://call/answer", REQ_ANSWER);
        PendingIntent declinePendingIntent = buildDeepLinkIntent("me.oikko.app://call/decline", REQ_DECLINE);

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
                                declinePendingIntent,
                                answerPendingIntent
                        ).setIsVideo("video".equals(callType))
                );

        manager.notify(CALL_NOTIFICATION_ID, builder.build());

        boolean canDrawOverlays =
                Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this);
        if (canDrawOverlays || isScreenOff || isLocked) {
            try {
                Intent directIntent = new Intent(this, MainActivity.class);
                directIntent.setFlags(
                        Intent.FLAG_ACTIVITY_NEW_TASK
                                | Intent.FLAG_ACTIVITY_CLEAR_TOP
                                | Intent.FLAG_ACTIVITY_SINGLE_TOP
                                | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
                );
                startActivity(directIntent);
            } catch (Exception ignored) {
                // Fallback to FullScreenIntent notification above
            }
        }
    }
}
