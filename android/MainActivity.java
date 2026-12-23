package org.carrotreef.offlinevocab.preview;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;

public final class MainActivity extends Activity {
    private static final int IMPORT = 501, EXPORT = 502;
    private static final int LIMIT = 10 * 1024 * 1024;
    private static final String ORIGIN = "https://offline-vocabulary.invalid/";
    private static final String LOCAL_PAGE = ORIGIN + "study.html";
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean voiceReady;
    private String pendingKind, pendingText;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xffeef3f0);
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v,insets) -> {
                android.graphics.Insets bars = insets.getInsetsIgnoringVisibility(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets ime = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left,bars.top,bars.right,Math.max(bars.bottom,ime.bottom));
                return WindowInsets.CONSUMED;
            });
        } else {
            frame.setFitsSystemWindows(true);
            window.setStatusBarColor(0xffeef3f0);
            window.setNavigationBarColor(0xffeef3f0);
            window.getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        web = new WebView(this);
        frame.addView(web, new FrameLayout.LayoutParams(-1,-1));
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = window.getInsetsController();
            if(c != null)c.setSystemBarsAppearance(
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            frame.post(frame::requestApplyInsets);
        }
        WebView.setWebContentsDebuggingEnabled(false);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setGeolocationEnabled(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return true;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request) {
                return request.isForMainFrame() && "GET".equals(request.getMethod())
                    ? localPageResponse(request.getUrl().toString()) : blocked();
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, String url) {
                return localPageResponse(url);
            }
        });
        // Only the inline, hash-locked local HTML is loaded, never a remote page.
        web.setWebChromeClient(new android.webkit.WebChromeClient() {
            @Override public boolean onJsConfirm(WebView v,String url,String message,android.webkit.JsResult result) {
                if(v!=web||isDestroyed()){result.cancel();return true;}
                android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(MainActivity.this)
                    .setTitle("确认操作").setMessage(message)
                    .setPositiveButton("确认",(d,w)->result.confirm())
                    .setNegativeButton("取消",(d,w)->result.cancel()).create();
                dialog.setOnCancelListener(d->result.cancel());dialog.show();return true;
            }
        });
        web.addJavascriptInterface(new LocalBridge(), "NativeStudy");
        // A stable HTTPS origin is served directly from the APK by the interceptor.
        // No data: navigation, file access, network permission or external fetch is needed.
        web.loadUrl(LOCAL_PAGE);
        tts = new TextToSpeech(this, status -> voiceReady = status == TextToSpeech.SUCCESS);
    }
    private WebResourceResponse localPageResponse(String url) {
        if (!LOCAL_PAGE.equals(url)) return blocked();
        try (InputStream in = getAssets().open("study.html")) {
            byte[] bytes = readLimited(in).getBytes(StandardCharsets.UTF_8);
            java.util.Map<String,String> headers = new java.util.HashMap<>();
            headers.put("Cache-Control", "no-store");
            headers.put("X-Content-Type-Options", "nosniff");
            return new WebResourceResponse("text/html", "UTF-8", 200, "OK", headers,
                new ByteArrayInputStream(bytes));
        } catch (Exception error) {
            return blocked();
        }
    }
    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",
            java.util.Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
    }
    private static String readLimited(InputStream in) throws Exception {
        if(in == null)throw new java.io.IOException();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192]; int n;
        while((n=in.read(buf))!=-1) {
            if(out.size()+n>LIMIT)throw new java.io.IOException("file too large");
            out.write(buf,0,n);
        }
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }
    private void toast(String message) {
        runOnUiThread(() -> Toast.makeText(this,message,Toast.LENGTH_SHORT).show());
    }
    public final class LocalBridge {
        @JavascriptInterface public void pick(String kind) {
            if(!"deck".equals(kind)&&!"backup".equals(kind))return;
            runOnUiThread(() -> {
                if(pendingKind!=null)return;
                pendingKind=kind;
                try {
                    Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    i.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"text/plain","text/tab-separated-values","application/json"});
                    startActivityForResult(i,IMPORT);
                } catch(Exception e){pendingKind=null;toast("没有可用的文件选择器");}
            });
        }
        @JavascriptInterface public void export(String kind, String text) {
            if((!"backup".equals(kind)&&!"csv".equals(kind))||text==null||
              text.getBytes(StandardCharsets.UTF_8).length>LIMIT)return;
            runOnUiThread(() -> {
                if(pendingKind!=null)return;
                pendingKind=kind;pendingText=text;
                try {
                    Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                      .setType("csv".equals(kind)?"text/csv":"application/json");
                    i.putExtra(Intent.EXTRA_TITLE,"csv".equals(kind)?"weak-words.csv":"vocabulary-progress.json");
                    startActivityForResult(i,EXPORT);
                } catch(Exception e){pendingKind=null;pendingText=null;toast("没有可用的导出文件选择器");}
            });
        }
        @JavascriptInterface public void speak(String word,String dialect,boolean slow) {
            if(word==null||word.length()>160||word.length()==0||(!"US".equals(dialect)&&!"UK".equals(dialect)))return;
            runOnUiThread(() -> {
                if(!voiceReady||tts==null){toast("系统英语语音未就绪");return;}
                Locale wanted="UK".equals(dialect)?Locale.UK:Locale.US;
                Set<Voice> voices=tts.getVoices();
                Voice selected=null;
                if(voices!=null)for(Voice voice:voices) {
                    Locale loc=voice.getLocale();
                    if(!voice.isNetworkConnectionRequired() && wanted.getLanguage().equals(loc.getLanguage())
                        && wanted.getCountry().equals(loc.getCountry())) {selected=voice;break;}
                }
                if(selected==null){toast("未找到对应的本地英语语音；不会调用网络语音");return;}
                if(tts.setVoice(selected)!=TextToSpeech.SUCCESS){toast("本地语音不可用");return;}
                tts.setSpeechRate(slow?0.67f:0.92f);
                if(tts.speak(word,TextToSpeech.QUEUE_FLUSH,null,"local-vocabulary")!=TextToSpeech.SUCCESS)
                    toast("语音播放失败");
            });
        }
    }
    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        final String kind=pendingKind, text=pendingText;
        pendingKind=null;pendingText=null;
        if(result!=RESULT_OK||data==null||data.getData()==null)return;
        Uri uri=data.getData();
        if(!"content".equals(uri.getScheme())){toast("仅接受系统文件选择器返回的文件");return;}
        if(request==IMPORT && ("deck".equals(kind)||"backup".equals(kind))) {
            new Thread(() -> {
                try(InputStream stream=getContentResolver().openInputStream(uri)) {
                    final String content=readLimited(stream);
                    runOnUiThread(() -> {
                        if(web!=null&&!isDestroyed()) {
                            final String safe=JSONObject.quote(content).replace("\u2028","\\u2028").replace("\u2029","\\u2029");
                            web.evaluateJavascript("window.StudyFiles && window.StudyFiles.receive("+JSONObject.quote(kind)+","+safe+")",null);
                        }
                    });
                }catch(Exception e){toast("读取失败，文件可能超过限制");}
            },"vocabulary-import").start();
        }
        if(request==EXPORT&&text!=null) {
            new Thread(() -> {
                try(OutputStream output=getContentResolver().openOutputStream(uri,"wt")) {
                    if(output==null)throw new java.io.IOException();
                    output.write(text.getBytes(StandardCharsets.UTF_8));
                    toast("已导出到所选本地文件");
                }catch(Exception e){toast("导出失败");}
            },"vocabulary-export").start();
        }
    }
    @Override public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if(web!=null)web.getRootView().requestApplyInsets();
    }
    @Override protected void onPause() {
        if(tts!=null)tts.stop();
        super.onPause();
    }
    @Override protected void onDestroy() {
        if(tts!=null){tts.stop();tts.shutdown();tts=null;}
        if(web!=null){web.removeJavascriptInterface("NativeStudy");web.destroy();web=null;}
        pendingKind=null;pendingText=null;
        super.onDestroy();
    }
}
