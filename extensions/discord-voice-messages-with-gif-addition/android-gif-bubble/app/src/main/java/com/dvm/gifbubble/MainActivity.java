package com.dvm.gifbubble;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.InputType;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.InputStream;

public class MainActivity extends Activity {
    private static final int REQ_IMPORT_JSON = 101;
    private static final int REQ_OVERLAY_PERM = 102;

    private TextView permStatus;
    private TextView autoSendStatus;
    private TextView dataStatus;
    private Button toggleBubbleBtn;
    private EditText urlInput;
    private final Button[] sortBtns = new Button[4];
    private final Button[] packSortBtns = new Button[4];
    private static final String[] SORT_KEYS = {
            PackStorage.SORT_NEWEST,
            PackStorage.SORT_OLDEST,
            PackStorage.SORT_AZ,
            PackStorage.SORT_ZA
    };
    private static final String[] SORT_LABELS = {"Newest", "Oldest", "A-Z", "Z-A"};

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        buildUi();
        refreshStatus();
        new Thread(() -> PackStorage.pruneCacheToLimit(getApplicationContext(), 0L)).start();
    }

    @Override
    protected void onResume() {
        super.onResume();
        refreshStatus();
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private Intent createSystemIntent(String action, Uri data, String category, String type) {
        Intent intent = new Intent();
        intent.setAction(action);
        if (data != null) intent.setData(data);
        if (category != null) intent.addCategory(category);
        if (type != null) intent.setType(type);
        ResolveInfo ri = getPackageManager().resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY);
        if (ri != null && ri.activityInfo != null) {
            intent.setComponent(new ComponentName(ri.activityInfo.packageName, ri.activityInfo.name));
        }
        return intent;
    }

    private GradientDrawable roundedBg(String hex, int radiusDp) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(Color.parseColor(hex));
        d.setCornerRadius(dp(radiusDp));
        return d;
    }

    private Button makeButton(String label, String bgHex) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextColor(Color.WHITE);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setBackground(roundedBg(bgHex, 10));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(46));
        lp.topMargin = dp(8);
        b.setLayoutParams(lp);
        return b;
    }

    private LinearLayout makeCard(String heading) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(14), dp(14), dp(14), dp(14));
        card.setBackground(roundedBg("#2B2D31", 12));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(12);
        card.setLayoutParams(lp);

        TextView h = new TextView(this);
        h.setText(heading);
        h.setTextColor(Color.WHITE);
        h.setTextSize(15f);
        h.setTypeface(Typeface.DEFAULT_BOLD);
        card.addView(h);
        return card;
    }

    private void buildUi() {
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.parseColor("#1E1F22"));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(16), dp(24), dp(16), dp(28));
        scroll.addView(root);

        TextView title = new TextView(this);
        title.setText("GIF Bubble Picker");
        title.setTextColor(Color.WHITE);
        title.setTextSize(22f);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        root.addView(title);

        TextView sub = new TextView(this);
        sub.setText("Floating GIF pack grid over Discord Android. Zero keyboard switching — Gboard stays open.");
        sub.setTextColor(Color.parseColor("#949BA4"));
        sub.setTextSize(13f);
        sub.setPadding(0, dp(4), 0, dp(4));
        root.addView(sub);

        // Card 1: Overlay permission
        LinearLayout c1 = makeCard("1. Overlay Permission");
        permStatus = new TextView(this);
        permStatus.setTextSize(12f);
        permStatus.setPadding(0, dp(4), 0, 0);
        c1.addView(permStatus);

        Button grantBtn = makeButton("Grant 'Display over other apps'", "#383A40");
        grantBtn.setOnClickListener(v -> {
            Intent i = createSystemIntent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName()), null, null);
            startActivityForResult(i, REQ_OVERLAY_PERM);
        });
        c1.addView(grantBtn);
        root.addView(c1);

        // Card 2: 1-Tap Auto-Send Accessibility (zero-polling, Discord only)
        LinearLayout cAuto = makeCard("2. 1-Tap Auto-Send in Discord (Optional)");
        autoSendStatus = new TextView(this);
        autoSendStatus.setTextSize(12f);
        autoSendStatus.setPadding(0, dp(4), 0, 0);
        cAuto.addView(autoSendStatus);

        TextView autoDesc = new TextView(this);
        autoDesc.setText("When enabled, tapping a GIF pastes & sends it straight into your active Discord DM/channel. Scoped only to Discord with zero background polling.");
        autoDesc.setTextColor(Color.parseColor("#949BA4"));
        autoDesc.setTextSize(12f);
        autoDesc.setPadding(0, dp(4), 0, 0);
        cAuto.addView(autoDesc);

        Button autoBtn = makeButton("Enable 'GIF Bubble 1-Tap Auto-Send'", "#383A40");
        autoBtn.setOnClickListener(v -> startActivity(createSystemIntent(Settings.ACTION_ACCESSIBILITY_SETTINGS, null, null, null)));
        cAuto.addView(autoBtn);

        if (Build.VERSION.SDK_INT >= 33) {
            Button restrictBtn = makeButton("Allow Restricted Settings", "#232428");
            restrictBtn.setTextSize(13f);
            restrictBtn.setPadding(dp(12), 0, dp(12), 0);
            restrictBtn.setOnClickListener(v -> {
                Toast.makeText(this, "Tap ⋮ (top-right) -> Allow restricted settings", Toast.LENGTH_LONG).show();
                Intent i = createSystemIntent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + getPackageName()), null, null);
                startActivity(i);
            });
            cAuto.addView(restrictBtn);
        }
        root.addView(cAuto);

        // Card 3: Import & Sync (JSON File / GitHub Gist ID / URL)
        LinearLayout c2 = makeCard("3. Import & Sync GIF Packs");
        dataStatus = new TextView(this);
        dataStatus.setTextColor(Color.parseColor("#949BA4"));
        dataStatus.setTextSize(12f);
        dataStatus.setPadding(0, dp(4), 0, 0);
        c2.addView(dataStatus);

        Button importBtn = makeButton("Import JSON File (imageclipboard-vault)", "#5865F2");
        importBtn.setOnClickListener(v -> {
            Intent i = createSystemIntent(Intent.ACTION_OPEN_DOCUMENT, null, Intent.CATEGORY_OPENABLE, "*/*");
            startActivityForResult(i, REQ_IMPORT_JSON);
        });
        c2.addView(importBtn);

        urlInput = new EditText(this);
        urlInput.setHint("Paste GitHub Gist ID or JSON URL");
        urlInput.setHintTextColor(Color.parseColor("#72767D"));
        urlInput.setTextColor(Color.WHITE);
        urlInput.setTextSize(13f);
        urlInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        urlInput.setPadding(dp(10), dp(10), dp(10), dp(10));
        urlInput.setBackground(roundedBg("#1E1F22", 8));
        urlInput.setText(PackStorage.getSyncUrl(this));
        LinearLayout.LayoutParams ulp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        ulp.topMargin = dp(10);
        urlInput.setLayoutParams(ulp);
        c2.addView(urlInput);

        Button syncBtn = makeButton("Sync from Gist / URL", "#383A40");
        syncBtn.setOnClickListener(v -> syncUrl(syncBtn));
        c2.addView(syncBtn);
        root.addView(c2);

        // Card 4: Sort Order Settings (GIFs & Packs)
        LinearLayout cSort = makeCard("4. Sort Order Settings");
        TextView sortDesc = new TextView(this);
        sortDesc.setText("GIFs inside each pack:");
        sortDesc.setTextColor(Color.parseColor("#949BA4"));
        sortDesc.setTextSize(12f);
        sortDesc.setPadding(0, dp(4), 0, 0);
        cSort.addView(sortDesc);

        LinearLayout sortRow = new LinearLayout(this);
        sortRow.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams rlp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rlp.topMargin = dp(6);
        sortRow.setLayoutParams(rlp);

        for (int i = 0; i < SORT_KEYS.length; i++) {
            final String key = SORT_KEYS[i];
            Button sb = new Button(this);
            sb.setText(SORT_LABELS[i]);
            sb.setAllCaps(false);
            sb.setTextColor(Color.WHITE);
            sb.setTextSize(12f);
            sb.setTypeface(Typeface.DEFAULT_BOLD);
            LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(0, dp(40), 1f);
            if (i > 0) blp.leftMargin = dp(6);
            sb.setLayoutParams(blp);
            sb.setOnClickListener(v -> {
                PackStorage.saveSortOrder(this, key);
                refreshSortButtons();
                notifyOverlayReload();
            });
            sortBtns[i] = sb;
            sortRow.addView(sb);
        }
        cSort.addView(sortRow);

        TextView packSortDesc = new TextView(this);
        packSortDesc.setText("Pack tabs order:");
        packSortDesc.setTextColor(Color.parseColor("#949BA4"));
        packSortDesc.setTextSize(12f);
        packSortDesc.setPadding(0, dp(10), 0, 0);
        cSort.addView(packSortDesc);

        LinearLayout packSortRow = new LinearLayout(this);
        packSortRow.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams prlp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        prlp.topMargin = dp(6);
        packSortRow.setLayoutParams(prlp);

        for (int i = 0; i < SORT_KEYS.length; i++) {
            final String key = SORT_KEYS[i];
            Button pb = new Button(this);
            pb.setText(SORT_LABELS[i]);
            pb.setAllCaps(false);
            pb.setTextColor(Color.WHITE);
            pb.setTextSize(12f);
            pb.setTypeface(Typeface.DEFAULT_BOLD);
            LinearLayout.LayoutParams blp = new LinearLayout.LayoutParams(0, dp(40), 1f);
            if (i > 0) blp.leftMargin = dp(6);
            pb.setLayoutParams(blp);
            pb.setOnClickListener(v -> {
                PackStorage.savePackSortOrder(this, key);
                refreshSortButtons();
                notifyOverlayReload();
            });
            packSortBtns[i] = pb;
            packSortRow.addView(pb);
        }
        cSort.addView(packSortRow);
        root.addView(cSort);

        // Card 5: Floating bubble toggle
        LinearLayout c3 = makeCard("5. Floating Bubble in Discord");
        TextView tip = new TextView(this);
        tip.setText("Tap Start Bubble (or add the 'GIF Bubble' Quick Settings tile in your notification shade to toggle it ON/OFF for 0% idle battery).");
        tip.setTextColor(Color.parseColor("#949BA4"));
        tip.setTextSize(12f);
        tip.setPadding(0, dp(4), 0, 0);
        c3.addView(tip);

        toggleBubbleBtn = makeButton("Start Floating GIF Bubble", "#23A55A");
        toggleBubbleBtn.setOnClickListener(v -> toggleBubble());
        c3.addView(toggleBubbleBtn);
        root.addView(c3);

        setContentView(scroll);
    }

    private void refreshStatus() {
        boolean canDraw = Settings.canDrawOverlays(this);
        permStatus.setText(canDraw ? "Status: Granted" : "Status: Not granted yet");
        permStatus.setTextColor(Color.parseColor(canDraw ? "#23A55A" : "#F0B232"));

        boolean autoOn = DiscordAutoSendService.isConnected();
        autoSendStatus.setText(autoOn ? "Status: Enabled (1-tap instant send)" : "Status: Off (shares URL to Discord)");
        autoSendStatus.setTextColor(Color.parseColor(autoOn ? "#23A55A" : "#949BA4"));

        String json = PackStorage.loadJson(this);
        if (json.isEmpty()) {
            dataStatus.setText("No JSON loaded yet.");
        } else {
            int kb = Math.max(1, json.length() / 1024);
            dataStatus.setText("Loaded saved packs (" + kb + " KB).");
        }

        refreshSortButtons();

        if (BubbleOverlayService.isRunning) {
            toggleBubbleBtn.setText("Stop Floating GIF Bubble");
            toggleBubbleBtn.setBackground(roundedBg("#DA373C", 10));
        } else {
            toggleBubbleBtn.setText("Start Floating GIF Bubble");
            toggleBubbleBtn.setBackground(roundedBg("#23A55A", 10));
        }
    }

    private void refreshSortButtons() {
        String active = PackStorage.getSortOrder(this);
        String activePack = PackStorage.getPackSortOrder(this);
        for (int i = 0; i < SORT_KEYS.length; i++) {
            if (sortBtns[i] != null) {
                boolean sel = SORT_KEYS[i].equals(active);
                sortBtns[i].setBackground(roundedBg(sel ? "#5865F2" : "#383A40", 8));
            }
            if (packSortBtns[i] != null) {
                boolean pSel = SORT_KEYS[i].equals(activePack);
                packSortBtns[i].setBackground(roundedBg(pSel ? "#5865F2" : "#383A40", 8));
            }
        }
    }

    private void toggleBubble() {
        if (BubbleOverlayService.isRunning) {
            Intent stop = new Intent(this, BubbleOverlayService.class);
            stop.setAction(BubbleOverlayService.ACTION_STOP);
            startService(stop);
            toggleBubbleBtn.postDelayed(this::refreshStatus, 250);
            return;
        }
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Please grant 'Display over other apps' first", Toast.LENGTH_LONG).show();
            Intent i = createSystemIntent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName()), null, null);
            startActivityForResult(i, REQ_OVERLAY_PERM);
            return;
        }
        startForegroundService(new Intent(this, BubbleOverlayService.class));
        Toast.makeText(this, "Bubble started! Open Discord Android.", Toast.LENGTH_SHORT).show();
        moveTaskToBack(true);
    }

    private void syncUrl(Button syncBtn) {
        String url = urlInput.getText().toString().trim();
        if (url.isEmpty()) {
            Toast.makeText(this, "Enter a GitHub Gist ID or JSON URL first", Toast.LENGTH_SHORT).show();
            return;
        }
        syncBtn.setEnabled(false);
        syncBtn.setText("Syncing...");
        new Thread(() -> {
            try {
                PackStorage.fetchAndSaveUrl(this, url);
                runOnUiThread(() -> {
                    syncBtn.setEnabled(true);
                    syncBtn.setText("Sync from Gist / URL");
                    notifyOverlayReload();
                    refreshStatus();
                    Toast.makeText(this, "Synced packs successfully!", Toast.LENGTH_SHORT).show();
                });
            } catch (Exception e) {
                runOnUiThread(() -> {
                    syncBtn.setEnabled(true);
                    syncBtn.setText("Sync from Gist / URL");
                    Toast.makeText(this, "Sync failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
                });
            }
        }).start();
    }

    private void notifyOverlayReload() {
        if (BubbleOverlayService.isRunning) {
            Intent i = new Intent(this, BubbleOverlayService.class);
            i.setAction(BubbleOverlayService.ACTION_RELOAD);
            startService(i);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_IMPORT_JSON && resultCode == RESULT_OK && data != null && data.getData() != null) {
            try (InputStream is = getContentResolver().openInputStream(data.getData())) {
                if (is == null) throw new Exception("Unable to open file");
                String content = PackStorage.readStream(is);
                PackStorage.saveJson(this, content);
                notifyOverlayReload();
                refreshStatus();
                Toast.makeText(this, "Imported JSON packs!", Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, "Import failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
            }
        }
        refreshStatus();
    }
}
