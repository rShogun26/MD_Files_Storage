package com.dvm.gifbubble;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

public class BubbleOverlayService extends Service {
    public static final String ACTION_RELOAD = "com.dvm.gifbubble.ACTION_RELOAD";
    public static final String ACTION_STOP = "com.dvm.gifbubble.ACTION_STOP";
    public static volatile boolean isRunning = false;
    private static volatile BubbleOverlayService instance;

    private static final String CHANNEL_ID = "gif_bubble_channel";
    private static final int NOTIF_ID = 1042;

    private WindowManager wm;
    private Handler mainHandler;
    private View bubbleView;
    private WindowManager.LayoutParams bubbleParams;
    private FrameLayout panelContainer;
    private WebView webView;
    private WindowManager.LayoutParams panelParams;
    private boolean expanded = false;
    private boolean autoHidden = false;
    private boolean panelFocusable = false;
    private boolean panelPassThrough = false;
    private boolean bubblePassThrough = false;
    private boolean lastMobileData = false;
    private volatile String pickerPreferences = "";
    private ConnectivityManager.NetworkCallback networkCallback;
    private final Runnable restorePanelTouch = () -> {
        setPanelPassThrough(false);
        setBubblePassThrough(false);
    };

    private void clearWebViewEphemeralState() {
        if (webView == null) return;
        webView.stopLoading();
        webView.clearCache(true);
        webView.clearHistory();
        webView.clearFormData();
        try {
            CookieManager.getInstance().removeAllCookies(null);
            android.webkit.WebStorage.getInstance().deleteAllData();
        } catch (Exception ignored) {}
    }

    public static void setAutoHidden(boolean hidden) {
        BubbleOverlayService svc = instance;
        if (svc == null || svc.mainHandler == null) return;
        svc.mainHandler.post(() -> svc.applyAutoHidden(hidden));
    }

    public interface PassThroughAction {
        void run(Runnable release);
    }

    public static void runWithOverlayPassThrough(int x, int y, PassThroughAction action) {
        if (action == null) return;
        BubbleOverlayService svc = instance;
        if (svc == null || svc.mainHandler == null) {
            action.run(() -> {});
            return;
        }
        Runnable task = () -> {
            boolean hitPanel = svc.expanded && svc.isPointInsideView(svc.panelContainer, x, y);
            boolean hitBubble = svc.isPointInsideView(svc.bubbleView, x, y);
            if (!hitPanel && !hitBubble) {
                action.run(() -> {});
                return;
            }
            svc.mainHandler.removeCallbacks(svc.restorePanelTouch);
            Runnable release = () -> {
                svc.mainHandler.removeCallbacks(svc.restorePanelTouch);
                svc.mainHandler.post(svc.restorePanelTouch);
            };
            boolean alreadyPass = (!hitPanel || svc.panelPassThrough) && (!hitBubble || svc.bubblePassThrough);
            if (alreadyPass) {
                svc.mainHandler.postDelayed(svc.restorePanelTouch, 320);
                action.run(release);
                return;
            }
            if (hitPanel) svc.setPanelPassThrough(true);
            if (hitBubble) svc.setBubblePassThrough(true);
            // Wait ~65ms (~4 frames) so WindowManager/InputFlinger commits FLAG_NOT_TOUCHABLE + alpha=0f before gesture tap.
            svc.mainHandler.postDelayed(() -> {
                svc.mainHandler.postDelayed(svc.restorePanelTouch, 320);
                action.run(release);
            }, 65);
        };
        if (Looper.myLooper() == Looper.getMainLooper()) {
            task.run();
        } else {
            svc.mainHandler.post(task);
        }
    }

    private boolean isPointInsideView(View v, int x, int y) {
        if (v == null || v.getVisibility() != View.VISIBLE) return false;
        if (x < 0 || y < 0) return true;
        int w = v.getWidth();
        int h = v.getHeight();
        if (w <= 0 || h <= 0) return false;
        int[] loc = new int[2];
        v.getLocationOnScreen(loc);
        int pad = dp(12);
        return x >= (loc[0] - pad) && x <= (loc[0] + w + pad)
                && y >= (loc[1] - pad) && y <= (loc[1] + h + pad);
    }

