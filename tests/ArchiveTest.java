package app.cadence;

import java.io.*;
import java.util.zip.*;
import org.json.*;

public class ArchiveTest {
  static void add(ZipOutputStream out, String file, String data) throws Exception {
    out.putNextEntry(new ZipEntry("sample-main/" + file));
    out.write(data.getBytes("UTF-8"));
    out.closeEntry();
  }

  public static void main(String[] args) throws Exception {
    File root = java.nio.file.Files.createTempDirectory("cadence-test").toFile();
    Profiles p = new Profiles(root, "GitHub~Sample");
    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    try (ZipOutputStream z = new ZipOutputStream(bytes)) {
      add(z, ".env", "EXCLUDE");
      add(z, "vendor/lib.js", "EXCLUDE");
      add(z, "1.LLMs/probe.py", "api_key='EXCLUDE'\nchain.invoke(text)");
      add(z, "0001-two-sum/0001-two-sum.cpp", "class Solution {}");
      add(z, "docs.ipynb", "{\"cells\":[{\"source\":[\"print(1)\"],\"outputs\":[\"EXCLUDE\"]}]}");
    }
    File f = new File(root, "fixture.book");
    p.archive(
        new ByteArrayInputStream(bytes.toByteArray()),
        new JSONObject().put("name", "Sample/labs"),
        f);
    JSONObject j = Profiles.read(f);
    if (j.toString().contains("EXCLUDE")
        || !j.toString().contains("AI pipelines")
        || !j.toString().contains("print(1)")
        || j.getJSONArray("files").length() != 3
        || p.solved.length() != 1
        || !p.solved.has("LeetCode~two-sum")) throw new AssertionError();
    System.out.println("Offline archive checks passed.");
    for (String path : args) {
      String name = new File(path).getName().replace("__", "/").replace(".zip", "");
      JSONObject item = new JSONObject().put("name", name);
      try (InputStream stream = new FileInputStream(path)) {
        p.archive(stream, item, f);
      }
      System.out.println(
          name
              + ": "
              + item.optInt("files")
              + " source files and "
              + item.optInt("cut")
              + " truncated/skipped");
    }
    System.out.println("Problems indexed: " + p.solved.length());
    f.delete();
    root.delete();
  }
}
