const W=720,H=820;
const pixels=new Uint8Array(W*H*4);
const C={bg:[15,20,31],panel:[23,31,46],cellA:[39,53,72],cellB:[27,39,56],line:[91,111,137],white:[239,244,250],muted:[174,188,205],green:[38,205,132],red:[255,91,105],blue:[72,157,255],yellow:[255,202,74],ladder:[67,205,151],snake:[246,105,115]};
function rect(x,y,w,h,c){for(let yy=Math.max(0,y|0);yy<Math.min(H,(y+h)|0);yy++)for(let xx=Math.max(0,x|0);xx<Math.min(W,(x+w)|0);xx++)set(xx,yy,c);}
function set(x,y,c){if(x<0||y<0||x>=W||y>=H)return;const i=(y*W+x)*4;pixels[i]=c[0];pixels[i+1]=c[1];pixels[i+2]=c[2];pixels[i+3]=255;}
function circle(cx,cy,r,c){for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++)if((x-cx)**2+(y-cy)**2<=r*r)set(x,y,c);}
function line(x0,y0,x1,y1,c,t=3){const dx=x1-x0,dy=y1-y0,n=Math.max(Math.abs(dx),Math.abs(dy),1);for(let i=0;i<=n;i++){const x=x0+dx*i/n,y=y0+dy*i/n;circle(x,y,t/2,c);}}
const FONT={"0":[14,17,19,21,25,17,14],"1":[4,12,4,4,4,4,14],"2":[14,17,1,2,4,8,31],"3":[30,1,1,14,1,17,14],"4":[2,6,10,18,31,2,2],"5":[31,16,16,30,1,17,14],"6":[6,8,16,30,17,17,14],"7":[31,1,2,4,8,8,8],"8":[14,17,17,14,17,17,14],"9":[14,17,17,15,1,2,12]};
function textDigits(str,x,y,scale,color){for(const ch of String(str)){const glyph=FONT[ch];if(glyph)for(let r=0;r<7;r++)for(let col=0;col<5;col++)if(glyph[r]&(1<<(4-col)))rect(x+col*scale,y+r*scale,scale,scale,color);x+=6*scale;}}
function point(square){const band=Math.floor((square-1)/10),offset=(square-1)%10,col=band%2===0?offset:9-offset;return {x:72+col*64,y:688-band*64};}
function poly(points,color,width){for(let i=1;i<points.length;i++)line(points[i-1].x,points[i-1].y,points[i].x,points[i].y,color,width);}
function ladder(a,b){const p=point(a),q=point(b),dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1,nx=-dy/len*9,ny=dx/len*9;line(p.x+nx,p.y+ny,q.x+nx,q.y+ny,C.ladder,5);line(p.x-nx,p.y-ny,q.x-nx,q.y-ny,C.ladder,5);for(let t=.12;t<.95;t+=.16){const x=p.x+dx*t,y=p.y+dy*t;line(x+nx,y+ny,x-nx,y-ny,C.ladder,4);}}
function snake(a,b){const p=point(a),q=point(b),dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,pts=[];for(let i=0;i<=24;i++){const t=i/24,w=Math.sin(t*Math.PI*6)*11;pts.push({x:p.x+dx*t+nx*w,y:p.y+dy*t+ny*w});}poly(pts,C.snake,12);circle(p.x,p.y,12,C.snake);circle(p.x-4,p.y-2,2,C.white);circle(p.x+4,p.y-2,2,C.white);circle(q.x,q.y,8,C.snake);}
function crc32(data){let c=0xffffffff;for(const b of data){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function u32(n){return new Uint8Array([(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255]);}
function chunk(type,data){const t=new TextEncoder().encode(type),out=new Uint8Array(12+data.length);out.set(u32(data.length),0);out.set(t,4);out.set(data,8);out.set(u32(crc32(out.subarray(4,8+data.length))),8+data.length);return out;}
function join(parts){const n=parts.reduce((a,p)=>a+p.length,0),out=new Uint8Array(n);let o=0;for(const p of parts){out.set(p,o);o+=p.length;}return out;}
export async function renderSnakesPng(state){
 pixels.fill(0);for(let i=0;i<W*H;i++){pixels[i*4]=C.bg[0];pixels[i*4+1]=C.bg[1];pixels[i*4+2]=C.bg[2];pixels[i*4+3]=255;}
 rect(28,24,664,772,C.panel);
 // 10x10 checkerboard with a clear serpentine numbering path.
 for(let n=1;n<=100;n++){
  const band=Math.floor((n-1)/10),offset=(n-1)%10,col=band%2===0?offset:9-offset,row=9-band;
  const x=40+col*64,y=80+row*64,p=point(n);
  rect(x,y,64,64,(row+col)%2===0?C.cellA:C.cellB);
  rect(x,y,64,2,C.line);rect(x,y,2,64,C.line);
  textDigits(n,x+5,y+5,2,C.muted);
 }
 rect(40,80,640,3,C.line);rect(40,80,3,640,C.line);rect(677,80,3,640,C.line);rect(40,717,640,3,C.line);
 for(const [a,b] of Object.entries(state.ladders||{}))ladder(Number(a),Number(b));
 for(const [a,b] of Object.entries(state.snakesMap||{}))snake(Number(a),Number(b));
 const colors=[C.green,C.red,C.blue,C.yellow];
 for(let i=0;i<(state.positions||[]).length;i++){const sq=state.positions[i];if(sq>0){const p=point(sq),offset=(i%2?10:-10);circle(p.x+offset,p.y-13,12,[15,20,31]);circle(p.x+offset,p.y-13,9,colors[i%4]);}}
 // start / finish markers
 const start=point(1),finish=point(100);circle(start.x,start.y,7,C.green);circle(finish.x,finish.y,7,C.yellow);
 const raw=new Uint8Array(H*(1+W*4));for(let y=0;y<H;y++){const off=y*(1+W*4);raw[off]=0;raw.set(pixels.subarray(y*W*4,(y+1)*W*4),off+1);}
 const compressed=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
 const ihdr=join([u32(W),u32(H),new Uint8Array([8,6,0,0,0])]);
 return join([new Uint8Array([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",compressed),chunk("IEND",new Uint8Array())]);
}
