package app.cadence;

import android.app.job.*;
import android.content.*;
import android.security.keystore.*;
import android.util.Base64;
import java.io.*;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import org.json.*;

public final class Daily extends JobService {
  static final ExecutorService pool = Executors.newSingleThreadExecutor();
  static final Set<String> queued = ConcurrentHashMap.newKeySet();
  static final ConcurrentHashMap<String, String> pending = new ConcurrentHashMap<>();
  static volatile long revision = 1;

  static SharedPreferences prefs(Context c) {
    return c.getSharedPreferences("accounts", 0);
  }

  static Set<String> accounts(Context c) {
    return new TreeSet<>(prefs(c).getStringSet("keys", Collections.emptySet()));
  }

  static synchronized void set(Context c, String key, boolean add) {
    Set<String> all = accounts(c);
    if (add) all.add(key);
    else all.remove(key);
    prefs(c).edit().putStringSet("keys", all).apply();
    revision++;
  }

  static void schedule(Context c) {
    JobScheduler js = c.getSystemService(JobScheduler.class);
    if (accounts(c).isEmpty()) {
      js.cancel(41);
      return;
    }
    if (js.getPendingJob(41) == null)
      js.schedule(
          new JobInfo.Builder(41, new ComponentName(c, Daily.class))
              .setPersisted(true)
              .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
              .setPeriodic(86400000L)
              .build());
  }

  private static SecretKey secret() throws Exception {
    KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
    ks.load(null);
    if (ks.containsAlias("cadence")) return (SecretKey) ks.getKey("cadence", null);
    KeyGenerator g = KeyGenerator.getInstance("AES", "AndroidKeyStore");
    g.init(
        new KeyGenParameterSpec.Builder(
                "cadence", KeyProperties.PURPOSE_DECRYPT | KeyProperties.PURPOSE_ENCRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .build());
    return g.generateKey();
  }

  static void store(Context c, String id, String token) throws Exception {
    if (token.isEmpty()) {
      prefs(c).edit().remove(id).apply();
      return;
    }
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.ENCRYPT_MODE, secret());
    cipher.updateAAD(id.getBytes("UTF-8"));
    String s =
        Base64.encodeToString(cipher.getIV(), 2)
            + "."
            + Base64.encodeToString(cipher.doFinal(token.getBytes("UTF-8")), 2);
    prefs(c).edit().putString(id, s).apply();
  }

  static String readKey(Context c, String id) throws Exception {
    String v = prefs(c).getString(id, "");
    if (v.isEmpty()) return "";
    String[] pair = v.split("\\.");
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(
        Cipher.DECRYPT_MODE, secret(), new GCMParameterSpec(128, Base64.decode(pair[0], 2)));
    cipher.updateAAD(id.getBytes("UTF-8"));
    return new String(cipher.doFinal(Base64.decode(pair[1], 2)), "UTF-8");
  }

  static void sync(Context c, String k) {
    if (!queued.add(k)) return;
    pending.put(k, "Waiting");
    pool.execute(
        () -> {
          try {
            if (!accounts(c).contains(k)) return;
            pending.put(k, "Connecting");
            prefs(c).edit().putLong("attempt:" + k, System.currentTimeMillis()).apply();
            Profiles profile = new Profiles(c.getFilesDir(), k);
            profile.listener = s -> pending.put(k, s);
            try {
              profile.token = readKey(c, k);
              profile.refresh();
            } catch (Exception e) {
              String msg = e.getMessage();
              String safe =
                  msg != null && msg.matches("HTTP \\d+")
                      ? msg
                      : "Check the handle, network or profile access";
              profile.data.put("error", safe);
            }
            if (accounts(c).contains(k)) {
              Profiles.save(new File(c.getFilesDir(), k + ".json"), profile.data);
              prefs(c).edit().remove("failed:" + k).apply();
            }
          } catch (Exception e) {
            prefs(c).edit().putBoolean("failed:" + k, true).apply();
          } finally {
            queued.remove(k);
            pending.remove(k);
            revision++;
          }
        });
  }

  static void delete(Context c, String k) {
    set(c, k, false);
    prefs(c).edit().remove(k).remove("failed:" + k).apply();
    pool.execute(
        () -> {
          File[] files = c.getFilesDir().listFiles();
          if (files != null)
            for (File f : files)
              if (f.getName().startsWith(k + "~") || f.getName().equals(k + ".json")) f.delete();
          revision++;
        });
    schedule(c);
  }

  private volatile boolean stopped;

  @Override
  public boolean onStartJob(JobParameters p) {
    stopped = false;
    for (String k : accounts(this)) sync(getApplicationContext(), k);
    pool.execute(
        () -> {
          if (!stopped) jobFinished(p, false);
        });
    return true;
  }

  @Override
  public boolean onStopJob(JobParameters p) {
    stopped = true;
    return true;
  }
}
