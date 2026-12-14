package com.antigem.emberfall;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

/**
 * Emberfall Legends — offline host.
 *
 * The whole game (HTML, CSS, JS) ships in assets/www. There is no network permission and
 * nothing is fetched at runtime. The WebView is only a canvas and a save container.
 */
public class MainActivity extends Activity {

    private static final String TAG = "Emberfall";
    private static final String START_URL = "file:///android_asset/www/index.html";

    private FrameLayout root;
    private WebView web;
    private long lastBackAt;
    private int safeTop;
    private int safeBottom;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#07050c"));
        setContentView(root);

        buildWebView();
        buildInsets();

        boolean restored = false;
        if (savedInstanceState != null) {
            try {
                restored = web.restoreState(savedInstanceState) != null;
            } catch (RuntimeException ignored) {
                restored = false;
            }
        }
        if (!restored) web.loadUrl(START_URL);

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        goImmersive();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void buildWebView() {
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#07050c"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHorizontalScrollBarEnabled(false);
        web.setVerticalScrollBarEnabled(false);
        web.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setGeolocationEnabled(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl() == null ? "" : request.getUrl().toString();
                // The game is self-contained: keep asset navigation, block everything else.
                return !url.startsWith("file:///android_asset/www/");
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                applySafeInsets();
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                toast("The game view restarted. Your save is safe.");
                rebuildWebView();
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                android.util.Log.d(TAG, "js: " + message.message()
                        + " @" + message.lineNumber());
                return true;
            }
        });

        root.addView(web);
    }

    private void rebuildWebView() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        buildWebView();
        applySafeInsets();
        web.loadUrl(START_URL);
    }

    /** Feed display-cutout insets into the page so the HUD clears notches and gesture bars. */
    private void buildInsets() {
        final float density = getResources().getDisplayMetrics().density;
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int top;
            int bottom;
            if (Build.VERSION.SDK_INT >= 30) {
                top = insets.getInsets(WindowInsets.Type.displayCutout()).top;
                bottom = 0;
            } else {
                top = insets.getSystemWindowInsetTop();
                bottom = 0;
            }
            safeTop = Math.max((int) (6 * density), top);
            safeBottom = Math.max((int) (4 * density), bottom);
            applySafeInsets();
            return insets;
        });
    }

    private void applySafeInsets() {
        if (web == null) return;
        final float density = getResources().getDisplayMetrics().density;
        int top = safeTop > 0 ? safeTop : (int) (6 * density);
        int bottom = safeBottom > 0 ? safeBottom : (int) (4 * density);
        String js = "(function(){var r=document.documentElement;"
                + "r.style.setProperty('--safe-t','" + top + "px');"
                + "r.style.setProperty('--safe-b','" + bottom + "px');})()";
        web.evaluateJavascript(js, null);
    }

    // ---------------------------------------------------------------- lifecycle

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.resumeTimers();
            web.evaluateJavascript(
                    "window.emberfallResume?window.emberfallResume():0", null);
        }
        goImmersive();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) {
            web.evaluateJavascript(
                    "window.emberfallPause?window.emberfallPause():0", null);
            web.onPause();
            web.pauseTimers();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) web.saveState(outState);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (web == null) {
            super.onBackPressed();
            return;
        }
        web.evaluateJavascript(
                "(function(){try{return window.emberfallBack?window.emberfallBack():false}"
                        + "catch(e){return false}})()",
                value -> {
                    if ("true".equals(value)) return;
                    long now = System.currentTimeMillis();
                    if (now - lastBackAt < 2000) {
                        finish();
                    } else {
                        lastBackAt = now;
                        toast("Press back again to leave Emberfall");
                    }
                });
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) goImmersive();
    }

    private void goImmersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    private void toast(String text) {
        Toast.makeText(this, text, Toast.LENGTH_SHORT).show();
    }
}
