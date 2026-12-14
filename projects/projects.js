// One renderer for every project. Data is generated from project folders.
const content = document.getElementById("projectContent");
const title = document.getElementById("pageTitle");
const params = new URLSearchParams(location.search);
const category = params.get("category") || "";
const projectId = params.get("project");
const categoryNames = {films: "Films", fabrications: "Fabrications", interacts: "Interactives"};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function path(src) { return "../" + src.split("/").map(encodeURIComponent).join("/"); }
function theme(category) {
  document.body.dataset.theme = categoryNames[category] ? category : "all";
}
function frame(media, category, index) {
  const node = element("figure", "media-frame");
  node.dataset.kind = category;
  if(category==="fabrications"){const mount=element("div","draft-image-mount");mount.append(media);node.append(mount);}else node.append(media);
  const number = String(index + 1).padStart(2, "0");
  const prefix = {fabrications:"FIG.", films:"FRAME", interacts:"DATA"}[category] || "IMAGE";
  node.append(element("figcaption", "frame-label", prefix + " " + number));
  return node;
}
function card(project) {
  const link = element("a", "project-card");
  link.dataset.kind = project.category;
  link.href = "?project=" + encodeURIComponent(project.id);
  if (project.cover) {
    const image = element("img");
    image.src = path(project.cover);
    const focal = project.focal_point || "50% 50%";
    if (/^(?:100|[0-9]{1,2})(?:\.\d+)?%\s+(?:100|[0-9]{1,2})(?:\.\d+)?%$/.test(focal)) image.style.objectPosition = focal;
    image.alt = "";
    image.loading = "lazy";
    if(project.category==="fabrications"){const mount=element("div","draft-image-mount");mount.append(image);link.append(mount);}else link.append(image);
  } else {const placeholder=element("div","project-placeholder");if(project.category==="fabrications"){const mount=element("div","draft-image-mount");mount.append(placeholder);link.append(mount);}else link.append(placeholder);}
  link.append(element("h2", "", project.title));
  link.append(element("p", "", [categoryNames[project.category], project.year].filter(Boolean).join(" · ")));
  return link;
}
function detail(project) {
  theme(project.category);
  title.textContent = categoryNames[project.category].toUpperCase();
  document.title = project.title + " | Hunt Your Vizion";
  const main = element("article", "project-detail");
  const heading = element("header", "project-heading");
  heading.append(element("p", "section-code", {fabrications:"WORKSHOP / PROJECT FILE",films:"SCREENING ROOM / PRODUCTION FILE",interacts:"SYSTEM / PROJECT DATA"}[project.category] || "PROJECT FILE"), element("h2", "", project.title));
  main.append(heading);
  if (project.year) main.append(element("p", "project-year", project.year));
  if (project.description) main.append(element("p", "project-description", project.description));
  main.append(element("h3", "gallery-heading", {fabrications:"Documentation / Figure index",films:"Production / Frame archive",interacts:"Media / Visual data"}[project.category] || "Documentation"));
  const gallery = element("div", "project-media");
  const viewer = element("dialog", "photo-viewer");
  const close = element("button", "", "Close ×");
  close.type = "button";
  const large = element("img");
  const enlarged = frame(large, project.category, 0);
  enlarged.classList.add("enlarged-frame");
  if(project.category==="films"){const finder=element("div","film-viewfinder");finder.setAttribute("aria-hidden","true");for(let i=0;i<4;i++)finder.append(element("i"));const mount=element("div","film-viewfinder-mount");large.replaceWith(mount);mount.append(large,finder);}
  if(project.category==="films"){const brackets=element("div","focus-brackets");brackets.setAttribute("aria-hidden","true");enlarged.append(brackets);}
  viewer.append(close, enlarged);
  close.addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener("close", () => { large.removeAttribute("src"); });
  for (const media of project.media) {
    if (media.type === "video") {
      const video = element("video");
      video.src = path(media.src);
      video.controls = true;
      video.preload = "metadata";
      gallery.append(frame(video, project.category, gallery.children.length));
    } else {
      const img = element("img");
      img.src = path(media.src);
      img.alt = project.title;
      img.loading = "lazy";
      const photo = element("button", "gallery-photo");
      photo.type = "button";
      photo.setAttribute("aria-label", "Enlarge photo " + (gallery.children.length + 1));
      photo.append(img);
      photo.addEventListener("click", () => {
        large.src = img.src;
        large.alt = img.alt;
        enlarged.querySelector(".frame-label").textContent = photo.closest(".media-frame").querySelector(".frame-label").textContent;
        viewer.showModal();
      });
      gallery.append(frame(photo, project.category, gallery.children.length));
    }
  }
  if (project.category === "films") arrangeFilm(gallery, project);
  main.append(gallery, viewer);
  content.replaceChildren(main);
  if (project.category === "fabrications") arrangeBlueprint(gallery);
  if (project.category === "films") activateFilmMotion(gallery);
}
fetch("../projects.json", { cache: "no-store" })
  .then(response => { if (!response.ok) throw new Error("Catalog unavailable"); return response.json(); })
  .then(projects => {
    if (projectId) {
      const found = projects.find(p => p.id === projectId);
      if (!found) { content.textContent = "Project not found."; return; }
      detail(found);
      activateBoard();
      return;
    }
    const selected = categoryNames[category] ? category : "";
    theme(selected);
    title.textContent = selected ? categoryNames[selected].toUpperCase() : "PROJECTS";
    for (const link of document.querySelectorAll(".collection-header nav a")) {
      const target = new URL(link.href).searchParams.get("category") || "";
      if (target === selected) link.setAttribute("aria-current", "page");
    }
    const filtered = projects.filter(p => !selected || p.category === selected);
    if (!filtered.length) { content.textContent = "No projects here yet."; return; }
    const grid = element("div", "project-grid");
    filtered.forEach(p => grid.append(card(p)));
    content.replaceChildren(grid);
    activateBoard();
  })
  .catch(error => { content.textContent = "Couldn't load the project catalog. " + error.message; });

