package app.cadence;

import org.json.*;

public class MergeTest {
  static JSONObject task(String id) throws Exception {
    return new JSONObject()
        .put("id", id)
        .put("title", id)
        .put("target", 1)
        .put("start", "2026-12-31")
        .put("period", "Day");
  }

  static JSONObject sample() throws Exception {
    JSONObject j =
        new JSONObject().put("version", 1).put("tasks", new JSONArray().put(task("seed")));
    for (String name : JournalMerge.MAPS) j.put(name, new JSONObject());
    return j;
  }

  static JSONObject copy(JSONObject j) throws Exception {
    return new JSONObject(j.toString());
  }

  static void check(boolean ok) {
    if (!ok) throw new AssertionError();
  }

  public static void main(String[] args) throws Exception {
    JSONObject base = sample(), a = copy(base), b = copy(base);
    a.getJSONArray("tasks").put(task("exercise"));
    b.getJSONArray("tasks").put(task("study"));
    a.getJSONObject("workshop").put("agents", new JSONObject().put("n", 5));
    b.getJSONObject("workshop").put("agents", new JSONObject().put("passed", true));
    a.getJSONObject("notes").put("1", "local note");
    b.getJSONObject("notes").put("2", "remote note");
    String id = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    for (JSONObject dev : new JSONObject[] {a, b})
      dev.getJSONObject("reading")
          .put(
              id,
              new JSONObject().put("page", 4).put("marks", new JSONArray().put(dev == a ? 1 : 3)));
    JournalMerge merger = new JournalMerge();
    JSONObject c = merger.merge(base, a, b);
    check(c.getJSONObject("notes").length() == 2 && c.getJSONArray("tasks").length() == 3);
    check(c.getJSONObject("workshop").getJSONObject("agents").length() == 2);
    check(
        c.getJSONObject("reading").getJSONObject(id).getJSONArray("marks").length() == 2
            && merger.conflicts == 0);
    check(JournalMerge.equal(c, merger.merge(a, a, c)));
    JSONObject newer = copy(a);
    newer.getJSONObject("notes").put("1", "typed while uploading");
    JSONObject rebased = merger.merge(a, newer, c);
    check(
        rebased.getJSONObject("notes").getString("1").equals("typed while uploading")
            && rebased.getJSONObject("notes").length() == 2);
    JSONObject left = copy(c), right = copy(c);
    left.getJSONObject("notes").put("1", "changed on device");
    right.getJSONObject("notes").put("1", "changed on server");
    left.getJSONArray("tasks").remove(0);
    right.getJSONArray("tasks").getJSONObject(1).put("target", 8);
    JSONObject out = merger.merge(c, left, right);
    check(
        out.getJSONObject("notes").getString("1").equals("changed on server")
            && merger.conflicts == 1);
    check(
        out.getJSONArray("tasks").length() == 2
            && out.getJSONArray("tasks").getJSONObject(0).getInt("target") == 8);
    check(!JournalMerge.project(out.put("focusTimer", 123).put("token", "excluded")).has("token"));
    check(!JournalMerge.project(out).has("focusTimer"));
    boolean rejected = false;
    try {
      JournalMerge.validate(
          sample().put("tasks", new JSONArray().put(task("dup")).put(task("dup"))));
    } catch (java.io.IOException expected) {
      rejected = true;
    }
    check(rejected);
    JSONObject first =
        sample()
            .put(
                "tasks",
                new JSONArray()
                    .put(
                        task("default-drink-water")
                            .put("title", "Drink water")
                            .put("period", "Habit"))
                    .put(task("default-exercise").put("title", "Exercise").put("period", "Habit")));
    check(new JournalMerge().merge(new JSONObject(), first, c).getJSONArray("tasks").length() == 3);
    System.out.println(
        "Two-device merge, repeated sync, in-flight edits, deletes, concurrent field conflicts, PDF"
            + " bookmarks, local-only fields and duplicate IDs passed.");
  }
}
