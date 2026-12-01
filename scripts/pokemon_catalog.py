"""Build or audit Kaldera's permanent Pokédex. Needs requests, beautifulsoup4 and Pillow."""
import argparse
import csv
import json
import re
import tempfile
import threading
import unicodedata
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path

import requests
from bs4 import BeautifulSoup
from PIL import Image
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(tempfile.gettempdir()) / "kaldera-dex8"
CSV_REV = "de6760be38b60a3024f1d9054330ff265f0dc619"
EVOLUTION = "https://bulbapedia.bulbagarden.net/w/index.php?title=List_of_Pok%C3%A9mon_by_evolutionary_line&oldid=4677955"
NATIONAL = "https://bulbapedia.bulbagarden.net/w/index.php?title=List_of_Pok%C3%A9mon_by_National_Pok%C3%A9dex_number&oldid=4533308"
SHOWDOWN = "https://play.pokemonshowdown.com"
ORIGINAL = ["charizard","venusaur","toxapex","garchomp","tyranitar","rotom-wash","sylveon","infernape","incineroar","whimsicott"]
SIGNATURE = ["Flamethrower","Petal Blizzard","Venoshock","Dragon Claw","Stone Edge","Hydro Pump","Moonblast","Flare Blitz","Darkest Lariat","Leaf Storm"]
ELEMENT = dict(zip("normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy".split(),
                   "Normal Tarung Terbang Racun Tanah Batu Serangga Hantu Baja Api Air Daun Listrik Psikis Es Naga Gelap Peri".split()))


def slug(text):
    text = text.lower().replace("♀","-f").replace("♂","-m")
    text = unicodedata.normalize("NFKD", text).encode("ascii","ignore").decode().replace("'","")
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


sessions = threading.local()


def fetch(url):
    if not hasattr(sessions, "http"):
        sessions.http = requests.Session()
        retry = Retry(total=3, backoff_factor=.5, status_forcelist=(429,500,502,503,504))
        sessions.http.mount("https://", HTTPAdapter(max_retries=retry))
    response = sessions.http.get(url, timeout=40)
    response.raise_for_status()
    return response.content


def cached(name, url):
    dest = CACHE / name
    if not dest.exists():
        dest.write_bytes(fetch(url))
    return dest


def rows(table):
    path = cached(table+".csv", f"https://raw.githubusercontent.com/PokeAPI/pokeapi/{CSV_REV}/data/v2/csv/{table}.csv")
    with path.open(encoding="utf8", newline="") as data:
        yield from csv.DictReader(data)


def audit_tables():
    pages = [BeautifulSoup(cached(key,url).read_bytes(),"html.parser")
             for key,url in [("bulba.html",EVOLUTION),("national.html",NATIONAL)]]
    ids = {}
    for tr in pages[1].select("table.roundy tr"):
        cell = tr.find("td")
        if cell and re.fullmatch(r"#\d+",cell.get_text(strip=True)):
            name = tr.find("a",title=re.compile(r" \(Pokémon\)$"),string=True)
            if name:
                ids[name["title"].removesuffix(" (Pokémon)")] = int(cell.get_text(strip=True)[1:])
    endpoints = defaultdict(set)
    visited = set()
    lines = 0
    for table in pages[0].select("table.roundy"):
        if not table.th or " line" not in table.th.get_text():
            continue
        carry = {}
        for row in table.select("tr"):
            if row.th:
                lines += 1
                continue
            cells = {i: cell for i,(cell,_) in carry.items()}
            carry = {i:(cell,left-1) for i,(cell,left) in carry.items() if left>1}
            col = 0
            for cell in row.find_all("td",recursive=False):
                while col in cells:
                    col += 1
                width, height = int(cell.get("colspan",1)), int(cell.get("rowspan",1))
                for i in range(col,col+width):
                    cells[i] = cell
                    if height>1:
                        carry[i] = (cell,height-1)
                col += width
            assert set(cells)==set(range(8)), f"Malformed evolution table in {row.get_text(strip=True)}"
            members = []
            for col in (1,4,7):
                link = cells[col].find("a",title=re.compile(r" \(Pokémon\)$"))
                if link:
                    species = link["title"].removesuffix(" (Pokémon)")
                    visited.add(species)
                    members.append((species,cells[col].get_text(" ",strip=True)))
            if not members:
                raise ValueError(f"Evolution row has no species: {row.get_text(strip=True)}")
            species, label = members[-1]
            endpoints[(ids[species],species)].add(label)
    assert set(ids) == visited, sorted(set(ids)^visited)
    assert set(ids.values()) == set(range(1,max(ids.values())+1))
    return {"evolution":EVOLUTION,"national":NATIONAL,"nationalCount":len(ids),"lines":lines,
            "species":[[i,n,sorted(labels)] for (i,n),labels in sorted(endpoints.items())]}


