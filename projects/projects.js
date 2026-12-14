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
  node.append(media);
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
    image.alt = "";
    image.loading = "lazy";
    link.append(image);
  } else link.append(element("div", "project-placeholder"));
  link.append(element("h2", "", project.title));
  link.append(element("p", "", [categoryNames[project.category], project.year].filter(Boolean).join(" · ")));
  return link;
}
function detail(project) {
  theme(project.category);
  title.textContent = categoryNames[project.category].toUpperCase();
  document.title = project.title + " | Hunt Your Vizion";
  const main = element("article", "project-detail");
  const back = element("a", "back-link", "← Back to " + categoryNames[project.category]);
  back.href = "?category=" + encodeURIComponent(project.category);
  const heading = element("header", "project-heading");
  heading.append(element("p", "section-code", {fabrications:"WORKSHOP / PROJECT FILE",films:"SCREENING ROOM / PRODUCTION FILE",interacts:"SYSTEM / PROJECT DATA"}[project.category] || "PROJECT FILE"), element("h2", "", project.title));
  main.append(back, heading);
  if (project.year) main.append(element("p", "project-year", project.year));
  if (project.description) main.append(element("p", "project-description", project.description));
  main.append(element("h3", "gallery-heading", {fabrications:"Documentation / Figure index",films:"Production / Frame archive",interacts:"Media / Visual data"}[project.category] || "Documentation"));
  const gallery = element("div", "project-media");
  const viewer = element("dialog", "photo-viewer");
  const close = element("button", "", "Close ×");
  close.type = "button";
  const large = element("img");
  viewer.append(close, large);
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
        viewer.showModal();
      });
      gallery.append(frame(photo, project.category, gallery.children.length));
    }
  }
  main.append(gallery, viewer);
  content.replaceChildren(main);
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
 const panel=element("div","board-controls");
 const power=element("button","board-switch","LIGHTS ON");power.type="button";power.setAttribute("aria-pressed","true");
 const label=element("label","board-dial","RESPONSE ");
 const dial=element("input");dial.type="range";dial.min="0";dial.max="100";dial.value="75";dial.setAttribute("aria-label","Mouse response intensity");label.append(dial);
 panel.append(element("span","board-status","● SYSTEM ONLINE"),power,label);
 document.querySelector(".collection-header").append(panel);
 let enabled=true, pointer=null, pending=false, traces=[];
 const nodes=[...document.querySelectorAll('.media-frame[data-kind="interacts"],.project-card[data-kind="interacts"]')];
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 function draw(){
  svg.replaceChildren();traces=[];
  const w=document.documentElement.clientWidth,h=Math.ceil(Math.max(document.querySelector("#projectContent").getBoundingClientRect().bottom+scrollY+40,innerHeight));
  svg.setAttribute("viewBox","0 0 "+w+" "+h);board.style.height=h+"px";svg.style.height=h+"px";
  nodes.forEach((node,i)=>{
   const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+scrollY+r.height/2;
   const rail=i%2? w-12:12, elbow=y-18-(i%3)*8;
   const d="M "+rail+" 0 V "+elbow+" H "+x+" V "+y;
   const path=document.createElementNS(ns,"path");path.setAttribute("d",d);path.setAttribute("class","board-trace");svg.append(path);
   const pulse=document.createElementNS(ns,"path");pulse.setAttribute("d",d);pulse.setAttribute("class","board-pulse");svg.append(pulse);
   const dot=document.createElementNS(ns,"circle");dot.setAttribute("cx",rail);dot.setAttribute("cy",elbow);dot.setAttribute("r","4");dot.setAttribute("class","board-pad");svg.append(dot);
   traces.push({node,path,pulse});
  });
 }
 function update(){
  pending=false;
  const strength=enabled&&!reduced.matches?Number(dial.value)/100:0;
  const measurements=nodes.map(node=>{const r=node.getBoundingClientRect();return {node,dx:pointer?pointer.x-r.left-r.width/2:0,dy:pointer?pointer.y-r.top-r.height/2:0};});
  measurements.forEach(({node,dx,dy},i)=>{
   const proximity=pointer?Math.max(0,1-Math.hypot(dx,dy)/330)*strength:0;
   node.style.setProperty("--activity",proximity.toFixed(3));
   node.style.setProperty("--rx",(-dy/330*20*proximity)+"deg");
   node.style.setProperty("--ry",(dx/330*20*proximity)+"deg");
   node.style.setProperty("--lift",(-12*proximity)+"px");
   if(traces[i])traces[i].pulse.style.opacity=String(proximity);
  });
 }
 function queue(){if(!pending){pending=true;requestAnimationFrame(update);}}
 document.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){pointer={x:e.clientX,y:e.clientY};queue();}},{passive:true});
 document.documentElement.addEventListener("pointerleave",()=>{pointer=null;queue();});
 window.addEventListener("blur",()=>{pointer=null;queue();});
 window.addEventListener("scroll",queue,{passive:true});
 power.addEventListener("click",()=>{enabled=!enabled;document.body.classList.toggle("board-off",!enabled);power.textContent=enabled?"LIGHTS ON":"LIGHTS OFF";power.setAttribute("aria-pressed",String(enabled));queue();});
 dial.addEventListener("input",queue);
 let layoutPending=false;function layout(){if(!layoutPending){layoutPending=true;requestAnimationFrame(()=>{layoutPending=false;draw();queue();});}}
 const observer=new ResizeObserver(layout);observer.observe(document.querySelector("#projectContent"));nodes.forEach(n=>observer.observe(n));window.addEventListener("resize",layout);layout();
}
