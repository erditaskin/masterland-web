const language = document.documentElement.lang;
const atlas = language === "tr" ? "/tr/atlas/" : "/atlas/";

const trades = {
  city6: ["Kış süsleri ve oyuncaklar", "Winter decorations and toys"],
  city1: ["Çiftçilik ve fırıncılık", "Farming and baking"],
  city2: ["Pastacılık ve şekerleme", "Pastries and confectionery"],
  city3: ["Balıkçılık ve tekne yapımı", "Fishing and boatbuilding"],
  city4: ["Demircilik ve zırh yapımı", "Smithing and armor making"],
  city5: ["Dokuma ve terzilik", "Weaving and tailoring"],
  city17: ["Binek yetiştirme ve eğitim", "Mount care and training"],
  city7: ["Simya ve iksirler", "Alchemy and potions"],
  city8: ["Büyü kitapları ve asalar", "Spellbooks and wands"],
  city9: ["Korsan sancakları ve hazine haritaları", "Pirate flags and treasure maps"],
};

async function showTrades() {
  const response = await fetch("/assets/site/yerlesim.json?v=1.0.11");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { cities } = await response.json();
  const list = document.getElementById("trade-cities");
  for (const city of cities.filter(({ id }) => Object.hasOwn(trades, id))) {
    const card = document.createElement("li");
    const link = document.createElement("a");
    link.href = `${atlas}#${city.id}`;
    const image = new Image();
    image.src = `/assets/site/sehir-kapaklari/${city.id}.jpg?v=landscape-2`;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    const copy = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = city[language];
    const craft = document.createElement("p");
    craft.textContent = trades[city.id][language === "en" ? 1 : 0];
    copy.append(title, craft);
    link.append(image, copy);
    card.append(link);
    list.append(card);
  }
}

showTrades().catch((error) => console.error("City covers could not be loaded.", error));

const marketBoxes = [
  { tr: "Kurdele Kutusu", en: "Ribbon Box", cost: 4, energy: [4, 8], gems: [1, 2], surprise: 6 },
  { tr: "Çam Kutusu", en: "Pine Box", cost: 9, energy: [10, 19], gems: [1, 3], surprise: 11 },
  { tr: "Buz Kutusu", en: "Frost Box", cost: 16, energy: [19, 33], gems: [2, 5], surprise: 17 },
  { tr: "Çan Kutusu", en: "Bell Box", cost: 26, energy: [30, 55], gems: [3, 7], surprise: 24 },
  { featured: true, tr: "Yıldız Sandığı", en: "Starlight Chest", cost: 40, energy: [47, 85], gems: [5, 11], surprise: 32 },
];

const inLanguage = (tr, en) => language === "en" ? en : tr;
const boxes = document.getElementById("season-boxes");
marketBoxes.forEach((box, index) => {
  const detail = document.createElement("details");
  const summary = document.createElement("summary");
  if (box.featured) detail.id = "season-star";
  const art = document.createElement("span");
  art.className = "season-box-art";
  const image = new Image();
  image.src = `/assets/site/ana-sayfa-medya/chest-${index}.png`;
  image.alt = "";
  image.loading = "lazy";
  art.append(image);
  const name = document.createElement("strong");
  name.textContent = box[language];
  const cost = document.createElement("span");
  cost.className = "season-cost";
  const ticket = new Image();
  ticket.src = "/assets/site/ana-sayfa-medya/bilet.png";
  ticket.alt = "";
  cost.append(ticket, `${box.cost} ${inLanguage("bilet", "tickets")}`);
  const action = document.createElement("span");
  action.className = "wood-button season-action";
  action.textContent = inLanguage("Kutuyu incele", "Inspect the box");
  summary.append(art, name, cost, action);
  const rewards = document.createElement("dl");
  for (const [label, value] of [
    [inLanguage("Enerji", "Energy"), box.energy.join("–")],
    [inLanguage("Elmas", "Gems"), box.gems.join("–")],
    [inLanguage("Sürpriz ödül şansı", "Surprise reward chance"), inLanguage(`%${box.surprise}`, `${box.surprise}%`)],
  ]) {
    const pair = document.createElement("div");
    const title = document.createElement("dt");
    const amount = document.createElement("dd");
    title.textContent = label;
    amount.textContent = value;
    pair.append(title, amount);
    rewards.append(pair);
  }
  detail.addEventListener("toggle", () => {
    image.src = `/assets/site/ana-sayfa-medya/${detail.open ? "open" : "chest"}-${index}.png`;
    action.textContent = detail.open ? inLanguage("Kapat", "Close") : inLanguage("Kutuyu incele", "Inspect the box");
  });
  detail.append(summary, rewards);
  boxes.append(detail);
});


const featureChest = document.getElementById("feature-chest");
const starChest = document.getElementById("season-star");
featureChest.disabled = false;
featureChest.addEventListener("click", () => {
  starChest.open = true;
  const summary = starChest.querySelector("summary");
  summary.focus({ preventScroll: true });
  summary.scrollIntoView({ block: "center" });
});
