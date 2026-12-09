package com.dvm.gifbubble;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Iterator;
import java.util.List;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

public final class PackStorage {
    private static final String PREFS = "gif_bubble_prefs";
    private static final String KEY_SYNC_URL = "sync_url";
    private static final String KEY_SORT_ORDER = "sort_order";
    private static final String KEY_PACK_SORT_ORDER = "pack_sort_order";
    public static final String SORT_NEWEST = "newest";
    public static final String SORT_OLDEST = "oldest";
    public static final String SORT_AZ = "az";
    public static final String SORT_ZA = "za";
    public static final long MAX_CACHE_BYTES = 0L;
    public static final long SOFT_CACHE_BYTES = 0L;
    private static final String FILE_NAME = "packs.json";
    private static final int MAX_BYTES = 10 * 1024 * 1024;

    private static final ThreadPoolExecutor PRUNE_EXECUTOR = new ThreadPoolExecutor(
            0, 1, 0, TimeUnit.MILLISECONDS, new LinkedBlockingQueue<>());

    private PackStorage() {}

    public static void runOnCacheExecutor(Runnable task) {
        if (task != null) PRUNE_EXECUTOR.execute(task);
    }

    public static void saveJson(Context ctx, String json) throws Exception {
        String trimmed = json == null ? "" : json.trim();
        if (!trimmed.isEmpty() && trimmed.charAt(0) == '\uFEFF') {
            trimmed = trimmed.substring(1).trim();
        }
        if (!(trimmed.startsWith("{") || trimmed.startsWith("["))) {
            throw new IllegalArgumentException("File does not look like valid JSON.");
        }
        File file = new File(ctx.getFilesDir(), FILE_NAME);
        try (FileOutputStream fos = new FileOutputStream(file)) {
            fos.write(trimmed.getBytes(StandardCharsets.UTF_8));
        }
    }

    public static String loadJson(Context ctx) {
        File file = new File(ctx.getFilesDir(), FILE_NAME);
        if (!file.exists()) return "";
        try (FileInputStream fis = new FileInputStream(file);
             ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            int n;
            while ((n = fis.read(buf)) > 0) {
                bos.write(buf, 0, n);
            }
            return bos.toString(StandardCharsets.UTF_8.name());
        } catch (Exception e) {
            return "";
        }
    }

    public static String getPacksVersion(Context ctx) {
        File file = new File(ctx.getFilesDir(), FILE_NAME);
        if (!file.exists()) return "0:0";
        return file.lastModified() + ":" + file.length();
    }

