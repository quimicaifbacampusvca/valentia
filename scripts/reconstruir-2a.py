"""Reconstrução 2A para inspeção: não altera as artes oficiais.
Usa exclusivamente os WebP do repositório, com um fundo único derivado
da frente Ca aprovada; nenhum fundo de IA nem alteração de verso.
"""
from pathlib import Path
import json, collections, hashlib
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/"assets/cartas/2A"
OUT=ROOT/"preview-2a"
FONT="/usr/share/fonts/truetype/dejavu/"
W,H=540,960
PLUM=(80,43,62,255)
CREAM=(255,243,220,245)
SCALE=3

def open_rgba(p):
    with Image.open(p) as im:
        assert im.size==(W,H), (p,im.size)
        return im.convert("RGBA")

def save(im,p):
    p.parent.mkdir(parents=True,exist_ok=True)
    im.save(p,"WEBP",lossless=True,exact=True,method=6)
    with Image.open(p) as check:
        assert check.convert("RGBA").tobytes()==im.tobytes()

def restore_base():
    # Ca possui a composição 2A já aprovada, com a região central
    # menos afetada por resíduos que Mg, Ba ou Ra.
    src=open_rgba(SRC/"frentes/020-Ca.webp")
    arr=np.asarray(src).copy()
    mask=np.zeros((H,W),np.uint8)
    # Limpeza única dos caracteres, preservando ornamentos, bordas e minerais.
    # Os suportes originais dos números, da família e do nome ficam no fundo.
    for x0,y0,x1,y1,kind in [(60,85,145,158,"dark"),(370,80,469,157,"white"),
                             (145,340,400,545,"dark"),(165,602,380,692,"dark")]:
        r=arr[y0:y1,x0:x1,:3].astype(int)
        if kind=="dark":
            m=(r[:,:,0]<175)&(r[:,:,1]<140)&(r[:,:,2]<155)&(r[:,:,0]-r[:,:,1]>14)
        else:
            m=(r[:,:,0]>225)&(r[:,:,1]>210)&(r[:,:,2]>165)
        m=cv2.dilate(m.astype(np.uint8)*255,np.ones((11,11),np.uint8))
        mask[y0:y1,x0:x1]=m
    # Identificador será reconstruído com os mesmos ícones originais.
    cv2.rectangle(mask,(183,716),(356,776),255,-1)
    rgb=cv2.inpaint(arr[:,:,:3].copy(),mask,7,cv2.INPAINT_TELEA)
    arr[mask>0,:3]=rgb[mask>0]
    base=Image.fromarray(arr,"RGBA")
    assert np.array_equal(np.asarray(base)[mask==0],np.asarray(src)[mask==0])
    return base

def font(name,size):
    return ImageFont.truetype(FONT+name,size*SCALE)

