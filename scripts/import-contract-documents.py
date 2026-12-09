"""Import trusted DOCX text and formatting, never paraphrasing the source."""
import html
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
NS = {'w': W[1:-1], 'wp': 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'}
ROOT = Path(__file__).resolve().parent.parent
styles = {}
colors = {'source-ink-ffff00': '#FFFF00'}
current_logo = '__CONTRACT_LOGO__'

def value(el, path, key='val', default=None):
    child = el.find(path, NS) if el is not None else None
    return child.get(W + key, default) if child is not None else default

def color(raw):
    if raw in (None, 'auto'): raw = '000000'
    name = 'source-ink-' + raw.lower()
    colors[name] = '#' + raw
    return 'var(--' + name + ')'

def cls(props):
    key = ';'.join(f'{k}:{v}' for k, v in sorted(props.items()))
    if key not in styles: styles[key] = 'source-style-' + str(len(styles))
    return styles[key]

def borders(el, name, props):
    node = el.find('w:' + name, NS) if el is not None else None
    if node is not None:
        for edge in ('top', 'right', 'bottom', 'left'):
            b = node.find('w:' + edge, NS)
            if b is not None:
                props['border-' + edge] = 'none' if b.get(W+'val') in ('none', 'nil') else f"{float(b.get(W+'sz', '4')) / 8}pt solid {color(b.get(W+'color'))}"

def paragraph(p):
    pr = p.find('w:pPr', NS)
    props = {'margin': '0', 'min-height': '1em'}
    align = value(pr, 'w:jc')
    if align: props['text-align'] = 'justify' if align == 'both' else align
    spacing = pr.find('w:spacing', NS) if pr is not None else None
    if spacing is not None:
        for side, attr in [('top','before'), ('bottom','after')]:
            if spacing.get(W+attr): props['margin-'+side] = str(float(spacing.get(W+attr)) / 20) + 'pt'
        if spacing.get(W+'line'): props['line-height'] = str(float(spacing.get(W+'line'))/240)
    if pr is not None and pr.find('w:keepNext', NS) is not None: props['break-after'] = 'avoid'
    if pr is not None and pr.find('w:pageBreakBefore', NS) is not None: props['break-before'] = 'page'
    borders(pr, 'pBdr', props)
    text = ''.join(t.text or '' for t in p.findall('.//w:t', NS))
    heading = re.match(r'^\d+\. ', text)
    tag = 'h3' if heading else 'p'
    if pr is not None and pr.find('w:numPr', NS) is not None:
        props.update({'display': 'list-item', 'list-style-type': 'disc', 'margin-left': '24pt'})
    chunks = []
    for r in p.findall('.//w:r', NS):
        rp = r.find('w:rPr', NS)
        rs = {}
        if rp is not None:
            if rp.find('w:b', NS) is not None: rs['font-weight'] = '700'
            if rp.find('w:i', NS) is not None: rs['font-style'] = 'italic'
            sz = value(rp, 'w:sz')
            if sz: rs['font-size'] = str(float(sz)/2) + 'pt'
            ink = value(rp, 'w:color')
            if ink: rs['color'] = color(ink)
        content = ''
        for child in r:
            if child.tag == W+'t': content += html.escape(child.text or '')
            elif child.tag == W+'br': content += '<br />'
            elif child.tag == W+'tab': content += '&#9;'
            elif child.tag == W+'instrText' and (child.text or '').strip() == 'PAGE': content += '<span class="source-page-number"></span>'
            elif child.tag == W+'drawing':
                extent = child.find('.//wp:extent', NS)
                image = {'display': 'inline-block'}
                if extent is not None:
                    image['width'] = str(int(extent.get('cx'))/9525) + 'px'
                    image['height'] = str(int(extent.get('cy'))/9525) + 'px'
                content += '<img class="'+cls(image)+'" src="'+current_logo+'" alt="AgenticMyze" />'
        classes = cls(rs)
        if value(rp, 'w:highlight') == 'yellow': classes += ' source-variable'
        chunks.append(f'<span class="{classes}">{content}</span>')
    return f'<{tag} class="{cls(props)}">'+''.join(chunks)+f'</{tag}>'

def table(t):
    grid = t.findall('w:tblGrid/w:gridCol', NS)
    widths = [int(c.get(W+'w', '0')) for c in grid]
    total = sum(widths) or 1
    cols = ''.join('<col class="'+cls({'width': f'{width/total*100:.6f}%'})+'" />' for width in widths)
    result = '<table class="source-table"><colgroup>'+cols+'</colgroup><tbody>'
    signature = '{{StudentName}}' in ''.join(x.text or '' for x in t.findall('.//w:t', NS)) and 'Owner + Managing Director' in ''.join(x.text or '' for x in t.findall('.//w:t', NS))
    for tr in t.findall('w:tr', NS):
        result += '<tr>'
        for tc in tr.findall('w:tc', NS):
            pr = tc.find('w:tcPr', NS)
            props = {}
            fill = value(pr, 'w:shd', 'fill')
            if fill: props['background-color'] = color(fill)
            borders(pr, 'tcBorders', props)
            mar = pr.find('w:tcMar', NS) if pr is not None else None
            for edge in ('top', 'right', 'bottom', 'left'):
                amount = value(mar, 'w:'+edge, 'w')
                if amount is not None: props['padding-'+edge] = str(float(amount)/20)+'pt'
            align = value(pr, 'w:vAlign')
            if align: props['vertical-align'] = 'middle' if align == 'center' else align
            span = value(pr, 'w:gridSpan')
            content = ''.join(paragraph(p) for p in tc.findall('w:p', NS))
            if signature and '{{StudentName}}' in content:
                content = content.replace('{{SigningDate}}', '{{StudentSignedDate}}')
                content = '<div class="source-signature">{{ElectronicSignature}}</div>'+content
            result += '<td class="'+cls(props)+'"'+(f' colspan="{span}"' if span else '')+'>'+content+'</td>'
        result += '</tr>'
    return result+'</tbody></table>'

files = {
    'full': 'AgenticMyze_Student_Enrollment_Agreement_Full_Payment.docx',
    'plans': 'AgenticMyze_Student_Enrollment_Agreement_Payment_Plans.docx',
    'growth': 'AgenticMyze_Student_Agreement_Growth_Catalyst.docx',
    'growth-full': 'AgenticMyze_Student_Agreement_Growth_Catalyst_Full_Payment.docx',
    'business': 'AgenticMyze_Student_Agreement_Business_Catalyst.docx',
    'business-full': 'AgenticMyze_Student_Agreement_Business_Catalyst_Full_Payment.docx',
    'business-plans': 'AgenticMyze_Student_Agreement_Business_Catalyst_Payment_Plans.docx',
}
documents = {}
for key, filename in files.items():
    current_logo = '__CONTRACT_LOGO_WORDMARK__' if key in ('growth-full', 'business-full', 'business-plans') else '__CONTRACT_LOGO__'
    with zipfile.ZipFile(Path(sys.argv[1])/filename) as archive:
        body = ET.fromstring(archive.read('word/document.xml')).find('w:body', NS)
        content = ''.join(paragraph(el) if el.tag == W+'p' else table(el) if el.tag == W+'tbl' else '' for el in body)
        footer = ET.fromstring(archive.read('word/footer1.xml'))
        content += '<footer class="source-page-footer">'+''.join(paragraph(p) for p in footer.findall('w:p', NS))+'</footer>'
        documents[key] = content
(ROOT/'src/lib/contract-documents.json').write_text(json.dumps(documents, ensure_ascii=False, indent=2)+'\n')
css = '/* Source DOCX formatting; regenerate with scripts/import-contract-documents.py. */\n.contract-doc {\n'+''.join(f'  --{name}: {val};\n' for name,val in colors.items())+'}\n'
css += '\n'.join('.contract-doc .'+name+' {'+key+'}' for key,name in styles.items())+'\n'
(ROOT/'src/contract-documents.css').write_text(css)
print('Imported source documents:', {k: len(v) for k,v in documents.items()})
