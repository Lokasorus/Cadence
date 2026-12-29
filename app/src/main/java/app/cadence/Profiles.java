package app.cadence;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.*;
import java.util.zip.*;
import org.json.*;

final class Profiles {
  static final int MB = 1024 * 1024;
  final File dir;
  final String platform, user, key;
  final JSONObject data;
  final JSONObject solved;
  String token = "";

  interface Listener {
    void progress(String s);
  }

  Listener listener = s -> {};

  Profiles(File dir, String key) throws Exception {
    if (!key.matches(
        "(LeetCode|Codeforces|AtCoder|CodeChef|GeeksforGeeks|GitHub)~[a-zA-Z0-9_.-]{1,70}"))
      throw new IOException("Invalid account");
    this.dir = dir;
    this.key = key;
    platform = key.split("~")[0];
    user = key.split("~")[1];
    data = read(new File(dir, key + ".json"));
    solved = data.optJSONObject("solves") != null ? data.getJSONObject("solves") : new JSONObject();
    data.put("solves", solved).put("key", key);
  }

  static byte[] bytes(InputStream in, int max) throws IOException {
    ByteArrayOutputStream out = new ByteArrayOutputStream();
    byte[] b = new byte[16384];
    int n;
    while ((n = in.read(b)) != -1) {
      if (out.size() + n > max) throw new IOException("File exceeds size limit");
      out.write(b, 0, n);
    }
    return out.toByteArray();
  }

  static String text(InputStream in, int max) throws IOException {
    return new String(bytes(in, max), StandardCharsets.UTF_8);
  }

  static JSONObject read(File f) throws Exception {
    if (!f.isFile()) return new JSONObject();
    try (InputStream in = new FileInputStream(f)) {
      return new JSONObject(text(in, 32 * MB));
    }
  }

  static void save(File f, JSONObject o) throws Exception {
    File tmp = new File(f + ".tmp");
    try (OutputStream w = new FileOutputStream(tmp)) {
      w.write(o.toString().getBytes(StandardCharsets.UTF_8));
    }
    if (!tmp.renameTo(f)) throw new IOException("Could not save");
  }

  static String enc(String s) throws Exception {
    return URLEncoder.encode(s, "UTF-8").replace("+", "%20");
  }

  HttpURLConnection open(String path, String body) throws Exception {
    URL url = new URL(path);
    for (int hop = 0; hop < 4; hop++) {
      if (!"https".equals(url.getProtocol())) throw new IOException("HTTPS required");
      HttpURLConnection c = (HttpURLConnection) url.openConnection();
      c.setConnectTimeout(12000);
      c.setReadTimeout(24000);
      c.setInstanceFollowRedirects(false);
      c.setRequestProperty(
          "User-Agent",
          "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36"
              + " Cadence/1.0");
      if (url.getHost().equals("api.github.com") && !token.isEmpty())
        c.setRequestProperty("Authorization", "Bearer " + token);
      if (body != null) {
        c.setRequestProperty("Content-Type", "application/json");
        if (url.getHost().equals("leetcode.com"))
          c.setRequestProperty("Referer", "https://leetcode.com/u/" + user + "/");
        c.setDoOutput(true);
        try (OutputStream out = c.getOutputStream()) {
          out.write(body.getBytes(StandardCharsets.UTF_8));
        }
      }
      int code = c.getResponseCode();
      if (code == 200) return c;
      if (code >= 300 && code < 400 && c.getHeaderField("Location") != null && body == null) {
        url = new URL(url, c.getHeaderField("Location"));
        c.disconnect();
        if (url.getHost().equals("www.codechef.com") && url.getProtocol().equals("http"))
          url = new URL("https", "www.codechef.com", url.getFile());
        if (!url.getHost()
            .matches(
                "(api\\.github\\.com|codeload\\.github\\.com|www\\.codechef\\.com|codechef\\.com|codeforces\\.com|kenkoooo\\.com)"))
          throw new IOException("Unexpected redirect");
        continue;
      }
      c.disconnect();
      throw new IOException("HTTP " + code);
    }
    throw new IOException("Redirect limit");
  }

  String get(String path, String body) throws Exception {
    HttpURLConnection c = open(path, body);
    try (InputStream stream = c.getInputStream()) {
      return text(stream, 24 * MB);
    } finally {
      c.disconnect();
    }
  }

