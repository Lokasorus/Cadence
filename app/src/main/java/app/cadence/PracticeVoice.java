package app.cadence;

import android.content.Intent;
import android.os.Bundle;
import android.speech.*;
import android.speech.tts.TextToSpeech;
import java.util.ArrayList;
import org.json.JSONObject;

// Activity-scoped. A transcription can only update the turn that started it.
final class PracticeVoice {
  final Main host;
  TextToSpeech speaker;
  SpeechRecognizer mic;
  String turn="", queued="";
  boolean ready=false;
  PracticeVoice(Main host){this.host=host;}
  void stop(){
    turn="";queued="";
    if(speaker!=null)speaker.stop();
    if(mic!=null){SpeechRecognizer old=mic;mic=null;old.cancel();old.destroy();}
  }
  void close(){stop();if(speaker!=null)speaker.shutdown();}
  void speak(){
    if(!queued.isEmpty()&&ready&&speaker!=null){
      speaker.speak(queued, TextToSpeech.QUEUE_FLUSH,null,"cadence");queued="";
    }
  }
  void onPermission(boolean granted){
    if(turn.isEmpty())return;
    if(granted)start(turn);else emit(turn,"",true,true);
  }
  void action(String name,String id,String text){
    if(host.isDestroyed())return;
    stop();
    if("speak".equals(name)){
      queued=text;
      if(speaker==null)speaker=new TextToSpeech(host,status->{
        ready=status==TextToSpeech.SUCCESS;
        if(ready)speak();else host.notifyJS("Speech playback unavailable");
      });
      else speak();
    }else if("listen".equals(name)&&id.matches("[a-z0-9]{1,64}")){
      turn=id;
      if(host.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=0)
        host.requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},83);
      else start(id);
    }
  }
  void emit(String id,String value,boolean done,boolean error){
    if(!id.equals(turn)||host.isDestroyed())return;
    host.web.evaluateJavascript("interviewStudio.transcript("+JSONObject.quote(id)+","+JSONObject.quote(value)+","+done+","+error+")",null);
  }
  void start(String id){
    try{
      if(!SpeechRecognizer.isRecognitionAvailable(host)){emit(id,"",true,true);return;}
      mic=SpeechRecognizer.createSpeechRecognizer(host);
      mic.setRecognitionListener(new RecognitionListener(){
        void send(Bundle b,boolean done){
          ArrayList<String> lines=b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
          if(lines!=null&&!lines.isEmpty()) emit(id,lines.get(0),done,false);
          else if(done)emit(id,"",true,true);
        }
        public void onResults(Bundle b){send(b,true);}
        public void onPartialResults(Bundle b){send(b,false);}
        public void onError(int n){emit(id,"",true,true);}
        public void onEvent(int t,Bundle b){}
        public void onReadyForSpeech(Bundle b){}
        public void onBeginningOfSpeech(){}
        public void onRmsChanged(float v){}
        public void onBufferReceived(byte[] b){}
        public void onEndOfSpeech(){}
      });
      Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
      i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
      i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,true);
      mic.startListening(i);
    }catch(RuntimeException ex){emit(id,"",true,true);}
  }
}
