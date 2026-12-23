// Tilt copies the largest canvas immediately after each animation callback.
// Keep it first, use the viewport for hit testing and paint the complete frame.
export function makeCabinet() {
  const surface = document.createElement('canvas');
  surface.id = 'cabinet';
  surface.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:8;touch-action:none';
  const ctx = surface.getContext('2d',{alpha:false});
  const art = new Image();
  let zones = [];
  function mount(active,source) {
    if (!active) {
      surface.remove();
      zones = [];
      return;
    }
    if (!surface.isConnected) document.body.prepend(surface);
    if (!art.src) art.src = getComputedStyle(document.documentElement)
      .getPropertyValue('--mary').trim().replace(/^url\(["']?|["']?\)$/g,'');
    const width=Math.max(source.width,document.getElementById('game').width,document.getElementById('flat').width);
    const height=Math.max(source.height,document.getElementById('game').height,document.getElementById('flat').height);
    if(surface.width!==width || surface.height!==height) {
      surface.width=width;
      surface.height=height;
    }
  }
  function paint(source,state) {
    if (!surface.isConnected) return;
    const {mode,score,hp,round,aimX,aimY,charge,guard,gift,left,weapon,notice,tag}=state;
    const w=innerWidth,h=innerHeight,u=Math.min(w/1280,h/720);
    if(!w||!h)return;
    zones=[];
    ctx.setTransform(surface.width/w,0,0,surface.height/h,0,0);
    function label(t,x,y,size,color='#fff',max=w) {
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.font=size*u+'px L, sans-serif';
      ctx.lineJoin='round';
      ctx.lineWidth=size*u*.095;
      ctx.strokeStyle='#102556';
      ctx.strokeText(t,x,y,max);
      ctx.fillStyle=color;
      ctx.fillText(t,x,y,max);
    }
    function pill(id,t,x,y,width,fill='#0b204cec',ink='#fff') {
      const a=width*u,b=66*u;
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(x-a/2,y-b/2,a,b,21*u);
      else ctx.rect(x-a/2,y-b/2,a,b);
      ctx.fillStyle=fill;ctx.fill();
      ctx.lineWidth=2*u;ctx.strokeStyle='#adf3ff';ctx.stroke();
      label(t,x,y,34,ink,a-16*u);
      if(id)zones.push({id,x,y,a,b});
    }
    if(mode!=='play'){
      ctx.fillStyle='#0b2153';ctx.fillRect(0,0,w,h);
      if(art.complete&&art.naturalWidth){
        const scale=Math.max(w/art.width,h/art.height);
        ctx.drawImage(art,(w-art.width*scale)*.72,(h-art.height*scale)*.4,art.width*scale,art.height*scale);
      }
      const x=w*.264;
      label(tag,x,h*.185,30,'#acefff',w*.49);
      label('MARY’S',x,h*.32,104,'#ff5164',w*.46);
      label('SNOWBALLS',x,h*.46,108,'white',w*.48);
      pill('go',mode==='pause'?'Resume':mode==='end'?'Back to arcade':'Play now',x,h*.625,330,'#db354f');
      label('Tap or press A / Space',x,h*.735,29,'white',w*.46);
      label('Arrows to aim    •    B / X to block',x,h*.812,25,'#bcf8ff',w*.48);
      pill('swap',left?'Left-handed':'Right-handed',w-154*u,h-58*u,260);
      return;
    }
    ctx.drawImage(source,0,0,w,h);
    pill('',score+' pts',153*u,52*u,262);
    pill('','ROUND '+round+' / 9',w/2,52*u,270,'#0b204cec','#ffe074');
    pill('','♥'.repeat(Math.max(0,hp)),w-150*u,52*u,250,'#0b204cec','#ff6480');
    if(notice)label(notice,w/2,h*.19,33,'#ffea92',w*.75);
    const pos=x=>left?w-x*u:x*u;
    pill('shield','Shield',pos(138),h-56*u,222,guard?'#06c1a5':'#066995');
    pill('gear',weapon,pos(895),h-56*u,268);
    pill('gift',gift?'Gift ✓':'Gift',pos(1147),h-56*u,204,gift?'#e88626':'#c2234a');
    ctx.beginPath();ctx.arc(aimX,aimY,15*u,0,2*Math.PI);
    ctx.strokeStyle='#11264e';ctx.lineWidth=6*u;ctx.stroke();
    ctx.lineWidth=3*u;ctx.strokeStyle=charge>.5?'gold':'white';ctx.stroke();
  }
  return {surface,mount,paint,hit:(x,y)=>zones.find(z=>Math.abs(x-z.x)<=z.a/2&&Math.abs(y-z.y)<=z.b/2)?.id};
}
