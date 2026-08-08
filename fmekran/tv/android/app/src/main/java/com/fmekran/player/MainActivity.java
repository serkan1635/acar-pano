package com.fmekran.player;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

/**
 * FMEkran Android oynatici: sunucudaki player.html sayfasini tam ekran gosterir.
 * Yayin mantigi sunucudadir; sistem guncellenince APK'yi yeniden derlemek gerekmez.
 */
public class MainActivity extends AppCompatActivity {

    static final String PREFS = "fmekran";
    static final String KEY_SERVER = "server_url";

    private static final int RETRY_DELAY_MS = 10000;

    private WebView webView;
    private TextView statusView;
    private boolean pageLoaded;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemBars();

        webView = findViewById(R.id.webview);
        statusView = findViewById(R.id.status);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                pageLoaded = true;
                statusView.setVisibility(View.GONE);
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                if (!pageLoaded) {
                    showStatus("Sunucuya baglaniliyor...");
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request,
                                        android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) {
                    pageLoaded = false;
                    showStatus("Sunucuya ulasilamiyor. Yeniden deneniyor...\n"
                            + serverUrl() + "\n\nAyarlar icin GERI tusunu basili tutun.");
                    view.postDelayed(MainActivity.this::loadPlayer, RETRY_DELAY_MS);
                }
            }
        });

        loadPlayer();
    }

    private String serverUrl() {
        SharedPreferences prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        String server = prefs.getString(KEY_SERVER, "");
        return server.isEmpty() ? getString(R.string.default_server) : server;
    }

    private void loadPlayer() {
        String server = serverUrl();
        if (server.isEmpty()) {
            startActivity(new Intent(this, SettingsActivity.class));
            return;
        }
        boolean reset = "reset".equals(getIntent().getStringExtra("action"));
        getIntent().removeExtra("action");
        webView.loadUrl(server.replaceAll("/+$", "") + "/player.html" + (reset ? "?reset=1" : ""));
    }

    private void showStatus(String text) {
        statusView.setText(text);
        statusView.setVisibility(View.VISIBLE);
    }

    private void hideSystemBars() {
        View decor = getWindow().getDecorView();
        int flags = View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE;
        decor.setSystemUiVisibility(flags);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        pageLoaded = false;
        loadPlayer();
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemBars();
        if (!serverUrl().isEmpty() && !pageLoaded) {
            loadPlayer();
        }
    }

    /** GERI tusuna basili tutmak ayarlari acar; kisa basmak yayini bozmaz. */
    @Override
    public boolean onKeyLongPress(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK || keyCode == KeyEvent.KEYCODE_MENU) {
            startActivity(new Intent(this, SettingsActivity.class));
            return true;
        }
        return super.onKeyLongPress(keyCode, event);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK || keyCode == KeyEvent.KEYCODE_MENU) {
            event.startTracking();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public boolean onKeyUp(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK || keyCode == KeyEvent.KEYCODE_MENU) {
            Toast.makeText(this, "Ayarlar icin GERI tusunu basili tutun",
                    Toast.LENGTH_SHORT).show();
            return true;
        }
        return super.onKeyUp(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        if (webView != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
