"""Aplica exclusivamente a identificação iônica/metálica ao Fr 087-01."""
from pathlib import Path
import json
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets/cartas/1A"
BOX = (180, 680, 361, 748)
PERMISSIONS = ["ionica", "metalica"]

def patch_image(folder):
    source = BASE / folder / "055-01.webp"
    target = BASE / folder / "087-01.webp"
    with Image.open(source) as im:
        donor = im.convert("RGBA")
    with Image.open(target) as im:
        original = im.convert("RGBA")
    assert original.size == donor.size == (540, 960), "Dimensões inesperadas"
    patch = donor.crop(BOX)
    if folder == "camadas":
        assert patch.getchannel("A").getbbox(), "Identificadores ausentes no Cs"
        assert not original.crop(BOX).getchannel("A").getbbox() or original.crop(BOX).tobytes() == patch.tobytes(), "Região Fr não está vazia"
    result = original.copy()
    with Image.open(BASE / "camadas" / "055-01.webp") as icon_layer:
        mask = icon_layer.convert("RGBA").crop(BOX).getchannel("A").point(lambda p: 255 if p else 0)
    result.paste(patch, BOX[:2], mask)
    # Verificar todos os canais, inclusive RGB sob transparência.
    for channel in ImageChops.difference(original, result).split():
        bounds = channel.getbbox()
        if bounds:
            assert BOX[0] <= bounds[0] <= bounds[2] <= BOX[2]
            assert BOX[1] <= bounds[1] <= bounds[3] <= BOX[3]
    result.save(target, "WEBP", lossless=True, exact=True, method=6)
    with Image.open(target) as saved:
        assert saved.convert("RGBA").tobytes() == result.tobytes(), "Exportação não preservou pixels"
    print(f"{folder}: Fr atualizado; pixels externos preservados.")

def load(path):
    return json.loads(path.read_text(encoding="utf-8"))

def dump(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

def main():
    for folder in ("camadas", "frentes"):
        patch_image(folder)
    path = BASE / "catalogo_1A.json"
    catalog = load(path)
    fr = next(c for c in catalog if c["id"] == "087-01")
    assert fr["abordagens"] in ([], PERMISSIONS)
    fr.update(abordagens=PERMISSIONS, validacao="homologada")
    dump(path, catalog)
    path = ROOT / "supabase/functions/valentia-room/arena-catalog.js"
    content = path.read_text(encoding="utf-8")
    start = content.index("[")
    end = content.rindex("]") + 1
    catalog = json.loads(content[start:end])
    next(c for c in catalog if c["id"] == "087-01").update(abordagens=PERMISSIONS, validacao="homologada")
    path.write_text(content[:start] + json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + content[end:], encoding="utf-8")
    path = ROOT / "supabase/functions/valentia-room/stock-156.js"
    content = path.read_text(encoding="utf-8")
    start = content.index("[")
    end = content.rindex("]") + 1
    stock = json.loads(content[start:end])
    fr = next(c for c in stock if c["uid"] == "087-01@1")
    fr.update(abordagens=PERMISSIONS, validacao="homologada")
    path.write_text(content[:start] + json.dumps(stock, ensure_ascii=False, separators=(",", ":")) + content[end:], encoding="utf-8")
    path = ROOT / "docs/homologacao-quimica-v2.json"
    audit = load(path)
    fr = next(c for c in audit["cartas"] if c["id"] == "087-01")
    cs = next(c for c in audit["cartas"] if c["id"] == "055-01")
    fr.update(permissoes_originais=PERMISSIONS, categorias=cs["categorias"], estado="revisado", decisao_mantenedor="Identificação iônica e metálica aprovada; elegibilidade didática, não prova experimental de substância ou liga de Fr.")
    from collections import Counter
    audit["resumo_abordagens"] = dict(Counter(f"{k}:{v['estado']}" for c in audit["cartas"] for k,v in c["categorias"].items()))
    dump(path, audit)
    path = ROOT / "docs/homologacao-quimica-v2.md"
    content = path.read_text(encoding="utf-8").replace("Fr pendente.", "Fr elegível no modelo didático para iônica e metálica por decisão do mantenedor.").replace("| 087-01 | Fr | — | — | — |", "| 087-01 | Fr | elegivel | — | elegivel |").replace("A atualização visual e a sincronização dos catálogos devem ocorrer juntas.", "Camada, frente e catálogos local/online atualizados juntos pelo script de correção.")
    path.write_text(content, encoding="utf-8")
    path = ROOT / "tests/homologacao-quimica.test.js"
    content = path.read_text(encoding="utf-8").replace("length,42)", "length,43)").replace("assert.equal(audit.cartas.find(c=>c.simbolo==='Fr').estado,'pendente');", "const fr=audit.cartas.find(c=>c.simbolo==='Fr');assert.equal(fr.estado,'revisado');assert.deepEqual(fr.permissoes_originais,['ionica','metalica']);assert.equal(fr.categorias.ionica.cargas_formais_candidatas[0],1);")
    path.write_text(content, encoding="utf-8")

if __name__ == "__main__":
    main()
