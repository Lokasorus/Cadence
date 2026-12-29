package app.cadence;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.os.*;
import android.text.*;
import android.view.*;
import android.widget.*;
import java.nio.ByteBuffer;
import org.json.*;

public final class Reader extends Activity implements ServiceConnection {
  JSONObject book;
  int current, wanted, count, ticket;
  boolean bound, busy, stopped;
  Paper paper;
  LinearLayout top, bottom;
  TextView counter, mark;
  SeekBar slider;
  ProgressBar loader;
  Messenger remote;
  final Messenger inbox = new Messenger(new Handler(Looper.getMainLooper(), this::receive));

  int dp(int n) {
    return (int) (n * getResources().getDisplayMetrics().density + .5f);
  }

  TextView label(LinearLayout row, String s, int weight, View.OnClickListener action) {
    TextView t = new TextView(this);
    t.setText(s);
    t.setTextColor(0xfff3f5eb);
    t.setTextSize(16);
    t.setSingleLine();
    t.setEllipsize(TextUtils.TruncateAt.END);
    t.setGravity(weight == 1 ? Gravity.CENTER_VERTICAL : Gravity.CENTER);
    t.setPadding(dp(10), 0, dp(10), 0);
    if (action != null) {
      t.setOnClickListener(action);
      t.setMinWidth(dp(48));
      t.setBackgroundResource(android.R.drawable.list_selector_background);
    }
    row.addView(t, new LinearLayout.LayoutParams(weight == 1 ? 0 : -2, dp(54), weight));
    return t;
  }

