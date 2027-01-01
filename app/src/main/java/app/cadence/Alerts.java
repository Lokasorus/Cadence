package app.cadence;

import android.app.*;
import android.content.*;
import android.os.Build;
import java.util.*;
import org.json.*;

public final class Alerts extends BroadcastReceiver {
  private static PendingIntent intent(Context c,String id,String text){
    Intent i=new Intent(c,Alerts.class).setAction(id).putExtra("title",text);
    return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  }
  static synchronized void schedule(Context c,String data,String time) {
    try{
      AlarmManager alarms=c.getSystemService(AlarmManager.class);
      SharedPreferences prefs=c.getSharedPreferences("alerts",0);
      for(String id:prefs.getStringSet("ids",Collections.emptySet()))alarms.cancel(intent(c,id,""));
      Set<String> ids=new HashSet<>();
      long now=System.currentTimeMillis();
      JSONArray list=new JSONArray(data);
      for(int i=0;i<list.length()&&ids.size()<100;i++){
        JSONObject x=list.getJSONObject(i);
        String id="contest."+x.getString("id");
        long when=x.getLong("from")-60000L*x.getInt("minutes");
        if(when>now){
          alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,intent(c,id,x.getString("name")));
          ids.add(id);
        }
      }
      if(time.matches("([01]\\d|2[0-3]):[0-5]\\d")){
        Calendar d=Calendar.getInstance();
        d.set(Calendar.HOUR_OF_DAY,Integer.parseInt(time.substring(0,2)));
        d.set(Calendar.MINUTE,Integer.parseInt(time.substring(3)));
        d.set(Calendar.SECOND,0);d.set(Calendar.MILLISECOND,0);
        if(d.getTimeInMillis()<=now)d.add(Calendar.DATE,1);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,d.getTimeInMillis(),intent(c,"morning","Your morning brief is ready"));
        ids.add("morning");
      }
      prefs.edit().putStringSet("ids",ids).putString("list",data).putString("time",time).apply();
    }catch(Exception ignored){}
  }
  @Override public void onReceive(Context c,Intent i){
    String id=i.getAction();
    if(id==null)return;
    boolean morning=id.equals("morning");
    if(morning||id.startsWith("android.intent.action.")){
      SharedPreferences p=c.getSharedPreferences("alerts",0);
      schedule(c,p.getString("list","[]"),p.getString("time",""));
      if(!morning)return;
    }
    if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)return;
    NotificationManager nm=c.getSystemService(NotificationManager.class);
    nm.createNotificationChannel(new NotificationChannel("planner","Planner and contests",NotificationManager.IMPORTANCE_DEFAULT));
    Intent open=new Intent(c,Main.class).setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("route",morning?"brief":"contests");
    PendingIntent tap=PendingIntent.getActivity(c,id.hashCode(),open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    nm.notify(id,1,new Notification.Builder(c,"planner").setSmallIcon(android.R.drawable.ic_dialog_info)
       .setContentTitle(i.getStringExtra("title")).setContentText(morning?"Open today’s tasks and reviews":"Open Cadence for the start time and contest link")
       .setContentIntent(tap).setAutoCancel(true).build());
  }
}