  JSONObject problem(String site, String slug, String name, String url, long seconds, String tags)
      throws Exception {
    String id = site + "~" + slug;
    JSONObject p = solved.optJSONObject(id);
    if (p == null) p = new JSONObject();
    if (seconds > p.optLong("at")) p.put("at", seconds);
    if (!tags.isEmpty()) p.put("tags", tags);
    p.put("site", site).put("id", id).put("title", name).put("url", url);
    solved.put(id, p);
    return p;
  }

  void refresh() throws Exception {
    String h = enc(user);
    switch (platform) {
      case "LeetCode":
        {
          String q =
              "query($u:String!){ recentAcSubmissionList(username:$u,limit:20){title titleSlug"
                  + " timestamp} matchedUser(username:$u){submitStats{acSubmissionNum{difficulty"
                  + " count}}}}";
          JSONObject j =
              new JSONObject(
                      get(
                          "https://leetcode.com/graphql/",
                          new JSONObject()
                              .put("query", q)
                              .put("variables", new JSONObject().put("u", user))
                              .toString()))
                  .getJSONObject("data");
          JSONArray stats =
              j.getJSONObject("matchedUser")
                  .getJSONObject("submitStats")
                  .getJSONArray("acSubmissionNum");
          for (int i = 0; i < stats.length(); i++)
            if (stats.getJSONObject(i).getString("difficulty").equals("All"))
              data.put("total", stats.getJSONObject(i).getInt("count"));
          JSONArray a = j.getJSONArray("recentAcSubmissionList");
          for (int i = 0; i < a.length(); i++) {
            JSONObject s = a.getJSONObject(i);
            String id = s.getString("titleSlug");
            problem(
                platform,
                id,
                s.getString("title"),
                "https://leetcode.com/problems/" + id + "/",
                s.optLong("timestamp"),
                "");
          }
          break;
        }
      case "Codeforces":
        {
          int start = 1;
          for (int page = 0; page < 20; page++) {
            if (page > 0) Thread.sleep(2200);
            JSONArray a =
                new JSONObject(
                        get(
                            "https://codeforces.com/api/user.status?handle="
                                + h
                                + "&from="
                                + start
                                + "&count=10000",
                            null))
                    .getJSONArray("result");
            for (int i = 0; i < a.length(); i++) {
              JSONObject s = a.getJSONObject(i);
              if (!"OK".equals(s.optString("verdict"))) continue;
              JSONObject p = s.getJSONObject("problem");
              String contest = p.optString("contestId", ""), ix = p.optString("index");
              String slug = contest + "-" + ix;
              if (contest.isEmpty()) slug += p.getString("name");
              JSONObject item =
                  problem(
                      platform,
                      slug,
                      p.getString("name"),
                      "https://codeforces.com/"
                          + (contest.length() >= 6 ? "gym/" : "contest/")
                          + contest
                          + "/problem/"
                          + ix,
                      s.optLong("creationTimeSeconds"),
                      p.getJSONArray("tags").join(", ").replace("\"", ""));
              if (p.has("rating")) item.put("difficulty", p.optString("rating"));
            }
            if (a.length() < 10000) break;
            start += a.length();
          }
          break;
        }
      case "AtCoder":
        {
          long from = data.optLong("cursor");
          for (int page = 0; page < 80; page++) {
            if (page > 0) Thread.sleep(1200);
            JSONArray a =
                new JSONArray(
                    get(
                        "https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user="
                            + h
                            + "&from_second="
                            + from,
                        null));
            long next = from;
            for (int i = 0; i < a.length(); i++) {
              JSONObject s = a.getJSONObject(i);
              long t = s.getLong("epoch_second");
              next = Math.max(next, t + 1);
              if (!"AC".equals(s.optString("result"))) continue;
              String id = s.getString("problem_id");
              problem(
                  platform,
                  id,
                  id.replace('_', ' ').toUpperCase(Locale.ROOT),
                  "https://atcoder.jp/contests/" + s.getString("contest_id") + "/tasks/" + id,
                  t,
                  "");
            }
            if (next == from) break;
            from = next;
            data.put("cursor", from);
            if (a.length() < 500) break;
          }
          break;
        }
      case "GeeksforGeeks":
        {
          JSONObject obj =
              new JSONObject(
                      get(
                          "https://practiceapi.geeksforgeeks.org/api/vr/user/problems/submissions/",
                          new JSONObject()
                              .put("handle", user)
                              .put("requestType", "getSolvedProblemsList")
                              .toString()))
                  .getJSONObject("result");
          for (Iterator<String> it = obj.keys(); it.hasNext(); ) {
            String level = it.next();
            JSONObject group = obj.getJSONObject(level);
            for (Iterator<String> it2 = group.keys(); it2.hasNext(); ) {
              JSONObject s = group.getJSONObject(it2.next());
              String slug = s.getString("slug");
              long t = 0;
              try {
                t =
                    java.time.LocalDateTime.parse(s.getString("user_subtime").replace(" ", "T"))
                        .toEpochSecond(java.time.ZoneOffset.ofHoursMinutes(5, 30));
              } catch (Exception ignored) {
              }
              problem(
                      platform,
                      slug,
                      s.getString("pname"),
                      "https://www.geeksforgeeks.org/problems/" + slug + "/1",
                      t,
                      "")
                  .put("difficulty", level);
            }
          }
          break;
        }
      case "CodeChef":
        {
          String html = get("https://www.codechef.com/users/" + h, null);
          int pos = html.indexOf("rating-data-section problems-solved");
          if (pos < 0) throw new IOException("Profile format unavailable");
          String body = html.substring(pos, html.indexOf("</section>", pos));
          Matcher m = Pattern.compile("(?is)<p[^>]*>(.*?)</p>").matcher(body);
          while (m.find()) {
            Matcher links =
                Pattern.compile(
                        "(?is)<a"
                            + " [^>]*href=['\"]([^'\"]*/problems/([A-Za-z0-9_]+)[^'\"]*)['\"][^>]*>(.*?)</a>|<span"
                            + " style=['\"][^'\"]*['\"][^>]*>([^<>]+)</span>")
                    .matcher(m.group(1));
            while (links.find()) {
              String n =
                  (links.group(4) == null ? links.group(3) : links.group(4))
                      .replaceAll("<[^>]+>", "")
                      .replace("&amp;", "&")
                      .replace("&#39;", "'")
                      .trim();
              if (n.isEmpty()) continue;
              String id = links.group(2);
              problem(
                  platform,
                  id == null ? n : id,
                  n,
                  id == null
                      ? "https://www.codechef.com/users/" + h
                      : "https://www.codechef.com/problems/" + id,
                  0,
                  "");
            }
          }
          Matcher count = Pattern.compile("Total Problems Solved:\\s*(\\d+)").matcher(body);
          if (count.find()) data.put("total", Integer.parseInt(count.group(1)));
          break;
        }
      case "GitHub":
        github();
        break;
    }
    data.put("updated", System.currentTimeMillis()).remove("error");
  }

