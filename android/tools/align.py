# Rebuild an APK zip: stored entries 4-byte aligned (resources.arsc stored), others deflated.
import sys, zipfile
src, dst = sys.argv[1], sys.argv[2]
zin = zipfile.ZipFile(src)
with open(dst, 'wb') as f:
    zout = zipfile.ZipFile(f, 'w')
    for info in zin.infolist():
        data = zin.read(info.filename)
        stored = info.filename == 'resources.arsc' or info.filename.endswith('.png')
        zi = zipfile.ZipInfo(info.filename, date_time=(2026, 1, 1, 0, 0, 0))
        zi.compress_type = zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED
        if stored:
            # header = 30 + len(name) + len(extra); pad extra so data offset % 4 == 0
            off = f.tell() + 30 + len(zi.filename.encode())
            zi.extra = b'\x00' * ((4 - off % 4) % 4)
        zout.writestr(zi, data)
    zout.close()
