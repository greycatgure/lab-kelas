import ftplib, io, os, ssl, sys, time
H,U,P=(os.environ[k].strip() for k in ("FTP_SERVER","FTP_USERNAME","FTP_PASSWORD"))
class F(ftplib.FTP_TLS):
    def ntransfercmd(self, cmd, rest=None):
        c,s=ftplib.FTP.ntransfercmd(self,cmd,rest)
        if self._prot_p: c=self.context.wrap_socket(c,server_hostname=self.host,session=self.sock.session)
        return c,s
def con():
    f=F(context=ssl.create_default_context(),timeout=60); f.connect(H,21); f.login(U,P); f.prot_p(); return f
def get(f,p):
    b=io.BytesIO(); f.retrbinary("RETR "+p,b.write); return b.getvalue()
def err(e): return type(e).__name__+": "+str(e)[:140].replace(H,"***").replace(U,"***")
SYNC=".ftp-deploy-sync-state.json"
jobs=[(p,p) for p in ("agensi-kata/dosen/index.html","detektif-deploy/index.html","sitemap.xml","agensi-pemasaran/trial/models/character-female-a.glb")]+[(".github/state.json",SYNC)]
f=con(); print("## start")
for src,dst in jobs:
    want=open(src,"rb").read(); tmp=dst+".unggah-sementara"; t=time.time()
    try:
        if dst.startswith("detektif-deploy/"):
            try: f.mkd("detektif-deploy")
            except ftplib.error_perm: pass
        f.storbinary("STOR "+tmp,io.BytesIO(want))
        if get(f,tmp)!=want: raise RuntimeError("read-back differs")
        f.rename(tmp,dst)
        if get(f,dst)!=want: raise RuntimeError("live file differs")
        print(f"OK {dst} {len(want)} bytes {time.time()-t:.1f}s")
    except Exception as e:
        print("STOP at",dst,err(e))
        try: g=con(); g.delete(tmp); g.quit(); print("temporary file removed")
        except Exception as e2: print("temporary file:",err(e2))
        sys.exit(1)
f.quit(); print("## all done")
