"""Read the owner's private index. Never run source files or send their contents off-device."""
import asyncio,hashlib,io,json,os,re,sys,time,zipfile,sqlite3
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
from xml.etree import ElementTree as ET

def redact(s):
    s=re.sub(r'(?i)\b[\w.+-]+@[\w.-]+\.\w+|https?://\S+|\b(?:\+?91[- ]?)?[6-9]\d{9}\b','[removed]',s)
    s=re.sub(r'(?im)^.*(?:candidate (?:name|id)|roll (?:no|number)|phone number|password\s*[:=]|access token|email id).*$','[private]',s)
    return re.sub(r'\n{3,}','\n\n',s).strip()
def init():
    global engine,loop
    from winrt.windows.media.ocr import OcrEngine
    import pillow_heif
    pillow_heif.register_heif_opener()
    loop=asyncio.new_event_loop()
    engine=OcrEngine.try_create_from_user_profile_languages()
    if not engine:raise RuntimeError('Install English Windows OCR')
async def scan(im):
    from PIL import ImageOps,Image
    from winrt.windows.graphics.imaging import SoftwareBitmap,BitmapPixelFormat,BitmapAlphaMode
    from winrt.windows.storage.streams import DataWriter
    im.draft('L',(1500,1500))
    if im.width*im.height>45000000:raise ValueError('Oversized')
    im.thumbnail((1900,1900),Image.Resampling.BILINEAR)
    im=ImageOps.autocontrast(ImageOps.exif_transpose(im).convert('L'),cutoff=0.1)
    if max(im.size)<850:im=im.resize((im.width*2,im.height*2))
    w=DataWriter();w.write_bytes(im.tobytes())
    bm=SoftwareBitmap.create_copy_from_buffer(w.detach_buffer(),BitmapPixelFormat.GRAY8,*im.size,BitmapAlphaMode.IGNORE)
    try:
        r=await engine.recognize_async(bm)
        return '\n'.join(l.text for l in r.lines)
    finally:bm.close();w.close()
def image_text(stream):
    from PIL import Image
    with Image.open(stream) as im:return loop.run_until_complete(scan(im))
def process(row):
    key,filename,kind=row
    p=Path(filename);ext=p.suffix.lower()
    pages=[];issues=[]
    def add(name,text):
        text=redact(text)
        if text:pages.append([name,text[:60000]])
        if len(text)<25:issues.append(name+' sparse')
        if len(text)>60000:issues.append(name+' partial')
    try:
        if kind=='Image':add('image',image_text(p))
        elif ext=='.pdf':
            import pymupdf
            from PIL import Image
            with pymupdf.open(p) as doc:
                if doc.needs_pass:raise ValueError('Protected')
                for num,page in enumerate(doc):
                    label=f'page {num+1}'
                    try:
                        s=page.get_text()
                        if len(s.strip())<60 or (len(s.strip())<350 and page.get_images()):
                            pix=page.get_pixmap(matrix=pymupdf.Matrix(1600/max(page.rect.width,page.rect.height),1600/max(page.rect.width,page.rect.height)),colorspace=pymupdf.csGRAY)
                            im=Image.frombytes('L',(pix.width,pix.height),pix.samples)
                            s=loop.run_until_complete(scan(im)) or s
                        add(label,s)
                    except Exception as e:issues.append(label+' '+type(e).__name__)
        elif ext in ['.docx','.odt']:
            with zipfile.ZipFile(p) as z:
                if sum(i.file_size for i in z.infolist())>160000000:raise ValueError('Oversized')
                root=ET.fromstring(z.read('word/document.xml' if ext=='.docx' else 'content.xml'))
                add('document','\n'.join(''.join(el.itertext()) for el in root.iter() if el.tag.endswith('}p')))
                for f in z.namelist():
                    if f.startswith(('word/media/','Pictures/')) and Path(f).suffix.lower() in ['.png','.jpg','.jpeg','.webp']:
                        try:add(f,image_text(io.BytesIO(z.read(f))))
                        except Exception as e:issues.append(f+' '+type(e).__name__)
        elif ext=='.txt':add('text',p.read_bytes()[:250000].decode('utf8','replace'))
        else:issues.append('manual review')
    except Exception as e:issues.append(type(e).__name__)
    return key,json.dumps(pages,ensure_ascii=False),json.dumps(issues)
def main():
    d=json.loads(Path(sys.argv[1]).read_bytes());base=Path(d['root']).resolve()
    target=Path(sys.argv[2]).resolve()
    if target.is_relative_to(Path(__file__).resolve().parents[1]) or target.is_relative_to(base):raise ValueError('Choose a private output outside the source trees')
    target.mkdir(exist_ok=True,parents=True)
    db=sqlite3.connect(target/'local.sqlite',timeout=25)
    db.execute('pragma journal_mode=wal')
    db.executescript('create table if not exists extracted(k text primary key,pages text,issues text); create table if not exists sources(k text,path text primary key,company text,collection text,titles text,kind text);')
    done={i[0] for i in db.execute('select k from extracted')}
    todo={};start=time.time()
    db.execute('delete from sources')
    for g in sorted(d['groups'],key=lambda g:(not g['titles'],g['company']=='Unassigned',g['company'])):
        for f in g['files']:
            rel=Path(g['folder'])/f['name'];p=(base/rel).resolve()
            if not p.is_relative_to(base) or not p.is_file():raise ValueError('Missing source or invalid root')
            with p.open('rb') as stream:k=hashlib.file_digest(stream,'sha256').hexdigest()
            db.execute('insert into sources values(?,?,?,?,?,?)',(k,str(rel),g['company'],g['source'],json.dumps(g['titles']),f['kind']))
            if k not in done:todo.setdefault(k,(k,str(p),f['kind']))
    db.commit();print('Pending unique files',len(todo),flush=True)
    with ProcessPoolExecutor(max_workers=5,initializer=init) as pool:
        for i,row in enumerate(pool.map(process,todo.values(),chunksize=3),1):
            db.execute('insert or replace into extracted values(?,?,?)',row)
            if i%15==0:db.commit()
            if i%150==0:print(i,round(time.time()-start),'seconds',flush=True)
    db.commit();print('Complete',db.execute('select count(*) from extracted').fetchone()[0],flush=True)
if __name__=='__main__':main()
