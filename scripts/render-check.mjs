// بازبینی چشمی بدون مرورگر: همان منطق نقاشی با canvas سمت سرور
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
GlobalFonts.registerFromPath(path.join(root, 'node_modules/@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-600-normal.woff2'), 'Naskh');
GlobalFonts.registerFromPath(path.join(root, 'node_modules/@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff2'), 'Playfair');
GlobalFonts.registerFromPath(path.join(root, 'node_modules/@fontsource/vazirmatn/files/vazirmatn-arabic-600-normal.woff2'), 'Vazir');

const makeCanvas = (w, h) => createCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
const ctx2d = (c) => c.getContext('2d');
function mulberry32(a) {
  a >>>= 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = (c) => { const h = c.replace('#',''); return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]; };
const mix = (a,b,t) => { const pa=hex(a),pb=hex(b); return `rgb(${Math.round(pa[0]+(pb[0]-pa[0])*t)},${Math.round(pa[1]+(pb[1]-pa[1])*t)},${Math.round(pa[2]+(pb[2]-pa[2])*t)})`; };

const STYLES = {
  noir: { contrast:1.26, saturate:0.05, lift:-0.02, bloom:0.34, temp:-0.12, tint:0, letterbox:0.1, ink:'#f5f1e8', accent:'#cbb98f', fontPair:'noir' },
  amber:{ contrast:1.1, saturate:1.12, lift:0.02, bloom:0.5, temp:0.6, tint:0.2, letterbox:0, ink:'#20160d', accent:'#8a5a22', fontPair:'editorial' },
  film: { contrast:0.96, saturate:0.94, lift:0.07, bloom:0.56, temp:0.32, tint:-0.05, letterbox:0, ink:'#2b2119', accent:'#a4712f', fontPair:'soft' },
  editorial:{ contrast:1.03, saturate:0.9, lift:0.1, bloom:0.36, temp:-0.03, tint:0.02, letterbox:0, ink:'#17130f', accent:'#7c6a52', fontPair:'editorial' },
  gallery:{ contrast:1.16, saturate:0.96, lift:-0.03, bloom:0.46, temp:-0.08, tint:0.05, letterbox:0, ink:'#f1ece3', accent:'#bdac8a', fontPair:'modern' },
};
const SCENES = {
  plaster:{ base:['#efe7db','#d5c9b8'], texture:'plaster' },
  silk:{ base:['#e2d4c0','#bda78a'], texture:'fabric' },
  velvet:{ base:['#2a2521','#121010'], texture:'velvet' },
  marble:{ base:['#efeee9','#cbc7be'], texture:'marble' },
  paper:{ base:['#e7dac4','#cab492'], texture:'fiber' },
  stone:{ base:['#dad8d2','#b7b4ab'], texture:'stone' },
};