# Translate Bulbapedia form labels to PokeAPI form identifiers. Only persistent forms
# get separate slots. Shields Down represents both the Minior shell and the exposed core.
SUFFIX = {"alolan-form":"alola","galarian-form":"galar","hisuian-form":"hisui",
          "paldean-form-aqua-breed":"paldea-aqua-breed","paldean-form-blaze-breed":"paldea-blaze-breed","paldean-form-combat-breed":"paldea-combat-breed",
          "eternal-flower":"eternal","hoopa-confined":"","hoopa-unbound":"unbound","kyurem":"","black-kyurem":"black","white-kyurem":"white",
          "ice-rider":"ice","shadow-rider":"shadow","dusk-mane":"dusk","dawn-wings":"dawn","bloodmoon":"bloodmoon",
          "west-sea":"west","east-sea":"east","original-color":"original","red-core":"red-meteor","meteor-form":"red-meteor",
          "teal-mask":"","baile-style":"baile","pau-style":"pau","pom-pom-style":"pom-pom","sensu-style":"sensu",
          "rotom":"","wash-rotom":"wash","fan-rotom":"fan","frost-rotom":"frost","heat-rotom":"heat","mow-rotom":"mow"}
DARMANITAN = {"":"standard","galar":"galar-standard"}


def api_form(species, label, forms, national):
    base = slug(species)
    detail = slug(label[len(species):])
    choices = forms[national]
    if not detail:
        return next(r for r in choices if r["pokemon_id"]==str(national) and r["is_default"]=="1")
    suffix = SUFFIX.get(detail)
    if suffix is None:
        suffix = re.sub(r"-(?:forme?|style|cloak)$","",detail)
    if base=="darmanitan":
        suffix = DARMANITAN[suffix]
    identifier = base+"-"+suffix if suffix else base
    return next((r for r in choices if r["identifier"]==identifier), None) or missing(species, label, identifier)


def missing(*keys):
    raise ValueError("Unmapped form: "+" / ".join(keys))


SD_SUFFIX = {"alola":"alola","hisui":"hisui","galar-standard":"galar","paldea-aqua-breed":"paldeaaqua","paldea-blaze-breed":"paldeablaze",
             "paldea-combat-breed":"paldeacombat","female":"f","three-segment":"threesegment","family-of-three":"","family-of-four":"four",
             "red-striped":"","blue-striped":"bluestriped","battle-bond":"bond","red-meteor":"meteor","pau":"pau","pom-pom":"pompom",
             "green-plumage":"","blue-plumage":"blue","white-plumage":"white","yellow-plumage":"yellow","rapid-strike":"rapidstrike",
             "hearthflame-mask":"hearthflame","wellspring-mask":"wellspring","cornerstone-mask":"cornerstone","10":"10","low-key":"lowkey",
             "dawn":"dawnwings","dusk-mane":"duskmane"}


