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
  if (category === "interacts") {
    node.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const rect = node.getBoundingClientRect();
      node.style.setProperty("--rx", ((.5-(event.clientY-rect.top)/rect.height)*8)+"deg");
      node.style.setProperty("--ry", (((event.clientX-rect.left)/rect.width-.5)*8)+"deg");
    });
    node.addEventListener("pointerleave", () => {node.style.removeProperty("--rx");node.style.removeProperty("--ry");});
  }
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
  })
  .catch(error => { content.textContent = "Couldn't load the project catalog. " + error.message; });
