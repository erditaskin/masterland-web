const language = document.documentElement.lang;
const text = (tr, en) => language === "en" ? en : tr;
const formatCount = (count, tr, singular, plural) => `${count} ${text(tr, count === 1 ? singular : plural)}`;
const byId = (id) => document.getElementById(id);
const viewport = byId("viewport");
const world = byId("world");
const grid = byId("grid");
const detail = byId("city-detail");
const detailMap = detail.querySelector(".detail-map");
const zoomIn = byId("in");
const zoomOut = byId("out");
const layers = new Map([...world.querySelectorAll("[data-level]")]
  .map((layer) => [Number(layer.dataset.level), layer]));
const requestedTiles = new Set();
const pointers = new Map();
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
let scale = 1;
const maxScale = 4;
let size = 0;
let previousWidth = 0;
let previousHeight = 0;
let x = 0;
let y = 0;

function draw() {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const nextSize = Math.max(width, height);
  if (!size) {
    x = (width - nextSize) / 2;
    y = (height - nextSize) / 2;
  } else if (nextSize !== size || width !== previousWidth || height !== previousHeight) {
    const ratio = nextSize / size;
    x = width / 2 - (previousWidth / 2 - x) * ratio;
    y = height / 2 - (previousHeight / 2 - y) * ratio;
  }
  previousWidth = width;
  previousHeight = height;
  size = nextSize;
  const edge = size * scale;
  x = edge <= width ? (width - edge) / 2 : clamp(x, width - edge, 0);
  y = edge <= height ? (height - edge) / 2 : clamp(y, height - edge, 0);
  world.style.width = world.style.height = `${edge}px`;
  world.style.transform = `translate(${x}px,${y}px)`;
  const percent = Math.round(scale * 100);
  byId("scale").value = text(`%${percent}`, `${percent}%`);
  zoomIn.disabled = scale === maxScale;
  zoomOut.disabled = scale === 1;

  const level = scale < 1.35 ? 1 : scale < 2 ? 2 : scale < 2.85 ? 3 : 4;
  grid.style.backgroundSize = `${100 / level}% ${100 / level}%`;
  for (const [tier, layer] of layers) layer.hidden = tier > level;
  const layer = layers.get(level);
  if (!layer) return;

  const tileSize = edge / level;
  const firstColumn = clamp(Math.floor(-x / tileSize), 0, level - 1);
  const lastColumn = clamp(Math.ceil((width - x) / tileSize) - 1, 0, level - 1);
  const firstRow = clamp(Math.floor(-y / tileSize), 0, level - 1);
  const lastRow = clamp(Math.ceil((height - y) / tileSize) - 1, 0, level - 1);

  for (let row = firstRow; row <= lastRow; row++) {
    for (let column = firstColumn; column <= lastColumn; column++) {
      const key = `${level}/${row}-${column}`;
      if (requestedTiles.has(key)) continue;
      requestedTiles.add(key);
      const image = new Image();
      image.alt = "";
      image.decoding = "async";
      image.draggable = false;
      image.style.left = `${column * 100 / level}%`;
      image.style.top = `${row * 100 / level}%`;
      image.style.width = image.style.height = `${100 / level}%`;
      image.addEventListener("load", () => image.classList.add("ready"), { once: true });
      image.addEventListener("error", () => {
        requestedTiles.delete(key);
        image.remove();
      }, { once: true });
      image.src = `/assets/site/zoom-detay/${key}.jpg`;
      layer.append(image);
    }
  }
}

function zoomTo(value, cx = viewport.clientWidth / 2, cy = viewport.clientHeight / 2) {
  const next = clamp(value, 1, maxScale);
  x = cx - (cx - x) * next / scale;
  y = cy - (cy - y) * next / scale;
  scale = next;
  draw();
}

function step(direction) {
  zoomTo(direction > 0 ? Math.floor(scale) + 1 : Math.ceil(scale) - 1);
}

zoomIn.addEventListener("click", () => step(1));
zoomOut.addEventListener("click", () => step(-1));
function reset() {
  scale = 1;
  size = 0;
  draw();
}

