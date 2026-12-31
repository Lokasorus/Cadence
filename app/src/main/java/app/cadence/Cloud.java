package app.cadence;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

public final class Cloud extends JobService {
  static final Object lock = new Object();
  static final String KEY = "sync.nextcloud.v1";
  static final ScheduledExecutorService worker = Executors.newSingleThreadScheduledExecutor();
  static final ExecutorService login = Executors.newSingleThreadExecutor();
  static volatile long epoch, version;
  static volatile String state = "";
  static volatile boolean signing, running;
  static ScheduledFuture<?> future;

  static SharedPreferences prefs(Context c) {
    return c.getSharedPreferences("cloud-v1", 0);
  }

  static boolean signed(Context c) {
    return Daily.prefs(c).contains(KEY);
  }

  static File file(Context c, String s) {
    return new File(c.getFilesDir(), s);
  }

  static JSONObject read(Context c) throws Exception {
    return Profiles.read(file(c, "journal"));
  }

  static void apply(Context c, JSONObject data) throws Exception {
    Profiles.save(file(c, "journal"), data);
    version++;
  }

  static void saveConflict(Context c, JSONObject data) throws Exception {
    Profiles.save(file(c, "sync-conflict"), data);
  }

  static String status(Context c) {
    try {
      return new JSONObject()
          .put("connected", signed(c))
          .put("busy", running || signing)
          .put("status", state)
          .put("owner", prefs(c).getString("owner", ""))
          .put("last", prefs(c).getLong("last", 0))
          .put("revision", version)
          .put("conflict", file(c, "sync-conflict").exists())
          .toString();
    } catch (Exception e) {
      return "{}";
    }
  }

  static class Response {
    int code;
    String body, etag;

    Response(HttpsURLConnection h) throws Exception {
      code = h.getResponseCode();
      etag = h.getHeaderField("ETag");
      body = "";
      if (code == 200)
        try (InputStream in = h.getInputStream()) {
          body = Profiles.text(in, 12 * Profiles.MB);
        }
    }
  }

  static URL safe(String url, URL root) throws Exception {
    URL u = new URI(url).toURL();
    if (!"https".equals(u.getProtocol())
        || u.getHost().isEmpty()
        || u.getUserInfo() != null
        || u.getRef() != null
        || url.contains("\\")
        || (root != null
            && (!u.getHost().equalsIgnoreCase(root.getHost()) || u.getPort() != root.getPort())))
      throw new IOException();
    return u;
  }

  static Response request(URL u, String method, String auth, String data, String tag)
      throws Exception {
    HttpsURLConnection h = (HttpsURLConnection) u.openConnection();
    try {
      h.setInstanceFollowRedirects(false);
      h.setUseCaches(false);
      h.setConnectTimeout(12000);
      h.setReadTimeout(20000);
      h.setRequestMethod(method);
      h.setRequestProperty("User-Agent", "Cadence Labs Android");
      h.setRequestProperty("Accept", "application/json");
      if (auth != null) {
        h.setRequestProperty("Authorization", auth);
        h.setRequestProperty("OCS-APIRequest", "true");
      }
      if (tag != null) h.setRequestProperty("*".equals(tag) ? "If-None-Match" : "If-Match", tag);
      if (data != null) {
        byte[] body = data.getBytes("UTF-8");
        h.setRequestProperty(
            "Content-Type",
            method.equals("PUT") ? "application/json" : "application/x-www-form-urlencoded");
        h.setDoOutput(true);
        h.setFixedLengthStreamingMode(body.length);
        try (OutputStream out = h.getOutputStream()) {
          out.write(body);
        }
      }
      return new Response(h);
    } finally {
      h.disconnect();
    }
  }

  static String header(JSONObject credentials) throws Exception {
    String v = credentials.getString("loginName") + ":" + credentials.getString("appPassword");
    return "Basic " + android.util.Base64.encodeToString(v.getBytes("UTF-8"), 2);
  }

