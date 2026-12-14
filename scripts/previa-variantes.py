from pathlib import Path
from PIL import Image, ImageChops, ImageDraw
import json
ROOT=Path("assets/cartas")
OUT=Path("previa-variantes")
OUT.mkdir(exist_ok=True)
def rgba(path): return Image.open(path).convert("RGBA")
def erase(im,b): im.paste((0,0,0,0),b)
def build(family,source,stem,remove,add,expected):
    folder=ROOT/family
    original=rgba(folder/"camadas"/(source+".webp"))
    background=rgba(folder/"fundos"/(family+".webp"))
    official=rgba(folder/"frentes"/(source+".webp"))
    assert original.size==background.size==official.size==(540,960), original.size
    layer=original.copy()
    # Copy original electron pixels, including antialiasing. No new font or artwork.
    patches=[(original.crop(box),xy) for box,xy in add]
    for box in remove: erase(layer,box)
    for p,xy in patches: layer.paste(p,xy)
    # Restrict all changes to electron positions.
    mask=Image.new("L",original.size,0)
    draw=ImageDraw.Draw(mask)
    for box in remove: draw.rectangle((box[0],box[1],box[2]-1,box[3]-1),fill=255)
    for p,(x,y) in patches: draw.rectangle((x,y,x+p.width-1,y+p.height-1),fill=255)
    assert all(not ImageChops.multiply(ch,ImageChops.invert(mask)).getbbox() for ch in ImageChops.difference(original,layer).split())
    rendered=Image.alpha_composite(background,layer)
    # Keep every unchanged pixel of the existing approved front.
    front=Image.composite(rendered,official,mask)
    assert all(not ImageChops.multiply(ch,ImageChops.invert(mask)).getbbox() for ch in ImageChops.difference(official,front).split())
    # Count the detached electron components in the center of the transparent layer.
    alpha=layer.getchannel("A")
    pixels=alpha.load()
    visited=set(); dots=[]
    for y in range(320,565):
        for x in range(120,420):
            if (x,y) in visited or pixels[x,y]<128: continue
            queue=[(x,y)];visited.add((x,y));comp=[]
            while queue:
                u,v=queue.pop();comp.append((u,v))
                for q in [(u+1,v),(u-1,v),(u,v+1),(u,v-1)]:
                    i,j=q
                    if 120<=i<420 and 320<=j<565 and q not in visited and pixels[i,j]>=128:
                        visited.add(q);queue.append(q)
            if 150<=len(comp)<=500 and max(p[0] for p in comp)-min(p[0] for p in comp)<=23 and max(p[1] for p in comp)-min(p[1] for p in comp)<=23:
                dots.append((round(sum(x for x,y in comp)/len(comp)),round(sum(y for x,y in comp)/len(comp))))
    assert len(dots)==len(expected), dots
    for x,y in expected: assert any(abs(x-u)<=2 and abs(y-v)<=2 for u,v in dots), (expected,dots)
    for kind,im in [("camadas",layer),("frentes",front)]:
        path=OUT/kind/(stem+".webp");path.parent.mkdir(exist_ok=True)
        im.save(path,lossless=True,method=6)
    front.save(OUT/(stem+".png"))
    official.save(OUT/(stem+"-original.png"))
    return {"card":stem,"size":list(front.size),"electrons":dots,"unchanged_outside_electron_regions":True}
report=[
build("3A","013-Al-2-direita","013-Al-3-direita",[(237,339,266,368),(351,413,381,472)], [((351,413,381,442),(351,398)),((351,413,381,442),(351,428)),((351,443,381,472),(351,458))],[(366,412),(366,442),(366,472)]),
build("4A","006-C-2-direita","006-C-2-direita-2-esquerda",[(239,345,268,374),(239,519,268,548)], [((315,417,344,446),(163,417)),((315,447,344,476),(163,447))],[(329,431),(329,461),(177,431),(177,461)])
]
(OUT/"relatorio.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False))