  JSONArray pages(String url) throws Exception {
    JSONArray result = new JSONArray();
    for (int page = 1; page <= 100; page++) {
      JSONArray a =
          new JSONArray(
              get(url + (url.contains("?") ? "&" : "?") + "per_page=100&page=" + page, null));
      for (int j = 0; j < a.length(); j++) result.put(a.getJSONObject(j));
      if (a.length() < 100) return result;
    }
    throw new IOException("Profile too large");
  }

  void github() throws Exception {
    String base = "https://api.github.com/", root = base + "users/" + enc(user) + "/";
    if (!token.isEmpty()) {
      if (!new JSONObject(get(base + "user", null)).getString("login").equalsIgnoreCase(user))
        throw new IOException("Account does not match token");
      root = base + "user/";
    }
    JSONArray repos =
        pages(root + "repos" + (token.isEmpty() ? "?type=owner" : "?affiliation=owner"));
    JSONArray stars = pages(root + "starred");
    JSONArray list = new JSONArray();
    Map<String, JSONObject> prev = new HashMap<>();
    JSONArray old = data.optJSONArray("repos");
    if (old != null)
      for (int i = 0; i < old.length(); i++)
        prev.put(old.getJSONObject(i).getString("name"), old.getJSONObject(i));
    int missed = 0;
    for (int i = 0; i < repos.length() + stars.length(); i++) {
      if (Thread.currentThread().isInterrupted()) throw new InterruptedException();
      boolean star = i >= repos.length();
      JSONObject r = star ? stars.getJSONObject(i - repos.length()) : repos.getJSONObject(i);
      String name = r.getString("full_name");
      if (!name.matches("[\\w.-]+/[\\w.-]+")) continue;
      String id = key + "~" + r.getLong("id");
      JSONObject item =
          new JSONObject()
              .put("name", name)
              .put("rid", id)
              .put("star", star)
              .put("language", r.isNull("language") ? "" : r.optString("language"))
              .put("desc", r.isNull("description") ? "" : r.optString("description"))
              .put("branch", r.getString("default_branch"))
              .put("pushed", r.optString("pushed_at"))
              .put("private", r.optBoolean("private"));
      if (!star) {
        listener.progress("Reading " + name + " · " + (i + 1) + "/" + repos.length());
        JSONObject before = prev.get(name);
        File snapshot = new File(dir, id + ".book");
        if (before != null
            && before.optString("pushed").equals(item.optString("pushed"))
            && snapshot.isFile()
            && !before.has("issue")) {
          item = before;
        } else if (r.optLong("size") > 100000) {
          item.put("issue", "Over 100 MB · open on GitHub");
          missed++;
        } else if (r.optLong("size") == 0) item.put("files", 0);
        else
          try {
            String url =
                r.optBoolean("private")
                    ? base + "repos/" + name + "/zipball"
                    : "https://codeload.github.com/"
                        + name
                        + "/zip/refs/heads/"
                        + enc(r.getString("default_branch")).replace("%2F", "/");
            HttpURLConnection c = open(url, null);
            try (InputStream in = c.getInputStream()) {
              archive(in, item, snapshot);
            } finally {
              c.disconnect();
            }
          } catch (Exception e) {
            item.put(
                "issue", snapshot.exists() ? "Refresh failed · saved copy" : "Archive unavailable");
            missed++;
          }
      }
      list.put(item);
    }
    data.put("repos", list).put("missed", missed);
    File[] cache = dir.listFiles();
    if (cache != null)
      for (File f : cache)
        if (f.getName().startsWith(key + "~") && f.getName().endsWith(".book")) {
          boolean keep = false;
          for (int i = 0; i < list.length(); i++)
            if ((list.getJSONObject(i).getString("rid") + ".book").equals(f.getName())
                && !list.getJSONObject(i).optBoolean("star")) keep = true;
          if (!keep) f.delete();
        }
  }

