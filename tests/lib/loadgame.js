// 讀取 index.html 依序列出的 js/*.js，串成一段程式碼（Node 煙霧測試用）
const fs=require('fs'),path=require('path');
module.exports=function(){
  const root=path.join(__dirname,'..','..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const names=[...html.matchAll(/<script src="(js\/[\w-]+\.js)[^"]*"><\/script>/g)].map(m=>m[1]);
  if(!names.length)throw new Error('index.html 找不到 js 模組');
  return names.map(n=>fs.readFileSync(path.join(root,n),'utf8')).join('\n');
};
