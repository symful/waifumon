"""Periksa video hasil enkode beserta audio, takarir, pemutar dan ritme gerak."""
from pathlib import Path
import subprocess as sp
import os, re, hashlib, json
import numpy as np
from scipy.signal import correlate
from playwright.sync_api import sync_playwright

root = Path(os.environ["FILM"]).resolve()
src = Path(__file__).resolve().parents[2]
ff = os.environ.get("FFMPEG", "ffmpeg")
film = root / "Cahaya-Kedua-Pasang.mp4"
audit = json.loads((root / "audit.json").read_text())
out = {"tests": [], "sha256": hashlib.sha256(film.read_bytes()).hexdigest()}

def test(title, passed):
    out["tests"].append([title, bool(passed)])
    if not passed:
        print("GAGAL", title)

def extract(file, *args):
    return sp.check_output([ff, "-v", "error", "-xerror", "-i", str(file), *args, "-"])

result = sp.run([ff, "-hide_banner", "-nostats", "-xerror", "-i", str(film),
                 "-vf", "showinfo,scale=192:108:flags=area,format=gray",
                 "-fps_mode", "passthrough", "-an", "-sn", "-f", "rawvideo", "-"],
                capture_output=True, check=True)
info = result.stderr.decode("utf8", errors="replace")
t = np.array([int(v) for v in re.findall(r"\bn:\s*\d+\s+pts:\s*(-?\d+) ", info)])
images = np.frombuffer(result.stdout, dtype="uint8").reshape(-1, 108, 192)
test("Dekode penuh menghasilkan 2160 gambar", len(images) == len(t) == 2160)
test("Video H.264 1920 × 1080", re.search(r"Video: h264[^\n]+1920x1080", info))
test("Ruang warna BT.709 dan 4:2:0", re.search(r"yuv420p\(tv, bt709", info))
test("Laju nominal 24 fps", re.search(r"frame_rate:\s*24/1", info))
test("Frame pertama pada waktu nol", t[0] == 0)
test("Seluruh jarak antargambar tepat 1/24 detik", np.all(np.diff(t) == t[1]) and ("time_base: 1/" + str(24*t[1]) + ",") in info)
test("Tidak ada bidang kosong atau sepenuhnya putih", np.all(images.std((1,2)) > 4))
diff = np.abs(np.diff(images.astype("int16"), axis=0)).mean((1,2))
means = images.mean((1,2))
test("Tidak ada dua gambar berturutan identik setelah dekode", min(diff) > 0)
test("Akhir menahan judul tanpa padam", images[-1].std()>24 and images[-1].mean()>30)
test("Waktu potong dari frame 0 sampai frame 2159",audit["cuts"][0]==0 and audit["cuts"][-1]==2084)
groups = list(zip(audit["cuts"], audit["cuts"][1:]+[2160]))
test("Bahkan potongan tercepat menyediakan minimal 8 frame", min(b-a for a,b in groups)>=8)
test("Keempat musim bertemu di jembatan", all(q in audit["cuts"] for q in [1201,1226,1251,1276]))
test("Pemisah reff dan jawaban tangan tercatat pada garis waktu", {1050,1084,1735,1760,1854}<=set(audit["cuts"]))
out["shots"]=[]
for a,b in groups:
    d = diff[a:b-1]
    l = means[a:b]
    out["shots"].append({"start":a,"end":b-1,"mean":round(float(l.mean()),2),
                         "luma_max":round(float(np.max(np.abs(np.diff(l)))),2),
                         "peak_frame":int(a+np.argmax(d)+1),
                         "median":round(float(np.median(d)),3), "peak":round(float(d.max()),3)})
max_jump = max(k["luma_max"] for k in out["shots"])
test("Tidak ada perubahan rerata terang melebihi seperempat skala dalam satu frame di dalam shot",max_jump<64)
# Deteksi lonjakan berupa pasangan gambar berbeda yang langsung kembali ke gambar semula.
outliers=[]
for a,b in groups:
    for j in range(a+1,b-1):
        strongest = min(diff[j-1],diff[j])
        if strongest>12 and np.abs(images[j+1].astype("int16")-images[j-1]).mean()<strongest*.28:
            outliers.append(j)
test("Tanpa satu gambar menyimpang yang seketika kembali ke gambar sebelumnya", not outliers)
out["outliers"]=outliers
def mad(a,b):
    return round(float(np.median(diff[a:b-1])),3)
out["motion"]={str(a):mad(a,b) for a,b in [(66,117),(524,549),(549,563),(1050,1084),(1201,1292),
                                             (1514,1557),(1760,1854),(2008,2023),(2084,2160)]}
