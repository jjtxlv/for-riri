
(() => {
  const canvas = document.getElementById("bouquet");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const TAU = Math.PI * 2;

  let W = 0, H = 0, DPR = 1, start = null;

  const P = {
    white: ["#bda9a2", "#d6c6be", "#e9dcd4", "#f8eee7", "#fffaf5"],
    red: ["#511326", "#762039", "#a32d49", "#c65369", "#e58a96"],
    wine: ["#391124", "#57182f", "#78233e", "#a13a55", "#cf7180"],
    green: ["#293e35", "#3b5948", "#59745d", "#839681"],
    ivory: ["#cbb8aa", "#e7d8ca", "#fff6eb"],
    ribbon: ["#621a32", "#91314b", "#c45b70"]
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);

  // ------------------------------------------------
  // BOUQUET LAYOUT
  // ------------------------------------------------

  const flowers = [
    {x:-.70,y:1.05,z:-.20,type:"rose",color:"white",r:.205},
    {x:-.37,y:1.30,z:-.25,type:"rose",color:"white",r:.205},
    {x: .00,y:1.37,z:-.25,type:"rose",color:"wine",r:.205},
    {x: .38,y:1.28,z:-.20,type:"rose",color:"white",r:.205},
    {x: .72,y:1.02,z:-.18,type:"rose",color:"white",r:.205},

    {x:-.86,y:.72,z:.00,type:"tulip",color:"wine",r:.175},
    {x:-.52,y:.87,z:.08,type:"rose",color:"white",r:.205},
    {x:-.18,y:.96,z:.10,type:"rose",color:"red",r:.195},
    {x: .20,y:.96,z:.10,type:"rose",color:"white",r:.205},
    {x: .55,y:.85,z:.08,type:"rose",color:"wine",r:.205},
    {x: .87,y:.70,z:.00,type:"tulip",color:"wine",r:.175},

    {x:-.69,y:.48,z:.23,type:"rose",color:"white",r:.195},
    {x:-.34,y:.55,z:.28,type:"tulip",color:"wine",r:.175},
    {x: .04,y:.55,z:.32,type:"rose",color:"white",r:.21},
    {x: .42,y:.53,z:.25,type:"rose",color:"red",r:.195},
    {x: .74,y:.45,z:.20,type:"rose",color:"white",r:.195}
  ].map((f,i)=>({
    ...f,
    phase:rand(0,TAU),
    delay:.35+i*.14,
    speed:rand(.65,1),
    sway:rand(.009,.018)
  }));

  // ------------------------------------------------
  // GREENERY AND BABY'S BREATH
  // ------------------------------------------------

  const leaves = Array.from({length:17},(_,i)=>({
    side:i%2===0?-1:1,
    x:(i%2===0?-1:1)*rand(.65,1.02),
    y:rand(.12,.68),
    length:rand(.22,.38),
    phase:rand(0,TAU)
  }));

  const filler = Array.from({length:95},()=>({
    x:rand(-.98,.98),
    y:rand(.35,1.45),
    phase:rand(0,TAU),
    delay:rand(3.2,4.4)
  }));

  const stars = Array.from({length:32},()=>({
    x:rand(-1.45,1.45),
    y:rand(-.2,1.8),
    phase:rand(0,TAU),
    speed:rand(.4,1.1)
  }));

  // ------------------------------------------------
  // RESIZE
  // ------------------------------------------------

  function resize(){
    const rect=canvas.getBoundingClientRect();
    W=rect.width;
    H=rect.height;
    DPR=Math.min(window.devicePixelRatio||1,2);

    canvas.width=Math.round(W*DPR);
    canvas.height=Math.round(H*DPR);
    ctx.setTransform(DPR,0,0,DPR,0,0);
  }

  new ResizeObserver(resize).observe(canvas);
  resize();

function point(x,y,scale){
  return {
    x:W*.5+x*scale,
    y:H*.58-y*scale
  };
}

  function glyph(ch,x,y,size,color,alpha=1){
    ctx.globalAlpha=alpha;
    ctx.fillStyle=color;
    ctx.font=`${size}px "DM Mono", monospace`;
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillText(ch,x,y);
    ctx.globalAlpha=1;
  }

  function bloom(f,t){
    const q=clamp((t-f.delay)/1.65,0,1);
    return 1-Math.pow(1-q,3);
  }

  // ------------------------------------------------
  // FLOWER SILHOUETTE
  // ------------------------------------------------

  function roseRadius(angle){
    return .91+.09*Math.cos(5*angle);
  }

  function tulipRadius(angle){
    return .68+.32*Math.pow(Math.max(0,Math.cos(3*angle)),1.15);
  }

  function drawFlower(f,scale,t){
    const open=bloom(f,t);
    if(open<=.001) return;

    const idle=Math.max(0,t-f.delay-1.65);
    const sway=Math.sin(idle*f.speed+f.phase)*f.sway;

    const center=point(f.x+sway,f.y,scale);
    const radius=f.r*scale*open;
    const palette=P[f.color];

    const cell=Math.max(7,scale*.014);
    const aspect=.53;

    const rx=radius;
    const ry=f.type==="tulip"?radius*1.12:radius;

    const cols=Math.ceil(rx*2/cell);
    const rows=Math.ceil(ry*2/(cell*aspect));

    ctx.save();
    ctx.beginPath();

    // Establish the flower silhouette.
    for(let iy=0;iy<=rows;iy++){
      const dy=(iy/rows*2-1);

      for(let ix=0;ix<=cols;ix++){
        const dx=(ix/cols*2-1);
        const a=Math.atan2(-dy,dx);
        const r=Math.sqrt(dx*dx+dy*dy);

        let edge;

        if(f.type==="rose"){
          edge=roseRadius(a);
        }else{
          edge=tulipRadius(a);
          if(dy>.55) edge*=.88;
        }

        if(r<=edge){
          const x=center.x+dx*rx;
          const y=center.y+dy*ry;
          ctx.rect(x-cell*.48,y-cell*.48,cell*.96,cell*.96);
        }
      }
    }

    ctx.clip();

    // Shade the inside of the flower.
    for(let iy=0;iy<=rows;iy++){
      const dy=(iy/rows*2-1);

      for(let ix=0;ix<=cols;ix++){
        const dx=(ix/cols*2-1);
        const a=Math.atan2(-dy,dx);
        const r=Math.sqrt(dx*dx+dy*dy);

        const edge=f.type==="rose"
          ?roseRadius(a)
          :tulipRadius(a);

        if(r>edge) continue;

        const px=center.x+dx*rx;
        const py=center.y+dy*ry;

        const angle=(a+TAU)%TAU;
        const fold=f.type==="rose"
          ?Math.sin(angle*5+r*15+f.phase)
          :Math.sin(angle*3+f.phase);

        const inner=clamp(1-r,0,1);

        let shade=.28+inner*.55+fold*.09;

        if(f.type==="rose"){
          const spiral=Math.sin(angle*2.2-r*12+f.phase);
          shade+=spiral*.10;

          if(r<.22) shade-=.12;
          if(r>.82*edge) shade-=.13;
        }

        if(f.type==="tulip"){
          const seam=Math.abs(Math.sin(angle*1.5));
          if(seam<.16 && r>.20) shade-=.18;
          if(dy>.55) shade-=.10;
        }

        shade=clamp(shade,0,.999);

        const index=Math.floor(shade*palette.length);
        const color=palette[clamp(index,0,palette.length-1)];

        let ch;

        if(r>.82*edge){
          ch=f.type==="rose"?"'":"╱";
        }else if(r<.17){
          ch=f.type==="rose"?"@":"o";
        }else if(r<.36){
          ch=f.type==="rose"
            ?["@","o","%"][Math.floor((angle/TAU*3+3)%3)]
            :"*";
        }else{
          ch=[".",":",";","+","*"][Math.floor((shade*4+angle)%5)];
        }

        glyph(ch,px,py,cell*1.03,color,.96);
      }
    }

    ctx.restore();

    // Rose center.
    if(f.type==="rose" && open>.72){
      const pulse=.85+.15*Math.sin(t*1.2+f.phase);
      glyph("@",center.x,center.y,Math.max(9,radius*.20),palette[2],pulse);
    }
  }

  // ------------------------------------------------
  // STEMS
  // ------------------------------------------------


function drawStems(scale,t){
  flowers.forEach((f,index)=>{
    const reveal=clamp((t-f.delay-.35)/.9,0,1);
    if(!reveal) return;

    const sway=Math.sin(t*.7+f.phase)*f.sway*.7;

    const headX=f.x+sway;
    const headY=f.y-f.r*.58;

    // Individual cut ends, slightly spread apart.
    const endX=(index-(flowers.length-1)/2)*.018;
    const endY=-1.23-(index%3)*.012;

    // The stems gather near the ribbon, then extend below it.
    const control1X=headX*.48;
    const control1Y=.10;
    const control2X=endX*.18;
    const control2Y=-.91;

    for(let i=0;i<=42;i++){
      const q=i/42;
      const inv=1-q;

      const x=
        inv**3*headX+
        3*inv**2*q*control1X+
        3*inv*q**2*control2X+
        q**3*endX;

      const y=
        inv**3*headY+
        3*inv**2*q*control1Y+
        3*inv*q**2*control2Y+
        q**3*endY;

      const p=point(x,y,scale);

      if(i%2===0){
        const color=i%4===0?P.green[2]:P.green[1];
        glyph("│",p.x,p.y,Math.max(9,scale*.019),color,reveal*.95);
      }

      if(i%8===0){
        glyph("·",p.x+3,p.y,Math.max(6,scale*.011),P.green[3],reveal*.8);
      }

      // Slightly angled cut ends.
      if(i>=40 && i%2===0){
        glyph("╱",p.x,p.y,Math.max(8,scale*.017),P.green[2],reveal);
      }
    }
  });
}


  // ------------------------------------------------
  // LEAVES
  // ------------------------------------------------

  function drawLeaves(scale,t){
    leaves.forEach((l,i)=>{
      const sway=Math.sin(t*.7+l.phase)*.045;
      const x1=l.x*.42;
      const y1=l.y-.18;
      const x2=l.x+Math.cos(sway)*l.length;
      const y2=l.y+Math.sin(sway)*l.length;

      for(let j=0;j<=14;j++){
        const q=j/14;
        const x=lerp(x1,x2,q);
        const y=lerp(y1,y2,q);
        const p=point(x,y,scale);

        glyph("╱",p.x,p.y,Math.max(8,scale*.017),P.green[j%4],.82);

        if(j%3===0){
          glyph(".",p.x+l.side*4,p.y-3,8,P.green[2],.8);
        }
      }
    });
  }

  // ------------------------------------------------
  // HAND-TIED BURGUNDY RIBBON
  // No paper wrapping. Stems remain visible.
  // ------------------------------------------------

  function drawRibbon(scale,t){
    const reveal=clamp((t-2.8)/1.1,0,1);
    if(!reveal) return;

    const sway=Math.sin(t*.65)*.008;
    const bandY=-.79;

    // Ribbon band around the gathered stems.
    for(let i=-9;i<=9;i++){
      const u=i/9;
      const x=u*.16+sway;
      const y=bandY+Math.abs(u)*.018;
      const p=point(x,y,scale);

      const ch=Math.abs(u)>.82?"/":"═";
      const color=Math.abs(u)>.65?P.ribbon[2]:P.ribbon[1];

      glyph(ch,p.x,p.y,Math.max(9,scale*.025),color,reveal);
    }

    // Soft folded edges of the ribbon.
    for(let i=-7;i<=7;i++){
      const u=i/7;
      const p=point(u*.13+sway,bandY-.025,scale);
      glyph("·",p.x,p.y,8,P.ribbon[0],reveal*.85);
    }

    // Left and right bow loops.
    const left=point(-.12+sway,-.77,scale);
    const right=point(.12+sway,-.77,scale);

    glyph("(",left.x,left.y,Math.max(17,scale*.075),P.ribbon[2],reveal);
    glyph(")",right.x,right.y,Math.max(17,scale*.075),P.ribbon[2],reveal);

    // Inner folds of the bow.
    glyph("╲",left.x+5,left.y-5,Math.max(9,scale*.027),P.ribbon[1],reveal);
    glyph("╱",right.x-5,right.y-5,Math.max(9,scale*.027),P.ribbon[1],reveal);

    // Center knot.
    const knot=point(sway,-.79,scale);
    glyph("@",knot.x,knot.y,Math.max(12,scale*.045),P.ribbon[2],reveal);

    // Two long ribbon tails.
    for(let i=0;i<=12;i++){
      const q=i/12;

      const leftX=lerp(-.035,-.19,q)+sway;
      const leftY=lerp(-.82,-1.12,q);

      const rightX=lerp(.035,.19,q)+sway;
      const rightY=lerp(-.82,-1.10,q);

      const a=point(leftX,leftY,scale);
      const b=point(rightX,rightY,scale);

      const wave=Math.sin(t*1.2+q*2)*1.5;

      glyph(q>.88?"╲":"/",a.x+wave,a.y,Math.max(9,scale*.022),P.ribbon[2],reveal);
      glyph(q>.88?"╱":"\\",b.x-wave,b.y,Math.max(9,scale*.022),P.ribbon[2],reveal);
    }
  }

  // ------------------------------------------------
  // BABY'S BREATH
  // ------------------------------------------------

  function drawFiller(scale,t){
    filler.forEach((p,i)=>{
      const reveal=clamp((t-p.delay)/.7,0,1);
      if(!reveal) return;

      const sway=Math.sin(t*1.1+p.phase)*.009;
      const q=point(p.x+sway,p.y,scale);
      const twinkle=.75+.25*Math.sin(t*1.8+p.phase);

      glyph(i%5===0?"*":".",q.x,q.y,i%5===0?10:8,P.ivory[i%3],reveal*twinkle);
    });
  }

  // ------------------------------------------------
  // AMBIENT DETAILS
  // ------------------------------------------------

  function drawStars(scale,t){
    stars.forEach((s,i)=>{
      const q=point(s.x+Math.sin(t*.15+s.phase)*.025,s.y,scale);
      const alpha=.15+.25*(.5+.5*Math.sin(t*s.speed+s.phase));

      glyph(i%5===0?"*":"·",q.x,q.y,9,"#e8d7d8",alpha);
    });
  }

  // ------------------------------------------------
  // SCENE
  // ------------------------------------------------

  function drawScene(t){
    ctx.clearRect(0,0,W,H);

const scale=Math.min(W*.43,H*.33);

    drawStars(scale,t);

    // Greenery behind the flowers.
    drawLeaves(scale,t);
    drawStems(scale,t);

    // Flowers.
    [...flowers]
      .sort((a,b)=>a.z-b.z)
      .forEach(f=>drawFlower(f,scale,t));

    // Filler flowers and hand-tied ribbon.
    drawFiller(scale,t);
    drawRibbon(scale,t);
  }

  // ------------------------------------------------
  // ANIMATION
  // ------------------------------------------------

  function animate(now){
    if(start===null) start=now;

    const t=(now-start)/1000;

    drawScene(t);
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();