def make_layer(card):
    im=Image.new("RGBA",(W*SCALE,H*SCALE))
    d=ImageDraw.Draw(im)
    def text(cx,cy,txt,f,col=PLUM):
        b=d.textbbox((0,0),txt,font=f)
        d.text((cx*SCALE-(b[0]+b[2])/2,cy*SCALE-(b[1]+b[3])/2),txt,font=f,fill=col)
    def rect(box,rad,col):
        d.rounded_rectangle(tuple(v*SCALE for v in box),radius=rad*SCALE,fill=col)
    def dot(x,y):
        r=9.5
        d.ellipse(tuple(round(v*SCALE) for v in (x-r,y-r,x+r,y+r)),fill=PLUM)
    # Conserva as áreas visuais das cartas 2A originais e aplica tipografia nítida.
    rect((58,78,148,166),40,(255,243,220,255))
    text(103,122,str(card["numero_atomico"]),font("DejaVuSans-Bold.ttf",41))
    rect((356,70,481,170),44,(207,122,26,255))
    text(418.5,120,"2A",font("DejaVuSans-Bold.ttf",43),(255,248,231,255))
    f=font("DejaVuSerif-Bold.ttf",145)
    sym=card["simbolo"]
    b=d.textbbox((0,0),sym,font=f)
    # Centro fixo do símbolo, não do conjunto símbolo+elétrons.
    cx,cy=270,447
    # Centralização pela caixa real do glifo, inclusive o descendente de Mg.
    text(cx,cy,sym,f)
    right=cx+(b[2]-b[0])/(2*SCALE)+24+9.5
    top=cy-(b[3]-b[1])/(2*SCALE)-24-9.5
    if card["posicoes_eletrons"].count("direita")==2:
        dot(right,cy-15);dot(right,cy+15)
    else:
        dot(cx,top);dot(right,cy)
    # Nome: placa e fonte em todas as variantes com a mesma geometria.
    rect((108,592,432,716),53,(255,243,220,255))
    text(270,653,card["nome"],font("DejaVuSans-Bold.ttf",38))
    im=im.resize((W,H),Image.Resampling.LANCZOS)
    # Recupera identificador original (não redesenha os sinais).
    donor=open_rgba(SRC/"frentes"/("004-Be.webp" if sym=="Be" else "020-Ca.webp"))
    box=(193,719,346,774) if sym=="Be" else (185,719,354,774)
    crop=donor.crop(box)
    mask=Image.new("L",crop.size)
    ImageDraw.Draw(mask).rounded_rectangle((0,0,crop.width-1,crop.height-1),radius=27,fill=255)
    crop.putalpha(mask)
    im.alpha_composite(crop,(box[0],box[1]))
    return im

def main():
    cards=json.loads((SRC/"catalogo_2A.json").read_text())
    assert len(cards)==14 and len({c["frente"] for c in cards})==11
    base=restore_base()
    save(base,OUT/"fundos/2A.webp")
    fronts={}
    rows=[]
    for card in cards:
        layer=make_layer(card)
        key=Path(card["frente"]).name
        save(layer,OUT/"camadas"/key)
        final=Image.alpha_composite(base,layer)
        unchanged=np.asarray(layer)[:,:,3]==0
        assert np.array_equal(np.asarray(final)[unchanged],np.asarray(base)[unchanged])
        if key in fronts:
            assert fronts[key].tobytes()==final.tobytes()
        fronts[key]=final
        save(final,OUT/card["frente"])
        rows.append({**card,"camada":"camadas/"+key})
    (OUT/"catalogo_2A.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2)+"\n")
    # Prancha de comparação na ordem oficial: 7 por linha, sem revelar a classe na frente.
    sheet=Image.new("RGB",(7*210+40,2*403+72),"#ece6db")
    draw=ImageDraw.Draw(sheet)
    draw.text((20,14),"VALENTIA  |  2A — reconstrução para inspeção",font=ImageFont.truetype(FONT+"DejaVuSans-Bold.ttf",23),fill="#502b3e")
    for i,c in enumerate(cards):
        x=20+(i%7)*210;y=54+(i//7)*403
        im=fronts[Path(c["frente"]).name].resize((198,352),Image.Resampling.LANCZOS)
        sheet.paste(im,(x,y),im)
        draw.text((x,y+357),c["id"]+" · "+c["classe"],font=ImageFont.truetype(FONT+"DejaVuSans.ttf",15),fill="#502b3e")
    sheet.save(OUT/"previa-14.png")
    # A frente de Mg original e reconstruída em resolução integral.
    comp=Image.new("RGB",(1120,1010),"#ece6db")
    draw=ImageDraw.Draw(comp)
    for x,label,im in [(10,"WebP anterior",open_rgba(SRC/"frentes/012-Mg.webp")),(570,"Reconstrução",fronts["012-Mg.webp"])]:
        draw.text((x,10),label,font=ImageFont.truetype(FONT+"DejaVuSans-Bold.ttf",22),fill="#502b3e")
        comp.paste(im,(x,40),im)
    comp.save(OUT/"comparacao-mg.png")
    print("14 cartas, 11 frentes, 11 camadas, 1 fundo; sem alteração das artes oficiais.")

if __name__=="__main__":
    main()