  static void begin(Main a, String address) {
    Context c = a.getApplicationContext();
    if (signing || signed(c)) return;
    final long attempt = ++epoch;
    signing = true;
    state = "Opening secure sign-in…";
    login.execute(
        () -> {
          boolean waiting = false;
          try {
            String base = address.trim().replaceAll("/+$", "");
            URL site = safe(base, null);
            if (site.getQuery() != null) throw new IOException();
            Response start =
                request(safe(base + "/index.php/login/v2", site), "POST", null, "", null);
            JSONObject data = new JSONObject(start.body), poll = data.getJSONObject("poll");
            URL endpoint = safe(poll.getString("endpoint"), site),
                redirect = safe(data.getString("login"), site);
            if (attempt != epoch) return;
            state = "Approve sign-in in your browser, then return here.";
            a.runOnUiThread(
                () -> {
                  if (attempt != epoch || a.isDestroyed()) return;
                  try {
                    a.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(redirect.toString())));
                  } catch (Exception e) {
                    cancel(c);
                    state = "Install a browser to continue.";
                  }
                });
            for (int n = 0; n < 100 && attempt == epoch; n++) {
              Thread.sleep(2500);
              if (attempt != epoch) return;
              Response grant =
                  request(
                      endpoint,
                      "POST",
                      null,
                      "token=" + Profiles.enc(poll.getString("token")),
                      null);
              if (grant.code == 404) continue;
              JSONObject token = new JSONObject(grant.body);
              String server = token.getString("server").replaceAll("/+$", "");
              safe(server, site);
              if (token.getString("appPassword").isEmpty()) throw new IOException();
              Response profile =
                  request(
                      safe(server + "/ocs/v2.php/cloud/user?format=json", site),
                      "GET",
                      header(token),
                      null,
                      null);
              String user =
                  new JSONObject(profile.body)
                      .getJSONObject("ocs")
                      .getJSONObject("data")
                      .getString("id");
              if (user.isEmpty() || user.equals("..") || user.equals(".") || user.contains("/"))
                throw new IOException();
              String owner = user + " @ " + server;
              token.put(
                  "path",
                  server + "/remote.php/dav/files/" + Profiles.enc(user) + "/Cadence-Labs-v1.json");
              if (attempt != epoch) return;
              if (!owner.equals(prefs(c).getString("owner", owner))) {
                state = "This journal is linked to another account. Reconnect its original owner.";
                return;
              }
              waiting = true;
              state = "Confirm the account to enable sync.";
              a.runOnUiThread(
                  () -> {
                    if (attempt != epoch || a.isDestroyed()) {
                      if (attempt == epoch) signing = false;
                      return;
                    }
                    new AlertDialog.Builder(a)
                        .setTitle("Sync with " + owner + "?")
                        .setMessage(
                            "Merge this device’s journal with your private Nextcloud file? Tasks,"
                                + " notes, saved code, progress and reading positions will be"
                                + " visible to your storage provider. API keys and PDF files stay"
                                + " on this device. This installation will be linked to this"
                                + " account.")
                        .setNegativeButton("Cancel", (d, w) -> cancel(c))
                        .setOnCancelListener(d -> cancel(c))
                        .setPositiveButton(
                            "Merge and sync",
                            (d, w) -> {
                              if (attempt != epoch) return;
                              try {
                                prefs(c).edit().putString("owner", owner).commit();
                                Daily.store(c, KEY, token.toString());
                                signing = false;
                                schedule(c);
                                kick(c, 0);
                              } catch (Exception e) {
                                signing = false;
                                state = "Could not save the session.";
                              }
                            })
                        .show();
                  });
              return;
            }
            if (attempt == epoch) state = "Sign-in expired. Try again.";
          } catch (Exception e) {
            if (attempt == epoch)
              state = "Sign-in failed. Check the HTTPS Nextcloud address and network.";
          } finally {
            if (!waiting && attempt == epoch) signing = false;
          }
        });
  }

  static void cancel(Context c) {
    synchronized (lock) {
      epoch++;
      signing = false;
      Daily.prefs(c).edit().remove(KEY).commit();
      state = "Offline only. This journal stays on the device.";
      c.getSystemService(JobScheduler.class).cancel(72);
    }
  }

  static void schedule(Context c) {
    JobScheduler j = c.getSystemService(JobScheduler.class);
    if (signed(c) && j.getPendingJob(72) == null)
      j.schedule(
          new JobInfo.Builder(72, new ComponentName(c, Cloud.class))
              .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
              .setPeriodic(900000)
              .setPersisted(true)
              .build());
  }

  static synchronized void kick(Context context, int delay) {
    Context c = context.getApplicationContext();
    if (!signed(c)) return;
    if (future != null) future.cancel(false);
    if (!running) state = delay == 0 ? "Starting sync…" : "Changes waiting to sync";
    future = worker.schedule(() -> sync(c), delay, TimeUnit.MILLISECONDS);
  }

  public boolean onStartJob(JobParameters p) {
    worker.execute(
        () -> {
          sync(getApplicationContext());
          jobFinished(p, false);
        });
    return true;
  }

  public boolean onStopJob(JobParameters p) {
    return false;
  }

  static JSONObject snapshot(Context c) throws Exception {
    JSONObject doc = JournalMerge.project(read(c));
    JSONObject books = new JSONObject();
    for (String k : Shelf.prefs(c).getAll().keySet())
      if (k.matches("[0-9a-f]{64}")) {
        JSONObject b = Shelf.read(c, k), r = new JSONObject();
        for (String field : new String[] {"page", "last", "marks", "finished"})
          if (b.has(field)) r.put(field, b.get(field));
        if (r.has("last") || r.has("marks") || r.has("finished")) books.put(k, r);
      }
    doc.put("reading", books);
    return doc;
  }

  static void sync(Context c) {
    if (!signed(c)) return;
    long ticket = epoch;
    running = true;
    state = "Checking for changes…";
    try {
      JSONObject cred = new JSONObject(Daily.readKey(c, KEY));
      URL fileUrl = safe(cred.getString("path"), null);
      String auth = header(cred);
      for (int attempt = 0; attempt < 3; attempt++) {
        if (epoch != ticket) return;
        Response r = request(fileUrl, "GET", auth, null, null);
        if (r.code == 401 || r.code == 403) {
          state = "Access denied. Sign out and reconnect.";
          return;
        }
        if (r.code != 200 && r.code != 404) throw new IOException();
        JSONObject base = Profiles.read(file(c, "sync-base"));
        if (r.code == 404 && base.length() > 0) {
          state = "Cloud file missing. Restore it from Nextcloud trash before syncing.";
          return;
        }
        if (r.code == 200 && (r.etag == null || !r.etag.startsWith("\""))) {
          state = "Server lacks a strong ETag. Sync paused.";
          return;
        }
        JSONObject local;
        synchronized (lock) {
          local = snapshot(c);
        }
        JournalMerge.validate(local);
        JSONObject remote = r.code == 404 ? new JSONObject() : new JSONObject(r.body);
        if (r.code == 200) {
          JournalMerge.validate(remote);
          remote = JournalMerge.project(remote);
        }
        JournalMerge merger = new JournalMerge();
        JSONObject merged =
            r.code == 404 ? new JSONObject(local.toString()) : merger.merge(base, local, remote);
        JSONObject reading = merged.optJSONObject("reading");
        if (reading == null) reading = new JSONObject();
        // A missing local PDF is not a deletion of its cloud position.
        JSONObject old = remote.optJSONObject("reading");
        for (String k : JournalMerge.keys(old))
          if (!local.getJSONObject("reading").has(k)) reading.put(k, old.get(k));
        merged.put("reading", reading);
        JournalMerge.validate(merged);
        if (epoch != ticket) return;
        if (!JournalMerge.equal(remote, merged)) {
          Response put =
              request(fileUrl, "PUT", auth, merged.toString(), r.code == 404 ? "*" : r.etag);
          if (put.code == 412 || put.code == 409) continue;
          if (put.code != 201 && put.code != 204 && put.code != 200) throw new IOException();
        }
        synchronized (lock) {
          if (epoch != ticket) return;
          // Rebase edits made while the HTTPS write was in flight onto the acknowledged state.
          JSONObject current = snapshot(c);
          boolean dirty = !JournalMerge.equal(local, current);
          JSONObject pending = dirty ? merger.merge(local, current, merged) : merged;
          reading = pending.optJSONObject("reading");
          JSONObject journal = read(c);
          if (merger.conflicts > 0) saveConflict(c, journal);
          JSONObject next = new JSONObject(pending.toString());
          next.remove("reading");
          for (String k : JournalMerge.keys(journal))
            if (!local.has(k)) next.put(k, journal.get(k));
          if (!JournalMerge.equal(journal, next)) apply(c, next);
          for (String id : JournalMerge.keys(reading))
            if (Shelf.prefs(c).contains(id)) {
              JSONObject b = Shelf.read(c, id), p = reading.getJSONObject(id);
              if (p.optInt("page", 1) != b.optInt("page", 1)) {
                b.remove("zoom");
                b.remove("x");
                b.remove("y");
              }
              for (String k : new String[] {"page", "marks", "last", "finished"})
                if (p.has(k)) b.put(k, p.get(k));
              if (!JournalMerge.equal(Shelf.read(c, id), b)) {
                Shelf.put(c, b);
                version++;
              }
            }
          Profiles.save(file(c, "sync-base"), merged);
          if (dirty) continue;
          prefs(c).edit().putLong("last", System.currentTimeMillis()).apply();
          state =
              merger.conflicts > 0
                  ? "Conflicts found. Cloud values kept. Export the local recovery copy."
                  : "Up to date";
        }
        return;
      }
      state = "Changes detected during sync. Retrying…";
      kick(c, 5500);
    } catch (Exception e) {
      if (ticket == epoch)
        state = "Sync paused. Check server, file and network. Automatic retry enabled.";
    } finally {
      running = false;
    }
  }
}
