// node render.js [out.mp4 audio.wav] | node render.js --snap dir t1 t2 ...
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs'),path=require('path');
(async()=>{
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720}});
  p.on('pageerror',e=>{console.error('PAGE ERROR',e.message);process.exit(1);});
  await p.goto('file://'+path.join(__dirname,'film.html'));await p.waitForFunction('window.ready');
  const frame=t=>p.evaluate(t=>{draw(t);return document.getElementById('c').toDataURL('image/jpeg',0.92).split(',')[1];},t);
  const a=process.argv.slice(2);
  if(a[0]==='--snap'){for(const t of a.slice(2))fs.writeFileSync(`${a[1]}/t${t}.jpg`,Buffer.from(await frame(+t),'base64'));}
  else{
    const subs=await p.evaluate(()=>SUBS),ts=s=>new Date(s*1000).toISOString().slice(11,23).replace('.',',');
    fs.writeFileSync(path.join(__dirname,'subtitles_th.srt'),subs.map((s,i)=>`${i+1}\n${ts(s[0])} --> ${ts(s[1])}\n${s[2]}: ${s[3]}\n`).join('\n'));
    const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-i','-','-i',a[1],'-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-t','46','-movflags','+faststart',a[0]],{stdio:['pipe','inherit','inherit']});
    for(let i=0;i<46*30;i++){if(!ff.stdin.write(Buffer.from(await frame(i/30),'base64')))await new Promise(r=>ff.stdin.once('drain',r));}
    ff.stdin.end();await new Promise(r=>ff.on('close',r));
  }
  await b.close();
})();
