// usage: node render.js out.mp4   |   node render.js stills t1 t2 ...
const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process');
(async()=>{
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});
  p.on('pageerror',e=>{console.error('PAGE ERROR',e);process.exit(1);});
  await p.addInitScript(`window.DATA=${fs.readFileSync(__dirname+'/data.json','utf8')}`);
  await p.goto('file://'+__dirname+'/film.html');await p.evaluate(()=>document.fonts.ready);
  const grab=f=>p.evaluate(f=>{render(f/30,f);return cv.toDataURL('image/jpeg',.92).split(',')[1];},f);
  if(process.argv[2]==='stills'){for(const t of process.argv.slice(3))fs.writeFileSync(`${__dirname}/still_${t}.jpg`,Buffer.from(await grab(Math.round(t*30)),'base64'));}
  else{const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','18',process.argv[2]],{stdio:['pipe','inherit','inherit']});
    for(let f=0;f<750;f++){ff.stdin.write(Buffer.from(await grab(f),'base64'));}
    ff.stdin.end();await new Promise(r=>ff.on('close',r));}
  await b.close();})();
