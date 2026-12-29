package app.cadence;

import java.io.*;
import java.net.*;
import java.text.BreakIterator;
import java.util.*;
import org.json.*;
import org.jsoup.Jsoup;
import org.jsoup.nodes.*;

final class WebNotes {
  static void check(URL url) throws Exception {
    String host = url.toURI().getHost();
    if (!"https".equals(url.getProtocol())
        || host == null
        || !host.matches("(?i)[a-z0-9.-]+\\.[a-z]{2,}")
        || url.getUserInfo() != null
        || (url.getPort() != -1 && url.getPort() != 443)
        || host.toLowerCase(Locale.ROOT).endsWith(".local")) throw new IOException();
    for (InetAddress a : InetAddress.getAllByName(host)) {
      byte[] b = a.getAddress();
      if (a.isAnyLocalAddress()
          || a.isLoopbackAddress()
          || a.isLinkLocalAddress()
          || a.isSiteLocalAddress()
          || a.isMulticastAddress()
          || (b.length == 16 && (b[0] & 0xe0) != 0x20)
          || (b.length == 4
              && (b[0] == 0 || (b[0] == 100 && (b[1] & 192) == 64) || (b[0] & 255) >= 224)))
        throw new IOException();
    }
  }

  URL resolved;

  String fetch(String address, boolean json) throws Exception {
    URL url = new URL(address);
    for (int i = 0; i < 5; i++) {
      check(url);
      HttpURLConnection c = (HttpURLConnection) url.openConnection();
      try {
        c.setConnectTimeout(9000);
        c.setReadTimeout(14000);
        c.setInstanceFollowRedirects(false);
        c.setUseCaches(false);
        c.setRequestProperty("User-Agent", "CadenceStudy/1.1 (Android; personal study reader)");
        c.setRequestProperty(
            "Accept", json ? "application/json" : "text/html, application/xhtml+xml, text/plain");
        int status = c.getResponseCode();
        if (status >= 300 && status < 400) {
          url = new URL(url, c.getHeaderField("Location"));
          continue;
        }
        if (status != 200) throw new IOException();
        String mime = String.valueOf(c.getContentType()).toLowerCase(Locale.ROOT);
        if (!json
            && !(mime.startsWith("text/html")
                || mime.startsWith("application/xhtml+xml")
                || mime.startsWith("text/plain"))) throw new IOException();
        resolved = url;
        try (InputStream in = c.getInputStream()) {
          String text = Profiles.text(in, 4 * Profiles.MB);
          if (mime.startsWith("text/plain")) {
            Document doc = Document.createShell(address);
            for (String p : text.split("\\n\\s*\\n")) doc.body().appendElement("p").text(p);
            return doc.html();
          }
          return text;
        }
      } finally {
        c.disconnect();
      }
    }
    throw new IOException();
  }

  String search(String topic) throws Exception {
    String body =
        fetch(
            "https://en.wikipedia.org/w/rest.php/v1/search/page?q="
                + Profiles.enc(topic)
                + "&limit=3",
            true);
    return "https://en.wikipedia.org/wiki/"
        + Profiles.enc(
            new JSONObject(body).getJSONArray("pages").getJSONObject(0).getString("key"));
  }

  static String cut(String t, int n) {
    return t.length() > n ? t.substring(0, n - 1) + "…" : t;
  }

  static JSONObject extract(String html, String address, int limit) throws Exception {
    Document doc = Jsoup.parse(html);
    doc.select(
            "script,style,nav,.toc,#toc,.mw-table-of-contents-container,footer,form,aside,noscript,iframe,table,svg,.mw-editsection,.reference,.reflist,.navbox,.infobox,.sidebar,.advertisement,[hidden]")
        .remove();
    Element root = doc.selectFirst("article");
    if (root == null || root.text().length() < 150) root = doc.selectFirst("main");
    if (root == null || root.text().length() < 150) root = doc.body();
    String title = doc.title();
    if (title.isEmpty())
      title =
          doc.selectFirst("h1") == null ? new URL(address).getHost() : doc.selectFirst("h1").text();
    String heading = "Overview";
    Map<String, List<String>> buckets = new LinkedHashMap<>();
    Set<String> seen = new HashSet<>();
    for (Element el : root.select("h2,h3,p,li")) {
      String s = el.text().replaceAll("\\[\\d+\\]", "").replaceAll("\\s+", " ").trim();
      if (el.tagName().startsWith("h")) {
        if (s.matches("(?i)references|external links|bibliography|see also|further reading")) break;
        heading = cut(s, 85);
        continue;
      }
      if (heading.equalsIgnoreCase("contents")
          || s.length() < 45
          || s.matches(
              "(?i).{0,100}(cookie policy|sign up|log in to|subscribe to|enable javascript).*"))
        continue;
      if (el.tagName().equals("li") && (!el.select("p,ul,ol").isEmpty() || s.length() > 400))
        continue;
      BreakIterator iter = BreakIterator.getSentenceInstance(Locale.ENGLISH);
      iter.setText(s);
      int end = iter.next();
      if (end < 45) end = iter.next();
      String sentence = cut(end < 0 ? s : s.substring(0, end).trim(), 460);
      if (!seen.add(sentence)) continue;
      buckets.computeIfAbsent(heading, k -> new ArrayList<>()).add(sentence);
      if (seen.size() >= 250) break;
    }
    if (seen.isEmpty()) throw new IOException();
    List<String> lines = new ArrayList<>();
    for (int i = 0; i < limit && lines.size() < limit; i++)
      for (Map.Entry<String, List<String>> item : buckets.entrySet()) {
        if (item.getValue().size() > i) lines.add(item.getKey() + "\n" + item.getValue().get(i));
        if (lines.size() >= limit) break;
      }
    return new JSONObject()
        .put("title", cut(title, 160))
        .put("url", address)
        .put("body", String.join("\n\n", lines));
  }

  JSONObject run(String input, int points) throws Exception {
    if (input.length() > 2048 || input.trim().isEmpty()) throw new IOException();
    String address = input.startsWith("https://") ? input : search(input);
    String html = fetch(address, false);
    return extract(html, resolved.toString(), Math.max(1, Math.min(10, points)));
  }
}
