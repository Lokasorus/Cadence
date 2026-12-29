package app.cadence;

import java.io.*;
import org.json.*;

public class SyncTest {
  public static void main(String[] args) throws Exception {
    for (String id : args) {
      try {
        File dir = new File("sync-test");
        dir.mkdirs();
        Profiles p = new Profiles(dir, id);
        p.listener = System.out::println;
        p.refresh();
        Profiles.save(new File(dir, id + ".json"), p.data);
        System.out.println(
            id
                + " problems "
                + p.solved.length()
                + " total "
                + p.data.optInt("total")
                + " missed "
                + p.data.optInt("missed"));
      } catch (Exception e) {
        e.printStackTrace();
      }
    }
  }
}
