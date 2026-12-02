"""Browser smoke checks with deterministic upstream responses; no external packages."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from tempfile import TemporaryDirectory
import argparse
import subprocess
import re

ROOT=Path(__file__).resolve().parent
CHECK=r"""<script>
const realFetch=window.fetch.bind(window);
window.fetch=(url,options)=>{
 if(String(url).startsWith("https://earthquake.usgs.gov/")){
   if(location.search.includes("offline"))return Promise.reject(new Error("simulated outage"));
   return realFetch("./snapshot.json",options);
 }
 return realFetch(url,options);
};
const started=Date.now();
const timer=setInterval(()=>{
 if(document.querySelector("#refresh").disabled || !document.querySelector("#summary .stat")){
   if(Date.now()-started<15000)return;
 }
 clearInterval(timer);
 const failures=[];
 const check=(condition,label)=>{if(!condition)failures.push(label)};
 try{
   const status=document.querySelector("#status").textContent;
   const offline=location.search.includes("offline");
   check(status.includes(offline?"Saved snapshot":"USGS response"),"data provenance incorrect");
   check(!offline||document.querySelector("#provenance").textContent.includes("Live refresh unavailable"),"outage not shown");
   check(document.querySelectorAll("#summary .stat").length===4,"summary missing");
   const city=document.querySelector("#city");city.value="shillong";city.dispatchEvent(new Event("change"));
   check(Number(document.querySelector("#lat").value)===25.5788,"city coordinates not applied");
   const radius=document.querySelector("#radius");radius.value="2000";
   document.querySelector("#filters").dispatchEvent(new Event("submit",{cancelable:true}));
   check(document.querySelector("#result-note").textContent.includes("2000 km"),"filters not applied");
   check(document.querySelector("#events a"),"official event link missing");
   check(!document.querySelector("#download").disabled,"export unavailable");
   if(!document.querySelector("#next").disabled){
     const prev=document.querySelector("#pageinfo").textContent;
     document.querySelector("#next").click();
     check(document.querySelector("#pageinfo").textContent!==prev,"pagination failed");
     document.querySelector("#prev").click();
     check(document.querySelector("#pageinfo").textContent===prev,"previous page failed");
   }
   check(document.documentElement.scrollWidth<=window.innerWidth+1,"page overflow");
 }catch(e){failures.push(String(e))}
 document.body.dataset.smoke=failures.length?"FAIL":"PASS";
 document.body.dataset.width=String(window.innerWidth);
 document.body.dataset.errors=failures.join("; ");
},100);
</script>"""
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/smoke"):
            page=(ROOT/"docs/index.html").read_text(encoding="utf-8").replace("</head>",CHECK+"</head>")
            data=page.encode()
        elif self.path.startswith("/wrapper"):
            width=390 if "mobile" in self.path else 1200
            mode="offline" if "offline" in self.path else "live"
            data=(f'<html><body><iframe style="border:0;width:{width}px;height:850px" src="/smoke?{mode}"></iframe>'
                  '<script>let t=setInterval(()=>{let b=document.querySelector("iframe").contentDocument?.body;'
                  'if(b?.dataset.smoke){clearInterval(t);document.body.dataset.smoke=b.dataset.smoke;'
                  'document.body.dataset.width=b.dataset.width;document.body.dataset.errors=b.dataset.errors;}},100)</script></body></html>').encode()
        else:
            return super().do_GET()
        self.send_response(200);self.send_header("Content-Type","text/html; charset=utf-8");self.end_headers();self.wfile.write(data)
    def log_message(self,*args):pass

def run(browser):
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=ROOT/"docs"))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        for mode,width in (("live",1200),("offline-mobile",390)):
            with TemporaryDirectory() as temp:
                out=subprocess.run([str(browser),"--headless=new","--disable-gpu","--no-first-run",
                    f"--user-data-dir={temp}","--window-size=1400,1000","--virtual-time-budget=18000","--dump-dom",
                    f"http://127.0.0.1:{server.server_port}/wrapper?{mode}"],capture_output=True,timeout=50)
                dom=out.stdout.decode(errors="replace")
                body=re.search(r"<body[^>]*>",dom)
                tag=body.group(0) if body else ""
                if out.returncode or 'data-smoke="PASS"' not in tag or f'data-width="{width}"' not in tag:
                    raise RuntimeError(f"{mode}: {tag} {out.stderr.decode(errors='replace')[-500:]}")
                print(f"PASS: {mode}, exact {width}px viewport")
    finally:
        server.shutdown();server.server_close()

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--browser",type=Path,required=True)
    run(p.parse_args().browser)
