package app.cadence;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.text.InputType;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import org.json.*;

public final class Main extends Activity {
  WebView web;
  final PracticeVoice voice=new PracticeVoice(this);
  String export;
  PermissionRequest audioRequest;
  private void settleAudio(boolean ok){
    PermissionRequest req=audioRequest;
    audioRequest=null;
    if(req==null)return;
    if(ok && !isDestroyed() && (HOME+"index.html").equals(web.getUrl()))
      req.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
    else req.deny();
  }
  static final String HOME = "https://appassets.androidplatform.net/";

  @Override
  public void onCreate(Bundle state) {
    super.onCreate(state);
    android.widget.FrameLayout frame = new android.widget.FrameLayout(this);
    frame.setBackgroundColor(0xff26233e);
    web = new WebView(this);
    web.setBackgroundColor(0xfff6f7fc);
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      frame.setOnApplyWindowInsetsListener(
          (v, i) -> {
            android.graphics.Insets a =
                i.getInsets(
                    WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout()
                        | WindowInsets.Type.ime());
            v.setPadding(a.left, a.top, a.right, a.bottom);
            return i;
          });
    }
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    web.setWebChromeClient(new WebChromeClient(){
      @Override public void onPermissionRequest(PermissionRequest request){
        String[] resources=request.getResources();
        if(!("https".equals(request.getOrigin().getScheme()) && "appassets.androidplatform.net".equals(request.getOrigin().getAuthority())) || resources.length!=1 ||
           !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0]) || audioRequest!=null){
          request.deny();return;
        }
        audioRequest=request;
        if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==0)settleAudio(true);
        else requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},84);
      }
      @Override public void onPermissionRequestCanceled(PermissionRequest req){if(req==audioRequest)audioRequest=null;}
    });
    web.setWebViewClient(
        new WebViewClient() {
          @Override
          public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
            return true;
          }

          @Override
          public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
            String path = r.getUrl().toString();
            if((path.equals("https://generativelanguage.googleapis.com/v1beta/auth_tokens") || path.equals("http://127.0.0.1:8769/v1/run")) &&
              ("POST".equals(r.getMethod()) || "OPTIONS".equals(r.getMethod())))return null;
            if ("GET".equals(r.getMethod()) &&
                (path.startsWith("https://geocoding-api.open-meteo.com/v1/search?") ||
                 path.startsWith("https://api.open-meteo.com/v1/forecast?"))) return null;
            if (path.startsWith(HOME)) {
              String f = path.substring(HOME.length());
              if (f.equals("pdf.min.mjs") || f.equals("pdf.worker.min.mjs") || f.matches("[A-Za-z0-9_-]+\\.(js|css|html|woff2|webp)"))
                try {
                  return new WebResourceResponse(
                      f.endsWith(".webp")
                          ? "image/webp"
                          : (f.endsWith(".js") || f.endsWith(".mjs"))
                              ? "application/javascript"
                              : f.endsWith(".css")
                                  ? "text/css"
                                  : f.endsWith(".woff2") ? "font/woff2" : "text/html",
                      "UTF-8",
                      getAssets().open(f));
                } catch (Exception ignored) {
                }
            }
            return new WebResourceResponse(
                "text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
          }
        });
    web.addJavascriptInterface(new Device(), "Device");
    frame.addView(web);
    setContentView(frame);
    web.loadUrl(HOME + "index.html");
    Daily.schedule(this);
    Context app = getApplicationContext();
    Daily.pool.execute(
        () -> {
          for (String key : Daily.accounts(app))
            if (System.currentTimeMillis() - Daily.prefs(app).getLong("attempt:" + key, 0)
                > 86400000L) Daily.sync(app, key);
        });
  }

  @Override
  public void onBackPressed() {
    web.evaluateJavascript(
        "window.backApp ? backApp() : false",
        a -> {
          if (!"true".equals(a)) moveTaskToBack(true);
        });
  }

  @Override
  public void onStop() {
    voice.stop();
    if (web != null) web.evaluateJavascript("if(typeof interviewStudio!=='undefined')interviewStudio.silence()",null);
    super.onStop();
  }

  @Override
  public void onDestroy() {
    voice.close();
    web.destroy();
    super.onDestroy();
  }

  void notifyJS(String v) {
    runOnUiThread(
        () -> {
          if (!isDestroyed())
            web.evaluateJavascript("window.notice && notice(" + JSONObject.quote(v) + ")", null);
        });
  }

  void openFile(int request, Intent intent) {
    runOnUiThread(
        () -> {
          try {
            startActivityForResult(intent, request);
          } catch (Exception e) {
            notifyJS("File picker unavailable");
          }
        });
  }

  @Override
  protected void onActivityResult(int req, int result, Intent data) {
    super.onActivityResult(req, result, data);
    if (result != RESULT_OK || data == null || data.getData() == null) return;
    Uri uri = data.getData();
    if (!"content".equals(uri.getScheme())) return;
    if (req == 4) {
      notifyJS("Adding PDF to your shelf…");
      new Thread(
              () -> {
                try {
                  String id = Shelf.copy(this, uri);
                  openBook(id);
                } catch (Exception e) {
                  notifyJS("Couldn’t copy this PDF. Check free space and the 512 MB limit.");
                }
              })
          .start();
      return;
    }
    new Thread(
            () -> {
              try {
                if (req == 3) {
                  try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    out.write(export.getBytes("UTF-8"));
                  }
                  notifyJS("Backup saved");
                  return;
                }
                try (InputStream in = getContentResolver().openInputStream(uri)) {
                  if(req==7){
                    String encoded=android.util.Base64.encodeToString(Profiles.bytes(in,4*Profiles.MB),android.util.Base64.NO_WRAP);
                    runOnUiThread(()->{if(!isDestroyed())web.evaluateJavascript("interviewTools.imported("+JSONObject.quote(encoded)+")",null);});
                    return;
                  }
                  String text = Profiles.text(in, req == 5 ? 256 * 1024 : 12 * Profiles.MB);
                  if (req == 5) {
                    runOnUiThread(
                        () -> {
                          if (!isDestroyed())
                            web.evaluateJavascript(
                                "acceptSource(" + JSONObject.quote(text) + ")", null);
                        });
                    return;
                  }
                  runOnUiThread(
                      () ->
                          web.evaluateJavascript(
                              "acceptFile(" + JSONObject.quote(text) + "," + req + ")", null));
                }
              } catch (Exception e) {
                notifyJS(
                    req == 7 ? "Choose a text file or PDF under 4 MB." : req == 5
                        ? "Use a source file under 256 KB."
                        : "Couldn’t access file. Use JSON under 12 MB.");
              }
            })
        .start();
  }

  void openBook(String id) {
    runOnUiThread(
        () -> {
          if (isDestroyed() || !Shelf.prefs(this).contains(id)) return;
          startActivity(new Intent(this, Reader.class).putExtra("id", id));
        });
  }

  @Override
  protected void onResume() {
    super.onResume();
    getSystemService(android.app.job.JobScheduler.class).cancel(72);
    Daily.prefs(this).edit().remove("sync.nextcloud.v1").apply();
    if (web != null) web.evaluateJavascript("window.refreshShelf && refreshShelf()", null);
  }

  private String destination(Intent intent) {
    String route=intent.getStringExtra("route");
    return "brief".equals(route)||"contests".equals(route)?route:"";
  }

  @Override protected void onNewIntent(Intent intent) {
    super.onNewIntent(intent);
    setIntent(intent);
    String route=destination(intent);
    if(!route.isEmpty()) web.evaluateJavascript("window.go && go("+JSONObject.quote(route)+")",null);
  }

  @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
    super.onRequestPermissionsResult(code,permissions,results);
    if(code==84)settleAudio(results.length>0 && results[0]==0);
    if(code==83)voice.onPermission(results.length>0&&results[0]==0);
    if(code==99 && (results.length==0||results[0]!=0))notifyJS("Notifications are disabled. Enable them in Android settings.");
  }

  final class Device {
    @JavascriptInterface public void practiceVoice(String action,String id,String value){
      runOnUiThread(()->voice.action(action,id,value));
    }
    private File practiceFile(String key) throws IOException {
      if (!key.matches("cadence-practice-v1-(guest|[0-9a-f]{64})-(active|history|company|loop)"))
        throw new IOException();
      return new File(getFilesDir(),key);
    }

    @JavascriptInterface public String practiceLoad(String key) {
      try { return Profiles.read(practiceFile(key)).optString("value","null"); }
      catch(Exception e){return "null";}
    }

    @JavascriptInterface public boolean practiceSave(String key,String text) {
      try {
        if(text.getBytes("UTF-8").length>12*Profiles.MB)return false;
        Profiles.save(practiceFile(key),new JSONObject().put("value",text));
        return true;
      } catch(Exception e){return false;}
    }

    @JavascriptInterface
    public boolean hasAiKey() {
      return Daily.prefs(Main.this).contains(Tutor.KEY);
    }

    @JavascriptInterface
    public void aiKey(boolean remove) {
      runOnUiThread(
          () -> {
            if (isDestroyed()) return;
            if (remove) {
              Daily.prefs(Main.this).edit().remove(Tutor.KEY).apply();
              web.evaluateJavascript("window.keyChanged && keyChanged()", null);
              return;
            }
            EditText input = new EditText(Main.this);
            input.setSingleLine(true);
            input.setHint("sk-or-…");
            input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
            input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
            input.setImeOptions(
                android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);
            AlertDialog dialog =
                new AlertDialog.Builder(Main.this)
                    .setTitle("OpenRouter API key")
                    .setMessage(
                        "Paste your own key here. Cadence encrypts it on this device with Android"
                            + " Keystore. The key is excluded from backups.")
                    .setView(input)
                    .setNegativeButton("Cancel", null)
                    .setPositiveButton("Save key", null)
                    .create();
            dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            dialog.show();
            dialog
                .getButton(AlertDialog.BUTTON_POSITIVE)
                .setOnClickListener(
                    v -> {
                      String value = input.getText().toString().trim();
                      if (!value.matches("sk-or-[a-zA-Z0-9._-]{12,240}")) {
                        input.setError("Enter an OpenRouter API key beginning with sk-or-");
                        return;
                      }
                      try {
                        Daily.store(Main.this, Tutor.KEY, value);
                        input.setText("");
                        dialog.dismiss();
                        web.evaluateJavascript("window.keyChanged && keyChanged()", null);
                      } catch (Exception e) {
                        input.setError("Couldn’t save this key securely.");
                      }
                    });
          });
    }

    private final java.util.concurrent.atomic.AtomicBoolean inFlight =
        new java.util.concurrent.atomic.AtomicBoolean();

    @JavascriptInterface
    public boolean askAI(String id, String payload) {
      if (!id.matches("[a-z0-9]{1,60}") || !inFlight.compareAndSet(false, true)) return false;
      new Thread(
              () -> {
                String result;
                try {
                  result = Tutor.answer(Daily.readKey(Main.this, Tutor.KEY), payload).toString();
                } catch (Exception e) {
                  result =
                      "{\"error\":\"No response. Check your connection and key, then retry.\"}";
                }
                String js =
                    "window.receiveAI && receiveAI("
                        + JSONObject.quote(id)
                        + ","
                        + JSONObject.quote(result)
                        + ")";
                inFlight.set(false);
                runOnUiThread(
                    () -> {
                      if (!isDestroyed()) web.evaluateJavascript(js, null);
                    });
              },
              "Study chat")
          .start();
      return true;
    }

    @JavascriptInterface
    public void choosePDF() {
      openFile(
          4,
          new Intent(Intent.ACTION_OPEN_DOCUMENT)
              .addCategory(Intent.CATEGORY_OPENABLE)
              .setType("application/pdf"));
    }

    @JavascriptInterface
    public String shelf() {
      return Shelf.list(Main.this);
    }

    @JavascriptInterface
    public void readPDF(String id) {
      openBook(id);
    }

    @JavascriptInterface
    public boolean editPDF(String id, String op, String value) {
      return Shelf.change(Main.this, id, op, value);
    }

    @JavascriptInterface
    public void webNote(String input, int points) {
      new Thread(
              () -> {
                String out;
                try {
                  out = new WebNotes().run(input, points).toString();
                } catch (Exception bad) {
                  out = "{}";
                }
                String js = "window.receiveNote && receiveNote(" + JSONObject.quote(out) + ")";
                runOnUiThread(
                    () -> {
                      if (!isDestroyed()) web.evaluateJavascript(js, null);
                    });
              })
          .start();
    }

    @JavascriptInterface
    public void printArticle() {
      runOnUiThread(() -> {
        if (isFinishing() || isDestroyed()) return;
        android.print.PrintManager manager = getSystemService(android.print.PrintManager.class);
        String title = "Cadence reading";
        if (manager != null) {
          manager.print(title, web.createPrintDocumentAdapter(title), null);
        } else notifyJS("Printing unavailable");
      });
    }

    @JavascriptInterface
    public void browse(String link) {
      Uri u = Uri.parse(link);
      if (!"https".equals(u.getScheme()) || u.getHost() == null) return;
      runOnUiThread(
          () -> {
            try {
              startActivity(new Intent(Intent.ACTION_VIEW, u));
            } catch (Exception e) {
              notifyJS("Browser unavailable");
            }
          });
    }

    JSONObject loaded;

    @JavascriptInterface
    public String load() {
      synchronized (Cloud.lock) {
        try {
          loaded = Cloud.read(Main.this);
          return loaded.toString();
        } catch (Exception e) {
          return "null";
        }
      }
    }

    @JavascriptInterface
    public boolean save(String json) {
      synchronized (Cloud.lock) {
        try {
          if (json.getBytes("UTF-8").length > 10 * Profiles.MB) return false;
          JSONObject input = new JSONObject(json), now = Cloud.read(Main.this);
          JSONObject toWrite = input;
          if (loaded != null && loaded.length() > 0 && !JournalMerge.equal(loaded, now)) {
            JournalMerge m = new JournalMerge();
            toWrite = m.merge(loaded, input, now);
            if (m.conflicts > 0) Profiles.save(new File(getFilesDir(),"sync-conflict"),input);
          }
          Profiles.save(new File(getFilesDir(), "journal"), toWrite);
          loaded = input;
          return true;
        } catch (Exception e) {
          return false;
        }
      }
    }

    @JavascriptInterface
    public String destination() { return Main.this.destination(getIntent()); }

    @JavascriptInterface
    public void alarms(String data,String time,boolean ask) {
      if(ask && Build.VERSION.SDK_INT>=33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)
        runOnUiThread(()->requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},99));
      Alerts.schedule(Main.this,data,time);
    }

    @JavascriptInterface
    public String linkedAccount(){ return Cloud.linked(Main.this); }

    @JavascriptInterface
    public void clearLink(){ Cloud.clear(Main.this); }

    @JavascriptInterface
    public String cadenceSite(){ return BuildConfig.CADENCE_SITE; }

    @JavascriptInterface
    public void exchange(String id,String path,String body){
      Cloud.network.execute(()->{
        String result=Cloud.exchange(getApplicationContext(),path,body);
        runOnUiThread(()->{
          if(!isDestroyed())web.evaluateJavascript("cloudUI.receive("+JSONObject.quote(id)+","+JSONObject.quote(result)+")",null);
        });
      });
    }

    @JavascriptInterface
    public void chooseContext(){
      openFile(7,new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
        .setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/pdf","text/plain","text/markdown"}));
    }

    @JavascriptInterface
    public void choose(int type) {
      if (type == 1 || type == 2 || type == 5 || type == 6)
        openFile(
            type,
            new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("*/*"));
    }

    @JavascriptInterface
    public void caseCsv(String text) {
      if (text == null || text.length() > 65536) return;
      export = text;
      openFile(3, new Intent(Intent.ACTION_CREATE_DOCUMENT)
          .addCategory(Intent.CATEGORY_OPENABLE)
          .setType("text/csv")
          .putExtra(Intent.EXTRA_TITLE, "Cadence-case.csv"));
    }

    @JavascriptInterface
    public void backup(String text) {
      export = text;
      openFile(
          3,
          new Intent(Intent.ACTION_CREATE_DOCUMENT)
              .addCategory(Intent.CATEGORY_OPENABLE)
              .setType("application/json")
              .putExtra(Intent.EXTRA_TITLE, "Cadence-" + java.time.LocalDate.now() + ".json"));
    }

    @JavascriptInterface
    public void copy(String text) {
      runOnUiThread(
          () ->
              getSystemService(ClipboardManager.class)
                  .setPrimaryClip(ClipData.newPlainText("Cadence", text)));
    }

    @JavascriptInterface
    public String status() {
      return Daily.revision + "|" + new JSONObject(Daily.pending).toString();
    }

    @JavascriptInterface
    public boolean add(String key) {
      try {
        if (!key.matches(
            "(LeetCode|Codeforces|AtCoder|CodeChef|GeeksforGeeks|GitHub)~[a-zA-Z0-9_.-]{1,70}"))
          return false;
        Daily.set(Main.this, key, true);
        Daily.schedule(Main.this);
        Daily.sync(getApplicationContext(), key);
        return true;
      } catch (Exception e) {
        return false;
      }
    }

    @JavascriptInterface
    public void refresh(String id) {
      for (String k : Daily.accounts(Main.this))
        if (k.equals(id) || id.equals("*")) Daily.sync(getApplicationContext(), k);
    }

    @JavascriptInterface
    public void remove(String id) {
      if (Daily.accounts(Main.this).contains(id)) Daily.delete(getApplicationContext(), id);
    }

    @JavascriptInterface
    public String index() {
      JSONArray list = new JSONArray();
      for (String key : Daily.accounts(Main.this))
        try {
          JSONObject j = Profiles.read(new File(getFilesDir(), key + ".json"));
          j.put("key", key).put("hasToken", Daily.prefs(Main.this).contains(key));
          if (Daily.prefs(Main.this).getBoolean("failed:" + key, false))
            j.put("error", "Local save failed");
          list.put(j);
        } catch (Exception e) {
          try {
            list.put(new JSONObject().put("key", key).put("error", "Unreadable cache"));
          } catch (Exception ignored) {
          }
        }
      return list.toString();
    }

    @JavascriptInterface
    public String book(String id) {
      if (!id.matches("GitHub~[a-zA-Z0-9_.-]+~[0-9]+")
          || !Daily.accounts(Main.this).contains(id.substring(0, id.lastIndexOf("~")))) return "{}";
      try {
        return Profiles.read(new File(getFilesDir(), id + ".book")).toString();
      } catch (Exception e) {
        return "{}";
      }
    }

    @JavascriptInterface
    public void githubKey(String id) {
      if (!Daily.accounts(Main.this).contains(id) || !id.startsWith("GitHub~")) return;
      runOnUiThread(
          () -> {
            EditText entry = new EditText(Main.this);
            entry.setSingleLine(true);
            entry.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
            entry.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
            AlertDialog d =
                new AlertDialog.Builder(Main.this)
                    .setTitle("Optional private repositories")
                    .setMessage(
                        "Use a fine-grained GitHub token with read-only Contents and Metadata for"
                            + " the repositories you choose. It’s encrypted using Android Keystore."
                            + " Leave blank to remove it. Never enter a password.")
                    .setView(entry)
                    .setNegativeButton("Cancel", null)
                    .setPositiveButton(
                        "Save",
                        (v, i) -> {
                          try {
                            String token = entry.getText().toString().trim();
                            if (!token.isEmpty() && !token.startsWith("github_pat_")) {
                              notifyJS("Use a fine-grained GitHub token");
                              return;
                            }
                            Daily.store(Main.this, id, token);
                            Daily.revision++;
                            Daily.sync(getApplicationContext(), id);
                          } catch (Exception e) {
                            notifyJS("Couldn’t save this token");
                          }
                        })
                    .create();
            d.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            d.show();
          });
    }
  }
}