byId("reset").addEventListener("click", reset);
byId("show-grid").addEventListener("click", (event) => {
  grid.hidden = !grid.hidden;
  event.currentTarget.setAttribute("aria-pressed", String(!grid.hidden));
});

viewport.addEventListener("wheel", (event) => {
  if (!event.deltaY) return;
  event.preventDefault();
  const rect = viewport.getBoundingClientRect();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
  const delta = clamp(event.deltaY * unit, -160, 160);
  zoomTo(scale * Math.exp(-delta * 0.0025), event.clientX - rect.left, event.clientY - rect.top);
}, { passive: false });

viewport.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || event.target.closest(".city")) return;
  viewport.focus({ preventScroll: true });
  pointers.set(event.pointerId, event);
  viewport.setPointerCapture(event.pointerId);
  viewport.classList.add("dragging");
});
viewport.addEventListener("pointermove", (event) => {
  const before = pointers.get(event.pointerId);
  if (!before) return;
  pointers.set(event.pointerId, event);
  const other = [...pointers.values()].find((pointer) => pointer.pointerId !== event.pointerId);
  if (other) {
    const previous = Math.hypot(before.clientX - other.clientX, before.clientY - other.clientY);
    if (!previous) return;
    const distance = Math.hypot(event.clientX - other.clientX, event.clientY - other.clientY);
    const rect = viewport.getBoundingClientRect();
    const cx = (event.clientX + other.clientX) / 2 - rect.left;
    const cy = (event.clientY + other.clientY) / 2 - rect.top;
    x += (event.clientX - before.clientX) / 2;
    y += (event.clientY - before.clientY) / 2;
    zoomTo(scale * distance / previous, cx, cy);
    return;
  }
  x += event.clientX - before.clientX;
  y += event.clientY - before.clientY;
  draw();
});
for (const name of ["lostpointercapture", "pointerup", "pointercancel"]) {
  viewport.addEventListener(name, ({ pointerId }) => {
    pointers.delete(pointerId);
    if (!pointers.size) viewport.classList.remove("dragging");
  });
}
viewport.addEventListener("keydown", (event) => {
  const direction = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
  if (direction) {
    x += direction[0] * 48;
    y += direction[1] * 48;
    draw();
  } else if (event.key === "+" || event.key === "=") step(1);
  else if (event.key === "-") step(-1);
  else if (event.key === "Home") reset();
  else return;
  event.preventDefault();
});
new ResizeObserver(draw).observe(viewport);
const header = document.querySelector(".atlas-header");
new ResizeObserver(() => header.style.setProperty("--atlas-header-height", `${header.offsetHeight}px`)).observe(header);

byId("close-city").addEventListener("click", () => detail.close());
const catalogCities = typeof atlasCatalog === "undefined" ? [] : atlasCatalog.cities;
const directory = byId("city-directory");
const directoryToggle = byId("toggle-directory");
const citySearch = byId("city-search");

function showDirectory(open) {
  directory.hidden = !open;
  directoryToggle.setAttribute("aria-expanded", String(open));
  (open ? citySearch : directoryToggle).focus({ preventScroll: true });
}

directoryToggle.addEventListener("click", () => showDirectory(directory.hidden));
directory.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    showDirectory(false);
  }
});

function installDirectory(cities) {
  const results = byId("directory-results");
  const normalize = (text) => text.toLocaleLowerCase("tr")
    .replaceAll("ı", "i").normalize("NFD").replace(/\p{M}/gu, "");
  function render() {
    const query = normalize(citySearch.value.trim());
    results.replaceChildren();
    for (const city of cities) {
      const guide = catalogCities.find(({ id }) => id === city.id);
      const labels = [city.tr, city.en];
      for (const producer of guide?.producers ?? []) {
        labels.push(producer.name.tr, producer.name.en);
        for (const item of producer.items) labels.push(item.name.tr, item.name.en);
      }
      if (!labels.some((label) => normalize(label).includes(query))) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "directory-city";
      button.setAttribute("aria-haspopup", "dialog");
      const name = document.createElement("strong");
      name.textContent = city[language];
      const status = document.createElement("small");
      status.textContent = city.start ? text("Başlangıç şehri", "Starting city")
        : isInactive(city) ? text("Henüz aktif değil", "Not yet active") : city.capital ? text("Başkent", "Capital") : "";
      button.append(name, status);
      button.addEventListener("click", () => {
        showDirectory(false);
        openCity(city);
      });
      results.append(button);
    }
    if (!results.childElementCount) {
      const empty = document.createElement("p");
      empty.textContent = text("Şehir bulunamadı.", "No cities found.");
      results.append(empty);
    }
  }
  citySearch.addEventListener("input", render);
  render();
}

