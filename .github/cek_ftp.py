import ftplib, hashlib, io, os, ssl, subprocess, time
H,U,P=(os.environ[k].strip() for k in ("FTP_SERVER","FTP_USERNAME","FTP_PASSWORD"))
class F(ftplib.FTP_TLS):
    def ntransfercmd(self, cmd, rest=None):
        c,s=ftplib.FTP.ntransfercmd(self,cmd,rest)
        if self._prot_p: c=self.context.wrap_socket(c,server_hostname=self.host,session=self.sock.session)
        return c,s
def con():
    t=time.time(); f=F(context=ssl.create_default_context(),timeout=30)
    f.connect(H,21); a=time.time()-t; f.login(U,P); f.prot_p(); return f,a,time.time()-t
def get(f,p):
    b=io.BytesIO(); t=time.time(); f.retrbinary("RETR "+p,b.write); return b.getvalue(),time.time()-t
def err(e): return type(e).__name__+": "+str(e)[:120].replace(H,"***").replace(U,"***")
print("## A. 8 fresh connections: login, list, small download")
okc=0
for i in range(8):
    step="connect/login"
    try:
        f,a,l=con(); step="list"; t=time.time(); n=len(f.nlst()); tl=time.time()-t
        step="download"; b,td=get(f,"sitemap.xml"); okc+=1
        print(f"{i+1}: OK connect {a:.1f}s login {l:.1f}s list {tl:.1f}s ({n} items) download {td:.1f}s"); f.quit()
    except Exception as e: print(f"{i+1}: FAIL at {step}: {err(e)}")
    time.sleep(8)
print(f"connections ok: {okc}/8")
print("## B. sync record")
try:
    f,_,_=con(); b,t=get(f,".ftp-deploy-sync-state.json"); print("record present,",len(b),"bytes"); f.quit()
except Exception as e: print("FAIL",err(e))
print("## C. compare server files with repo (reads only)")
def skip(p):
    n=p.split("/")[-1]
    return p.startswith((".git",".claude/","agensi-pemasaran/models/","kantor/tools/")) or "/apps-script/" in p or n.endswith(".md") or n in("tests.js","tests.html","balance.js","balance.py","dev-server.js","fixtures.js","labs.sha256")
files=[p for p in subprocess.check_output(["git","ls-files"],text=True).split("\n") if p and not skip(p)]
first=["agensi-kata/data.js","agensi-kata/dosen/index.html","misi-terindeks/index.html","detektif-deploy/index.html"]
files=first+[p for p in files if p not in first]
f=None; same=0; stalls=0; bad=[]; t0=time.time(); done=0
for p in files:
    if time.time()-t0>420 or stalls>=5: break
    for k in range(2):
        try:
            if f is None: f,_,_=con()
            b,_=get(f,p); r=open(p,"rb").read(); done+=1
            if b==r: same+=1
            else: bad.append(f"DIFFERENT {p}: server {len(b)} repo {len(r)} cut_off={r.startswith(b)}")
            break
        except ftplib.error_perm as e: done+=1; bad.append(f"MISSING {p}: {str(e)[:50]}"); break
        except Exception as e:
            stalls+=1; print("stall on",p,err(e)); f=None; time.sleep(5)
print(f"checked {done}/{len(files)}, identical {same}, stalls {stalls}, {time.time()-t0:.0f}s"); print("\n".join(bad))
