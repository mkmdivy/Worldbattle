const {chromium}=require('playwright')
const serve=require('./serve')
const path=require('node:path'),fs=require('node:fs')
const output=path.resolve(process.argv[2]||'screenshots')
async function main(){
  fs.mkdirSync(output,{recursive:true})
  const browser=await chromium.launch(), server=await serve()
  try{
    for(const [key,viewport] of Object.entries({phone:{width:390,height:844},desktop:{width:1366,height:768},landscape:{width:667,height:375}})){
      const page=await browser.newPage({viewport,reducedMotion:'reduce'})
      const save=async name=>page.screenshot({path:path.join(output,key+'-'+name+'.png'),animations:'disabled'})
      await page.goto(server.url)
      await page.locator('#tPlay:enabled').waitFor()
      await page.evaluate(()=>document.fonts.ready)
      await save('lobby')
      await page.click('#tSound')
      await page.click('#tCodex')
      await page.click('[data-hero="4"]')
      await save('collection')
      await page.click('#close')
      await page.click('#tPlay')
      await page.locator('#overview:visible').waitFor()
      await save('capital')
      await page.click('#zFit')
      await page.locator('#overview[hidden]').waitFor({state:'attached'})
      await save('world')
      await page.click('#up')
      await save('upgrade')
      await page.close()
    }
  }finally{await browser.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