function isInactive(city) {
  return !!catalogCities.length && !catalogCities.find(({ id }) => id === city.id)?.producers?.length;
}
function showProduction(producers = []) {
  const chains = byId("city-chains");
  chains.replaceChildren();
  byId("city-production").hidden = producers.length === 0;
  if (!producers.length) return;

  const itemCount = producers.reduce((count, producer) => count + producer.items.length, 0);
  byId("city-production-count").textContent = [formatCount(producers.length, "üretici", "producer", "producers"), formatCount(itemCount, "ürün", "item", "items")].join(" · ");
  for (const producer of producers) {
    const group = document.createElement("details");
    const summary = document.createElement("summary");
    const icon = new Image();
    icon.src = producer.image;
    icon.alt = "";
    icon.loading = "lazy";
    const name = document.createElement("strong");
    name.textContent = producer.name[language];
    const count = document.createElement("small");
    count.textContent = formatCount(producer.items.length, "ürün", "item", "items");
    summary.append(icon, name, count);
    const items = document.createElement("ul");
    for (const item of producer.items) {
      const entry = document.createElement("li");
      const art = document.createElement("span");
      art.className = "product-art";
      if (item.sprite && typeof atlasArt !== "undefined") {
        art.insertAdjacentHTML("afterbegin", atlasArt.sprite(item.sprite));
      }
      const label = document.createElement("span");
      label.textContent = item.name[language];
      entry.append(art, label);
      items.append(entry);
    }
    group.append(summary, items);
    chains.append(group);
  }
}

function showMastery(guide) {
  const mastery = byId("city-mastery");
  const ranks = byId("city-mastery-ranks");
  ranks.replaceChildren();
  mastery.querySelector("details").open = false;
  mastery.hidden = !guide?.combo || !guide?.producers?.length;
  if (mastery.hidden) return;

  const specialties = [...new Set(guide.producers.map(({ profession }) => profession))];
  atlasCatalog.ranks.forEach((rank, index) => {
    const entry = document.createElement("li");
    const title = document.createElement("strong");
    title.textContent = `${rank[language]} ${guide.combo[language]}`;
    const reward = document.createElement("span");
    reward.textContent = atlasArt.rank(atlasCatalog.rankProgress[index], language);
    const requirements = document.createElement("small");
    requirements.textContent = specialties.map((id) => `${rank[language]} ${atlasCatalog.professions[id][language]}`).join(" · ");
    entry.append(title, reward, requirements);
    ranks.append(entry);
  });
}

function openCity(city) {
  const guide = catalogCities.find(({ id }) => id === city.id);
  const status = byId("city-status");
  status.hidden = !isInactive(city);
  const fallback = guide?.scene ? guide.scene : "/assets/site/zoom-detay/1/0-0.jpg";
  detailMap.parentElement.dataset.town = city.id;
  detailMap.style.backgroundImage = `url("/assets/site/sehir-kapaklari/${city.id}.jpg?v=landscape-2"), url("${fallback}")`;
  const copy = language === "en" ? city.enCopy : city;
  const role = byId("city-role");
  role.hidden = !copy.role;
  role.textContent = copy.role ?? "";
  byId("city-title").textContent = city[language];
  const otherName = byId("city-en");
  otherName.lang = text("en", "tr");
  otherName.textContent = city[otherName.lang];
  byId("city-description").textContent = copy.description;
  byId("city-story").textContent = copy.story;
  byId("city-residents").textContent = copy.residents;
  const crafts = {
    city8: text("Büyü kitabı ciltleme, asa yapımı, parşömen yazımı ve nekromansi",
      "Spellbook binding, wandmaking, scroll writing, and necromancy"),
    city9: text("Deniz haritacılığı, korsan sancakları, hazine toplama ve kaptan donanımı",
      "Sea charting, pirate flags, treasure collecting, and captain’s gear"),
  };
  byId("city-crafts").textContent = crafts[city.id] ?? copy.crafts;
  showProduction(guide?.producers);
  showMastery(guide);
  detail.showModal();
  detail.scrollTop = 0;
}

