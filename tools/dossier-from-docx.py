# Turns the dossier manuscript (safe-dossier-draft.docx) into safe-dossier.json,
# the file tools/encrypt-dossier.mjs encrypts into js/data.js. Both files live in
# "text assets for observatory", outside this repo: the readable dossier never
# belongs here.
#
#   python tools/dossier-from-docx.py <safe-dossier-draft.docx> <safe-dossier.json>
#   node tools/encrypt-dossier.mjs <safe-dossier.json> <code>
#
# What the manuscript may contain, and what it becomes on the typed pages:
#   Title                     -> the title on the front page
#   Subtitle                  -> the line under it
#   Heading 1                 -> a section: starts a new page, listed in the contents
#   Heading 1 "Contents"      -> skipped (the site builds the list, with page numbers)
#   Heading 1 "Last page"     -> the closing page: no heading, centred
#   Heading 2                 -> an underlined sub-heading
#   "R.  ..." / "M.  ..." with the initial in bold -> a line of the interview
#   other all-bold paragraph  -> a centred title
#   paragraph starting "— "   -> a signature, typed at the right
#   paragraph with line breaks -> lines kept as typed
#   anything else             -> a paragraph
import json
import re
import sys
import zipfile
from xml.etree import ElementTree as ET

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def runs_text(p):
    out = ''
    for el in p.iter():
        if el.tag == W + 't':
            out += el.text or ''
        elif el.tag == W + 'tab':
            out += ' '
        elif el.tag in (W + 'br', W + 'cr'):
            out += '\n'
    return out.strip()


def all_bold(p):
    runs = [r for r in p.iter(W + 'r') if ''.join(t.text or '' for t in r.iter(W + 't')).strip()]
    if not runs:
        return False
    for r in runs:
        b = r.find(W + 'rPr/' + W + 'b')
        if b is None or b.get(W + 'val') in ('0', 'false'):
            return False
    return True


def starts_bold(p):
    for r in p.iter(W + 'r'):
        if ''.join(t.text or '' for t in r.iter(W + 't')).strip():
            b = r.find(W + 'rPr/' + W + 'b')
            return b is not None and b.get(W + 'val') not in ('0', 'false')
    return False


def convert(docx_path):
    root = ET.fromstring(zipfile.ZipFile(docx_path).read('word/document.xml'))
    doc = {'title': '', 'subtitle': '', 'sections': []}
    section = None
    skipping = False
    for p in root.find(W + 'body').iter(W + 'p'):
        text = runs_text(p)
        if not text:
            continue
        st = p.find(W + 'pPr/' + W + 'pStyle')
        style = st.get(W + 'val') if st is not None else ''
        if style == 'Title':
            doc['title'] = text
            continue
        if style == 'Subtitle':
            doc['subtitle'] = text
            continue
        if style == 'Heading1':
            skipping = text.lower() == 'contents'
            if skipping:
                continue
            section = {'title': text, 'blocks': []}
            if text.lower() == 'last page':
                section['style'] = 'closing'
            doc['sections'].append(section)
            continue
        if skipping or section is None:
            continue
        if style == 'Heading2':
            block = {'type': 'h2', 'text': text}
        elif starts_bold(p) and re.match(r'^[A-Z]\.\s+\S', text):
            who, said = re.match(r'^([A-Z]\.)\s+(.*)$', text, re.S).groups()
            block = {'type': 'dialogue', 'who': who, 'text': said}
        elif all_bold(p):
            block = {'type': 'center', 'text': text}
        elif re.match(r'^[—–-]\s*\S', text) and len(text) < 30:
            block = {'type': 'sig', 'text': text}
        elif '\n' in text:
            block = {'type': 'verse', 'lines': [l.strip() for l in text.split('\n') if l.strip()]}
        else:
            block = {'type': 'p', 'text': text}
        section['blocks'].append(block)
    return doc


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('usage: python tools/dossier-from-docx.py <draft.docx> <safe-dossier.json>')
    data = convert(sys.argv[1])
    with open(sys.argv[2], 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print('%d sections, %d blocks -> %s' % (
        len(data['sections']), sum(len(s['blocks']) for s in data['sections']), sys.argv[2]))
