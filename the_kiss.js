function gold(t){
  // gold leaf goes on flake by flake, in square patches
  each((x,y)=>{
    if(hash(x,y)>t/2.2)return;
    const p=hash(x/7|0,y/4|0),h=hash(y,x);
    const k=.75+.3*p+.12*Math.sin(T*1.6+h*40);
    tint(x,y,'.,:;'[h*4|0],LEAF[p*4|0],k);
  });
  for(let i=0;i<110&&t>1;i++){        // dust drifts and glints
    const x=(hash(i,3)*COLS+T*(.5+hash(i,5)))%COLS;
    const y=(hash(i,4)*ROWS-T*.6*hash(i,6)+ROWS*9)%ROWS;
    const s=Math.sin(T*2+i*1.9);
    if(s>.5)tint(x,y,s>.9?'*':'+',SPARK,1,1);
  }
}
function meadow(t){
  // a cliff of flowers grows up, and the grass sways in the wind
  each((x,y,u,v)=>{
    const top=1000-ease(clamp(t/2))*(1000-ground(u));
    if(v<top||u>cliff(v))return;
    const h=hash(x,y),w=Math.sin(T*1.8+u/60+v/90);
    if(h<.24)return tint(x,y,h<.06?'@':'*',
      BLOOM[(h*99|0)%5],.9+.2*w,h<.04);
    tint(x,y,w>.3?'/':w<-.3?'\\':'|',GRASS[h*4|0]);
  });
}
function aura(t){
  // a golden bell pours down around them; light runs across it
  const fill=ease(clamp(t/2.2))*900,run=(T*300)%2400-200;
  each((x,y,u,v)=>{
    const e=bell(u,v);
    if(e<0||v>fill+hash(x,y)*60)return;
    const s=Math.sin(u/17+2*Math.sin(v/41)+T*.8)
      *Math.sin(v/21+2*Math.sin(u/33)-T*.6);
    const shine=Math.exp(-sq((u+v-run)/110));
    const c=e<12?RIM:CLOAK[(s*2+2)&3];
    const ch=e<12?'|':s>.35?'@':s>-.2?'o':'~';
    tint(x,y,ch,c,1+.4*shine,shine>.85);
  });
}
function robe(t){
  // his robe: black, white and silver blocks, laid like tiles
  RECTS.forEach((o,n)=>{
    if(t<n*.03)return;
    const k=o.c?.9+.18*Math.sin(T*2.4+n):1;  // pale ones shimmer
    for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++){
      const x=o.x+i,y=o.y+j;
      tint(x,y,'#=:'[o.c],BLOCK[o.c],k);
    }
  });
}
function dress(t){
  // her dress blooms: rings that keep flowing outward
  DOTS.forEach(([u,v,size,pal],n)=>{
    const r=size*ease(clamp((t-n*.035)/.7));
    around(u,v,r,(x,y,d)=>{
      if(!dressAt(U(x),V(y)))return;
      const ring=Math.floor(d/size*3-T*1.4)&3;
      if(d<size*.25)return tint(x,y,'@',pal[3],1.1,1);
      tint(x,y,ring&1?'o':'0',pal[ring],1,pal!==RING&&!ring);
    });
  });
}
function lovers(t){
  // then the two of them: her face, his curls, her copper hair
  PARTS.forEach(([o,pal,chs],n)=>{
    const p=ease(clamp((t-n*.18)/.9));
    each((x,y,u,v)=>{
      if(oval(u,v,o)>p)return;
      const h=hash(x,y),i=h*chs.length|0;
      tint(x,y,chs[i%chs.length],pal[i],.92+.1*Math.sin(T*2+h*9));
    });
  });
  if(t>2)FACE.forEach(([u,v,ch,c])=>tint(X(u),Y(v),ch,c));
}
function vines(t){
  // golden strands slip from her feet down the cliff of flowers
  for(let i=0;i<7;i++){
    const u0=712+i*12,len=ease(clamp(t/1.8-i*.07))*(285-i*14);
    for(let v=735;v<735+len;v+=6){
      const f=(v-735)/285,u=u0-30*f+14*f*Math.sin(v/38+i+T*1.3);
      tint(X(u),Y(v),i%2?'(':')',GILT,1.1,v+12>735+len);
    }
  }
}
