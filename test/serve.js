// Local server for the optional browser checks. No external resources are needed.
const http=require('node:http'), fs=require('node:fs'),path=require('node:path')
const base=path.resolve(__dirname,'..')
const root=fs.existsSync(path.join(base,'dist','game.mjs'))?path.join(base,'dist'):base
const types={'.html':'text/html','.json':'application/json','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.woff':'font/woff','.txt':'text/plain'}
module.exports=()=>new Promise((resolve,reject)=>{
  const server=http.createServer((req,res)=>{
    let pathname
    try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}
    catch{res.writeHead(400);res.end();return}
    const full=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname))
    const type=types[path.extname(full)]
    if(!full.startsWith(root+path.sep)||!type||full.includes('\0')){res.writeHead(404);res.end();return}
    fs.readFile(full,(err,body)=>{
      if(err){res.writeHead(404);res.end();return}
      res.writeHead(200,{'Content-Type':type})
      res.end(body)
    })
  })
  server.on('error',reject)
  server.listen(0,'127.0.0.1',()=>resolve({url:'http://127.0.0.1:'+server.address().port+'/',close:()=>server.close()}))
})