  static final Pattern SKIP =
      Pattern.compile(
          "(?i)(^|/)(\\.[^/]+|node_modules|dist|out|build|vendor|target|venv|env|__pycache__|coverage|[^/]*_files|credentials[^/]*|secrets?[^/]*|[^/]*lock[^/]*\\.json|[^/]*\\.min\\.js)(/|$)");
  static final Pattern SOURCE =
      Pattern.compile(
          "(?i).+\\.(js|jsx|ts|tsx|mjs|cjs|py|ipynb|java|cpp|c|h|hpp|go|rs|rb|php|kt|cs|dart|sql|swift|vue|svelte|html|md|mdx|yaml|yml|toml|gradle|sh|scala|r|txt)$|(?i)(.*/)?(Dockerfile|package.json|tsconfig.json|pom.xml|Makefile)");
  static final Pattern LEET =
      Pattern.compile(
          "(?i)(?:^|/)([0-9]{1,5})[-."
              + " ]+([a-z0-9-]+)(?:/[^/]+)?\\.(cpp|java|py|js|ts|sql|c|go|rs|kt|md)$");

  static String clean(String s) {
    return s.replaceAll(
        "(?im)^.*(?:password\\s*[:=]|api.?key\\s*[:=]|secret\\s*[:=]|token\\s*[:=]|-----BEGIN"
            + " .*PRIVATE"
            + " KEY|mongodb(\\+srv)?://|postgres(ql)?://|gh[pousr]_|github_pat_|sk-[\\w-]{18}|AKIA[A-Z0-9]{16}).*$",
        "[sensitive line omitted]");
  }

