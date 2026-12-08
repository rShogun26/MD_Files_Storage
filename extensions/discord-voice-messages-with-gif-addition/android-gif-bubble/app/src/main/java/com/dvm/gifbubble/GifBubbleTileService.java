package com.dvm.gifbubble;

import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

public class GifBubbleTileService extends TileService {
    @Override
    public void onStartListening() {
        super.onStartListening();
        updateTile();
    }

    @Override
    public void onClick() {
        super.onClick();
        if (BubbleOverlayService.isRunning) {
            Intent stop = new Intent(this, BubbleOverlayService.class);
            stop.setAction(BubbleOverlayService.ACTION_STOP);
            startService(stop);
            setTileActive(false);
        } else if (Settings.canDrawOverlays(this)) {
            startForegroundService(new Intent(this, BubbleOverlayService.class));
            setTileActive(true);
        } else {
            Intent open = new Intent(this, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (Build.VERSION.SDK_INT >= 34) {
                PendingIntent pi = PendingIntent.getActivity(
                        this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
                startActivityAndCollapse(pi);
            } else {
                startActivityAndCollapse(open);
            }
            return;
        }
    }

    private void updateTile() {
        setTileActive(BubbleOverlayService.isRunning);
    }

    private void setTileActive(boolean active) {
        Tile tile = getQsTile();
        if (tile == null) return;
        tile.setState(active ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE);
        tile.setLabel("GIF Bubble");
        tile.updateTile();
    }
}
