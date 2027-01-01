package app.cadence;

import android.content.Context;
import java.io.*;
import java.net.URL;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

// The bridge talks only to the Cadence API. Never return the device token to JavaScript.
final class Cloud {
  static final String HOME="https://cadence-study-labs.ceruleanray128.chatgpt.site/api/";
  static final String KEY="cadence.device.v1", OWNER="cadence.owner.v1";
  static final Object lock=new Object();
  static final ExecutorService network=Executors.newFixedThreadPool(3);
  static JSONObject read(Context c) throws Exception {
    return Profiles.read(new File(c.getFilesDir(),"journal"));
  }
  static String linked(Context c) {
    return Daily.prefs(c).contains(KEY)?Daily.prefs(c).getString(OWNER,""):"";
  }
  static void clear(Context c) { Daily.prefs(c).edit().remove(KEY).apply(); }
  static String exchange(Context c,String path,String body) {
    HttpsURLConnection conn=null;
    try{
      if(!path.matches("(pair|journal|practice|unlink|contests|weather\\?city=[%a-zA-Z0-9_.*!~()'-]{1,600}|activity\\?user=[a-zA-Z0-9_-]{1,39})"))
        throw new IOException();
      boolean pair=path.equals("pair");
      String token=pair?new JSONObject(body).getString("code"):
        (path.equals("journal")||path.equals("practice")||path.equals("unlink")?Daily.readKey(c,KEY):"");
      if(pair&&!token.matches("[a-f0-9]{32}"))throw new IOException();
      conn=(HttpsURLConnection)new URL(HOME+path).openConnection();
      conn.setInstanceFollowRedirects(false);
      conn.setConnectTimeout(10000);
      conn.setReadTimeout(18000);
      conn.setUseCaches(false);
      if(!token.isEmpty())conn.setRequestProperty("X-Cadence-Key",token);
      if(!body.isEmpty()){
        conn.setDoOutput(true);
        conn.setRequestProperty("Content-Type","application/json");
        try(OutputStream out=conn.getOutputStream()){out.write((pair?"{}":body).getBytes("UTF-8"));}
      }
      int code=conn.getResponseCode();
      ByteArrayOutputStream result=new ByteArrayOutputStream();
      try(InputStream in=code>=400?conn.getErrorStream():conn.getInputStream()){
        byte[] buf=new byte[16384];
        for(int n;in!=null&&(n=in.read(buf))!=-1;){
          if(result.size()+n>12*Profiles.MB)throw new IOException();
          result.write(buf,0,n);
        }
      }
      JSONObject data=new JSONObject(result.toString("UTF-8"));
      if(pair&&code==200){
        String id=data.getString("account");
        if(!id.equals(Daily.prefs(c).getString(OWNER,id)))
          return "{\"code\":403,\"data\":{\"error\":\"This local journal belongs to a different account.\"}}";
        if(!Daily.prefs(c).edit().putString(OWNER,id).commit())throw new IOException();
        Daily.store(c,KEY,data.getString("token"));
      }
      data.remove("token");
      if(path.equals("unlink"))clear(c);
      return new JSONObject().put("code",code).put("data",data).toString();
    }catch(Exception e){
      return "{\"code\":503,\"data\":{\"error\":\"Could not reach Cadence. Check the connection.\"}}";
    }finally{if(conn!=null)conn.disconnect();}
  }
}
