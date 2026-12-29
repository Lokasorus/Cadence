package app.cadence;

import android.app.Service;
import android.content.Intent;
import android.graphics.*;
import android.graphics.pdf.PdfRenderer;
import android.os.*;
import android.system.OsConstants;
import java.nio.ByteBuffer;

// PDFium works only in this isolated worker. Its sole document input is a read-only descriptor.
public final class Pages extends Service {
  private final HandlerThread worker = new HandlerThread("PDF renderer");
  private Handler handler;
  private PdfRenderer pdf;

  @Override
  public void onCreate() {
    super.onCreate();
    worker.start();
    handler = new Handler(worker.getLooper(), this::handle);
  }

  @Override
  public IBinder onBind(Intent i) {
    return new Messenger(handler).getBinder();
  }

  private boolean handle(Message m) {
    Bundle b = m.getData(), out = new Bundle();
    SharedMemory memory = null;
    Bitmap image = null;
    try {
      if (m.what == 1) {
        if (pdf != null) pdf.close();
        ParcelFileDescriptor fd = b.getParcelable("fd");
        try {
          pdf = new PdfRenderer(fd);
        } catch (Exception bad) {
          fd.close();
          throw bad;
        }
        out.putInt("pages", pdf.getPageCount());
      } else {
        try (PdfRenderer.Page p = pdf.openPage(b.getInt("page") - 1)) {
          int ow = Math.max(1, p.getWidth()), oh = Math.max(1, p.getHeight());
          double scale =
              Math.min((double) b.getInt("width") / ow, (double) b.getInt("height") / oh) * 2.1;
          scale =
              Math.min(scale, Math.min(4096.0 / Math.max(ow, oh), Math.sqrt(4800000.0 / ow / oh)));
          int w = Math.max(1, (int) (ow * scale)), h = Math.max(1, (int) (oh * scale));
          image = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
          image.eraseColor(Color.WHITE);
          p.render(image, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
          memory = SharedMemory.create("Cadence page", image.getByteCount());
          ByteBuffer pixels = memory.mapReadWrite();
          try {
            image.copyPixelsToBuffer(pixels);
          } finally {
            SharedMemory.unmap(pixels);
          }
          memory.setProtect(OsConstants.PROT_READ);
          out.putInt("w", w);
          out.putInt("h", h);
          out.putParcelable("pixels", memory);
        }
      }
    } catch (Exception | OutOfMemoryError e) {
      out.clear();
      out.putBoolean("error", true);
    }
    try {
      Message reply = Message.obtain(null, m.what, m.arg1, 0);
      reply.setData(out);
      m.replyTo.send(reply);
    } catch (Exception ignored) {
    } finally {
      if (memory != null) memory.close();
      if (image != null) image.recycle();
    }
    return true;
  }

  @Override
  public void onDestroy() {
    handler.post(
        () -> {
          if (pdf != null) pdf.close();
          worker.quitSafely();
        });
    super.onDestroy();
  }
}
