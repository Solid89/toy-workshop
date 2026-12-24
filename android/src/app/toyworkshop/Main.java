package app.toyworkshop;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

/** The whole app: one full-screen page, fed from the files inside the app. The address only exists on this phone; Google set it aside for this use. */
public final class Main extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        if (getResources().getConfiguration().smallestScreenWidthDp >= 600) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_FULL_USER);   // a tablet may be turned
        open();
    }

    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(0xff06262b);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                            // her progress
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new Files());
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private final class Files extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri at = request.getUrl();
            String path = at.getPath();
            if (!HOST.equals(at.getHost()) || path == null || path.contains("..")) return answer(403, "Forbidden", "text/plain", new ByteArrayInputStream(new byte[0]));
            try {
                return answer(200, "OK", type(path), getAssets().open("game" + path));
            } catch (IOException missing) {
                return answer(404, "Not Found", "text/plain", new ByteArrayInputStream(new byte[0]));
            }
        }

        /** Only one kind of link leaves the game: a message to him, which opens her own messages app with the words filled in. */
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri to = request.getUrl();
            if (HOST.equals(to.getHost())) return false;
            if ("sms".equals(to.getScheme())) {
                String link = to.toString();
                int words = link.indexOf("body=");
                Intent message = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:"));
                if (words >= 0) message.putExtra("sms_body", Uri.decode(link.substring(words + 5)));
                try {
                    startActivity(message);
                } catch (ActivityNotFoundException none) {
                    // a tablet without a messages app: the Copy button is right below
                }
            }
            return true;
        }

        /** Short of memory, the system may close the page behind the app; then it opens again, and everything saved is still there. */
        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            view.destroy();
            open();
            return true;
        }
    }

    private static WebResourceResponse answer(int code, String word, String type, InputStream data) {
        return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, code, word, Collections.singletonMap("Cache-Control", "no-store"), data);
    }

    private static String type(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".mp3")) return "audio/mpeg";
        return "application/octet-stream";
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars == null) return;
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** Back closes a window or leaves a room of the game; on the map it puts the app away. */
    @Override public void onBackPressed() {
        web.evaluateJavascript("workshopBack()", new ValueCallback<String>() {
            @Override public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) moveTaskToBack(true);
            }
        });
    }

    @Override protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