  public void onCreate(Bundle b) {
    super.onCreate(b);
    try {
      book = Shelf.read(this, getIntent().getStringExtra("id"));
      book.getString("id");
    } catch (Exception e) {
      finish();
      return;
    }
    wanted = book.optInt("page", 1);
    LinearLayout root = new LinearLayout(this);
    root.setOrientation(LinearLayout.VERTICAL);
    root.setBackgroundColor(0xff153b34);
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      root.setOnApplyWindowInsetsListener(
          (v, i) -> {
            Insets a =
                i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            v.setPadding(a.left, a.top, a.right, a.bottom);
            return i;
          });
    }
    top = new LinearLayout(this);
    bottom = new LinearLayout(this);
    root.addView(top, -1, -2);
    TextView back = label(top, "‹", 0, v -> finish());
    back.setTextSize(31);
    back.setContentDescription("Return to Cadence");
    label(top, book.optString("title"), 1, null);
    label(top, "Bookmarks", 0, v -> marks());
    mark = label(top, "☆", 0, v -> toggle());
    mark.setTextSize(26);
    mark.setContentDescription("Bookmark page");
    FrameLayout frame = new FrameLayout(this);
    paper = new Paper();
    frame.addView(paper, -1, -1);
    loader = new ProgressBar(this);
    frame.addView(loader, new FrameLayout.LayoutParams(dp(36), dp(36), Gravity.CENTER));
    root.addView(frame, new LinearLayout.LayoutParams(-1, 0, 1));
    root.addView(bottom, -1, -2);
    bottom.setGravity(Gravity.CENTER_VERTICAL);
    TextView prev = label(bottom, "‹", 0, v -> turn(wanted - 1));
    prev.setContentDescription("Previous page");
    prev.setTextSize(30);
    slider = new SeekBar(this);
    slider.setProgressTintList(android.content.res.ColorStateList.valueOf(0xffd9f49c));
    slider.setThumbTintList(android.content.res.ColorStateList.valueOf(0xffd9f49c));
    slider.setProgressBackgroundTintList(android.content.res.ColorStateList.valueOf(0xff67897e));
    slider.setContentDescription("Page position");
    bottom.addView(slider, new LinearLayout.LayoutParams(0, dp(48), 1));
    counter = label(bottom, "…", 0, v -> jump());
    TextView next = label(bottom, "›", 0, v -> turn(wanted + 1));
    next.setContentDescription("Next page");
    next.setTextSize(30);
    slider.setOnSeekBarChangeListener(
        new SeekBar.OnSeekBarChangeListener() {
          public void onProgressChanged(SeekBar bar, int value, boolean user) {
            if (user) counter.setText((value + 1) + " / " + count);
          }

          public void onStartTrackingTouch(SeekBar bar) {}

          public void onStopTrackingTouch(SeekBar bar) {
            turn(bar.getProgress() + 1);
          }
        });
    setContentView(root);
    bound = bindService(new Intent(this, Pages.class), this, BIND_AUTO_CREATE);
    if (!bound) fail();
  }

  void marks() {
    JSONArray a = book.optJSONArray("marks");
    if (a == null || a.length() == 0) {
      Toast.makeText(this, "Tap the star to save a page", Toast.LENGTH_SHORT).show();
      return;
    }
    String[] items = new String[a.length()];
    for (int i = 0; i < items.length; i++) items[i] = "Page " + a.optInt(i);
    new AlertDialog.Builder(this)
        .setTitle("Bookmarks")
        .setItems(items, (d, i) -> turn(a.optInt(i)))
        .show();
  }

  int index() {
    JSONArray a = book.optJSONArray("marks");
    if (a != null) for (int i = 0; i < a.length(); i++) if (a.optInt(i) == current) return i;
    return -1;
  }

  void toggle() {
    if (current == 0) return;
    try {
      JSONArray a = book.optJSONArray("marks");
      if (a == null) book.put("marks", a = new JSONArray());
      int i = index();
      if (i >= 0) a.remove(i);
      else a.put(current);
      save();
      update();
    } catch (Exception ignored) {
    }
  }

  void jump() {
    if (count < 1) return;
    EditText input = new EditText(this);
    input.setInputType(InputType.TYPE_CLASS_NUMBER);
    input.setHint("1 – " + count);
    new AlertDialog.Builder(this)
        .setTitle("Go to page")
        .setView(input)
        .setNegativeButton("Cancel", null)
        .setPositiveButton(
            "Go",
            (d, i) -> {
              try {
                turn(Integer.parseInt(input.getText().toString()));
              } catch (Exception ignored) {
              }
            })
        .show();
  }

  void update() {
    mark.setText(index() >= 0 ? "★" : "☆");
    slider.setMax(count - 1);
    slider.setProgress(wanted - 1);
    counter.setText(wanted + " / " + count);
  }

  void save() {
    if (current == 0 || stopped) return;
    try {
      Shelf.put(
          this,
          book.put("count", count)
              .put("page", current)
              .put("last", System.currentTimeMillis())
              .put("zoom", paper.zoom)
              .put("x", paper.cx)
              .put("y", paper.cy));
    } catch (Exception ignored) {
    }
  }

  protected void onPause() {
    save();
    super.onPause();
  }

  protected void onDestroy() {
    stopped = true;
    if (bound) unbindService(this);
    super.onDestroy();
  }

  void fail() {
    if (stopped || isFinishing()) return;
    if (book.optInt("count") == 0 && count == 0 && remote != null)
      Shelf.change(this, book.optString("id"), "remove", "");
    Toast.makeText(
            this, "Couldn’t render this PDF. Try an unlocked, valid copy.", Toast.LENGTH_LONG)
        .show();
    finish();
  }

  public void onServiceConnected(ComponentName name, IBinder binder) {
    remote = new Messenger(binder);
    try (ParcelFileDescriptor fd =
        ParcelFileDescriptor.open(
            Shelf.file(this, book.getString("id")), ParcelFileDescriptor.MODE_READ_ONLY)) {
      Message m = Message.obtain(null, 1);
      m.replyTo = inbox;
      m.getData().putParcelable("fd", fd);
      remote.send(m);
    } catch (Exception e) {
      fail();
    }
  }

  public void onServiceDisconnected(ComponentName name) {
    remote = null;
    fail();
  }

  int sent;

  void turn(int n) {
    if (count <= 0 || stopped) return;
    wanted = Math.max(1, Math.min(n, count));
    update();
    if (busy || paper.getWidth() < 1 || paper.getHeight() < 1 || wanted == current) return;
    sent = wanted;
    busy = true;
    loader.setVisibility(View.VISIBLE);
    Message m = Message.obtain(null, 2, ++ticket, 0);
    m.replyTo = inbox;
    Bundle args = m.getData();
    args.putInt("page", wanted);
    args.putInt("width", paper.getWidth());
    args.putInt("height", paper.getHeight());
    try {
      remote.send(m);
    } catch (Exception e) {
      fail();
    }
  }

  boolean receive(Message m) {
    Bundle b = m.getData();
    if (b.getBoolean("error")) {
      fail();
      return true;
    }
    if (m.what == 1) {
      count = b.getInt("pages");
      if (count < 1) fail();
      else turn(wanted);
      return true;
    }
    busy = false;
    loader.setVisibility(View.GONE);
    try (SharedMemory sh = b.getParcelable("pixels")) {
      if (stopped || m.arg1 != ticket) return true;
      if (sent != wanted) {
        turn(wanted);
        return true;
      }
      int w = b.getInt("w"), h = b.getInt("h");
      if (w <= 0 || h <= 0 || w > 4096 || h > 4096 || w * h > 4800000)
        throw new IllegalArgumentException();
      Bitmap image = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
      ByteBuffer buf = sh.mapReadOnly();
      try {
        image.copyPixelsFromBuffer(buf);
      } finally {
        SharedMemory.unmap(buf);
      }
      paper.bitmap = image;
      if (sent == 1 && !book.has("cover")) {
        try {
          double scale = Math.min(244.0 / w, 340.0 / h);
          Bitmap thumb =
              Bitmap.createScaledBitmap(
                  image, Math.max(1, (int) (w * scale)), Math.max(1, (int) (h * scale)), true);
          java.io.ByteArrayOutputStream jpg = new java.io.ByteArrayOutputStream();
          if (thumb.compress(Bitmap.CompressFormat.JPEG, 80, jpg))
            book.put(
                "cover",
                android.util.Base64.encodeToString(jpg.toByteArray(), android.util.Base64.NO_WRAP));
          if (thumb != image) thumb.recycle();
        } catch (Exception ignored) {
        }
      }
      if (current == 0 && sent == book.optInt("page")) {
        paper.zoom = (float) book.optDouble("zoom", 1);
        paper.cx = (float) book.optDouble("x", .5);
        paper.cy = (float) book.optDouble("y", .5);
      } else {
        paper.cx = .5f;
        paper.cy = 0;
      }
      current = sent;
      paper.fit();
      paper.invalidate();
      save();
      update();
    } catch (Exception | OutOfMemoryError bad) {
      fail();
    }
    return true;
  }

  final class Paper extends View {
    Bitmap bitmap;
    float zoom = 1, cx = .5f, cy = .5f, w, h;
    Paint paint = new Paint(Paint.FILTER_BITMAP_FLAG);
    ScaleGestureDetector scales;
    GestureDetector taps;
    boolean pinched;

    Paper() {
      super(Reader.this);
      setBackgroundColor(0xff202b2a);
      scales =
          new ScaleGestureDetector(
              Reader.this,
              new ScaleGestureDetector.SimpleOnScaleGestureListener() {
                public boolean onScale(ScaleGestureDetector s) {
                  scale(zoom * s.getScaleFactor(), s.getFocusX(), s.getFocusY());
                  return true;
                }
              });
      scales.setQuickScaleEnabled(false);
      taps =
          new GestureDetector(
              Reader.this,
              new GestureDetector.SimpleOnGestureListener() {
                public boolean onDown(MotionEvent e) {
                  return true;
                }

                public boolean onDoubleTap(MotionEvent e) {
                  scale(zoom > 1.1 ? 1 : 2.25f, e.getX(), e.getY());
                  return true;
                }

                public boolean onSingleTapConfirmed(MotionEvent e) {
                  if (pinched) return true;
                  if (e.getX() < getWidth() * .18) turn(wanted - 1);
                  else if (e.getX() > getWidth() * .82) turn(wanted + 1);
                  else {
                    int vis = top.getVisibility() == VISIBLE ? GONE : VISIBLE;
                    top.setVisibility(vis);
                    bottom.setVisibility(vis);
                  }
                  return true;
                }

                public boolean onScroll(MotionEvent a, MotionEvent b, float dx, float dy) {
                  if (bitmap != null && !scales.isInProgress()) {
                    cx += dx / w;
                    cy += dy / h;
                    fit();
                    invalidate();
                  }
                  return true;
                }
              });
    }

    void scale(float z, float x, float y) {
      if (bitmap == null) return;
      float next = Math.max(1, Math.min(z, 5));
      cx += (x - getWidth() / 2f) / w * (1 - zoom / next);
      cy += (y - getHeight() / 2f) / h * (1 - zoom / next);
      zoom = next;
      fit();
      invalidate();
    }

    float startX, startY;

    public boolean onTouchEvent(MotionEvent e) {
      if (e.getActionMasked() == MotionEvent.ACTION_DOWN) {
        pinched = false;
        startX = e.getX();
        startY = e.getY();
      }
      if (e.getPointerCount() > 1) pinched = true;
      scales.onTouchEvent(e);
      taps.onTouchEvent(e);
      if (e.getActionMasked() == MotionEvent.ACTION_UP) {
        float dx = e.getX() - startX;
        if (!pinched && zoom <= 1 && Math.abs(dx) > Math.max(dp(42), Math.abs(e.getY() - startY)))
          turn(wanted + (dx < 0 ? 1 : -1));
        save();
      }
      return true;
    }

    protected void onSizeChanged(int x, int y, int oldX, int oldY) {
      if (x > 0 && y > 0) {
        fit();
        turn(wanted);
      }
    }

    void fit() {
      if (bitmap == null) return;
      float s =
          zoom
              * Math.min(
                  (float) getWidth() / bitmap.getWidth(), (float) getHeight() / bitmap.getHeight());
      w = s * bitmap.getWidth();
      h = s * bitmap.getHeight();
      float a = Math.min(.5f, getWidth() / (2 * w)), b = Math.min(.5f, getHeight() / (2 * h));
      cx = Math.max(a, Math.min(1 - a, cx));
      cy = Math.max(b, Math.min(1 - b, cy));
    }

    protected void onDraw(Canvas c) {
      if (bitmap != null) {
        float l = getWidth() / 2f - cx * w, t = getHeight() / 2f - cy * h;
        c.drawBitmap(bitmap, null, new RectF(l, t, l + w, t + h), paint);
      }
    }
  }
}