function activateBoard(){
 if(document.body.dataset.theme!=="interacts") return;
 const board=element("div","circuit-board"); board.setAttribute("aria-hidden","true");
 const ns="http://www.w3.org/2000/svg", svg=document.createElementNS(ns,"svg");
 board.append(svg); document.body.prepend(board);
 let pointer=null, pending=false, traces=[];
 const nodes=[...document.querySelectorAll('.project-media > .media-frame[data-kind="interacts"],.project-card[data-kind="interacts"]')];
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 function draw(){
  svg.replaceChildren();traces=[];
  const w=document.documentElement.clientWidth,h=Math.ceil(Math.max(document.querySelector("#projectContent").getBoundingClientRect().bottom+scrollY+40,innerHeight));
  svg.setAttribute("viewBox","0 0 "+w+" "+h);board.style.height=h+"px";board.style.width=w+"px";svg.style.width=w+"px";svg.style.height=h+"px";
  nodes.forEach((node,i)=>{
   const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+scrollY+r.height/2;
   const side=x<w/2?-1:1;
   const offPage=i%2===0;
   const edge=x+side*r.width/2;
   const bend=Math.max(8,Math.min(w-8,edge+side*(8+(i%3)*4)));
   const rail=offPage?(side<0?-8:w+8):Math.max(12,Math.min(w-12,bend+side*(25+(i%3)*12)));
   const startY=y+(i%3-1)*Math.min(45,r.height/4);
   const jog=startY+(i%2?1:-1)*Math.min(35,r.height/5);
   const mid=bend+(rail-bend)*.45;
   const d="M "+rail+" "+startY+" H "+mid+" V "+jog+" H "+bend+" V "+y+" H "+x;
   const path=document.createElementNS(ns,"path");path.setAttribute("d",d);path.setAttribute("class","board-trace");svg.append(path);
   const pulse=document.createElementNS(ns,"path");pulse.setAttribute("d",d);pulse.setAttribute("class","board-pulse");svg.append(pulse);
   const dot=document.createElementNS(ns,"circle");dot.setAttribute("cx",rail);dot.setAttribute("cy",startY);dot.setAttribute("r","6");dot.setAttribute("class","board-pad");if(!offPage)svg.append(dot);
   traces.push({node,path,pulse});
  });
 }
 function update(){
  pending=false;
  const strength=reduced.matches?0:0.75;
  const measurements=nodes.map(node=>{const r=node.getBoundingClientRect();return {node,dx:pointer?pointer.x-r.left-r.width/2:0,dy:pointer?pointer.y-r.top-r.height/2:0};});
  measurements.forEach(({node,dx,dy},i)=>{
   const proximity=pointer&&!document.querySelector(".photo-viewer[open]")?Math.max(0,1-Math.hypot(dx,dy)/330)*strength:0;
   node.style.setProperty("--activity",proximity.toFixed(3));
   node.style.setProperty("--rx",(-dy/330*50*proximity)+"deg");
   node.style.setProperty("--ry",(dx/330*50*proximity)+"deg");
   node.style.setProperty("--lift",(-16*proximity)+"px");
   if(traces[i])traces[i].pulse.style.opacity=String(proximity);
  });
 }
 function queue(){if(!pending){pending=true;requestAnimationFrame(update);}}
 document.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){pointer={x:e.clientX,y:e.clientY};queue();}},{passive:true});
 document.documentElement.addEventListener("pointerleave",()=>{pointer=null;queue();});
 window.addEventListener("blur",()=>{pointer=null;queue();});
 window.addEventListener("scroll",queue,{passive:true});
 let layoutPending=false;function layout(){if(!layoutPending){layoutPending=true;requestAnimationFrame(()=>{layoutPending=false;draw();queue();});}}
 const observer=new ResizeObserver(layout);observer.observe(document.querySelector("#projectContent"));nodes.forEach(n=>observer.observe(n));window.addEventListener("resize",layout);layout();
}

