package app.cadence;

import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import java.io.*;
import java.security.MessageDigest;
import java.util.*;
import org.json.*;

final class Shelf {
  static SharedPreferences prefs(Context c) {
    return c.getSharedPreferences("shelf", 0);
  }

  static File file(Context c, String id) {
    if (id == null || !id.matches("[a-f0-9]{64}")) throw new IllegalArgumentException();
    return new File(c.getDir("shelf", 0), id + ".pdf");
  }

  static JSONObject read(Context c, String id) throws Exception {
    return new JSONObject(prefs(c).getString(id, "{}"));
  }

  static void put(Context c, JSONObject b) throws Exception {
    prefs(c).edit().putString(b.getString("id"), b.toString()).apply();
  }

  static String list(Context c) {
    JSONArray a = new JSONArray();
    for (Object v : prefs(c).getAll().values())
      try {
        a.put(new JSONObject(v.toString()));
      } catch (Exception ignored) {
      }
    return a.toString();
  }

  static String copy(Context c, Uri uri) throws Exception {
    ContentResolver cr = c.getContentResolver();
    String name = "Book";
    try (Cursor cursor =
        cr.query(uri, new String[] {OpenableColumns.DISPLAY_NAME}, null, null, null)) {
      if (cursor != null && cursor.moveToFirst() && !cursor.isNull(0))
        name = cursor.getString(0).replaceFirst("(?i)\\.pdf$", "");
    } catch (Exception ignored) {
    }
    File tmp = File.createTempFile("import", ".tmp", c.getDir("shelf", 0));
    try {
      MessageDigest digest = MessageDigest.getInstance("SHA-256");
      try (InputStream source = cr.openInputStream(uri);
          OutputStream dest = new BufferedOutputStream(new FileOutputStream(tmp))) {
        if (source == null) throw new IOException();
        byte[] buf = new byte[65536];
        long size = 0;
        int n;
        while ((n = source.read(buf)) != -1) {
          size += n;
          if (size > 512L * 1024 * 1024) throw new IOException("size");
          digest.update(buf, 0, n);
          dest.write(buf, 0, n);
        }
      }
      StringBuilder key = new StringBuilder();
      for (byte b : digest.digest()) key.append(String.format(Locale.ROOT, "%02x", b & 255));
      String id = key.toString();
      File f = file(c, id);
      if (!f.isFile() && !tmp.renameTo(f)) throw new IOException();
      if (!prefs(c).contains(id)) {
        put(
            c,
            new JSONObject()
                .put("id", id)
                .put("title", name)
                .put("page", 1)
                .put("count", 0)
                .put("added", System.currentTimeMillis())
                .put("size", f.length()));
      }
      return id;
    } finally {
      tmp.delete();
    }
  }

  static boolean change(Context c, String id, String op, String value) {
    try {
      if (!prefs(c).contains(id)) return false;
      JSONObject b = read(c, id);
      switch (op) {
        case "remove":
          File f = file(c, id);
          if (f.exists() && !f.delete()) return false;
          prefs(c).edit().remove(id).apply();
          return true;
        case "title":
          if (value.trim().isEmpty() || value.length() > 200) return false;
          b.put("title", value.trim());
          break;
        case "done":
          b.put("finished", !b.optBoolean("finished"));
          break;
        default:
          return false;
      }
      put(c, b);
      return true;
    } catch (Exception e) {
      return false;
    }
  }
}
