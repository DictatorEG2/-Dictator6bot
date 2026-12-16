import {renderSnakesPng} from "./snakes-image.js";
import {getSnakesRouteSquares} from "./games.js";

const u16=n=>[n&255,(n>>>8)&255];
const bytes=(...parts)=>Uint8Array.from(parts.flat());
const ascii=s=>Array.from(s,c=>c.charCodeAt(0));
function concat(parts){const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){out.set(p,at);at+=p.length;}return out;}
function read32(a,i){return ((a[i]*0x1000000)+(a[i+1]<<16)+(a[i+2]<<8)+a[i+3])>>>0;}
async function decodeBoardPng(png){
 let width=0,height=0,bitDepth=0,colorType=0;const idats=[];
 for(let p=8;p<png.length;){
  const size=read32(png,p),type=String.fromCharCode(...png.subarray(p+4,p+8)),data=png.subarray(p+8,p+8+size);
  if(type==="IHDR"){width=read32(data,0);height=read32(data,4);bitDepth=data[8];colorType=data[9];}
  if(type==="IDAT")idats.push(data);
  p+=size+12;
 }
 if(bitDepth!==8||colorType!==6)throw new Error("Unsupported board PNG format");
 const compressed=concat(idats);
 const raw=new Uint8Array(await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
 const stride=width*4,rgba=new Uint8Array(height*stride);
 for(let y=0;y<height;y++){
  const source=y*(stride+1),filter=raw[source];
  if(filter!==0)throw new Error("Unexpected PNG row filter");
  rgba.set(raw.subarray(source+1,source+1+stride),y*stride);
 }
 return {width,height,rgba};
}
function lzw(indices){
 const clear=256,end=257;let size=9,next=258,dict=new Map(),bits=0,bitCount=0,out=[];
 const emit=code=>{bits|=code<<bitCount;bitCount+=size;while(bitCount>=8){out.push(bits&255);bits>>>=8;bitCount-=8;}};
 emit(clear);
 if(indices.length){let prefix=indices[0];for(let i=1;i<indices.length;i++){
  const value=indices[i],key=prefix*256+value,found=dict.get(key);
  if(found!==undefined){prefix=found;continue;}
  emit(prefix);
  if(next<4096){dict.set(key,next++);if(next===(1<<size)&&size<12)size++;}
  else{emit(clear);dict.clear();size=9;next=258;}
  prefix=value;
 }emit(prefix);}
 emit(end);if(bitCount)out.push(bits&255);
 const blocks=[];for(let i=0;i<out.length;i+=255){const chunk=out.slice(i,i+255);blocks.push(Uint8Array.from([chunk.length,...chunk]));}
 blocks.push(new Uint8Array([0]));return concat(blocks);
}
export function encodeGifFrames(width,height,frames){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>65535||height>65535||!frames.length)throw new Error("Invalid GIF dimensions or frames");
 const palette=[],paletteMap=new Map(),indexed=[];
 for(const frame of frames){
  if(frame.pixels.length!==width*height*4)throw new Error("Invalid GIF frame pixels");
  const pixels=new Uint8Array(width*height);
  for(let p=0,j=0;p<frame.pixels.length;p+=4,j++){
   const key=(frame.pixels[p]<<16)|(frame.pixels[p+1]<<8)|frame.pixels[p+2];
   let index=paletteMap.get(key);
   if(index===undefined){index=palette.length;if(index>=256)throw new Error("GIF palette exceeds 256 colors");paletteMap.set(key,index);palette.push(key);}
   pixels[j]=index;
  }
  indexed.push({pixels,delay:frame.delay||12});
 }
 const table=new Uint8Array(768);
 for(let i=0;i<palette.length;i++){table[i*3]=(palette[i]>>>16)&255;table[i*3+1]=(palette[i]>>>8)&255;table[i*3+2]=palette[i]&255;}
 const header=concat([Uint8Array.from(ascii("GIF89a")),Uint8Array.from([...u16(width),...u16(height),0xF7,0,0]),table]);
 const chunks=[header];
 for(const frame of indexed){
  chunks.push(Uint8Array.from([0x21,0xF9,0x04,0x00,...u16(frame.delay),0x00,0x00]));
  chunks.push(Uint8Array.from([0x2C,...u16(0),...u16(0),...u16(width),...u16(height),0x00,0x08]));
  chunks.push(lzw(frame.pixels));
 }
 chunks.push(new Uint8Array([0x3B]));return concat(chunks);
}
function drawCircle(rgba,width,height,cx,cy,r,color){
 for(let y=Math.max(0,Math.floor(cy-r));y<=Math.min(height-1,Math.ceil(cy+r));y++)
  for(let x=Math.max(0,Math.floor(cx-r));x<=Math.min(width-1,Math.ceil(cx+r));x++)
   if((x-cx)**2+(y-cy)**2<=r*r){const p=(y*width+x)*4;rgba[p]=color[0];rgba[p+1]=color[1];rgba[p+2]=color[2];rgba[p+3]=255;}
}
function paintPlayers(base,state){
 const rgba=base.rgba.slice(),colors=[[38,205,132],[255,91,105],[72,157,255],[255,202,74]];
 for(let i=0;i<(state.positions||[]).length;i++){
  const square=state.positions[i];if(square<=0)continue;
  const band=Math.floor((square-1)/10),offset=(square-1)%10,col=band%2===0?offset:9-offset;
  const x=72+col*64+(i%2?10:-10),y=688-band*64-13;
  drawCircle(rgba,base.width,base.height,x,y,12,[15,20,31]);
  drawCircle(rgba,base.width,base.height,x,y,9,colors[i%4]);
 }
 return rgba;
}
export async function renderSnakesGif(finalState,rolls=[]){
 const state=JSON.parse(JSON.stringify(finalState)),baseState=JSON.parse(JSON.stringify(finalState));
 baseState.positions=[];
 const base=await decodeBoardPng(await renderSnakesPng(baseState)),frames=[];
 const add=(delay=12)=>frames.push({pixels:paintPlayers(base,state),delay});
 for(const roll of rolls)state.positions[roll.player]=roll.from;
 add(12);
 for(const roll of rolls){
  for(const square of roll.path||[]){state.positions[roll.player]=square;add(11);}
  if(roll.transition){
   const route=getSnakesRouteSquares(roll.transition.from,roll.transition.to);
   for(const square of route.slice(1)){state.positions[roll.player]=square;add(11);}
  }
 }
 state.positions=[...finalState.positions];add(45);
 return encodeGifFrames(base.width,base.height,frames);
}
