package app.cadence;

import java.io.IOException;
import java.util.*;
import org.json.*;

// Three-way merge against the last successful shared snapshot. Missing values are deletions.
final class JournalMerge {
  static final String[] MAPS = {
    "checks",
    "notes",
    "reviews",
    "logs",
    "manual",
    "learn",
    "tracks",
    "saved",
    "ai",
    "journal",
    "minutes",
    "webNotes",
    "designStats",
    "workshop",
    "dsa", "reminders", "briefItems", "briefSettings", "sessions",
    "reading"
  };

  static List<String> keys(JSONObject... all) {
    LinkedHashSet<String> set = new LinkedHashSet<>();
    for (JSONObject obj : all)
      if (obj != null) {
        Iterator<String> i = obj.keys();
        while (i.hasNext()) set.add(i.next());
      }
    return new ArrayList<>(set);
  }

  static JSONObject project(JSONObject in) throws Exception {
    JSONObject out = new JSONObject().put("version", 1);
    if (in.optInt("version") != 1 || in.optJSONArray("tasks") == null)
      throw new IOException("Invalid journal");
    index(in.getJSONArray("tasks"));
    out.put("tasks", in.getJSONArray("tasks"));
    for (String name : MAPS) if (in.has(name)) out.put(name, in.getJSONObject(name));
    for (String name : new String[] {"theme", "quiet", "freeModel"})
      if (in.has(name)) out.put(name, in.get(name));
    return out;
  }

  static void validate(JSONObject in) throws Exception {
    project(in);
    JSONObject reading = in.optJSONObject("reading");
    for (String id : keys(reading)) {
      JSONObject pos = reading.getJSONObject(id);
      if (!id.matches("[0-9a-f]{64}") || pos.optInt("page", 0) < 1)
        throw new IOException("Invalid book");
      if (pos.has("marks")) pos.getJSONArray("marks");
    }
    for (String k : keys(in.optJSONObject("logs"))) in.getJSONObject("logs").getJSONArray(k);
    for (String k : keys(in.optJSONObject("workshop"))) {
      JSONObject w = in.getJSONObject("workshop").getJSONObject(k);
      if (w.has("n") && (!(w.get("n") instanceof Number) || w.optInt("n") < 1))
        throw new IOException("Invalid slider");
    }
    for (String k : MAPS)
      if (Arrays.asList(
              "checks", "notes", "reviews", "logs", "manual", "learn", "tracks", "saved", "ai",
              "journal")
          .contains(k)) in.getJSONObject(k);
    if (in.toString().getBytes("UTF-8").length > 10 * 1024 * 1024)
      throw new IOException("Too large");
  }

  static JSONObject index(JSONArray tasks) throws Exception {
    JSONObject m = new JSONObject();
    for (int i = 0; i < tasks.length(); i++) {
      JSONObject t = tasks.getJSONObject(i);
      String id = t.getString("id");
      if (id.length() == 0
          || m.has(id)
          || !(t.opt("title") instanceof String)
          || !(t.opt("start") instanceof String)
          || !(t.opt("period") instanceof String)) throw new IOException("Invalid task");
      m.put(id, t);
    }
    return m;
  }

  static boolean equal(Object a, Object b) {
    if (a == b) return true;
    if (a == null || b == null) return false;
    if (a instanceof JSONObject && b instanceof JSONObject) {
      JSONObject x = (JSONObject) a, y = (JSONObject) b;
      if (x.length() != y.length()) return false;
      for (String k : keys(x)) if (!equal(x.opt(k), y.opt(k))) return false;
      return true;
    }
    if (a instanceof JSONArray && b instanceof JSONArray) return a.toString().equals(b.toString());
    return a.equals(b);
  }

  static JSONObject obj(Object x) {
    return x instanceof JSONObject ? (JSONObject) x : new JSONObject();
  }

  static JSONObject byId(Object x) throws Exception {
    return x instanceof JSONArray ? index((JSONArray) x) : new JSONObject();
  }

  int conflicts;

  private Object combine(Object b, Object l, Object r, String path, int depth) throws Exception {
    if (depth > 20) throw new IOException("Invalid depth");
    if (equal(l, r) || equal(b, r)) return l;
    if (equal(b, l)) return r;
    if (path.equals("/tasks")) {
      JSONObject result = (JSONObject) combine(byId(b), byId(l), byId(r), "/rows", depth + 1);
      JSONArray a = new JSONArray();
      for (String k : keys(result)) a.put(result.get(k));
      return a;
    }
    if (l instanceof JSONObject && r instanceof JSONObject) {
      JSONObject base = obj(b), left = obj(l), right = obj(r), out = new JSONObject();
      for (String k : keys(left, right, base)) {
        if (k.equals("__proto__") || k.equals("prototype") || k.equals("constructor"))
          throw new IOException("Invalid field");
        Object v = combine(base.opt(k), left.opt(k), right.opt(k), path + "/" + k, depth + 1);
        if (v != null) out.put(k, v);
      }
      return out;
    }
    if (l instanceof JSONArray
        && r instanceof JSONArray
        && (path.endsWith("/marks") || path.startsWith("/logs/"))) {
      JSONObject[] sets = {new JSONObject(), new JSONObject(), new JSONObject()};
      int i = 0;
      for (Object a : new Object[] {b, l, r}) {
        JSONArray ar = a instanceof JSONArray ? (JSONArray) a : new JSONArray();
        for (int j = 0; j < ar.length(); j++) sets[i].put(ar.get(j).toString(), ar.get(j));
        i++;
      }
      JSONObject result = (JSONObject) combine(sets[0], sets[1], sets[2], "/set", depth + 1);
      JSONArray ar = new JSONArray();
      for (String k : keys(result)) ar.put(result.opt(k));
      return ar;
    }
    // Retain the server's outcome on conflicting edits. A local recovery copy is saved by Cloud.
    conflicts++;
    return r;
  }

  JSONObject merge(JSONObject base, JSONObject local, JSONObject remote) throws Exception {
    // A newly installed tablet starts with two placeholder habits. On first pull, use
    // the existing journal's task list if these rows are still completely untouched.
    if (base.length() == 0
        && remote.has("tasks")
        && local.optJSONArray("tasks") != null
        && local.getJSONArray("tasks").length() == 2
        && local.getJSONObject("checks").length() == 0) {
      JSONObject tasks = index(local.getJSONArray("tasks"));
      boolean untouched = true;
      for (String name : new String[] {"Drink water", "Exercise"}) {
        JSONObject row =
            tasks.optJSONObject("default-" + name.toLowerCase(Locale.ROOT).replace(' ', '-'));
        if (row == null
            || row.length() != 5
            || !name.equals(row.optString("title"))
            || !"Habit".equals(row.optString("period"))
            || row.optInt("target") != 1) untouched = false;
      }
      if (untouched) local = new JSONObject(local.toString()).put("tasks", new JSONArray());
    }
    JSONObject out = (JSONObject) combine(base, local, remote, "", 0);
    validate(out);
    return new JSONObject(out.toString());
  }
}
