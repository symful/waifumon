"""Install or check both views of every Mega form supported by the local simulator."""
import argparse
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO

from bs4 import BeautifulSoup
from PIL import Image, ImageChops
from pokemon_catalog import CACHE, ROOT, SHOWDOWN, cached, fetch, rows


ASSETS = ROOT / "public/art/pokemon/mega"
API_SPRITES = "https://raw.githubusercontent.com/PokeAPI/sprites/97d1af6e69e0ca7b988526c1722d4e7f63ab5790/sprites/pokemon/"
SIM_FORMS = """
const {Dex,toID}=require('./server/simulator/node_modules/pokemon-showdown/dist/sim');
const sim=Dex.mod('champions');
const team=new Set(require('./public/roster.json').map(entry=>entry.showdown));
const stones=require('./public/mega-stones.json');
const forms={rayquazamega:sim.species.get('Rayquaza-Mega').spriteid};
for (const {id} of stones) {
    for (const [base,target] of Object.entries(sim.items.get(id).megaStone)) {
        if (!team.has(toID(base))) continue;
        const species=sim.species.get(target);
        if (!species.exists || !species.isMega) throw Error(target);
        forms[species.id]=species.spriteid;
    }
}
console.log(JSON.stringify(forms));
"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    forms = json.loads(subprocess.check_output(["node","-e",SIM_FORMS],cwd=ROOT))
    path = ASSETS/"forms.json"
    if check:
        assert json.loads(path.read_bytes())==forms
    else:
        (ASSETS/"back").mkdir(exist_ok=True,parents=True)
    CACHE.mkdir(exist_ok=True)
    pages = [cached(key,SHOWDOWN+"/sprites/"+folder+"/") for key,folder in [("showfront","gen5"),("showback","gen5-back")]]
    inventories = [{a["href"][2:-4] for a in BeautifulSoup(page.read_bytes(),"html.parser").select("a[href$='.png']") if a["href"].startswith("./")} for page in pages]
    showdown_pairs = set.intersection(*inventories)
    api = {r["identifier"].replace("-",""):r["id"] for r in rows("pokemon") if "mega" in r["identifier"]}
    api["meowsticmmega"] = api["meowsticmalemega"]
    api["meowsticfmega"] = api["meowsticfemalemega"]

    def read_pair(entry):
        ident, file = entry
        views = []
        for back in (False,True):
            facing = "back/" if back else ""
            dest = ASSETS/facing/(file+".png")
            if not dest.exists() and not check:
                if file in showdown_pairs:
                    folder = "gen5-back" if back else "gen5"
                    url = f"{SHOWDOWN}/sprites/{folder}/{file}.png"
                else:
                    url = API_SPRITES+facing+api[ident]+".png"
                data = fetch(url)
                with Image.open(BytesIO(data)) as img:
                    img.verify()
                dest.write_bytes(data)
            with Image.open(dest) as img:
                assert img.format=="PNG" and img.convert("RGBA").getchannel("A").getbbox(),dest
                views.append(img.convert("RGBA"))
        assert views[0].size!=views[1].size or ImageChops.difference(*views).getbbox(alpha_only=False), ident

    with ThreadPoolExecutor(12) as pool:
        list(pool.map(read_pair,forms.items()))
    if not check:
        path.write_text(json.dumps(forms,ensure_ascii=False,indent=2,sort_keys=True)+"\n",encoding="utf8")
    count = sum(key in showdown_pairs for key in forms.values())
    print(f"{len(forms)} Mega forms, {len(forms)*2} distinct views checked. {count} pairs from Showdown and {len(forms)-count} pairs from PokeAPI.")


if __name__=="__main__":
    main()
