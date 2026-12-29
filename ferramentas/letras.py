# Gera src/lib/letras.json: o desenho das letras da Capa viva em três larguras, a partir da fonte Anybody (licença OFL).
# Uso: pip install fonttools brotli && python ferramentas/letras.py
import json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZÁÀÂÃÄÉÊËÍÏÓÔÕÖÚÜÇÑ0123456789&.,'-!?+/"
f = TTFont('public/fontes/anybody.woff2'); mapa = f.getBestCmap(); k = 1000 / f['head'].unitsPerEm

def desenho(nome, largura):
    g = f.getGlyphSet(location={'wdth': largura, 'wght': 900}); p = DecomposingRecordingPen(g); g[nome].draw(p); cmd, xy = '', []
    pt = lambda q: xy.extend((round(q[0] * k), round(-q[1] * k)))
    for op, a in p.value:
        if op == 'moveTo': cmd += 'M'; pt(a[0])
        elif op == 'lineTo': cmd += 'L'; pt(a[0])
        elif op == 'qCurveTo':  # pontos implícitos viram curvas simples
            for i in range(len(a) - 1):
                fim = a[i + 1] if i == len(a) - 2 else ((a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2)
                cmd += 'Q'; pt(a[i]); pt(fim)
        elif op in ('closePath', 'endPath'): cmd += 'Z'
        else: raise SystemExit(op)
    return cmd, xy, round(g[nome].width * k)

saida = {}
for c in LETRAS:
    m = [desenho(mapa[ord(c)], w) for w in (50, 100, 150)]
    assert m[0][0] == m[1][0] == m[2][0], c
    saida[c] = {'c': m[1][0], 'l': [x[2] for x in m], 'p': [x[1] for x in m]}
json.dump(saida, open('src/lib/letras.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(saida), 'letras, altura das maiúsculas', round(f['OS/2'].sCapHeight * k))