  void archive(InputStream in, JSONObject item, File dest) throws Exception {
    JSONArray files = new JSONArray();
    int total = 0, scanned = 0, cut = 0, stored = 0;
    Map<String, Integer> languages = new HashMap<>();
    try (ZipInputStream z = new ZipInputStream(new BufferedInputStream(in))) {
      ZipEntry e;
      byte[] buf = new byte[16384];
      while ((e = z.getNextEntry()) != null) {
        if (Thread.currentThread().isInterrupted()) throw new InterruptedException();
        if (e.isDirectory()) continue;
        String p = e.getName().replaceFirst("^[^/]+/", "");
        boolean include =
            !SKIP.matcher(p).find() && SOURCE.matcher(p).matches() && p.length() < 420;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        int n, len = 0;
        while ((n = z.read(buf)) != -1) {
          len += n;
          total += n;
          if (total > 180 * MB) throw new IOException("Archive limit");
          if (include && len <= 600000) out.write(buf, 0, n);
        }
        if (!include) continue;
        scanned++;
        if (len > 600000 || stored > 5 * MB || files.length() >= 2000) {
          cut++;
          continue;
        }
        String s = out.toString("UTF-8");
        if (s.indexOf(0) >= 0) continue;
        if (p.endsWith(".ipynb")) {
          try {
            JSONArray cells = new JSONObject(s).getJSONArray("cells");
            StringBuilder b = new StringBuilder();
            for (int m = 0; m < cells.length(); m++) {
              JSONObject cell = cells.getJSONObject(m);
              JSONArray lines = cell.optJSONArray("source");
              if (lines != null)
                for (int l = 0; l < lines.length(); l++) b.append(lines.optString(l));
              else b.append(cell.optString("source"));
              b.append("\n\n");
            }
            s = b.toString();
          } catch (Exception bad) {
            cut++;
            continue;
          }
        }
        s = clean(s);
        String ext = p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        if (ext.contains("/")) ext = "config";
        languages.put(ext, languages.getOrDefault(ext, 0) + 1);
        if (p.toLowerCase(Locale.ROOT)
            .matches(
                ".*(leetcode|codeforces|atcoder|codechef|geeksforgeeks|competitive|solutions|problems|/gfg/).*"))
          item.put("practice", true);
        Matcher lc = LEET.matcher(p);
        if (lc.find()
            && ((p.toLowerCase(Locale.ROOT).contains("leetcode")
                    || p.matches(".*[0-9]{4}-[a-z0-9-]+/.*"))
                || item.getString("name")
                    .replaceFirst("^[^/]+/", "")
                    .toLowerCase(Locale.ROOT)
                    .contains("leetcode"))) {
          String slug = lc.group(2).toLowerCase(Locale.ROOT);
          JSONObject q =
              problem(
                  "LeetCode",
                  slug,
                  slug.replace('-', ' '),
                  "https://leetcode.com/problems/" + slug + "/",
                  0,
                  "");
          if (!ext.equals("md") && s.length() < 60000)
            q.put("code", s).put("lang", ext).put("source", item.optString("name") + " / " + p);
          if (ext.equals("md")) {
            Matcher level = Pattern.compile("(?i)>(Easy|Medium|Hard)<").matcher(s);
            if (level.find()) q.put("difficulty", level.group(1));
          }
        }
        int lines = s.split("\n", -1).length;
        if (s.length() > 80000) {
          s = s.substring(0, 80000);
          cut++;
        }
        stored += s.length();
        JSONArray detected = new JSONArray();
        String[] keys = {
          "HTTP routing",
          "Data storage",
          "UI components",
          "Network requests",
          "AI pipelines",
          "Data retrieval",
          "Tests",
          "SQL queries",
          "Concurrency",
          "File I/O"
        };
        String[] signals = {
          "router\\.|app\\.(get|post|use|put|delete|patch)\\(",
          "mongoose|prisma|findOne\\(|findById\\(",
          "useState|useEffect|className=",
          "fetch\\(|axios\\.|requests\\.",
          "ChatPromptTemplate|Runnable|StateGraph|\\.invoke\\(",
          "Retriever|as_retriever|similarity_search|Embeddings",
          "describe\\(|@Test|def test_|assertEquals",
          "SELECT |INSERT INTO |CREATE TABLE ",
          "await |async |synchronized|Thread\\(",
          "readFile|writeFile|open\\(|FileInputStream"
        };
        for (int i = 0; i < signals.length; i++) {
          Matcher marker = Pattern.compile(signals[i]).matcher(s);
          if (marker.find())
            detected.put(keys[i] + " · L" + s.substring(0, marker.start()).split("\n", -1).length);
        }
        files.put(
            new JSONObject()
                .put("signals", detected)
                .put("path", p)
                .put("body", s)
                .put("lines", lines));
      }
    }
    item.put("files", files.length())
        .put("scanned", scanned)
        .put("cut", cut)
        .put("langs", new JSONObject(languages));
    save(dest, new JSONObject().put("files", files));
  }
}