    public static String readStream(InputStream is) throws Exception {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
            char[] buf = new char[4096];
            int n;
            int total = 0;
            while ((n = br.read(buf)) > 0) {
                total += n;
                if (total > MAX_BYTES) {
                    throw new IllegalArgumentException("JSON exceeds 10MB limit.");
                }
                sb.append(buf, 0, n);
            }
        }
        return sb.toString();
    }

    public static void saveSyncUrl(Context ctx, String url) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        sp.edit().putString(KEY_SYNC_URL, url == null ? "" : url.trim()).apply();
    }

    public static String getSyncUrl(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return sp.getString(KEY_SYNC_URL, "");
    }

    public static void saveSortOrder(Context ctx, String order) {
        String clean = SORT_NEWEST;
        if (SORT_OLDEST.equals(order) || SORT_AZ.equals(order) || SORT_ZA.equals(order)) {
            clean = order;
        }
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        sp.edit().putString(KEY_SORT_ORDER, clean).apply();
    }

    public static String getSortOrder(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return sp.getString(KEY_SORT_ORDER, SORT_NEWEST);
    }

    public static void savePackSortOrder(Context ctx, String order) {
        String clean = SORT_NEWEST;
        if (SORT_OLDEST.equals(order) || SORT_AZ.equals(order) || SORT_ZA.equals(order)) {
            clean = order;
        }
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        sp.edit().putString(KEY_PACK_SORT_ORDER, clean).apply();
    }

    public static String getPackSortOrder(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return sp.getString(KEY_PACK_SORT_ORDER, SORT_NEWEST);
    }

    public static void saveSendPos(Context ctx, boolean kbOpen, int x, int y) {
        if (x <= 0 || y <= 0) return;
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String prefix = kbOpen ? "send_kb_open_" : "send_kb_closed_";
        sp.edit().putInt(prefix + "x", x).putInt(prefix + "y", y).apply();
    }

    public static int[] getSendPos(Context ctx, boolean kbOpen) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String prefix = kbOpen ? "send_kb_open_" : "send_kb_closed_";
        int x = sp.getInt(prefix + "x", -1);
        int y = sp.getInt(prefix + "y", -1);
        return (x > 0 && y > 0) ? new int[] { x, y } : null;
    }

    private static boolean isHexId(String s) {
        if (s == null || s.length() < 10 || s.length() > 64) return false;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            boolean hex = (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');
            if (!hex) return false;
        }
        return true;
    }

    private static String extractGistId(String input) {
        if (input == null || input.isEmpty()) return null;
        if (!input.contains("://") && isHexId(input)) {
            return input;
        }
        Uri uri = Uri.parse(input);
        if ("gist.github.com".equalsIgnoreCase(uri.getHost())) {
            String path = uri.getPath();
            if (path == null) return null;
            while (path.endsWith("/")) path = path.substring(0, path.length() - 1);
            int slash = path.lastIndexOf('/');
            if (slash >= 0 && slash < path.length() - 1) {
                String candidate = path.substring(slash + 1);
                if (isHexId(candidate)) return candidate;
            }
        }
        return null;
    }

    private static String fetchHttp(String urlStr, boolean isGitHubApi) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setInstanceFollowRedirects(true);
        conn.setConnectTimeout(10000);
        conn.setReadTimeout(15000);
        conn.setRequestMethod("GET");
        conn.setUseCaches(false);
        conn.setRequestProperty("Cache-Control", "no-cache, no-store");
        if (isGitHubApi) {
            conn.setRequestProperty("Accept", "application/vnd.github+json");
            conn.setRequestProperty("User-Agent", "gif-bubble");
        }
        try {
            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) {
                throw new Exception("HTTP " + code);
            }
            return readStream(conn.getInputStream());
        } finally {
            conn.disconnect();
        }
    }

    public static String fetchAndSaveUrl(Context ctx, String rawInput) throws Exception {
        String clean = rawInput == null ? "" : rawInput.trim();
        if (clean.isEmpty()) {
            throw new IllegalArgumentException("Enter a GitHub Gist ID or JSON URL.");
        }
        String gistId = extractGistId(clean);
        String body;
        if (gistId != null) {
            String apiResp = fetchHttp("https://api.github.com/gists/" + gistId, true);
            JSONObject root = new JSONObject(apiResp);
            JSONObject files = root.optJSONObject("files");
            if (files == null || files.length() == 0) {
                throw new Exception("Gist has no files.");
            }
            String chosenKey = null;
            String firstKey = null;
            Iterator<String> keys = files.keys();
            while (keys.hasNext()) {
                String k = keys.next();
                if (firstKey == null) firstKey = k;
                if (k.toLowerCase().endsWith(".json")) {
                    chosenKey = k;
                    break;
                }
            }
            if (chosenKey == null) chosenKey = firstKey;
            JSONObject fileObj = files.optJSONObject(chosenKey);
            if (fileObj == null) {
                throw new Exception("Unable to read Gist file.");
            }
            boolean truncated = fileObj.optBoolean("truncated", false);
            String content = fileObj.optString("content", "");
            if (truncated || content.trim().isEmpty()) {
                String rawUrl = fileObj.optString("raw_url", "");
                if (!rawUrl.startsWith("https://")) throw new Exception("Gist file raw_url invalid.");
                body = fetchHttp(rawUrl, false);
            } else {
                body = content;
            }
        } else {
            if (!clean.startsWith("https://")) {
                throw new IllegalArgumentException("Enter a valid GitHub Gist ID or https:// URL.");
            }
            body = fetchHttp(clean, false);
        }
        saveJson(ctx, body);
        saveSyncUrl(ctx, clean);
        return body;
    }

    private static File[] getWebViewCacheDirs(Context ctx) {
        File dataDir = ctx.getDataDir();
        return new File[] {
                new File(dataDir, "app_webview/Default/Cache"),
                new File(dataDir, "app_webview/Default/Code Cache"),
                new File(dataDir, "app_webview/Default/GPUCache"),
                new File(dataDir, "app_webview/Default/Service Worker"),
                new File(dataDir, "app_webview/Default/Local Storage"),
                new File(dataDir, "app_webview/Default/Session Storage"),
                new File(dataDir, "app_webview/Default/IndexedDB"),
                new File(dataDir, "app_webview/Default/Blob Storage"),
                new File(dataDir, "app_webview/ShaderCache")
        };
    }

    private static File[] getCacheDirs(Context ctx) {
        File[] wv = getWebViewCacheDirs(ctx);
        File[] all = new File[wv.length + 2];
        all[0] = ctx.getCacheDir();
        all[1] = ctx.getCodeCacheDir();
        System.arraycopy(wv, 0, all, 2, wv.length);
        return all;
    }

    private static void collectFiles(File dir, List<File> out) {
        if (dir == null || !dir.exists()) return;
        File[] children = dir.listFiles();
        if (children == null) return;
        for (File f : children) {
            if (f.isDirectory()) {
                collectFiles(f, out);
            } else if (f.isFile()) {
                out.add(f);
            }
        }
    }

    public static long getHttpCacheSizeBytes(Context ctx) {
        File dataDir = ctx.getDataDir();
        File[] httpDirs = new File[] {
                ctx.getCacheDir(),
                new File(dataDir, "app_webview/Default/Cache")
        };
        List<File> files = new ArrayList<>();
        for (File d : httpDirs) {
            collectFiles(d, files);
        }
        long total = 0L;
        for (File f : files) total += f.length();
        return total;
    }

    public static long getCacheSizeBytes(Context ctx) {
        List<File> files = new ArrayList<>();
        for (File d : getCacheDirs(ctx)) {
            collectFiles(d, files);
        }
        long total = 0L;
        for (File f : files) total += f.length();
        return total;
    }

    private static void deleteRecursive(File target) {
        if (target == null || !target.exists()) return;
        if (target.isDirectory()) {
            File[] children = target.listFiles();
            if (children != null) {
                for (File child : children) {
                    deleteRecursive(child);
                }
            }
        }
        //noinspection ResultOfMethodCallIgnored
        target.delete();
    }

    private static void deleteChildrenRecursive(File dir) {
        if (dir == null || !dir.exists() || !dir.isDirectory()) return;
        File[] children = dir.listFiles();
        if (children == null) return;
        for (File child : children) {
            deleteRecursive(child);
        }
    }

    private static long pruneOldestFirst(List<File> files, long totalAll, long target) {
        Collections.sort(files, Comparator.comparingLong(File::lastModified));
        for (File f : files) {
            if (totalAll <= target) break;
            long len = f.length();
            if (f.delete()) {
                totalAll -= len;
            }
        }
        return totalAll;
    }

    // Chromium SimpleCache entry files are "<hex hash>_0" / "_1" / "_s". Only those are removed
    // while the WebView is running; index / index-dir files are never touched so SimpleCache stays
    // healthy instead of corrupting and leaking orphaned files.
    private static boolean isHttpCacheEntryFile(File f) {
        String name = f.getName();
        if (!f.isFile() || name.length() < 12) return false;
        char stream = name.charAt(name.length() - 1);
        if (stream != '0' && stream != '1' && stream != 's') return false;
        int sep = name.length() - 2;
        if (name.charAt(sep) != '_') return false;
        for (int i = 0; i < sep; i++) {
            char c = name.charAt(i);
            boolean hex = (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');
            if (!hex) return false;
        }
        return true;
    }

    private static void collectHttpCacheEntryFiles(File dir, List<File> out) {
        if (dir == null || !dir.exists()) return;
        File[] children = dir.listFiles();
        if (children == null) return;
        for (File f : children) {
            if (f.isDirectory()) {
                collectHttpCacheEntryFiles(f, out);
            } else if (isHttpCacheEntryFile(f)) {
                out.add(f);
            }
        }
    }

    public static boolean pruneCacheToLimit(Context ctx, long maxBytes) {
        long totalAll = getCacheSizeBytes(ctx);
        if (totalAll <= maxBytes) return false;

        if (!BubbleOverlayService.isRunning) {
            if (maxBytes <= 0L) {
                deleteChildrenRecursive(ctx.getCacheDir());
                deleteChildrenRecursive(ctx.getCodeCacheDir());
                for (File dir : getWebViewCacheDirs(ctx)) {
                    deleteRecursive(dir);
                }
            } else {
                long target = (maxBytes * 3L) / 4L;
                List<File> files = new ArrayList<>();
                for (File d : getCacheDirs(ctx)) {
                    collectFiles(d, files);
                }
                pruneOldestFirst(files, totalAll, target);
            }
            return true;
        }

        // While WebView is running, only unlink SimpleCache payload entry files under cacheDir
        // (WebView/Default/HTTP Cache/Cache_Data) and app_webview/Default/Cache — never delete
        // index / index-dir files, which would corrupt SimpleCache and cause rapid cache bloat.
        long target = maxBytes <= 0L ? 0L : (maxBytes * 3L) / 4L;
        List<File> entries = new ArrayList<>();
        collectHttpCacheEntryFiles(ctx.getCacheDir(), entries);
        File wvDefault = new File(ctx.getDataDir(), "app_webview/Default");
        collectHttpCacheEntryFiles(new File(wvDefault, "Cache"), entries);
        collectHttpCacheEntryFiles(new File(wvDefault, "GPUCache"), entries);
        collectHttpCacheEntryFiles(new File(wvDefault, "Code Cache"), entries);
        pruneOldestFirst(entries, totalAll, target);
        return true;
    }

    public static void clearAppCache(Context ctx) {
        deleteChildrenRecursive(ctx.getCacheDir());
        deleteChildrenRecursive(ctx.getCodeCacheDir());
        if (!BubbleOverlayService.isRunning) {
            for (File dir : getWebViewCacheDirs(ctx)) {
                deleteRecursive(dir);
            }
            return;
        }
        List<File> files = new ArrayList<>();
        for (File d : getWebViewCacheDirs(ctx)) {
            collectFiles(d, files);
        }
        for (File f : files) {
            //noinspection ResultOfMethodCallIgnored
            f.delete();
        }
    }
}