function paintBackdrop(ctx, w, h, scene, rnd) {
  const [a,b]=scene.base;
  const g=ctx.createLinearGradient(0,0,w*0.4,h);
  g.addColorStop(0,a); g.addColorStop(0.55,mix(a,b,0.4+rnd()*0.2)); g.addColorStop(1,b);
  ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
  const tex=makeCanvas(w,h); const t=ctx2d(tex); const unit=Math.max(1,Math.round(w/300));
  if (scene.texture==='plaster'||scene.texture==='stone') {
    for(let i=0;i<2200;i++){t.globalAlpha=0.03+rnd()*0.055;t.fillStyle=rnd()>0.5?'#ffffff':'#3f352c';
      t.beginPath();t.ellipse(rnd()*w,rnd()*h,(1+rnd()*6)*unit,(0.8+rnd()*4)*unit,rnd()*3,0,7);t.fill();}
  } else if (scene.texture==='fabric') {
    for(let i=0;i<40;i++){const x=rnd()*w;const grad=t.createLinearGradient(x-w*0.14,0,x+w*0.14,h);
      grad.addColorStop(0,'rgba(255,255,255,0)');grad.addColorStop(0.5,i%2?'rgba(255,252,246,0.32)':'rgba(78,58,36,0.28)');grad.addColorStop(1,'rgba(255,255,255,0)');
      t.fillStyle=grad;t.save();t.translate(x,h/2);t.rotate(-0.26+rnd()*0.18);t.fillRect(-w*0.1,-h,w*(0.05+rnd()*0.16),h*2);t.restore();}
  } else if (scene.texture==='velvet') {
    for(let i=0;i<90;i++){const x=rnd()*w;const grad=t.createRadialGradient(x,rnd()*h,0,x,h*0.5,w*0.26);
      grad.addColorStop(0,'rgba(255,232,204,0.1)');grad.addColorStop(1,'rgba(0,0,0,0)');t.fillStyle=grad;t.fillRect(0,0,w,h);}
  } else if (scene.texture==='marble') {
    t.globalAlpha=0.16;
    for(let i=0;i<22;i++){t.strokeStyle=i%3===0?'#8d887c':'#a9a397';t.lineWidth=unit*(0.5+rnd()*2.2);t.beginPath();
      let x=rnd()*w,y=-20;t.moveTo(x,y);while(y<h+20){x+=(rnd()-0.5)*w*0.07;y+=h*0.05;t.lineTo(x,y);}t.stroke();}
  } else if (scene.texture==='fiber') {
    for(let i=0;i<1600;i++){t.globalAlpha=0.04+rnd()*0.07;t.strokeStyle=rnd()>0.5?'#6b5333':'#fffaf0';t.lineWidth=unit*(0.4+rnd()*0.9);
      const x=rnd()*w,y=rnd()*h;t.beginPath();t.moveTo(x,y);t.lineTo(x+(rnd()-0.5)*w*0.07,y+(rnd()-0.5)*h*0.035);t.stroke();}
  }
  t.globalAlpha=1; ctx.drawImage(tex,0,0);
  const lx=w*(0.24+rnd()*0.14), ly=h*0.06;
  const lg=ctx.createRadialGradient(lx,ly,0,lx,ly,Math.max(w,h)*0.95);
  lg.addColorStop(0,'rgba(255,249,238,0.5)');lg.addColorStop(0.5,'rgba(255,244,228,0.14)');lg.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=lg;ctx.fillRect(0,0,w,h);
}

function compose(project,w,h,aspect){
  const mode=project.frame; const m=w*0.085;
  const band = project.style==='noir' ? {y:h*0.9,h:h*0.1} : null;
  if(mode==='bleed'){
    const textTop = project.camera==='flatlay'||project.camera==='duet';
    return { photo:{x:0,y:0,w,h}, product:{x:0,y:0,w,h},
      text: textTop?{x:m,y:h*0.055,w:w-m*2,h:h*0.2,align:'right'}:{x:m,y:h*0.64,w:w-m*2,h:h*0.22,align:'right'}, band };
  }
  const grow = mode==='halo'?1.22:1;
  let pw=0,ph=0;
  switch(project.camera){
    case 'macro': ph=h*0.52*grow; pw=Math.min(w*0.9,ph*aspect); break;
    case 'flatlay': pw=Math.min(w*0.6,h*0.44*aspect)*grow; ph=pw/aspect; break;
    case 'duet': pw=Math.min(w*0.56,h*0.5*aspect)*grow; ph=pw/aspect; break;
    case 'mirror': pw=Math.min(w*0.6,h*0.5*aspect)*grow; ph=pw/aspect; break;
    default: pw=Math.min(w*0.68,h*0.5*aspect)*grow; ph=pw/aspect;
  }
  ph=Math.min(ph,h*0.62*grow); pw=ph*aspect;
  const textTop = project.camera==='flatlay'||project.camera==='macro'||project.camera==='duet';
  const photoY = textTop ? h*0.34-ph/2+h*0.24 : h*0.47-ph/2;
  const photoX = project.camera==='duet'? w*0.56-pw/2 : w*0.5-pw/2+(textTop?0:w*0.02);
  const y=Math.min(h-ph-m*0.4,Math.max(m*0.6,photoY));
  return { photo:{x:photoX,y,w:pw,h:ph}, product:{x:photoX,y,w:pw,h:ph},
    text: textTop?{x:m,y:h*0.06,w:w-m*2,h:h*0.2,align:'right'}:{x:m,y:h*0.66,w:w-m*2,h:h*0.24,align:'right'}, band };
}