    private void setBubblePassThrough(boolean passThrough) {
        if (bubblePassThrough == passThrough) return;
        bubblePassThrough = passThrough;
        if (bubbleParams == null || bubbleView == null || wm == null) return;
        int nextFlags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                | (passThrough ? WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE : 0);
        if (bubbleParams.flags != nextFlags) {
            bubbleParams.alpha = passThrough ? 0f : 1f;
            bubbleParams.flags = nextFlags;
            try {
                wm.updateViewLayout(bubbleView, bubbleParams);
            } catch (Exception ignored) {}
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        mainHandler = new Handler(Looper.getMainLooper());
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        startForegroundNotification();
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Grant 'Display over other apps' permission first", Toast.LENGTH_LONG).show();
            stopSelf();
            return;
        }
        isRunning = true;
        instance = this;
        enforceCacheCapAsync();
        createBubble();
        // Lazy-create WebView on first tap so unused bubble uses 0 WebView RAM, 0 CPU/battery, and 0 cache.
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null) {
            String action = intent.getAction();
            if (ACTION_STOP.equals(action)) {
                stopSelf();
                return START_NOT_STICKY;
            }
            if (ACTION_RELOAD.equals(action) && expanded && webView != null) {
                mainHandler.post(() -> {
                    if (expanded && webView != null) {
                        webView.evaluateJavascript("window.reloadPacksFromAndroid && window.reloadPacksFromAndroid()", null);
                    }
                });
            }
        }
        return START_STICKY;
    }

    private boolean isOnMobileData() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            Network active = cm.getActiveNetwork();
            if (active != null) {
                NetworkCapabilities caps = cm.getNetworkCapabilities(active);
                if (caps != null) {
                    if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                            || caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) {
                        return false;
                    }
                    if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) {
                        return true;
                    }
                }
            }
            return cm.isActiveNetworkMetered();
        } catch (Exception ignored) {
            return false;
        }
    }

    private void notifyWebViewNetworkMode(boolean force) {
        if (!expanded || webView == null) return;
        boolean mobile = isOnMobileData();
        if (!force && mobile == lastMobileData) return;
        lastMobileData = mobile;
        webView.evaluateJavascript(
                "window.setMobileDataMode && window.setMobileDataMode(" + (mobile ? "true" : "false") + ")",
                null
        );
    }

    private void registerNetworkMonitor() {
        if (networkCallback != null) return;
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (cm == null) return;
            networkCallback = new ConnectivityManager.NetworkCallback() {
                @Override
                public void onAvailable(Network network) {
                    mainHandler.post(() -> notifyWebViewNetworkMode(false));
                }

                @Override
                public void onCapabilitiesChanged(Network network, NetworkCapabilities networkCapabilities) {
                    mainHandler.post(() -> notifyWebViewNetworkMode(false));
                }

                @Override
                public void onLost(Network network) {
                    mainHandler.post(() -> notifyWebViewNetworkMode(false));
                }
            };
            cm.registerDefaultNetworkCallback(networkCallback);
        } catch (Exception ignored) {
            networkCallback = null;
        }
    }

    private void unregisterNetworkMonitor() {
        if (networkCallback == null) return;
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (cm != null) {
                cm.unregisterNetworkCallback(networkCallback);
            }
        } catch (Exception ignored) {}
        networkCallback = null;
    }

    private void teardownPanel() {
        if (panelContainer != null) {
            panelContainer.removeAllViews();
            removeViewSafe(panelContainer);
        }
        panelContainer = null;
        panelParams = null;
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidBridge");
            clearWebViewEphemeralState();
            webView.destroy();
            webView = null;
        }
        enforceCacheCapAsync();
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        expanded = false;
        if (instance == this) instance = null;
        unregisterNetworkMonitor();
        if (mainHandler != null) mainHandler.removeCallbacksAndMessages(null);
        removeViewSafe(bubbleView);
        teardownPanel();
        super.onDestroy();
    }

    private void enforceCacheCapAsync() {
        final android.content.Context appCtx = getApplicationContext();
        final Runnable prune = () -> PackStorage.pruneCacheToLimit(appCtx, 0L);
        PackStorage.runOnCacheExecutor(prune);
        // Chromium flushes pending cache entries asynchronously after destroy(); sweep once more.
        if (mainHandler != null) {
            mainHandler.postDelayed(() -> {
                if (!expanded) PackStorage.runOnCacheExecutor(prune);
            }, 4000L);
        }
    }

    private void removeViewSafe(View v) {
        if (v != null && wm != null) {
            try {
                wm.removeView(v);
            } catch (Exception ignored) {}
        }
    }

    private void startForegroundNotification() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "GIF Bubble Overlay", NotificationManager.IMPORTANCE_LOW);
        nm.createNotificationChannel(ch);

        Intent openIntent = new Intent(this, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(this, 0, openIntent,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        Notification notif = new Notification.Builder(this, CHANNEL_ID)
                .setContentTitle("GIF Bubble active")
                .setContentText("Tap the floating GIF bubble in Discord to pick a GIF")
                .setSmallIcon(R.drawable.ic_launcher)
                .setContentIntent(pi)
                .setOngoing(true)
                .build();

        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIF_ID, notif);
        }
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    @SuppressLint("ClickableViewAccessibility")
    private void createBubble() {
        TextView tv = new TextView(this);
        tv.setText("GIF");
        tv.setTextColor(Color.WHITE);
        tv.setTextSize(13f);
        tv.setTypeface(Typeface.DEFAULT_BOLD);
        tv.setGravity(Gravity.CENTER);
        tv.setElevation(dp(6));

        GradientDrawable bg = new GradientDrawable();
        bg.setShape(GradientDrawable.OVAL);
        bg.setColor(Color.parseColor("#5865F2"));
        bg.setStroke(dp(2), Color.parseColor("#CCFFFFFF"));
        tv.setBackground(bg);

        int size = dp(52);
        bubbleParams = new WindowManager.LayoutParams(
                size,
                size,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
                PixelFormat.TRANSLUCENT
        );
        bubbleParams.gravity = Gravity.TOP | Gravity.START;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        bubbleParams.x = dm.widthPixels - size - dp(10);
        bubbleParams.y = dm.heightPixels / 3;

        final int touchSlop = ViewConfiguration.get(this).getScaledTouchSlop();
        final int bubbleSize = size;
        tv.setOnTouchListener(new View.OnTouchListener() {
            private int startX, startY, maxX, maxY;
            private float downX, downY;
            private boolean moved;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        DisplayMetrics curDm = getResources().getDisplayMetrics();
                        maxX = Math.max(0, curDm.widthPixels - bubbleSize);
                        maxY = Math.max(0, curDm.heightPixels - bubbleSize);
                        startX = bubbleParams.x;
                        startY = bubbleParams.y;
                        downX = event.getRawX();
                        downY = event.getRawY();
                        moved = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = event.getRawX() - downX;
                        float dy = event.getRawY() - downY;
                        if (!moved && (Math.abs(dx) > touchSlop || Math.abs(dy) > touchSlop)) {
                            moved = true;
                        }
                        if (moved) {
                            int nextX = Math.max(0, Math.min(maxX, startX + Math.round(dx)));
                            int nextY = Math.max(0, Math.min(maxY, startY + Math.round(dy)));
                            if (nextX != bubbleParams.x || nextY != bubbleParams.y) {
                                bubbleParams.x = nextX;
                                bubbleParams.y = nextY;
                                wm.updateViewLayout(bubbleView, bubbleParams);
                            }
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (!moved) {
                            if (expanded) {
                                collapsePanel();
                            } else {
                                expandPanel();
                            }
                        }
                        return true;
                    case MotionEvent.ACTION_CANCEL:
                        moved = false;
                        return true;
                    default:
                        return false;
                }
            }
        });

        bubbleView = tv;
        wm.addView(bubbleView, bubbleParams);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void createPanel() {
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int width = Math.round(dm.widthPixels * 0.94f);
        int height = Math.round(dm.heightPixels * 0.48f);

        panelContainer = new FrameLayout(this);
        GradientDrawable frameBg = new GradientDrawable();
        frameBg.setColor(Color.parseColor("#1E1F22"));
        frameBg.setCornerRadius(dp(14));
        frameBg.setStroke(dp(1), Color.parseColor("#3F4147"));
        panelContainer.setBackground(frameBg);
        panelContainer.setClipToOutline(true);
        panelContainer.setElevation(dp(10));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#1E1F22"));
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        try {
            CookieManager.getInstance().setAcceptCookie(false);
        } catch (Exception ignored) {}
        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(false);
        ws.setDatabaseEnabled(false);
        ws.setAllowFileAccess(false);
        ws.setLoadsImagesAutomatically(true);
        ws.setSupportZoom(false);
        ws.setBuiltInZoomControls(false);
        ws.setMediaPlaybackRequiresUserGesture(true);
        ws.setCacheMode(WebSettings.LOAD_NO_CACHE);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) {
                return true;
            }
        });
        webView.addJavascriptInterface(new Bridge(webView), "AndroidBridge");

        panelContainer.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));

        panelParams = new WindowManager.LayoutParams(
                width,
                height,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                        | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                PixelFormat.TRANSLUCENT
        );
        panelParams.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        panelParams.y = dp(36);
        panelContainer.setVisibility(View.GONE);
        wm.addView(panelContainer, panelParams);
        // Keep floating bubble above the panel in WindowManager Z-order so tapping it always closes the panel.
        if (bubbleView != null) {
            try {
                wm.removeViewImmediate(bubbleView);
                wm.addView(bubbleView, bubbleParams);
            } catch (Exception ignored) {}
        }
    }

    private void applyAutoHidden(boolean hidden) {
        if (autoHidden == hidden) return;
        autoHidden = hidden;
        if (hidden) collapsePanel();
        if (bubbleView != null) bubbleView.setVisibility(hidden ? View.GONE : View.VISIBLE);
    }

    private void expandPanel() {
        if (expanded || autoHidden) return;
        expanded = true;
        createPanel();
        panelContainer.setVisibility(View.VISIBLE);
        lastMobileData = isOnMobileData();
        registerNetworkMonitor();
        webView.loadUrl("file:///android_asset/picker.html");
    }

    private void collapsePanel() {
        if (!expanded) return;
        expanded = false;
        unregisterNetworkMonitor();
        mainHandler.removeCallbacks(restorePanelTouch);
        panelPassThrough = false;
        panelFocusable = false;
        setBubblePassThrough(false);
        teardownPanel();
    }

    private boolean applyPanelFlags() {
        if (panelParams == null || panelContainer == null) return false;
        int nextFlags = WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED;
        if (!panelFocusable) {
            nextFlags |= WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
        }
        if (panelPassThrough) {
            nextFlags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
        }
        if (panelParams.flags != nextFlags) {
            // Android 12+ can reject touches through an opaque application overlay.
            panelParams.alpha = panelPassThrough ? 0f : 1f;
            panelParams.flags = nextFlags;
            try {
                wm.updateViewLayout(panelContainer, panelParams);
            } catch (Exception ignored) {}
            return true;
        }
        return false;
    }

    private boolean setPanelFocusable(boolean focusable) {
        panelFocusable = focusable;
        return applyPanelFlags();
    }

    private void setPanelPassThrough(boolean passThrough) {
        panelPassThrough = passThrough;
        applyPanelFlags();
    }

    private final class Bridge {
        private final WebView owner;

        Bridge(WebView owner) {
            this.owner = owner;
        }

        @JavascriptInterface
        public String getPickerPreferences() {
            return pickerPreferences;
        }

        @JavascriptInterface
        public void setPickerPreferences(String preferences) {
            if (preferences != null && preferences.length() <= 256) pickerPreferences = preferences;
        }

        @JavascriptInterface
        public String getStoredJson() {
            return PackStorage.loadJson(BubbleOverlayService.this);
        }

        @JavascriptInterface
        public String getSortOrder() {
            return PackStorage.getSortOrder(BubbleOverlayService.this);
        }

        @JavascriptInterface
        public String getPackSortOrder() {
            return PackStorage.getPackSortOrder(BubbleOverlayService.this);
        }

        @JavascriptInterface
        public boolean isMobileData() {
            return isOnMobileData();
        }

        @JavascriptInterface
        public void copyGif(String url) {
            if (url == null) return;
            android.net.Uri uri = android.net.Uri.parse(url);
            if (!"https".equals(uri.getScheme())
                    || uri.getHost() == null || uri.getUserInfo() != null) return;
            mainHandler.post(() -> {
                if (instance != BubbleOverlayService.this || webView != owner) return;
                if (setPanelFocusable(false)) {
                    mainHandler.postDelayed(() -> sendOrCopy(url), 60);
                } else {
                    sendOrCopy(url);
                }
            });
        }

        private void sendOrCopy(String url) {
            if (instance != BubbleOverlayService.this || webView != owner || DiscordAutoSendService.directSend(url)) return;
            Intent share = new Intent();
            share.setAction(Intent.ACTION_SEND);
            share.setType("text/plain");
            share.putExtra(Intent.EXTRA_TEXT, url);
            share.setPackage("com.discord");
            android.content.pm.ResolveInfo ri = getPackageManager().resolveActivity(
                    share, android.content.pm.PackageManager.MATCH_DEFAULT_ONLY);
            if (ri != null && ri.activityInfo != null) {
                share.setComponent(new android.content.ComponentName(
                        ri.activityInfo.packageName, ri.activityInfo.name));
                share.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                collapsePanel();
                startActivity(share);
            } else {
                Toast.makeText(BubbleOverlayService.this,
                        "Enable 1-Tap Auto-Send in GIF Bubble setup", Toast.LENGTH_SHORT).show();
            }
        }

        @JavascriptInterface
        public void collapse() {
            mainHandler.post(() -> {
                if (webView == owner) collapsePanel();
            });
        }

        @JavascriptInterface
        public void stopBubble() {
            mainHandler.post(() -> {
                if (webView == owner) stopSelf();
            });
        }

        @JavascriptInterface
        public void openSetup() {
            mainHandler.post(() -> {
                if (webView != owner) return;
                collapsePanel();
                Intent i = new Intent(BubbleOverlayService.this, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            });
        }

        @JavascriptInterface
        public void setFocusable(boolean focusable) {
            mainHandler.post(() -> {
                if (webView == owner) setPanelFocusable(focusable);
            });
        }
    }
}