def showdown_keys(form, mon, species, sd, files):
    base = slug(species).replace("-","")
    suffix = form["form_identifier"]
    sd_suffix = SD_SUFFIX.get(suffix,suffix.replace("-",""))
    if base=="necrozma" and suffix=="dusk":
        sd_suffix="duskmane"
    candidate = base+sd_suffix
    if candidate not in sd or sd[candidate].get("num")!=int(mon["species_id"]):
        if mon["is_default"]=="1" or candidate in {"greninjabond","gastrodoneast","sawsbuckautumn","sawsbucksummer","sawsbuckwinter"}:
            candidate = base
        else:
            return missing(species,form["identifier"],candidate)
    assert sd[candidate]["num"]==int(mon["species_id"]), candidate
    art = base+("-"+sd_suffix if sd_suffix else "")
    if art not in files:
        if candidate==base or candidate=="greninjabond":
            art = base
        else:
            return missing("sprite",form["identifier"],art)
    assert art in files, art
    return candidate,art


def generate(reference):
    pokemon = {r["id"]:r for r in rows("pokemon")}
    species_rows = {int(r["id"]):r for r in rows("pokemon_species")}
    forms = defaultdict(list)
    for f in rows("pokemon_forms"):
        forms[int(pokemon[f["pokemon_id"]]["species_id"])].append(f)
    # The independent evolution graph must agree on all unrestricted leaves. Extra
    # Bulbapedia leaves must be a real species with a regional or otherwise restricted evolution.
    parents = {int(r["evolves_from_species_id"]) for r in species_rows.values() if r["evolves_from_species_id"]}
    numbers = {i for i,_,_ in reference["species"]}
    assert (set(species_rows)-parents)<=numbers
    exceptions = {i for i in numbers & parents}
    assert exceptions == {83,122,211,222,264,550,670}, exceptions
    sd = json.loads(cached("showdex.json",SHOWDOWN+"/data/pokedex.json").read_bytes())
    manifests = [BeautifulSoup(cached(key,SHOWDOWN+"/sprites/"+loc+"/").read_bytes(),"html.parser")
                 for key,loc in [("showfront","gen5"),("showback","gen5-back")]]
    files = set.intersection(*[{a["href"][2:-4] for a in s.select("a[href$='.png']") if a["href"].startswith("./")} for s in manifests])
    stats, types, abilities = defaultdict(dict),defaultdict(dict),defaultdict(dict)
    type_names = {r["id"]:r["identifier"] for r in rows("types")}
    ability_names = {r["id"]:r["identifier"] for r in rows("abilities")}
    for r in rows("pokemon_stats"):
        stats[r["pokemon_id"]][["hp","atk","def","spa","spd","spe"][int(r["stat_id"])-1]]=int(r["base_stat"])
    for r in rows("pokemon_types"):
        types[r["pokemon_id"]][int(r["slot"])]=type_names[r["type_id"]]
    for r in rows("pokemon_abilities"):
        abilities[r["pokemon_id"]][int(r["slot"])]=ability_names[r["ability_id"]]
    moves = {r["id"]:r for r in rows("moves")}
    move_names = {r["move_id"]:r["name"] for r in rows("move_names") if r["local_language_id"]=="9"}
    finishes = defaultdict(list)
    for r in rows("pokemon_moves"):
        if r["pokemon_move_method_id"]=="1":
            m = moves[r["move_id"]]
            if m["power"] and m["power"]!="0" and m["id"] in move_names and 40<=int(m["power"])<=125:
                finishes[r["pokemon_id"]].append((type_names[m["type_id"]],int(r["version_group_id"]),int(m["power"]),move_names[m["id"]]))
    efficacy = defaultdict(list)
    for r in rows("type_efficacy"):
        if r["damage_factor"]=="200":
            efficacy[type_names[r["damage_type_id"]]].append(type_names[r["target_type_id"]])
    result, assets = {}, {}
    for number,species,labels in reference["species"]:
        for label in labels:
            f = api_form(species,label,forms,number)
            id_ = f["pokemon_id"]
            mon = pokemon[id_]
            key = f["identifier"] if len(labels)>1 or id_!=str(number) else mon["identifier"]
            if key in result:
                result[key]["endpoints"].append(label)
                continue
            sim,artifact = showdown_keys(f,mon,species,sd,files)
            bstats = stats[id_]
            ty = [t for _,t in sorted(types[id_].items())]
            assert bstats==sd[sim]["baseStats"] and ty==[t.lower() for t in sd[sim]["types"]], key
            ab = [a for _,a in sorted(abilities[id_].items())]
            if not ab: # Embody Aspect in the dex has no bearing on the regular Ogerpon forms.
                raise ValueError(f"Missing abilities for {key}")
            candidates = finishes.get(id_) or finishes[str(number)]
            unusual = {"Ditto":"Transform","Wobbuffet":"Counter","Pyukumuku":"Counter","Smeargle":"Sketch"}
            attack = max(candidates, key=lambda m:(m[0] in ty,m[1],m[2],m[3]))[3] if candidates else unusual[species]
            if key in ORIGINAL:
                attack = SIGNATURE[ORIGINAL.index(key)]
            display = label if len(labels)>1 or label!=species else species
            if key=="rotom-wash": display="Rotom Wash"
            if key=="rotom": display="Rotom"
            result[key] = dict(slug=key,name=display,national=number,pokemonId=int(id_),showdown=sim,
                               types=ty,element=ELEMENT[ty[0]],abilities=ab,baseStats=bstats,
                               captureRate=int(species_rows[number]["capture_rate"]),hp=1 if number==292 else bstats["hp"]+75,
                               speed=bstats["spe"]+20,skill=attack,strong=ELEMENT[efficacy[ty[0]][0]] if efficacy[ty[0]] else "",
                               endpoints=[label])
            assert len(ty) in [1,2] and len(bstats)==6
            assets[key] = artifact
    return sorted(result.values(),key=lambda e:(ORIGINAL.index(e["slug"]) if e["slug"] in ORIGINAL else 10,e["national"],e["pokemonId"],e["slug"])),assets