test("Kejar-kejaran lebih aktif dari momen uluran tangan",mad(1201,1292)>mad(1760,1854))
test("Lari melintas arena lebih aktif dari tatap muka",mad(1514,1557)>mad(1854,1883))
test("Potongan burung bergerak lebih cepat daripada tatapan sebelum pelepasan",mad(2008,2023)>mad(1994,2008))
test("Gerak mereda saat judul",mad(2084,2160)<mad(2008,2023))
test("Pintu putih memberi kontras terhadap bayangan lintasan",means[1567:1578].mean()>means[1514:1544].mean()+28)
test("Gua lebih gelap dari jalur jembatan di bawah matahari",means[983:1017].mean()<means[524:549].mean())
test("Rerata kontras lokal keseluruhan minimal 40 tingkat abu",images.std((1,2)).mean()>=40)
test("Audio stereo 48 kHz dalam AAC",re.search(r"Audio: aac[^\n]+48000 Hz, stereo",info))
test("Waktu awal audio tidak bergeser", "start: 0.000000" in info)
original=root.parent/"Nidome-no-Hikari-B.mp3"
test("SHA-256 cocok dengan master B",hashlib.sha256(original.read_bytes()).hexdigest()=="66f7051a6a027118717c81fdd0c932e848c717ea7d16088a8bc31288f00b81d4")
decode=lambda p:np.frombuffer(extract(p,"-map","0:a:0","-ac","2","-ar","48000","-f","f32le"),dtype="float32").reshape(-1,2)
pcm=decode(film)
ref=decode(original)
test("Audio berdurasi 90 detik dalam toleransi padding satu blok AAC",4320000<=len(pcm)<4321024)
test("Sinyal audio stereo terisi pada kedua kanal",np.min(pcm.std(0))>.01)
out["sync"]=[]
for f in [0,524,1075,1476,1879,2084]:
    start=f*2000
    x=ref[start:start+96000].mean(1)
    y=pcm[start:start+len(x)].mean(1)
    dt=int(np.argmax(correlate(y,x,method="fft"))-len(x)+1)
    r=float(np.corrcoef(x,y)[0,1])
    out["sync"].append([f,dt,round(r,6)])
    test("Sinkron rekaman di F"+str(f)+" dalam satu sampel dan korelasi >0,94", abs(dt)<=1 and r>.94)
def norm(s):
    return re.sub(r"\s+"," ",s).strip()
for i,key in enumerate(["ja-id","id","ja"]):
    sub=extract(film,"-map",f"0:s:{i}","-c:s","srt","-f","srt").decode("utf8")
    test("Isi dan waktu takarir "+key+" sama dengan master",norm(sub)==norm((src / ("B-"+key+".srt")).read_text(encoding="utf8")))
    test("Terdapat 20 frasa pada jalur "+key,sub.count(" --> ")==20)
test("Seluruh tes gerak model lolos",all(k for _,k in audit["tests"]))
with sync_playwright() as p:
    launch={"headless":True,"args":["--mute-audio"]}
    if os.getenv("CHROME"):
        launch["executable_path"]=os.environ["CHROME"]
    browser=p.chromium.launch(**launch)
    page=browser.new_page(viewport={"width":960,"height":540})
    page.set_default_timeout(10000)
    errors=[]
    page.on("pageerror",lambda ex:errors.append(str(ex)))
    page.goto((root/"Tonton-Pasang.html").as_uri())
    page.wait_for_function("video.readyState>=3")
    test("Pemutar membuka ekspor yang tepat",page.evaluate("video.currentSrc.endsWith('Cahaya-Kedua-Pasang.mp4')"))
    test("Durasi pemutar 90 detik",abs(page.evaluate("video.duration")-90)<.01)
    test("Tiga jalur pemutar masing-masing berisi 20 frasa",page.evaluate("Array.from(video.textTracks,t=>{const old=t.mode;if(old==='disabled') t.mode='hidden';const n=t.cues.length;t.mode=old;return n})")==[20]*3)
    page.evaluate("video.play()")
    page.wait_for_function("video.currentTime>0.2")
    page.evaluate("video.pause()")
    for f in [1089,1214,1936,2120]:
        page.evaluate("f=>video.currentTime=f/24+.001",f)
        page.wait_for_function("!video.seeking&&video.readyState>=3")
        page.wait_for_timeout(140)
        test("Pemutar menuju F"+str(f),int(page.evaluate("video.currentTime")*24)==f)
        if os.getenv("SNAPS"):
            page.screenshot(path=str(Path(os.environ["SNAPS"])/("film-"+str(f)+".png")))
    for key,expected in [("Period",2121),("Comma",2120)]:
        page.keyboard.press(key)
        page.wait_for_function("!video.seeking")
        test("Langkah satu frame dengan "+key,abs(page.evaluate("video.currentTime")*24-expected)<.1)
    test("Pemutar tanpa galat JavaScript",not errors)
    browser.close()
with (root/"video.json").open("w",encoding="utf8") as fp:
    json.dump(out,fp,ensure_ascii=False,indent=2)
    fp.write("\n")
count=sum(ok for label,ok in out["tests"])
print(count,"/",len(out["tests"]),out["sha256"],"max delta Y",max_jump)
print(out["sync"],out["motion"])
if count!=len(out["tests"]):
    raise SystemExit(1)
