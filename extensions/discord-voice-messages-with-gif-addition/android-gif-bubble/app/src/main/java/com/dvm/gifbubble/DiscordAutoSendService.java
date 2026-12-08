package com.dvm.gifbubble;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Path;
import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class DiscordAutoSendService extends AccessibilityService {
    private static volatile DiscordAutoSendService instance;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private int sendGeneration = 0;
    private volatile int activeSendGen = 0;

    private final Runnable debouncedHide = new Runnable() {
        @Override
        public void run() {
            if (activeSendGen == 0 && !isDiscordVisible()) {
                BubbleOverlayService.setAutoHidden(true);
            }
        }
    };
    private final Runnable coalescedVisibilityCheck = () -> {
        if (!BubbleOverlayService.isRunning) return;
        syncBubbleVisibility();
    };

    private static final class SendSession {
        final int gen;
        final String url;
        final boolean kbInitiallyOpen;
        boolean actionClickTried;
        int gestureCount;
        boolean sendTriggered;
        boolean nudged;

        SendSession(int gen, String url, boolean kbInitiallyOpen) {
            this.gen = gen;
            this.url = url;
            this.kbInitiallyOpen = kbInitiallyOpen;
        }
    }

    private static final class ChatContext {
        final AccessibilityNodeInfo root;
        final AccessibilityNodeInfo input;

        ChatContext(AccessibilityNodeInfo root, AccessibilityNodeInfo input) {
            this.root = root;
            this.input = input;
        }
    }

    public static boolean isConnected() {
        return instance != null;
    }

    public static boolean isSending() {
        DiscordAutoSendService svc = instance;
        return svc != null && svc.activeSendGen != 0;
    }

    public static boolean directSend(String url) {
        DiscordAutoSendService svc = instance;
        if (svc == null || url == null || url.isEmpty()) return false;
        svc.performDirectSend(url);
        return true;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
        syncBubbleVisibility();
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null || !BubbleOverlayService.isRunning) return;
        int type = event.getEventType();
        if (type != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
                && type != AccessibilityEvent.TYPE_WINDOWS_CHANGED) {
            return;
        }
        if (type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && isDiscordPkg(event.getPackageName())) {
            handler.removeCallbacks(coalescedVisibilityCheck);
            handler.removeCallbacks(debouncedHide);
            BubbleOverlayService.setAutoHidden(false);
            return;
        }
        handler.removeCallbacks(coalescedVisibilityCheck);
        handler.postDelayed(coalescedVisibilityCheck, 180);
    }

    @Override
    public void onInterrupt() {}

    @Override
    public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (instance == this) instance = null;
        super.onDestroy();
    }

    private static boolean isDiscordPkg(CharSequence pkg) {
        if (pkg == null) return false;
        String s = pkg.toString();
        return "com.discord".equals(s) || s.startsWith("com.discord.");
    }

    private boolean isDiscordVisible() {
        try {
            List<AccessibilityWindowInfo> windows = getWindows();
            if (windows != null) {
                for (AccessibilityWindowInfo w : windows) {
                    if (w.getType() != AccessibilityWindowInfo.TYPE_APPLICATION) continue;
                    AccessibilityNodeInfo root = w.getRoot();
                    if (root != null && isDiscordPkg(root.getPackageName())) {
                        return true;
                    }
                }
            }
        } catch (Exception ignored) {}
        AccessibilityNodeInfo active = getRootInActiveWindow();
        return active != null && isDiscordPkg(active.getPackageName());
    }

    private void syncBubbleVisibility() {
        if (!BubbleOverlayService.isRunning) return;
        if (isDiscordVisible()) {
            handler.removeCallbacks(debouncedHide);
            BubbleOverlayService.setAutoHidden(false);
        } else {
            handler.removeCallbacks(debouncedHide);
            handler.postDelayed(debouncedHide, 280);
        }
    }

    private List<AccessibilityNodeInfo> getDiscordRoots() {
        List<AccessibilityNodeInfo> roots = new ArrayList<>(2);
        AccessibilityNodeInfo focused = null;
        AccessibilityNodeInfo active = null;
        try {
            List<AccessibilityWindowInfo> windows = getWindows();
            if (windows != null) {
                for (AccessibilityWindowInfo w : windows) {
                    if (w.getType() != AccessibilityWindowInfo.TYPE_APPLICATION) continue;
                    AccessibilityNodeInfo r = w.getRoot();
                    if (r == null || !isDiscordPkg(r.getPackageName())) continue;
                    if (w.isFocused() && focused == null) {
                        focused = r;
                    } else if (w.isActive() && active == null) {
                        active = r;
                    } else {
                        roots.add(r);
                    }
                }
            }
        } catch (Exception ignored) {}
        List<AccessibilityNodeInfo> ordered = new ArrayList<>(roots.size() + 2);
        if (focused != null) ordered.add(focused);
        if (active != null) ordered.add(active);
        ordered.addAll(roots);
        if (ordered.isEmpty()) {
            AccessibilityNodeInfo fallback = getRootInActiveWindow();
            if (fallback != null && isDiscordPkg(fallback.getPackageName())) {
                ordered.add(fallback);
            }
        }
        return ordered;
    }

    private ChatContext findDiscordChatContext() {
        List<AccessibilityNodeInfo> roots = getDiscordRoots();
        AccessibilityNodeInfo fallbackRoot = roots.isEmpty() ? null : roots.get(0);
        for (AccessibilityNodeInfo r : roots) {
            AccessibilityNodeInfo input = findEditableInput(r);
            if (input != null && input.refresh()) {
                return new ChatContext(r, input);
            }
        }
        return new ChatContext(fallbackRoot, null);
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private int[] getRealScreenSize() {
        WindowManager wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        if (wm != null) {
            if (Build.VERSION.SDK_INT >= 30) {
                Rect b = wm.getCurrentWindowMetrics().getBounds();
                if (b.width() > 0 && b.height() > 0) {
                    return new int[] { b.width(), b.height() };
                }
            }
            DisplayMetrics realDm = new DisplayMetrics();
            wm.getDefaultDisplay().getRealMetrics(realDm);
            if (realDm.widthPixels > 0 && realDm.heightPixels > 0) {
                return new int[] { realDm.widthPixels, realDm.heightPixels };
            }
        }
        DisplayMetrics dm = getResources().getDisplayMetrics();
        return new int[] { dm.widthPixels, dm.heightPixels };
    }

    private static String safeLower(CharSequence cs) {
        return cs == null ? "" : cs.toString().trim().toLowerCase(Locale.ROOT);
    }

    private void collectBestEditableInput(
            AccessibilityNodeInfo node,
            int screenH,
            int minW,
            int focusBonus,
            int visibleBonus,
            int messageBonus,
            int searchPenalty,
            Rect tmp,
            AccessibilityNodeInfo[] best,
            int[] bestScore
    ) {
        if (node == null) return;
        CharSequence cls = node.getClassName();
        boolean isEdit = node.isEditable()
                || (cls != null && "android.widget.EditText".equals(cls.toString()));
        if (isEdit && node.isEnabled()) {
            node.getBoundsInScreen(tmp);
            boolean onScreen = !tmp.isEmpty() && tmp.bottom > 0 && tmp.top < screenH && tmp.width() >= minW;
            if (onScreen) {
                String hint = Build.VERSION.SDK_INT >= 26 ? safeLower(node.getHintText()) : "";
                String desc = safeLower(node.getContentDescription());
                String id = safeLower(node.getViewIdResourceName());
                int score = tmp.bottom
                        + (node.isFocused() ? focusBonus : 0)
                        + (node.isVisibleToUser() ? visibleBonus : 0);
                if (hint.startsWith("message") || desc.startsWith("message") || id.contains("chat_input")) {
                    score += messageBonus;
                }
                if (hint.contains("search") || desc.contains("search") || id.contains("search")) {
                    score -= searchPenalty;
                }
                if (score > bestScore[0]) {
                    bestScore[0] = score;
                    best[0] = node;
                }
            }
        }
        int count = node.getChildCount();
        for (int i = count - 1; i >= 0; i--) {
            collectBestEditableInput(node.getChild(i), screenH, minW, focusBonus, visibleBonus, messageBonus, searchPenalty, tmp, best, bestScore);
        }
    }

    private AccessibilityNodeInfo findEditableInput(AccessibilityNodeInfo node) {
        AccessibilityNodeInfo[] best = new AccessibilityNodeInfo[1];
        int[] bestScore = new int[] { Integer.MIN_VALUE };
        int screenH = getRealScreenSize()[1];
        collectBestEditableInput(node, screenH, dp(40), dp(400), dp(40), dp(500), dp(800), new Rect(), best, bestScore);
        return best[0];
    }

    private AccessibilityNodeInfo findComposerRoot(AccessibilityNodeInfo input, Rect inputRect, Rect outComposerRect) {
        outComposerRect.set(inputRect);
        if (input == null) return null;
        int maxBarH = dp(220);
        AccessibilityNodeInfo best = input;
        AccessibilityNodeInfo cur = input.getParent();
        Rect tmp = new Rect();
        for (int depth = 0; cur != null && depth < 5; depth++) {
            cur.getBoundsInScreen(tmp);
            if (tmp.isEmpty() || tmp.height() > maxBarH) {
                break;
            }
            if (tmp.width() >= inputRect.width()) {
                best = cur;
                outComposerRect.set(tmp);
            }
            cur = cur.getParent();
        }
        return best;
    }

    // Refresh the small composer bar subtree directly over IPC so Android's AccessibilityCache
    // cannot return stale pre-paste Mic nodes when Discord swaps in the Send button.
    private void refreshSubtree(AccessibilityNodeInfo node, int depth, int maxDepth) {
        if (node == null || depth > maxDepth) return;
        node.refresh();
        int count = node.getChildCount();
        for (int i = 0; i < count; i++) {
            refreshSubtree(node.getChild(i), depth + 1, maxDepth);
        }
    }

    private AccessibilityNodeInfo findClickableButtonAncestor(AccessibilityNodeInfo node, Rect tmp) {
        AccessibilityNodeInfo cur = node;
        for (int depth = 0; cur != null && depth < 5; depth++) {
            if (cur.isClickable() && cur.isEnabled()) {
                cur.getBoundsInScreen(tmp);
                if (isButtonSized(tmp) && !isMicOrVoiceNode(cur)) {
                    return cur;
                }
                // Stop if we hit a wide row container (e.g. entire composer bar).
                if (!isButtonSized(tmp)) break;
            }
            cur = cur.getParent();
        }
        return null;
    }

    private static boolean isExcludedButton(String text) {
        if (text == null || text.isEmpty()) return false;
        return text.contains("gift")
                || text.contains("nitro")
                || text.contains("voice")
                || text.contains("mic")
                || text.contains("record")
                || text.contains("audio")
                || text.contains("emoji")
                || text.contains("sticker")
                || text.contains("attach")
                || text.contains("boost")
                || text.contains("thread")
                || text.contains("camera")
                || text.contains("gallery")
                || text.contains("photo")
                || text.contains("media")
                || text.contains("apps")
                || text.contains("activity")
                || text.contains("upload")
                || text.contains("soundboard")
                || text.contains("reaction")
                || text.contains("poll");
    }

    private static boolean isExcludedNode(AccessibilityNodeInfo node) {
        if (node == null) return true;
        return isExcludedButton(safeLower(node.getContentDescription()))
                || isExcludedButton(safeLower(node.getViewIdResourceName()))
                || isExcludedButton(safeLower(node.getText()));
    }

    private static boolean isMicOrVoiceNode(AccessibilityNodeInfo node) {
        return isMicOrVoiceSubtree(node, 0);
    }

    private static boolean isMicOrVoiceSubtree(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 3) return false;
        String d = safeLower(node.getContentDescription());
        String t = safeLower(node.getText());
        String id = safeLower(node.getViewIdResourceName());
        if (d.contains("voice") || d.contains("mic") || d.contains("record") || d.contains("audio")
                || (node.isClickable() && (t.contains("voice") || t.contains("mic") || t.contains("record")))
                || id.contains("voice") || id.contains("mic") || id.contains("record")) {
            return true;
        }
        int count = node.getChildCount();
        for (int i = 0; i < count; i++) {
            if (isMicOrVoiceSubtree(node.getChild(i), depth + 1)) return true;
        }
        return false;
    }

    private boolean isButtonSized(Rect r) {
        int min = dp(20);
        int max = dp(96);
        return r.width() >= min && r.width() <= max && r.height() >= min && r.height() <= max;
    }

    private boolean isNearComposerRight(Rect bounds, Rect inputRect, Rect composerRect, int marginY) {
        if (bounds.isEmpty()) return false;
        int topBound = Math.min(inputRect.top, composerRect.top) - marginY;
        int bottomBound = Math.max(inputRect.bottom, composerRect.bottom) + marginY;
        boolean verticalOverlap = bounds.bottom >= topBound && bounds.top <= bottomBound;
        return verticalOverlap && bounds.centerX() > inputRect.centerX();
    }

    private boolean hasMicOrVoiceButtonNearInput(AccessibilityNodeInfo node, Rect inputRect, Rect composerRect, int marginY, int screenW, int screenH, Rect tmp) {
        if (node == null) return false;
        if (!node.isEditable() && isMicOrVoiceNode(node)) {
            node.getBoundsInScreen(tmp);
            boolean onScreen = !tmp.isEmpty() && tmp.right > 0 && tmp.left < screenW && tmp.bottom > 0 && tmp.top < screenH;
            if (onScreen && isButtonSized(tmp) && isNearComposerRight(tmp, inputRect, composerRect, marginY)) {
                return true;
            }
        }
        int count = node.getChildCount();
        for (int i = count - 1; i >= 0; i--) {
            if (hasMicOrVoiceButtonNearInput(node.getChild(i), inputRect, composerRect, marginY, screenW, screenH, tmp)) {
                return true;
            }
        }
        return false;
    }

    private static boolean isExactSendMatch(AccessibilityNodeInfo node) {
        if (node == null || node.isEditable()) return false;
        String d = safeLower(node.getContentDescription());
        if (!d.isEmpty()) {
            if (isExcludedButton(d)) return false;
            if (d.equals("send") || d.startsWith("send ") || d.contains("send message") || d.contains("send a message")) {
                return true;
            }
        }
        String t = safeLower(node.getText());
        if (t.equals("send")) {
            return true;
        }
        String id = safeLower(node.getViewIdResourceName());
        if (!id.isEmpty()) {
            if (!isExcludedButton(id)
                    && !id.contains("resend")
                    && !id.contains("sender")
                    && (id.contains("send_btn")
                    || id.contains("send_button")
                    || id.contains("send-btn")
                    || id.contains("send-button")
                    || id.contains("sendbutton")
                    || id.contains("chat_input_send")
                    || id.contains("chat-input-send")
                    || id.contains("action_send")
                    || id.contains("send_message")
                    || id.contains("send-message")
                    || id.endsWith(":id/send")
                    || id.equals("send"))) {
                return true;
            }
        }
        return false;
    }

    private AccessibilityNodeInfo resolveValidSendTarget(AccessibilityNodeInfo match, Rect inputRect, Rect composerRect, int marginY, Rect tmp) {
        if (match == null) return null;
        AccessibilityNodeInfo target = findClickableButtonAncestor(match, tmp);
        if (target == null) target = match;
        if (!target.isEnabled() || target.isEditable() || isMicOrVoiceNode(target) || isExcludedNode(target)) {
            return null;
        }
        target.getBoundsInScreen(tmp);
        if (!isButtonSized(tmp) || !isNearComposerRight(tmp, inputRect, composerRect, marginY)) {
            return null;
        }
        return target;
    }

    private AccessibilityNodeInfo scanLabeledSendButton(AccessibilityNodeInfo node, Rect inputRect, Rect composerRect, int marginY, Rect tmp, AccessibilityNodeInfo[] fallback) {
        if (node == null) return null;
        if (isExactSendMatch(node)) {
            AccessibilityNodeInfo target = resolveValidSendTarget(node, inputRect, composerRect, marginY, tmp);
            if (target != null) {
                if (target.isVisibleToUser()) return target;
                if (fallback[0] == null) fallback[0] = target;
            }
        }
        int count = node.getChildCount();
        for (int i = count - 1; i >= 0; i--) {
            AccessibilityNodeInfo found = scanLabeledSendButton(node.getChild(i), inputRect, composerRect, marginY, tmp, fallback);
            if (found != null) return found;
        }
        return null;
    }

    private AccessibilityNodeInfo findLabeledSendButton(AccessibilityNodeInfo root, AccessibilityNodeInfo composerRoot, Rect inputRect, Rect composerRect, int marginY, Rect tmp) {
        AccessibilityNodeInfo[] fallback = new AccessibilityNodeInfo[1];
        if (composerRoot != null) {
            AccessibilityNodeInfo inComposer = scanLabeledSendButton(composerRoot, inputRect, composerRect, marginY, tmp, fallback);
            if (inComposer != null) return inComposer;
        }
        // Live IPC text search bypasses AccessibilityCache even if Send sits outside composerRoot.
        if (root != null) {
            try {
                List<AccessibilityNodeInfo> byText = root.findAccessibilityNodeInfosByText("Send");
                if (byText != null) {
                    for (int i = byText.size() - 1; i >= 0; i--) {
                        AccessibilityNodeInfo cand = byText.get(i);
                        if (cand == null) continue;
                        cand.refresh();
                        if (!isExactSendMatch(cand)) continue;
                        AccessibilityNodeInfo target = resolveValidSendTarget(cand, inputRect, composerRect, marginY, tmp);
                        if (target != null) {
                            if (target.isVisibleToUser()) return target;
                            if (fallback[0] == null) fallback[0] = target;
                        }
                    }
                }
            } catch (Exception ignored) {}
            if (fallback[0] != null) return fallback[0];
            AccessibilityNodeInfo inRoot = scanLabeledSendButton(root, inputRect, composerRect, marginY, tmp, fallback);
            if (inRoot != null) return inRoot;
        }
        return fallback[0];
    }

    private void collectRightmostButton(
            AccessibilityNodeInfo node,
            Rect inputRect,
            Rect composerRect,
            int marginY,
            int screenW,
            int screenH,
            int minBtn,
            int maxBtn,
            int minCenterX,
            boolean requireClickable,
            Rect tmp,
            AccessibilityNodeInfo[] best,
            int[] bestRight
    ) {
        if (node == null) return;
        if ((!requireClickable || node.isClickable()) && node.isEnabled() && !node.isEditable()) {
            if (!isExcludedNode(node) && !isMicOrVoiceNode(node)) {
                node.getBoundsInScreen(tmp);
                boolean onScreen = !tmp.isEmpty() && tmp.left >= 0 && tmp.right <= screenW + dp(4)
                        && tmp.top >= 0 && tmp.bottom <= screenH + dp(4);
                if (onScreen
                        && isNearComposerRight(tmp, inputRect, composerRect, marginY)
                        && tmp.width() >= minBtn && tmp.width() <= maxBtn
                        && tmp.height() >= minBtn && tmp.height() <= maxBtn
                        && tmp.centerX() >= minCenterX
                        && tmp.right > bestRight[0]) {
                    bestRight[0] = tmp.right;
                    best[0] = node;
                }
            }
        }
        int count = node.getChildCount();
        for (int i = 0; i < count; i++) {
            collectRightmostButton(node.getChild(i), inputRect, composerRect, marginY, screenW, screenH, minBtn, maxBtn, minCenterX, requireClickable, tmp, best, bestRight);
        }
    }

    private AccessibilityNodeInfo findRightmostSendCandidate(AccessibilityNodeInfo root, AccessibilityNodeInfo composerRoot, Rect inputRect, Rect composerRect, int marginY, int screenW, int screenH, Rect tmp) {
        int minBtn = dp(24);
        int maxBtn = dp(96);
        int minCenterX = Math.max(inputRect.right - dp(12), screenW - dp(76));
        AccessibilityNodeInfo searchRoot = composerRoot != null ? composerRoot : root;
        AccessibilityNodeInfo[] best = new AccessibilityNodeInfo[1];
        int[] bestRight = new int[] { -1 };
        collectRightmostButton(searchRoot, inputRect, composerRect, marginY, screenW, screenH, minBtn, maxBtn, minCenterX, true, tmp, best, bestRight);
        if (best[0] != null) return best[0];
        collectRightmostButton(searchRoot, inputRect, composerRect, marginY, screenW, screenH, minBtn, maxBtn, minCenterX, false, tmp, best, bestRight);
        if (best[0] != null || searchRoot == root) return best[0];
        collectRightmostButton(root, inputRect, composerRect, marginY, screenW, screenH, minBtn, maxBtn, minCenterX, true, tmp, best, bestRight);
        return best[0];
    }

    private boolean isKeyboardOpen() {
        try {
            List<AccessibilityWindowInfo> windows = getWindows();
            if (windows != null) {
                for (AccessibilityWindowInfo w : windows) {
                    if (w.getType() == AccessibilityWindowInfo.TYPE_INPUT_METHOD) {
                        Rect r = new Rect();
                        w.getBoundsInScreen(r);
                        if (r.height() > 100) return true;
                    }
                }
            }
        } catch (Exception ignored) {}
        return false;
    }

    private boolean tapPointByGesture(int x, int y, Runnable onCompleted, Runnable onCancelled) {
        if (x <= 0 || y <= 0) return false;
        Path p = new Path();
        p.moveTo(x, y);
        GestureDescription gd = new GestureDescription.Builder()
                .addStroke(new GestureDescription.StrokeDescription(p, 0, 50))
                .build();
        GestureResultCallback cb = (onCompleted == null && onCancelled == null) ? null : new GestureResultCallback() {
            @Override
            public void onCompleted(GestureDescription gestureDescription) {
                if (onCompleted != null) handler.post(onCompleted);
            }

            @Override
            public void onCancelled(GestureDescription gestureDescription) {
                if (onCancelled != null) handler.post(onCancelled);
            }
        };
        return dispatchGesture(gd, cb, handler);
    }

    private void tapSendPoint(int x, int y, SendSession session, boolean allowRightmost, Runnable onCompleted, Runnable onCancelled) {
        BubbleOverlayService.runWithOverlayPassThrough(x, y, releasePassThrough -> {
            if (instance != this || activeSendGen != session.gen) {
                releasePassThrough.run();
                return;
            }
            ChatContext ctx = findDiscordChatContext();
            if (ctx.root == null || ctx.input == null || !inputContainsUrl(ctx.input, session.url)) {
                releasePassThrough.run();
                finishSend(session.gen);
                return;
            }
            int[] screen = getRealScreenSize();
            Rect inputRect = new Rect();
            Rect composerRect = new Rect();
            Rect sendRect = new Rect();
            ctx.input.getBoundsInScreen(inputRect);
            AccessibilityNodeInfo composerRoot = findComposerRoot(ctx.input, inputRect, composerRect);
            refreshSubtree(composerRoot, 0, 6);
            int marginY = dp(72);

            AccessibilityNodeInfo send = findLabeledSendButton(ctx.root, composerRoot, inputRect, composerRect, marginY, sendRect);
            if (send == null && allowRightmost
                    && !hasMicOrVoiceButtonNearInput(composerRoot, inputRect, composerRect, marginY, screen[0], screen[1], sendRect)) {
                send = findRightmostSendCandidate(ctx.root, composerRoot, inputRect, composerRect, marginY, screen[0], screen[1], sendRect);
            }
            if (send != null && send.isEnabled() && !isMicOrVoiceNode(send)) {
                send.getBoundsInScreen(sendRect);
                if (!sendRect.isEmpty()) {
                    boolean dispatched = tapPointByGesture(
                            sendRect.centerX(),
                            sendRect.centerY(),
                            () -> {
                                releasePassThrough.run();
                                if (onCompleted != null) onCompleted.run();
                            },
                            () -> {
                                releasePassThrough.run();
                                if (onCancelled != null) onCancelled.run();
                            }
                    );
                    if (dispatched) return;
                }
            }
            releasePassThrough.run();
            if (onCancelled != null) handler.post(onCancelled);
        });
    }

    private boolean setInputText(AccessibilityNodeInfo input, String text, boolean allowFocus) {
        if (input == null || text == null) return false;
        if (allowFocus) {
            input.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
        }
        Bundle args = new Bundle();
        args.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text);
        boolean ok = input.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args);
        if (ok) {
            Bundle sel = new Bundle();
            sel.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, text.length());
            sel.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, text.length());
            input.performAction(AccessibilityNodeInfo.ACTION_SET_SELECTION, sel);
        }
        return ok;
    }

    private void nudgeInputText(AccessibilityNodeInfo input, SendSession session) {
        if (input == null) return;
        CharSequence cur = input.getText();
        String next = (cur != null && cur.toString().endsWith(" ")) ? session.url : (session.url + " ");
        // Never request ACTION_FOCUS when keyboard was closed so we never open the user's keyboard.
        setInputText(input, next, session.kbInitiallyOpen);
    }

    private void finishSend(int gen) {
        if (activeSendGen == gen) {
            activeSendGen = 0;
            syncBubbleVisibility();
        }
    }

    private void performDirectSend(String url) {
        Runnable task = () -> {
            int gen = ++sendGeneration;
            activeSendGen = gen;
            SendSession session = new SendSession(gen, url, isKeyboardOpen());
            startDirectSend(session, 0);
        };
        if (Looper.myLooper() == Looper.getMainLooper()) {
            task.run();
        } else {
            handler.post(task);
        }
    }

    private void startDirectSend(SendSession session, int phase) {
        if (session.gen != sendGeneration) return;
        ChatContext ctx = findDiscordChatContext();
        AccessibilityNodeInfo input = ctx.input;
        if (input != null && setInputText(input, session.url, false)) {
            scheduleSendAttempt(session, 0);
            return;
        }
        if (input != null && phase == 0) {
            // Preserve closed keyboard: use accessibility focus when keyboard is closed, input focus only if already open.
            input.performAction(session.kbInitiallyOpen
                    ? AccessibilityNodeInfo.ACTION_FOCUS
                    : AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS);
        }
        if (phase < 3) {
            handler.postDelayed(() -> startDirectSend(session, phase + 1), 90L << phase);
            return;
        }
        finishSend(session.gen);
        Toast.makeText(this, "Open a Discord chat box first", Toast.LENGTH_SHORT).show();
    }

    private static boolean inputContainsUrl(AccessibilityNodeInfo input, String url) {
        CharSequence text = input == null ? null : input.getText();
        if (text == null || url == null) return false;
        String trimmed = text.toString().trim();
        return url.equals(trimmed) || trimmed.contains(url);
    }

    private void triggerSendNode(AccessibilityNodeInfo btn, SendSession session, int attempt, boolean allowRightmost) {
        if (btn == null || !btn.isEnabled() || isMicOrVoiceNode(btn)) {
            scheduleSendAttempt(session, attempt + 1);
            return;
        }
        // Try ACTION_CLICK once when clickable (works even when overlay covers Send, zero pass-through flicker).
        // If ACTION_CLICK already failed to clear the input, skip straight to real gesture tap.
        if (!session.actionClickTried && btn.isClickable()) {
            session.actionClickTried = true;
            if (btn.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
                session.sendTriggered = true;
                schedulePostSendVerify(session, attempt, allowRightmost, 160);
                return;
            }
        }
        Rect sr = new Rect();
        btn.getBoundsInScreen(sr);
        if (!sr.isEmpty()) {
            tapSendPoint(
                    sr.centerX(),
                    sr.centerY(),
                    session,
                    allowRightmost,
                    () -> {
                        if (session.gen != sendGeneration) return;
                        session.sendTriggered = true;
                        session.gestureCount++;
                        schedulePostSendVerify(session, attempt, allowRightmost, 200);
                    },
                    () -> {
                        if (session.gen != sendGeneration) return;
                        // Cancelled gesture (e.g. finger still lifting): retry without incrementing gestureCount.
                        scheduleSendAttempt(session, attempt + 1);
                    }
            );
            return;
        }
        scheduleSendAttempt(session, attempt + 1);
    }

    private void schedulePostSendVerify(SendSession session, int attempt, boolean allowRightmost, long delayMs) {
        handler.postDelayed(() -> {
            if (session.gen != sendGeneration) return;
            ChatContext ctx = findDiscordChatContext();
            if (ctx.root == null || ctx.input == null || !inputContainsUrl(ctx.input, session.url)) {
                finishSend(session.gen);
                return;
            }

            int[] screen = getRealScreenSize();
            Rect inputRect = new Rect();
            Rect composerRect = new Rect();
            Rect tmp = new Rect();
            ctx.input.getBoundsInScreen(inputRect);
            if (inputRect.isEmpty()) {
                finishSend(session.gen);
                return;
            }
            AccessibilityNodeInfo composerRoot = findComposerRoot(ctx.input, inputRect, composerRect);
            refreshSubtree(composerRoot, 0, 6);
            int marginY = dp(72);

            AccessibilityNodeInfo liveSend = findLabeledSendButton(ctx.root, composerRoot, inputRect, composerRect, marginY, tmp);
            boolean micNear = liveSend == null
                    && hasMicOrVoiceButtonNearInput(composerRoot, inputRect, composerRect, marginY, screen[0], screen[1], tmp);
            if (liveSend == null && !micNear) {
                liveSend = findRightmostSendCandidate(ctx.root, composerRoot, inputRect, composerRect, marginY, screen[0], screen[1], tmp);
            }

            if (liveSend != null && liveSend.isEnabled() && !isMicOrVoiceNode(liveSend) && session.gestureCount < 2) {
                // ACTION_CLICK didn't trigger RN's Send handler (or first gesture missed) — dispatch gesture tap now.
                Rect lr = new Rect();
                liveSend.getBoundsInScreen(lr);
                if (!lr.isEmpty()) {
                    tapSendPoint(
                            lr.centerX(),
                            lr.centerY(),
                            session,
                            allowRightmost || micNear == false,
                            () -> {
                                if (session.gen != sendGeneration) return;
                                session.sendTriggered = true;
                                session.gestureCount++;
                                schedulePostSendVerify(session, attempt + 1, allowRightmost, 200);
                            },
                            () -> {
                                if (session.gen != sendGeneration) return;
                                scheduleSendAttempt(session, attempt + 1);
                            }
                    );
                    return;
                }
            }

            if (micNear) {
                // Mic returned: Discord is likely clearing the EditText after sending. Re-check once after 160ms.
                handler.postDelayed(() -> {
                    if (session.gen != sendGeneration) return;
                    ChatContext c2 = findDiscordChatContext();
                    if (c2.input == null || !inputContainsUrl(c2.input, session.url)) {
                        finishSend(session.gen);
                        return;
                    }
                    if (!session.nudged) {
                        session.nudged = true;
                        nudgeInputText(c2.input, session);
                        scheduleSendAttempt(session, attempt + 1);
                    } else {
                        finishSend(session.gen);
                    }
                }, 160);
                return;
            }

            if (liveSend == null || session.gestureCount >= 2) {
                finishSend(session.gen);
            } else {
                scheduleSendAttempt(session, attempt + 1);
            }
        }, delayMs);
    }

    private void scheduleSendAttempt(SendSession session, int attempt) {
        final long[] delays = new long[] { 65, 110, 150, 200, 260, 340, 440, 560, 700, 880 };
        if (attempt >= delays.length) {
            finishSend(session.gen);
            return;
        }
        handler.postDelayed(() -> {
            if (session.gen != sendGeneration) return;
            ChatContext ctx = findDiscordChatContext();
            if (ctx.root == null || ctx.input == null) {
                scheduleSendAttempt(session, attempt + 1);
                return;
            }

            if (!inputContainsUrl(ctx.input, session.url)) {
                if (session.sendTriggered) {
                    finishSend(session.gen);
                    return;
                }
                if (attempt < 5) {
                    setInputText(ctx.input, session.url, session.kbInitiallyOpen);
                    scheduleSendAttempt(session, attempt + 1);
                } else {
                    finishSend(session.gen);
                }
                return;
            }

            if (session.gestureCount >= 2) {
                finishSend(session.gen);
                return;
            }

            int[] screen = getRealScreenSize();
            Rect inputRect = new Rect();
            Rect composerRect = new Rect();
            Rect tmp = new Rect();
            ctx.input.getBoundsInScreen(inputRect);
            if (inputRect.isEmpty()) {
                scheduleSendAttempt(session, attempt + 1);
                return;
            }

            // Refresh only the live composer bar subtree so newly-mounted Send buttons are never hidden by cache.
            AccessibilityNodeInfo composerRoot = findComposerRoot(ctx.input, inputRect, composerRect);
            refreshSubtree(composerRoot, 0, 6);
            int marginY = dp(72);

            // 1. Prefer an explicitly labeled enabled Send button (never Mic/Voice/Record).
            AccessibilityNodeInfo sendBtn = findLabeledSendButton(ctx.root, composerRoot, inputRect, composerRect, marginY, tmp);
            if (sendBtn != null && sendBtn.isEnabled() && !isMicOrVoiceNode(sendBtn)) {
                triggerSendNode(sendBtn, session, attempt, false);
                return;
            }

            // 2. If Microphone/Voice button is still present near composer, Discord hasn't swapped it to Send yet.
            if (hasMicOrVoiceButtonNearInput(composerRoot, inputRect, composerRect, marginY, screen[0], screen[1], tmp)) {
                if (!session.sendTriggered && (attempt == 1 || attempt == 4 || attempt == 7)) {
                    session.nudged = true;
                    nudgeInputText(ctx.input, session);
                }
                scheduleSendAttempt(session, attempt + 1);
                return;
            }

            // 3. No Mic node present and URL is confirmed in input: check rightmost non-excluded composer button.
            if (!session.sendTriggered && attempt >= 1) {
                AccessibilityNodeInfo rightBtn = findRightmostSendCandidate(ctx.root, composerRoot, inputRect, composerRect, marginY, screen[0], screen[1], tmp);
                if (rightBtn != null && rightBtn.isEnabled() && !isMicOrVoiceNode(rightBtn)) {
                    triggerSendNode(rightBtn, session, attempt, true);
                    return;
                }
            }

            // 4. Never blind-tap fixed coordinates. Nudge input text without opening keyboard to wake Send button.
            if (!session.sendTriggered && (attempt == 2 || attempt == 5)) {
                session.nudged = true;
                nudgeInputText(ctx.input, session);
            }

            if (attempt + 1 < delays.length) {
                scheduleSendAttempt(session, attempt + 1);
            } else {
                if (!session.sendTriggered && session.kbInitiallyOpen && Build.VERSION.SDK_INT >= 30) {
                    ctx.input.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.getId());
                }
                finishSend(session.gen);
            }
        }, delays[attempt]);
    }
}
