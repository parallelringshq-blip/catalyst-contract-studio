"""Render the uploaded DOCX contracts unchanged and locate their {{Placeholder}} spots.

Usage: python3 scripts/build-contract-pages.py <folder with the .docx files> [--upload]
Pages are rendered by LibreOffice straight from the original files; nothing in the
wording or layout is re-typed. Only the placeholder positions are measured so the app
can write a value over each placeholder and nowhere else.
"""
import json, re, subprocess, sys, zipfile, collections
import xml.etree.ElementTree as ET
from pathlib import Path
import pdfplumber
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1])
UPLOAD = '--upload' in sys.argv
OUT = Path('/tmp/contract-build')
OUT.mkdir(exist_ok=True)
DPI = 144
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
NS = {'w': W[1:-1]}
FILES = {
    'full': 'AgenticMyze_Student_Enrollment_Agreement_Full_Payment.docx',
    'plans': 'AgenticMyze_Student_Enrollment_Agreement_Payment_Plans.docx',
    'growth': 'AgenticMyze_Student_Agreement_Growth_Catalyst.docx',
    'growth-full': 'AgenticMyze_Student_Agreement_Growth_Catalyst_Full_Payment.docx',
    'business': 'AgenticMyze_Student_Agreement_Business_Catalyst.docx',
    'business-full': 'AgenticMyze_Student_Agreement_Business_Catalyst_Full_Payment.docx',
    'business-plans': 'AgenticMyze_Student_Agreement_Business_Catalyst_Payment_Plans.docx',
}
PH = re.compile(r'\{\{(\w+)\}\}|\{(\w+)\}')
norm = lambda s: re.sub(r'\s+', ' ', s).strip()

def centered_texts(docx):
    body = ET.fromstring(zipfile.ZipFile(docx).read('word/document.xml'))
    out = set()
    for p in body.iter(W + 'p'):
        jc = p.find('w:pPr/w:jc', NS)
        if jc is not None and jc.get(W + 'val') == 'center':
            out.add(norm(''.join(t.text or '' for t in p.iter(W + 't'))))
    return out

def hexcolor(c):
    if c is None: return '#000000'
    c = list(c) if isinstance(c, (list, tuple)) else [c]
    if len(c) == 1: c = c * 3
    if len(c) == 4:  # cmyk
        k = c[3]; c = [(1 - x) * (1 - k) for x in c[:3]]
    return '#' + ''.join(f'{round(max(0, min(1, x)) * 255):02x}' for x in c[:3])

def style(ch):
    f = ch['fontname']
    b, i = 'Bold' in f, ('Italic' in f or 'Oblique' in f)
    return 'boldItalic' if b and i else 'bold' if b else 'italic' if i else 'regular'

def bg_color(img, box):
    x0, t, x1, b = [round(v * DPI / 72) for v in box]
    crop = img.crop((max(0, x0), max(0, t), max(x0 + 1, x1), max(t + 1, b))).convert('RGB')
    most = collections.Counter(list(crop.get_flattened_data()) if hasattr(crop, 'get_flattened_data') else crop.getdata()).most_common(1)[0][0]
    return '#' + ''.join(f'{v:02x}' for v in most)

def upload(path):
    pointer = ROOT / 'src/assets/contracts' / (path.name + '.asset.json')
    pointer.parent.mkdir(parents=True, exist_ok=True)
    if UPLOAD:
        result = subprocess.run(['lovable-assets', 'create', '--file', str(path), '--filename', path.name], check=True, capture_output=True, text=True)
        pointer.write_text(result.stdout[result.stdout.index('{'):])
    return json.loads(pointer.read_text())['url'] if pointer.exists() else str(path)