function arrangeFilm(gallery, project){
 const frames=[...gallery.children], photos=project.media.filter(m=>m.type==="image");
 const angles=[-3,2.5,-4,2];
 const mobile=matchMedia("(max-width:760px)");
 function filler(){
  const cell=element("div","film-filler");cell.setAttribute("aria-hidden","true");
  if(photos.length){const img=element("img");img.src=path(photos[Math.floor(Math.random()*photos.length)].src);img.alt="";img.loading="lazy";cell.append(img);}
  return cell;
 }
 function layout(){
  gallery.replaceChildren();
  const count=mobile.matches?2:4;
  for(let i=0;i<frames.length;i+=count){
   const row=element("div","film-row"),strip=element("div","film-strip");
   strip.style.setProperty("--strip-angle",angles[(i/count)%angles.length]+"deg");
   const left=element("div","film-tail film-tail-left"),right=element("div","film-tail film-tail-right");
   for(let j=0;j<8;j++){left.append(filler());right.append(filler());}
   const center=element("div","film-center");center.style.setProperty("--film-count",count);
   center.append(...frames.slice(i,i+count));
   for(let j=frames.slice(i,i+count).length;j<count;j++)center.append(filler());
   strip.append(left,center,right);row.append(strip);gallery.append(row);
  }
 }
 mobile.addEventListener("change",()=>{layout();queue();});layout();
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 let pointer=null,pending=false;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function update(){
 pending=false;
 const vh=innerHeight,vw=document.documentElement.clientWidth,max=Math.max(0,document.documentElement.scrollHeight-vh),y=clamp(scrollY,0,max);
 gallery.querySelectorAll(".film-row").forEach((row,i)=>{
 const r=row.getBoundingClientRect(),strip=row.firstElementChild,c=r.top+y+r.height/2;
 const lead=mobile.matches?0:r.height/2+vh*.08;
 const start=clamp(c-vh-lead,0,max),end=clamp(c+lead,0,max),mid=clamp(c-vh/2,start,end);
 let p=end>start?clamp((y-start)/(end-start),0,1):.5;
 if(mid>start&&mid<end)p=y<=mid?.5*(y-start)/(mid-start):.5+.5*(y-mid)/(end-mid);
 p=clamp(p,0,1);
 const safe=14+Math.abs(Math.sin(parseFloat(strip.style.getPropertyValue("--strip-angle"))*Math.PI/180))*r.height/2;
 const edgeLeft=safe-r.left,edgeRight=vw-safe-r.right;
 const inset=mobile.matches?0:Math.max(0,edgeRight-edgeLeft)*.1;
 const l=edgeLeft+inset,b=edgeRight-inset;
 strip.style.setProperty("--film-shift",(reduced.matches||!max||b<l?0:l+(b-l)*(i%2?1-p:p))+"px");
 });
 gallery.querySelectorAll(".film-filler img").forEach(img=>{
 const r=img.getBoundingClientRect(),d=pointer?Math.hypot(Math.max(r.left-pointer.x,0,pointer.x-r.right),Math.max(r.top-pointer.y,0,pointer.y-r.bottom)):Infinity;
 img.style.setProperty("--spot",String(.32+.68*Math.max(0,1-d/180)));
 });
 }
 function queue(){if(!pending){pending=true;requestAnimationFrame(update);}}
 addEventListener("scroll",queue,{passive:true});addEventListener("resize",queue);
 document.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){pointer={x:e.clientX,y:e.clientY};queue();}},{passive:true});
 document.documentElement.addEventListener("pointerleave",()=>{pointer=null;queue();});
 window.addEventListener("blur",()=>{pointer=null;queue();});
 new ResizeObserver(queue).observe(gallery);queue();
}