function coverCrop(img,w,h,focus){
  const scale=Math.max(w/img.width,h/img.height);
  const dw=img.width*scale, dh=img.height*scale;
  let dx=w/2-(focus.x/img.width)*dw, dy=h/2-(focus.y/img.height)*dh;
  dx=Math.min(0,Math.max(w-dw,dx)); dy=Math.min(0,Math.max(h-dh,dy));
  return {dx,dy,dw,dh,scale};
}

function featheredRectMask(w,h,x,y,rw,rh,feather){
  const c=makeCanvas(w,h); const ctx=ctx2d(c);
  const g=ctx.createRadialGradient(x+rw/2,y+rh/2,0,x+rw/2,y+rh/2,Math.max(rw,rh)*0.75);
  g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(0.72,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(x,y,rw,rh);
  const soft=makeCanvas(w,h); const sc=ctx2d(soft); sc.filter=`blur(${Math.max(2,Math.round(feather))}px)`; sc.drawImage(c,0,0);
  return soft;
}

function wrapText(ctx,text,maxWidth,maxLines=3){
  const words=text.split(/\s+/).filter(Boolean); const lines=[]; let line='';
  for(const word of words){
    const test=line?`${line} ${word}`:word;
    if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word;if(lines.length===maxLines){line='';break;}}
    else line=test;
  }
  if(line&&lines.length<maxLines)lines.push(line);
  return lines;
}

function drawType(ctx,project,style,c,w,h){
  const isFa=(s)=>/[\u0600-\u06FF]/.test(s);
  const stackFa = style.fontPair==='soft'||style.fontPair==='modern' ? 'Vazir' : 'Naskh';
  const stackLatin = style.fontPair==='modern'||style.fontPair==='soft' ? 'Vazir' : 'Playfair';
  const onPhoto = project.frame==='bleed';
  const box=c.text;
  ctx.save();
  ctx.textAlign='right';
  const anchorX=box.x+box.w;
  if(onPhoto && project.textMode!=='none'){
    ctx.save(); ctx.globalCompositeOperation='multiply';
    const top = box.y+box.h/2>h/2;
    const g=ctx.createLinearGradient(0,top?box.y-h*0.04:box.y-h*0.02,0,top?box.y+box.h+h*0.06:box.y+box.h+h*0.1);
    if(top){g.addColorStop(0,'rgba(96,74,52,0.5)');g.addColorStop(1,'rgba(120,96,70,0)');}
    else{g.addColorStop(0,'rgba(120,96,70,0)');g.addColorStop(0.45,'rgba(96,74,52,0.5)');g.addColorStop(1,'rgba(70,52,34,0.1)');}
    ctx.fillStyle=g;ctx.fillRect(0,box.y-h*0.05,w,box.h+h*0.12); ctx.restore();
  }
  const head = project.textMode==='hook'?project.headline: project.textMode==='price'? (project.price||'—') : project.brand;
  if(project.textMode!=='none'&&head.trim()){
    let size=Math.round(w*(project.textMode==='price'?0.115:project.textMode==='hook'?0.072:0.052));
    ctx.font=`600 ${size}px ${isFa(head)?stackFa:stackLatin}`;
    let lines=wrapText(ctx,head,box.w,project.textMode==='hook'?3:2);
    let guard=0;
    while((lines.length*size*1.3>box.h||lines.some(l=>ctx.measureText(l).width>box.w))&&size>w*0.026&&guard++<24){
      size=Math.round(size*0.92); ctx.font=`600 ${size}px ${isFa(head)?stackFa:stackLatin}`;
      lines=wrapText(ctx,head,box.w,project.textMode==='hook'?3:2);
    }
    const lh=size*1.34; const total=lines.length*lh;
    let y=box.y+Math.max(size,(box.h-total)/2+size*0.86);
    ctx.shadowColor = onPhoto?'rgba(0,0,0,0.42)': style.ink==='#17130f'?'rgba(255,255,255,0.4)':'rgba(0,0,0,0.3)';
    ctx.shadowBlur=w*0.016; ctx.fillStyle=style.ink;
    for(const line of lines){ctx.fillText(line,anchorX,y);y+=lh;}
    ctx.shadowBlur=0;
    if(project.textMode==='hook'){
      const ruleW=Math.min(box.w*0.18,w*0.19);
      ctx.fillStyle=style.accent;ctx.globalAlpha=0.9;
      ctx.fillRect(anchorX-ruleW,y-lh+size*0.42,ruleW,Math.max(1.5,w*0.0032));ctx.globalAlpha=1;
    }
  }
  if(project.showMeta){
    const meta=[project.brand,project.material].filter(Boolean).join('  ·  ');
    const msize=Math.round(w*0.0235);
    ctx.font=`600 ${msize}px ${isFa(meta)?stackFa:stackLatin}`;
    ctx.fillStyle=style.ink; ctx.globalAlpha=0.72;
    const my=c.band? h-h*0.036 : box.y+box.h+h*0.008;
    ctx.fillText(meta,anchorX,Math.min(h-h*0.024,my)); ctx.globalAlpha=1;
  }
  ctx.restore();
}