def compact(rows):
    return "[\n"+",\n".join(json.dumps(r,ensure_ascii=False,separators=(",",":")) for r in rows)+"\n]\n"


def art_files(assets, check):
    def download(job):
        key, artifact, back = job
        dst = ROOT/"public/art/pokemon"/("back" if back else "")/(key+".png")
        if not dst.exists() and not check:
            folder = "gen5-back" if back else "gen5"
            data = fetch(f"{SHOWDOWN}/sprites/{folder}/{artifact}.png")
            Image.open(BytesIO(data)).verify()
            dst.write_bytes(data)
        with Image.open(dst) as im:
            im.verify()
        with Image.open(dst) as im:
            assert im.format=="PNG" and im.convert("RGBA").getchannel("A").getbbox(),dst
    with ThreadPoolExecutor(12) as pool:
        list(pool.map(download, [(key,art,back) for key,art in assets.items() for back in (False,True)]))


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--check",action="store_true",help="Compare current files with both pinned reference pages")
    args.add_argument("--data-only",action="store_true",help="Skip local sprite validation/download")
    opt = args.parse_args()
    CACHE.mkdir(exist_ok=True)
    ref = audit_tables()
    roster,assets = generate(ref)
    fixture = ROOT/"tests/fixtures/evolution-endpoints.json"
    catalog = ROOT/"public/roster.json"
    if opt.check:
        assert json.loads(fixture.read_bytes())==ref
        assert json.loads(catalog.read_bytes())==roster
    else:
        fixture.parent.mkdir(parents=True,exist_ok=True)
        fixture.write_text(json.dumps(ref,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf8")
        catalog.write_text(compact(roster),encoding="utf8")
    print(f'{ref["nationalCount"]} National Pokémon, {ref["lines"]} lines, {len(ref["species"])} terminal species, {len(roster)} playable entries',flush=True)
    if not opt.data_only:
        art_files(assets,opt.check)
        print(f"Checked {2*len(roster)} local front/back sprites.")


if __name__=="__main__":
    main()
