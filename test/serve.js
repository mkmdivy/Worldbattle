// tiny static server for tests (fetch() does not work from file://)
const http=require('http'),fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
const types={'.html':'text/html','.json':'application/json','.js':'text/javascript','.mp3':'audio/mpeg','.png':'image/png'};
module.exports=()=>new Promise(res=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/,'/index.html'));
  if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  s.listen(0,()=>res({url:'http://localhost:'+s.address().port+'/',close:()=>s.close()}));});