function applyGrade(ctx,w,h,style,grainAmt,vig){
  if(style.bloom>0){const b=makeCanvas(w,h);const c=ctx2d(b);c.filter=`blur(${Math.round(w*0.018)}px) brightness(1.16)`;c.drawImage(ctx.canvas,0,0);
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=0.04+style.bloom*0.13;ctx.drawImage(b,0,0);ctx.restore();}
  const g2=makeCanvas(w,h);const c2=ctx2d(g2);
  c2.filter=`contrast(${style.contrast}) saturate(${style.saturate}) brightness(${1+style.lift*0.3})`;
  c2.drawImage(ctx.canvas,0,0);ctx.clearRect(0,0,w,h);ctx.drawImage(g2,0,0);
  if(Math.abs(style.temp)>0.02||Math.abs(style.tint)>0.02){
    ctx.save();ctx.globalCompositeOperation='soft-light';
    ctx.fillStyle= style.temp>0 ? `rgba(255,${Math.round(198+style.tint*26)},${Math.round(152-style.tint*36)},${Math.min(0.42,Math.abs(style.temp)*0.55)})`
      : `rgba(${Math.round(146+style.tint*36)},182,255,${Math.min(0.42,Math.abs(style.temp)*0.55)})`;
    ctx.fillRect(0,0,w,h);ctx.restore();
  }
  if(vig>0.01){const g3=ctx.createRadialGradient(w/2,h*0.46,Math.min(w,h)*0.26,w/2,h*0.5,Math.max(w,h)*0.86);
    g3.addColorStop(0,'rgba(0,0,0,0)');g3.addColorStop(1,`rgba(0,0,0,${Math.min(0.55,vig*0.78)})`);ctx.fillStyle=g3;ctx.fillRect(0,0,w,h);}
  if(grainAmt>0.02){const sw=Math.ceil(w/2.5),sh=Math.ceil(h/2.5);const small=makeCanvas(sw,sh);const sc=ctx2d(small);
    const img=sc.createImageData(sw,sh);const rnd=mulberry32(4242);
    for(let i=0;i<img.data.length;i+=4){const n=128+(rnd()-0.5)*255;img.data[i]=n;img.data[i+1]=n;img.data[i+2]=n;img.data[i+3]=255;}
    sc.putImageData(img,0,0);
    const t=makeCanvas(w,h);const tc=ctx2d(t);tc.imageSmoothingEnabled=false;tc.drawImage(small,0,0,w,h);
    ctx.save();ctx.globalCompositeOperation='overlay';ctx.globalAlpha=grainAmt*0.2;ctx.drawImage(t,0,0);ctx.restore();}
}

function environmentLight(ctx,w,h,angle,intensity,dark){
  const a=angle*Math.PI/180; const cx=w/2+Math.cos(a)*w*0.55, cy=h/2+Math.sin(a)*h*0.55;
  ctx.save(); ctx.globalCompositeOperation=dark?'screen':'soft-light';
  const g=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*0.82);
  g.addColorStop(0,`rgba(255,245,228,${0.46*intensity})`);g.addColorStop(0.45,`rgba(255,240,220,${0.16*intensity})`);g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  const sx=w/2-Math.cos(a)*w*0.6, sy=h/2-Math.sin(a)*h*0.6;
  const g2=ctx.createRadialGradient(sx,sy,0,sx,sy,Math.max(w,h)*0.9);
  ctx.globalCompositeOperation='multiply';g2.addColorStop(0,`rgba(96,78,60,${0.28*intensity})`);g2.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g2;ctx.fillRect(0,0,w,h);ctx.restore();
}

