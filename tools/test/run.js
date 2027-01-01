/* 上線前自動測試：node tools/test/run.js [只跑名稱含這幾個字的]
   預設測這個資料夾的網站；SITE=/路徑/ocarina-test 可改測正式站的檔案。雲端是模擬的，不會碰到真的學生資料。
   需要 Node 與 playwright（NODE_PATH=$(npm root -g)）。約 4 分鐘；全部 ✓ 才推正式站。
   EMU=1 SDK_DIR=<firebase 套件資料夾>：改用 Firebase 模擬器（auth 9099、firestore 8085），連 firestore.rules 一起測。
   測不到：真手機的麥克風、喇叭、iPhone 切換 App 的行為。 */
const os=require('os'),L=require('./lib'),want=process.argv[2]||'';
(async()=>{
  const save=require('./save'),prac=require('./practice'),player=require('./player'),today=require('./today'),p2=require('./practice2'),pc=require('./playcandy'),book=require('./book'),mt=require('./match'),app=require('./app');
  const site=await L.serve(),b=await L.chromium.launch({args:prac.args}),cloud=new L.Cloud();
  const all=Object.entries(Object.assign({},Object.fromEntries(Object.entries(prac.tests(b,site,cloud)).filter(x=>!x[0].includes('整體評語'))),save.tests(b,site,cloud),app.tests(b,site,cloud),pc.tests(b,site),book.tests(b,site,cloud),mt.tests(b,site),Object.fromEntries(Object.entries(player.tests(b,site,cloud)).filter(x=>x[0].includes('3D'))))).filter(x=>x[0].includes(want)),n0=all.length;let bad=0,n=n0;
  const go=(all,one)=>Promise.all(Array.from({length:one?1:Math.max(2,Math.min(4,os.cpus().length))},async()=>{
    while(all.length){const [name,fn]=all.shift();
      try{await fn();console.log('✓ '+name);}catch(e){bad++;console.log('✗ '+name+'\n   '+String(e.message).slice(0,400));}if(one)for(const c of one.contexts())await c.close();}}));
  await go(all);await b.close();
  /* 玩家入口要即時吹奏判音：前面的測試頁（含 3D 島）還開著會搶 CPU、錄到的聲音斷斷續續，所以換一個乾淨的瀏覽器再跑（名稱有「3D」的留在前一批） */
  const b2=await L.chromium.launch({args:prac.args}),pl=Object.entries(Object.assign({},Object.fromEntries(Object.entries(prac.tests(b2,site,cloud)).filter(x=>x[0].includes('整體評語'))),player.tests(b2,site,cloud),today.tests(b2,site,cloud),p2.tests(b2,site,cloud))).filter(x=>x[0].includes(want)&&!x[0].includes('3D'));n+=pl.length;
  await go(pl,b2);   /* 一項一項跑，跑完就關 */
  await b2.close();site.close();console.log(bad?`有 ${bad}／${n} 項沒過，先不要上線`:`${n} 項全部通過`);process.exit(bad?1:0);
})();
