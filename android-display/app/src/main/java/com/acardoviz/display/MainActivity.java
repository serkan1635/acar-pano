package com.acardoviz.display;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

public class MainActivity extends Activity {

    private WebView webView;
    private SharedPreferences prefs;
    private int backPressCount = 0;
    private long lastBackPress = 0;

    private static final String PREFS_NAME = "AcarDisplayPrefs";
    private static final String KEY_SERVER_URL = "server_url";
    private static final String KEY_DISPLAY_TYPE = "display_type";
    private static final String KEY_BRANCH = "branch";
    private static final String KEY_KIOSK_MODE = "kiosk_mode";

    private static final String DEFAULT_URL = "https://akran.aertieakran.net";
    private static final String DEFAULT_TYPE = "doviz";
    private static final String DEFAULT_BRANCH = "merkez";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);

        getWindow().addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD |
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        );

        enterFullScreen();

        setContentView(R.layout.activity_main);
        webView = findViewById(R.id.webview);
        setupWebView();
        loadDisplay();
    }

    private void enterFullScreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.systemBars());
                controller.setSystemBarsBehavior(
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    private void setupWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, int errorCode,
                    String description, String failingUrl) {
                view.loadUrl("about:blank");
                view.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        loadDisplay();
                    }
                }, 5000);
            }
        });

        webView.setWebChromeClient(new WebChromeClient());

        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setScrollBarStyle(View.SCROLLBARS_INSIDE_OVERLAY);
    }

    private void loadDisplay() {
        String serverUrl = prefs.getString(KEY_SERVER_URL, DEFAULT_URL);
        String displayType = prefs.getString(KEY_DISPLAY_TYPE, DEFAULT_TYPE);
        String branch = prefs.getString(KEY_BRANCH, DEFAULT_BRANCH);

        // TV player sayfasi oynatma listesi, heartbeat ve yeniden baglanmayi yonetir.
        String url = serverUrl + "/tv/index.html?server=" + Uri.encode(serverUrl)
            + "&screen=" + Uri.encode(displayType)
            + "&branch=" + Uri.encode(branch);

        webView.loadUrl(url);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enterFullScreen();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        enterFullScreen();
        webView.onResume();
    }

    @Override
    protected void onPause() {
        super.onPause();
        webView.onPause();
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        boolean kioskMode = prefs.getBoolean(KEY_KIOSK_MODE, true);

        if (keyCode == KeyEvent.KEYCODE_BACK) {
            if (kioskMode) {
                long now = System.currentTimeMillis();
                if (now - lastBackPress < 1000) {
                    backPressCount++;
                } else {
                    backPressCount = 1;
                }
                lastBackPress = now;

                if (backPressCount >= 5) {
                    backPressCount = 0;
                    openSettings();
                    return true;
                }

                Toast.makeText(this,
                    "Kiosk modu aktif (" + backPressCount + "/5 ayarlar icin)",
                    Toast.LENGTH_SHORT).show();
                return true;
            } else {
                openSettings();
                return true;
            }
        }

        if (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
            return super.onKeyDown(keyCode, event);
        }

        if (kioskMode) {
            return true;
        }

        return super.onKeyDown(keyCode, event);
    }

    private void openSettings() {
        Intent intent = new Intent(this, SettingsActivity.class);
        startActivity(intent);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == 100) {
            loadDisplay();
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        loadDisplay();
    }
}