function applyHaloMask(ctx,w,h,p){
  const mask=makeCanvas(w,h);const m=ctx2d(mask);
  const cx=p.x+p.w/2, cy=p.y+p.h*0.52, rx=p.w*0.62, ry=p.h*0.6;
  const g=m.createRadialGradient(cx,cy,0,cx,cy,1);
  g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(0.58,'rgba(0,0,0,0.98)');g.addColorStop(0.82,'rgba(0,0,0,0.55)');g.addColorStop(1,'rgba(0,0,0,0)');
  m.save();m.translate(cx,cy);m.scale(rx,ry);m.translate(-cx,-cy);
  m.fillStyle=g;m.fillRect(cx-Math.max(rx,ry)*2,cy-Math.max(rx,ry)*2,Math.max(rx,ry)*4,Math.max(rx,ry)*4);m.restore();
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-over';
}

async function render(shot){
  const img=await loadImage(path.join(root,'public/samples',shot.file));
  const rect=shot.rect??{x:img.width*0.16,y:img.height*0.2,w:img.width*0.68,h:img.height*0.6};
  const W=shot.w??1080, H=shot.h??1350;
  const style=STYLES[shot.style], scene=SCENES[shot.scene];
  const project={ frame:shot.frame??'plate', camera:shot.camera??'hero', style:shot.style, textMode:shot.textMode??'hook',
    headline:shot.head??'', brand:'لاکی', material:'طلای ۱۸ عیار', price:shot.price??'۲٬۴۰۰٬۰۰۰', showMeta:shot.meta??true, protect:shot.protect??true };
  const dark = shot.scene==='velvet'||shot.style==='gallery'||shot.style==='noir';
  const aspect=img.width/img.height;
  const c=makeCanvas(W,H); const ctx=ctx2d(c);
  const rnd=mulberry32(shot.seed??7);
  const comp=compose(project,W,H,aspect);
  paintBackdrop(ctx,W,H,scene,rnd);

  if(project.frame==='bleed'){
    const cover=coverCrop(img,W,H,{x:comp.product.x+comp.product.w/2,y:comp.product.y+comp.product.h/2});
    const base=makeCanvas(W,H); const bctx=ctx2d(base); bctx.imageSmoothingQuality='high';
    bctx.drawImage(img,cover.dx,cover.dy,cover.dw,cover.dh);
    ctx.drawImage(base,0,0);
    environmentLight(ctx,W,H,shot.angle??35,shot.intensity??0.8,dark);
    applyGrade(ctx,W,H,style,shot.grain??0.25,shot.vig??0.4);
    if(project.protect){
      const pad=0.04;
      const pr={ x: cover.dx+rect.x*cover.scale, y: cover.dy+rect.y*cover.scale, w: rect.w*cover.scale, h: rect.h*cover.scale };
      pr.x=Math.max(0,pr.x-pr.w*pad); pr.y=Math.max(0,pr.y-pr.h*pad);
      pr.w=Math.min(W-pr.x,pr.w*(1+pad*2)); pr.h=Math.min(H-pr.y,pr.h*(1+pad*2));
      const mask=featheredRectMask(W,H,pr.x,pr.y,pr.w,pr.h,W*0.055);
      const cut=makeCanvas(W,H); const cctx=ctx2d(cut); cctx.drawImage(c,0,0);
      cctx.globalCompositeOperation='destination-out'; cctx.drawImage(mask,0,0);
      const orig=makeCanvas(W,H); const octx=ctx2d(orig); octx.drawImage(base,0,0);
      octx.globalCompositeOperation='destination-in'; octx.drawImage(mask,0,0);
      ctx.clearRect(0,0,W,H); ctx.drawImage(cut,0,0); ctx.drawImage(orig,0,0);
    }
  } else if(project.frame==='halo'){
    const p=comp.photo;
    const tmp=makeCanvas(W,H); const tctx=ctx2d(tmp);
    tctx.shadowColor=dark?'rgba(0,0,0,0.5)':'rgba(44,28,14,0.4)'; tctx.shadowBlur=W*0.05;
    tctx.drawImage(img,p.x,p.y,p.w,p.h);
    applyHaloMask(tctx,W,H,p);
    ctx.save(); ctx.globalAlpha=0.97; ctx.drawImage(tmp,0,0); ctx.restore();
    environmentLight(ctx,W,H,shot.angle??35,shot.intensity??0.8,dark);
    applyGrade(ctx,W,H,style,shot.grain??0.25,shot.vig??0.4);
  } else {
    const p=comp.photo; const matte=W*0.014;
    ctx.save(); ctx.shadowColor='rgba(28,18,10,0.34)'; ctx.shadowBlur=W*0.06; ctx.shadowOffsetY=H*0.012;
    ctx.fillStyle=dark?'rgba(255,252,246,0.1)':'#fffdf8';
    ctx.fillRect(p.x-matte,p.y-matte,p.w+matte*2,p.h+matte*2); ctx.restore();
    ctx.save(); ctx.imageSmoothingQuality='high'; ctx.drawImage(img,p.x,p.y,p.w,p.h); ctx.restore();
    environmentLight(ctx,W,H,shot.angle??35,shot.intensity??0.8,dark);
    applyGrade(ctx,W,H,style,shot.grain??0.25,shot.vig??0.4);
  }

  if(style.letterbox){const bar=H*style.letterbox;ctx.fillStyle='rgba(9,8,7,0.94)';ctx.fillRect(0,0,W,bar);ctx.fillRect(0,H-bar,W,bar);}
  drawType(ctx,project,style,comp,W,H);
  const out=path.join(root,'tmp',`${shot.name}.jpg`); fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,c.toBuffer('image/jpeg',92));
  console.log('ok',out);
  return { base: null };
}

