package io.github.emcarlos.ambient;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

/** Shows the published receiver page full screen. The page updates itself, so this app rarely has to. */
public class WallActivity extends Activity {
    private static final String RECEIVER = BuildConfig.BASE_URL + "#/receiver";
    private static final long RETRY_MS = 5000;
    private static final long EXIT_MS = 2500;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private TextView offline;
    private WebView web;
    private final Runnable load = () -> web.loadUrl(RECEIVER);
    private long backAt = -EXIT_MS;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        root = new FrameLayout(this);
        offline = new TextView(this);
        offline.setText(R.string.offline);
        offline.setTextColor(Color.LTGRAY);
        offline.setTextSize(22);
        offline.setGravity(Gravity.CENTER);
        offline.setVisibility(View.GONE);
        root.addView(offline);
        setContentView(root);
        openWeb();
    }

    private void openWeb() {
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.setWebViewClient(new Client());
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        if (Build.VERSION.SDK_INT >= 26) {
            web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
            // Android lightens the focused view when a remote is in use, which turns black into grey on the wall.
            web.setDefaultFocusHighlightEnabled(false);
            root.setDefaultFocusHighlightEnabled(false);
        }
        root.addView(web, 0);
        web.requestFocus();
        load.run();
    }

    private void closeWeb() {
        handler.removeCallbacks(load);
        root.removeView(web);
        web.destroy();
    }

    private final class Client extends WebViewClient {
        private boolean failed;

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri base = Uri.parse(BuildConfig.BASE_URL), to = request.getUrl();
            String path = to.getPath();
            boolean ours = base.getScheme().equals(to.getScheme()) && base.getAuthority().equals(to.getAuthority())
                    && path != null && path.startsWith(base.getPath());
            return !ours;
        }

        @Override
        public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) { failed = false; }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) retry();
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
            if (request.isForMainFrame()) retry();
        }

        private void retry() {
            failed = true;
            web.setVisibility(View.INVISIBLE);
            offline.setVisibility(View.VISIBLE);
            handler.removeCallbacks(load);
            handler.postDelayed(load, RETRY_MS);
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            if (failed) return;
            offline.setVisibility(View.GONE);
            web.setVisibility(View.VISIBLE);
            web.requestFocus();
        }

        /** Android kills the page's process first when memory runs out. Returning true keeps the app alive. */
        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view != web) return true;
            closeWeb();
            openWeb();
            return true;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        // The page listens for Enter, and remotes send their own code for OK.
        if (e.getKeyCode() == KeyEvent.KEYCODE_DPAD_CENTER) {
            return super.dispatchKeyEvent(new KeyEvent(e.getDownTime(), e.getEventTime(), e.getAction(), KeyEvent.KEYCODE_ENTER, e.getRepeatCount()));
        }
        return super.dispatchKeyEvent(e);
    }

    /** One stray press must not end the show. */
    @Override
    public void onBackPressed() {
        long now = android.os.SystemClock.uptimeMillis();
        if (now - backAt < EXIT_MS) { finish(); return; }
        backAt = now;
        Toast.makeText(this, R.string.exit, Toast.LENGTH_SHORT).show();
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) hideBars();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars == null) return;
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    protected void onDestroy() {
        closeWeb();
        super.onDestroy();
    }
}
