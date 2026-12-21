from pathlib import Path
from PIL import Image,ImageDraw
from io import BytesIO
from zipfile import ZipFile,ZIP_DEFLATED
import tarfile,struct,zlib,ctypes,ctypes.util
r=Path(__file__).parent/'formats';r.mkdir(exist_ok=True)
im=Image.new('RGB',(120,180),'#e1c38a');d=ImageDraw.Draw(im);d.rectangle((10,10,110,170),outline='#121315',width=3)
b=BytesIO();im.save(b,'PNG');png=b.getvalue()
im.save(r/'Chapter 5.pdf',format='PDF')
with ZipFile(r/'Chapter 4.epub','w',ZIP_DEFLATED) as z:
 z.writestr('mimetype','application/epub+zip')
 z.writestr('META-INF/container.xml','<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
 z.writestr('OEBPS/content.opf','<package xmlns="http://www.idpf.org/2007/opf" version="3.0"><manifest><item id="p" href="page.xhtml" media-type="application/xhtml+xml"/><item id="i" href="001.png" media-type="image/png"/></manifest><spine><itemref idref="p"/></spine></package>')
 z.writestr('OEBPS/page.xhtml','<html xmlns="http://www.w3.org/1999/xhtml"><body><img src="001.png" /></body></html>');z.writestr('OEBPS/001.png',png)
with tarfile.open(r/'Chapter 3.cbt','w')as t:
 f=tarfile.TarInfo('001.png');f.size=len(png);t.addfile(f,BytesIO(png))
def block(body):return struct.pack('<H',zlib.crc32(body)&0xffff)+body
name=b'001.png'; main=block(struct.pack('<BHHHI',0x73,0,13,0,0))
file=block(struct.pack('<BHHIIBIIBBHI',0x74,0x8000,32+len(name),len(png),len(png),3,zlib.crc32(png)&0xffffffff,0,20,0x30,len(name),0o100644)+name)
(r/'Chapter 1.cbr').write_bytes(b'Rar!\x1a\x07\x00'+main+file+png+block(struct.pack('<BHH',0x7b,0,7)))
a=ctypes.CDLL(ctypes.util.find_library('archive'))
def api(name,restype,*args):
 f=getattr(a,name);f.restype=restype;f.argtypes=args;return f
P=ctypes.c_void_p;I=ctypes.c_int;S=ctypes.c_char_p;L=ctypes.c_ssize_t;LL=ctypes.c_longlong
new=api('archive_write_new',P); ar=new()
assert api('archive_write_set_format_7zip',I,P)(ar)==0
assert api('archive_write_open_filename',I,P,S)(ar,str(r/'Chapter 2.cb7').encode())==0
e=api('archive_entry_new',P)();api('archive_entry_set_pathname',None,P,S)(e,b'001.png');api('archive_entry_set_size',None,P,LL)(e,len(png));api('archive_entry_set_filetype',None,P,I)(e,0o100000);api('archive_entry_set_perm',None,P,I)(e,0o644);assert api('archive_write_header',I,P,P)(ar,e)==0
assert api('archive_write_data',L,P,P,ctypes.c_size_t)(ar,ctypes.create_string_buffer(png),len(png))==len(png)
api('archive_entry_free',None,P)(e);api('archive_write_close',I,P)(ar);api('archive_write_free',I,P)(ar)
print(list(r.iterdir()))
