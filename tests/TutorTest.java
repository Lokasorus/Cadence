package app.cadence;

import java.io.IOException;
import org.json.*;

public final class TutorTest {
  static void check(boolean condition) {
    if (!condition) throw new AssertionError();
  }

  public static void main(String[] args) throws Exception {
    JSONObject request =
        new JSONObject()
            .put("model", 0)
            .put("context", "int x = 2;")
            .put("turns", new JSONArray().put("Trace").put("Here").put("Why?"));
    for (int i = 0; i < 3; i++) {
      JSONObject result = Tutor.payload(request.put("model", i));
      check(
          result.getString("model").endsWith(":free")
              || result.getString("model").equals("openrouter/free"));
      JSONArray messages = result.getJSONArray("messages");
      check(
          messages.length() == 4
              && messages.getJSONObject(1).getString("content").contains("int x = 2;")
              && messages.getJSONObject(2).getString("role").equals("assistant"));
    }
    for (int i : new int[] {-1, 3, 10}) {
      try {
        Tutor.payload(request.put("model", i));
        throw new AssertionError();
      } catch (IOException expected) {
      }
    }
    try {
      Tutor.payload(request.put("model", 0).put("context", "a".repeat(16001)));
      throw new AssertionError();
    } catch (IOException expected) {
    }
    check(Tutor.answer("", "{}").has("error"));
    for (int status : new int[] {401, 402, 403, 429, 404, 500, 503})
      check(Tutor.parse(status, "").has("error"));
    check(Tutor.parse(200, "{\"error\":{\"code\":429}}").getString("error").contains("quota"));
    check(Tutor.parse(200, "{}").has("error"));
    JSONObject reply =
        Tutor.parse(
            200,
            "{\"model\":\"demo\",\"choices\":[{\"message\":{\"content\":\"hello\"},\"finish_reason\":\"length\"}]}");
    check(reply.getString("text").equals("hello") && reply.getBoolean("cut"));
    System.out.println("Tutor request, free routes, response and error checks passed.");
  }
}