const SHOTS = {
  hero:{ file:'ring.jpg', name:'A-hero-plate-noir', frame:'plate', camera:'hero', style:'noir', scene:'plaster', head:'یک حلقه، و تمامِ یک روز.', seed:11 },
  macro:{ file:'ring.jpg', name:'B-macro-halo-amber', frame:'halo', camera:'macro', style:'amber', scene:'silk', head:'جزئیاتی که از دور هم دیده می‌شود.', angle:18, seed:22, w:1080,h:1350 },
  story:{ file:'ring.jpg', name:'C-story-bleed-film', frame:'bleed', camera:'hero', style:'film', scene:'paper', head:'امروز، فقط همین یک عدد.', textMode:'hook', seed:33, w:1080,h:1920, grain:0.45 },
  editorial:{ file:'ring.jpg', name:'D-editorial-plate', frame:'plate', camera:'macro', style:'editorial', scene:'marble', head:'فصل جدید.', textMode:'brand', seed:44 },
  velvet:{ file:'ring.jpg', name:'E-gallery-halo', frame:'halo', camera:'hero', style:'gallery', scene:'velvet', head:'یک حلقه،', seed:55 },
  flatlay:{ file:'earrings.jpg', name:'F-flatlay-bleed', frame:'bleed', camera:'flatlay', style:'amber', scene:'paper', head:'گوشواره‌ی مروارید.', seed:66, rect:{x:0,y:0,w:0,h:0} },
  woman:{ file:'woman.jpg', name:'G-woman-bleed', frame:'bleed', camera:'hero', style:'film', scene:'silk', head:'زنجیر نازک، اثرِ ماندگار.', seed:77, textMode:'hook', rect:{x:0,y:0,w:0,h:0} },
  noProtect:{ file:'ring.jpg', name:'H-unprotected-bleed', frame:'bleed', camera:'hero', style:'noir', scene:'plaster', head:'', textMode:'none', protect:false, seed:88 },
};

const key=process.argv[2]??'hero';
if(key==='all'){ for(const k of Object.keys(SHOTS)) await render(SHOTS[k]); }
else await render(SHOTS[key]);
