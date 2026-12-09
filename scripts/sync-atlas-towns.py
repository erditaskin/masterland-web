"""Sync the four later town guides from the sibling Masterland mobile catalog."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
MOBILE = ROOT.parent / "masterland-mobile"
PUBLIC = ROOT / "public"
TOWNS = {
    "city17": ("manespring", "scene.png"),
    "city7": ("stargate", "scene-concept-v2.png"),
    "city8": ("undercity", "scene.png"),
    "city9": ("treasurebay", "scene.png"),
}


def read_json(path):
    return json.loads(path.read_text())


def render_image(task):
    source, output, width, height, quality = task
    output.parent.mkdir(parents=True, exist_ok=True)
    filters = f"scale={width}:{height}:force_original_aspect_ratio=decrease"
    if output.suffix == ".png":
        filters += f",format=rgba,pad={width}:{height}:(ow-iw)/2:(oh-ih)/2:color=black@0"
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-threads", "1", "-filter_threads", "1",
        "-i", str(source), "-vf", filters, "-frames:v", "1", "-q:v", str(quality), str(output),
    ], check=True)


def main():
    reference = read_json(MOBILE / "data/content-reference.json")
    tr = reference["locales"]["tr"]
    en = read_json(MOBILE / "data/locales/en.json")
    target = PUBLIC / "atlas/catalog.js"
    source = target.read_text()
    catalog, end = json.JSONDecoder().raw_decode(source.removeprefix("const atlasCatalog = "))
    tail = source[len("const atlasCatalog = ") + end:]
    items = []
    placements = read_json(MOBILE / "mobile/assets/atlas/placement.json")
    by_id = {city["id"]: city for city in placements["cities"]}
    art = MOBILE / "mobile/assets/art"

    def names(key):
        return {"tr": tr[f"{key}_name_tr"], "en": en[f"{key}_name"]}

    for city_id, (theme, scene_name) in TOWNS.items():
        old_id = "future-manespring" if city_id == "city17" else city_id
        city = next(entry for entry in catalog["cities"] if entry["id"] in (city_id, old_id))
        locality = by_id[city_id]
        cover = f"/assets/site/sehir-kapaklari/{city_id}.jpg"
        city.update(id=city_id, name=names(city_id), scene=cover, theme={
            "tr": locality["description"], "en": locality["enCopy"]["description"],
        })
        # Keep the dedicated landscape web covers; only Manespring needs a generated cover.
        if city_id == "city17":
            items.append((art / theme / scene_name, PUBLIC / cover[1:], 1100, 1100, 4))
        specialties = next(s for s in reference["city_specialties"] if s["city_id"] == city_id)
        city["combo"] = names(specialties["combo_id"])
        professions = {}
        for specialty in specialties["professions"]:
            catalog["professions"][specialty["id"]] = names(specialty["id"])
            professions.update((producer, specialty["id"]) for producer in specialty["producer_ids"])
        source_file = MOBILE / f"mobile/src/ui/{theme}Items.ts"
        art_files = dict(re.findall(r'"([^"]+)": require\("../../assets/art/([^"]+)"\)', source_file.read_text()))
        producer_art = ("bakim-kulubesi", "egitim-alani", "binek-padoku", "eyer-atolyesi", "yem-ambari") if city_id == "city17" else ()
        city["producers"] = []
        for slot, (producer, *chain) in enumerate(reference["city_preview_producers"][city_id], 1):
            image = f"/assets/game/{theme}/producer-{slot}.png"
            portrait = producer_art[slot - 1] if producer_art else f"producer-{slot}"
            items.append((art / theme / f"{portrait}.png", PUBLIC / image[1:], 192, 192, 4))
            products = []
            for tier, item in enumerate(chain, 1):
                url = f"/assets/game/{theme}/item-{slot}-{tier}.png"
                items.append((art / art_files[item], PUBLIC / url[1:], 128, 128, 4))
                products.append({"id": item, "name": names(item), "sprite": [url, 128, 128, 0, 0, 128, 128]})
            city["producers"].append({"id": producer, "name": names(producer), "image": image,
                                      "profession": professions[producer], "items": products})
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(render_image, items))
    target.write_text("const atlasCatalog = " + json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + tail)
    target = PUBLIC / "assets/site/yerlesim.json"
    public_map = read_json(target)
    for index, city in enumerate(public_map["cities"]):
        city_id = "city17" if city["id"] == "future-manespring" else city["id"]
        if city_id in TOWNS:
            public_map["cities"][index] = by_id[city_id]
    for path in public_map.get("paths", []):
        for key, value in path.items():
            if value == "future-manespring":
                path[key] = "city17"
    target.write_text(json.dumps(public_map, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