function trailPath(points) {
  const round = (value) => Number(value.toFixed(2));
  const toward = ([x, y], [otherX, otherY]) => {
    const distance = Math.hypot(otherX - x, otherY - y);
    const fraction = distance ? Math.min(.32, 11 / distance) : 0;
    return [round(x + (otherX - x) * fraction), round(y + (otherY - y) * fraction)];
  };
  const segments = [`M${points[0].join(" ")}`];
  let previous = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const position = points[i];
    const entry = toward(position, points[i - 1]);
    const exit = toward(position, points[i + 1]);
    const dx = entry[0] - previous[0];
    const dy = entry[1] - previous[1];
    const bend = i % 2 ? .07 : -.07;
    const controlX = round(previous[0] + dx / 2 - clamp(dy * bend, -3, 3));
    const controlY = round(previous[1] + dy / 2 + clamp(dx * bend, -3, 3));
    segments.push(`Q${controlX} ${controlY} ${entry.join(" ")} Q${position.join(" ")} ${exit.join(" ")}`);
    previous = exit;
  }
  segments.push(`L${points[points.length - 1].join(" ")}`);
  return segments.join(" ");
}

async function loadCityPlacement() {
  const response = await fetch("/assets/site/yerlesim.json?v=1.0.11");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { coordinateSystem, cities, paths } = await response.json();
  installDirectory(cities);
  const { width, height } = coordinateSystem;
  const trailLayer = byId("paths");
  const cityLayer = byId("cities");
  trailLayer.setAttribute("viewBox", `0 0 ${width} ${height}`);

  const svg = (tag) => document.createElementNS("http://www.w3.org/2000/svg", tag);
  const mask = svg("mask");
  mask.id = "trail-clearings";
  mask.setAttribute("maskUnits", "userSpaceOnUse");
  const background = svg("rect");
  background.setAttribute("width", width);
  background.setAttribute("height", height);
  background.setAttribute("fill", "white");
  mask.append(background);
  for (const city of cities) {
    const clearing = svg("circle");
    clearing.setAttribute("cx", city.x);
    clearing.setAttribute("cy", city.y);
    clearing.setAttribute("r", city.art.width * 0.33);
    clearing.setAttribute("fill", "black");
    mask.append(clearing);
  }
  const trails = svg("g");
  trails.setAttribute("mask", "url(#trail-clearings)");
  trailLayer.append(mask, trails);

  for (const { type, points } of paths) {
    const geometry = trailPath(points);
    for (const style of type === "land" ? ["land-shadow", "land-trail"] : ["sea-trail"]) {
      const trail = svg("path");
      trail.setAttribute("d", geometry);
      trail.setAttribute("vector-effect", "non-scaling-stroke");
      trail.setAttribute("class", style);
      trails.append(trail);
    }
  }

  for (const city of cities) {
    const marker = document.createElement("button");
    marker.type = "button";
    marker.setAttribute("aria-haspopup", "dialog");
    marker.addEventListener("click", () => openCity(city));
    marker.className = "city";
    if (city.start) marker.classList.add("start");
    if (city.capital) marker.classList.add("capital");
    if (city.new) marker.classList.add("new");
    marker.style.left = `${100 * city.x / width}%`;
    marker.style.top = `${100 * city.y / height}%`;
    const name = document.createElement("span");
    name.textContent = city[language];
    marker.append(name);
    cityLayer.append(marker);
  }

  const cityHash = location.hash === "#future-manespring" ? "#city17" : location.hash;
  const linkedCity = cities.find(({ id }) => cityHash === `#${id}`);
  if (linkedCity) openCity(linkedCity);
}

loadCityPlacement().catch((error) => {
  console.error("Atlas şehirleri yüklenemedi.", error);
});

for (const link of document.querySelectorAll(".atlas-language a")) {
  link.addEventListener("click", () => { link.hash = location.hash; });
}
