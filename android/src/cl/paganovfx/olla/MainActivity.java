package cl.paganovfx.olla;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.Display;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.io.File;
import java.io.FileOutputStream;

/** Ventana del juego. El juego vive en GitHub y se guarda en el teléfono (sw.js): esta app casi nunca cambia. */
public class MainActivity extends Activity {
    static final String HOST = "razielt2t.github.io", HOME = "https://" + HOST + "/a-la-suerte-de-la-olla/";
    static final String SIN_RED = "<meta name=viewport content='width=device-width'><body style='margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;background:#f6a93b;color:#2b1408;font:bold 22px sans-serif;text-align:center'>La primera vez<br>se necesita internet<a href='" + HOME + "' style='padding:16px 34px;border-radius:99px;background:#2b1408;color:#fff;text-decoration:none'>Reintentar</a>";
    private WebView web;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        // la frecuencia más alta de la pantalla (120 Hz) a la misma resolución
        Display d = getWindowManager().getDefaultDisplay();
        Display.Mode best = d.getMode();
        for (Display.Mode m : d.getSupportedModes())
            if (m.getPhysicalWidth() == best.getPhysicalWidth() && m.getPhysicalHeight() == best.getPhysicalHeight() && m.getRefreshRate() > best.getRefreshRate()) best = m;
        p.preferredDisplayModeId = best.getModeId();
        getWindow().setAttributes(p);
        web = new WebView(this);
        web.setBackgroundColor(0xff000000);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public void share(String text, String png) { enviar(text, png); }
        }, "OllaApp");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost()) && "https".equals(u.getScheme())) return false;
                if ("https".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (RuntimeException e) { }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadDataWithBaseURL(null, SIN_RED, "text/html", "utf-8", null);
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail x) { recreate(); return true; }
        });
        web.loadUrl(HOME);
    }

    private void enviar(String text, String png) {
        try {
            File f = new File(getCacheDir(), "a-la-olla.png");
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(png, Base64.DEFAULT)); }
            Uri u = Uri.parse("content://" + getPackageName() + ".foto/a-la-olla.png");
            Intent i = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(ClipData.newRawUri("", u));
            runOnUiThread(() -> startActivity(Intent.createChooser(i, null)));
        } catch (Exception e) { android.util.Log.w("Olla", "compartir", e); }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.ollaBack&&window.ollaBack())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
    @Override public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
}