layout = {}
for tid, name in FILES.items():
    docx = SRC / name
    subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', str(OUT), str(docx)], check=True, capture_output=True)
    pdf_path = OUT / (tid + '.pdf')
    (OUT / name.replace('.docx', '.pdf')).rename(pdf_path)
    subprocess.run(['pdftoppm', '-r', str(DPI), '-png', str(pdf_path), str(OUT / tid)], check=True)
    centered = centered_texts(docx)
    slots, pages, signature = [], [], None
    with pdfplumber.open(pdf_path) as pdf:
        allchars = [c for p in pdf.pages for c in p.chars if c['text'].strip()]
        margin_l = min(c['x0'] for c in allchars); margin_r = max(c['x1'] for c in allchars)
        for pi, page in enumerate(pdf.pages):
            pw, ph = float(page.width), float(page.height)
            png = sorted(OUT.glob(f'{tid}-*.png'))[pi]
            img = Image.open(png)
            pages.append({'width': pw, 'height': ph, 'png': png})
            vedges = [e for e in page.edges if e['orientation'] == 'v']
            hedges = [e for e in page.edges if e['orientation'] == 'h' and e['x1'] - e['x0'] > 60]
            lines = collections.defaultdict(list)
            for c in page.chars:
                lines[round((ph - c['matrix'][5]) * 2) / 2].append(c)
            for base, chars in sorted(lines.items()):
                chars.sort(key=lambda c: c['x0'])
                clusters, cur = [], [chars[0]]
                for c in chars[1:]:
                    if c['x0'] - cur[-1]['x1'] > 12: clusters.append(cur); cur = [c]
                    else: cur.append(c)
                clusters.append(cur)
                for ci, cl in enumerate(clusters):
                    text = ''.join(c['text'] for c in cl)
                    matches = list(PH.finditer(text))
                    if not matches: continue
                    is_center = norm(text) in centered
                    start = 0 if is_center else matches[0].start()
                    segs, pos = [], start
                    def lit(a, b):
                        for j in range(a, b):
                            c = cl[j]
                            st = (style(c), round(c['size'], 2), hexcolor(c['non_stroking_color']))
                            if segs and 'text' in segs[-1] and (segs[-1]['font'], segs[-1]['size'], segs[-1]['color']) == st:
                                segs[-1]['text'] += c['text']; segs[-1]['_b'] = j + 1
                            else:
                                segs.append({'text': c['text'], 'font': st[0], 'size': st[1], 'color': st[2], '_a': j, '_b': j + 1})
                    for m in matches:
                        if m.start() < start: continue
                        lit(pos, m.start())
                        c = cl[m.start()]
                        segs.append({'key': m.group(1) or m.group(2), 'raw': m.group(0), 'font': style(c), 'size': round(c['size'], 2), 'color': hexcolor(c['non_stroking_color']), '_a': m.start(), '_b': m.end()})
                        pos = m.end()
                    lit(pos, len(cl))
                    for g in segs:
                        a, b = g.pop('_a'), g.pop('_b')
                        g['bg'] = bg_color(img, (cl[a]['x0'] + 0.5, min(c['top'] for c in cl) , cl[b - 1]['x1'] - 0.5, max(c['bottom'] for c in cl)))
                    x0 = cl[start]['x0']; x1 = cl[-1]['x1']
                    top = min(c['top'] for c in cl[start:]); bottom = max(c['bottom'] for c in cl[start:])
                    prev_end = clusters[ci - 1][-1]['x1'] + 6 if ci > 0 else None
                    next_start = clusters[ci + 1][0]['x0'] - 6 if ci + 1 < len(clusters) else None
                    line_h = max(c['bottom'] for c in cl) - min(c['top'] for c in cl)
                    # skip highlight boxes around the text itself; keep real table/cell borders
                    spans = [e for e in vedges if e['top'] <= base <= e['bottom'] + 1 and e['bottom'] - e['top'] > line_h + 4]
                    right_edge = min([e['x0'] - 4 for e in spans if e['x0'] >= x1 - 0.5] or [margin_r])
                    left_edge = max([e['x0'] + 4 for e in spans if e['x0'] <= cl[0]['x0'] + 0.5] or [margin_l])
                    right = min(v for v in [next_start, right_edge] if v is not None)
                    left = max(v for v in [prev_end, left_edge] if v is not None)
                    slot = {'page': pi, 'x0': round(x0 - 0.6, 2), 'x1': round(x1 + 0.6, 2), 'top': round(top - 0.8, 2),
                            'bottom': round(bottom + 0.8, 2), 'baseline': base, 'align': 'center' if is_center else 'left',
                            'segments': segs}
                    if is_center:
                        cx = (cl[0]['x0'] + x1) / 2
                        slot['cx'] = round(cx, 2); slot['maxWidth'] = round(2 * min(cx - left, right - cx), 2)
                    else:
                        slot['maxWidth'] = round(right - x0, 2)
                    # colour of the page or cell around the text, used to clear the original placeholder
                    slot['bg'] = bg_color(img, (slot['x1'] + 0.5, slot['top'] + 2, slot['x1'] + 3, slot['bottom'] - 2))
                    slots.append(slot)
        # the student's signature line sits above the last centered {{StudentName}}
        name_slot = [s for s in slots if s['align'] == 'center' and any(g.get('key') == 'StudentName' for g in s['segments'])][-1]
        page = pdf.pages[name_slot['page']]
        cands = [e for e in page.edges if e['orientation'] == 'h' and e['x1'] - e['x0'] > 60 and e['x0'] < name_slot['cx'] < e['x1']
                 and name_slot['top'] - 40 < e['top'] < name_slot['top'] + 1]
        line = max(cands, key=lambda e: e['top'])
        signature = {'page': name_slot['page'], 'x0': round(line['x0'], 2), 'x1': round(line['x1'], 2), 'y': round(line['top'], 2)}
        for s in slots:
            if s['page'] == name_slot['page'] and s.get('cx', s['x0']) > pages[0]['width'] / 2 and s['top'] >= name_slot['top'] - 1:
                s['student'] = True
    layout[tid] = {
        'source': name,
        'pdf': upload(pdf_path),
        'pages': [{'width': p['width'], 'height': p['height'], 'image': upload(p['png'])} for p in pages],
        'slots': slots,
        'signature': signature,
    }
    print(tid, len(pages), 'pages', len(slots), 'fill-in spots')
(ROOT / 'src/lib/contract-layout.json').write_text(json.dumps(layout, indent=1) + '\n')