function arrangeBlueprint(gallery){
 const frames=[...gallery.children];
 if(!frames.length)return;
 gallery.classList.add("blueprint-spread");
 const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
 svg.classList.add("blueprint-sketch");svg.setAttribute("aria-hidden","true");gallery.prepend(svg);
 const angles=[-2,1.4,-1,2.1,0.6,-1.7];
 frames.forEach((f,i)=>{f.style.setProperty("--draft-angle",angles[i%angles.length]+"deg");});
 function draw(){
  const w=gallery.clientWidth, mobile=w<540;
  const cols=mobile?2:3,gap=mobile?22:48,unit=(w-gap*(cols+1))/cols;
  if(unit<=0)return;
  const heights=Array(cols).fill(30);
  const order=mobile?[0,1]:[1,0,2];
  const positions=[];
  frames.forEach((f,i)=>{
   const col=i<cols?order[i]:heights.indexOf(Math.min(...heights));
   const width=unit*(.88+((i*7)%5)*.03);
   f.style.width=width+"px";
   const x=gap+col*(unit+gap)+(unit-width)/2;
   const y=heights[col]+(i<cols?(col===Math.floor(cols/2)?0:24+col*12):((i*13)%19));
   f.style.left=x+"px";f.style.top=y+"px";
   const h=f.offsetHeight;
   heights[col]=y+h+gap;
   positions.push({x,y,w:width,h});
  });
  const height=Math.max(...heights)+20;
  gallery.style.height=height+"px";
  svg.setAttribute("viewBox","0 0 "+w+" "+height);svg.replaceChildren();
  function line(d,cls=""){const p=document.createElementNS(ns,"path");p.setAttribute("d",d);if(cls)p.setAttribute("class",cls);svg.append(p);}
  positions.forEach((a,i)=>{
   if(i>0){
    const b=positions[i-1],x=a.x+a.w/2,y=a.y+a.h/2,xx=b.x+b.w/2,yy=b.y+b.h/2;
    const bend=(i%2?1:-1)*35;
    line("M "+xx+" "+yy+" Q "+((x+xx)/2+bend)+" "+((y+yy)/2-bend)+" "+x+" "+y,"draft-connector");
    const sx=a.x-12,sy=a.y+a.h*.65;
    line("M "+(sx-17)+" "+(sy-12)+" Q "+(sx-9)+" "+(sy-2)+" "+sx+" "+sy+" l -8 -1 M "+sx+" "+sy+" l -3 -8");
   }
   const x=a.x+a.w*.35,y=a.y+a.h+13;
   line("M "+x+" "+y+" q 8 -5 15 0 t 15 0 t 15 0");
   line("M "+(a.x-9)+" "+(a.y+8)+" l -7 0 m 3.5 -3.5 v 7");
   if(i%2===0)line("M "+(a.x+a.w*.65)+" "+(a.y-12)+" q 16 -12 32 -2 m -7 -5 l 7 5 -8 3");
  });
 }
 let queued=false;function queue(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;draw();});}}
 const observer=new ResizeObserver(queue);frames.forEach(f=>observer.observe(f));window.addEventListener("resize",queue);queue();
}

function activateFilmMotion(gallery){
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 let pointer=null,pending=false;
 function draw(){
  pending=false;
  const vh=window.innerHeight,vw=document.documentElement.clientWidth,y=scrollY,max=Math.max(0,document.documentElement.scrollHeight-vh);
  const rows=[...gallery.querySelectorAll(".film-row")];
  rows.forEach((row,i)=>{
   const strip=row.querySelector(".film-strip"),center=row.querySelector(".film-center");
   const r=row.getBoundingClientRect(),mid=r.top+y+r.height/2;
   const start=Math.max(0,mid-vh+r.height*.15),end=Math.min(max,mid-r.height*.15);
   const progress=end>start?Math.max(0,Math.min(1,(y-start)/(end-start))):.5;
   const angle=Math.abs(parseFloat(strip.style.getPropertyValue("--strip-angle"))||0)*Math.PI/180;
   const margin=10+Math.sin(angle)*center.offsetHeight/2;
   const travel=Math.max(0,(vw-center.offsetWidth)/2-margin);
   strip.style.setProperty("--film-shift",(reduced.matches?0:travel*(2*progress-1)*(i%2?-1:1))+"px");
  });
  gallery.querySelectorAll(".film-filler").forEach(cell=>{
   const r=cell.getBoundingClientRect();
   const distance=pointer?Math.hypot(pointer.x-r.left-r.width/2,pointer.y-r.top-r.height/2):Infinity;
   cell.style.setProperty("--film-light",String(.32+.68*Math.max(0,1-distance/210)));
  });
 }
 function queue(){if(!pending){pending=true;requestAnimationFrame(draw);}}
 addEventListener("scroll",queue,{passive:true});addEventListener("resize",queue);
 document.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){pointer={x:e.clientX,y:e.clientY};queue();}},{passive:true});
 document.documentElement.addEventListener("pointerleave",()=>{pointer=null;queue();});
 addEventListener("blur",()=>{pointer=null;queue();});
 new ResizeObserver(queue).observe(gallery);queue();
}
