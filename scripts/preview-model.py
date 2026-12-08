"""Build illustrative PNGs from editor model frames using Pillow and the packaged font."""
import json
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
parts = {
    'dark': ('#11151c', '#d4d8df', '#727e8b', '#8fa873', '#22282a',
             '#c586c0', '#4ec9b0', '#dcdcaa', '#9cdcfe', '#ce9178'),
    'olive': ('#1a1c16', '#e3ddbd', '#858878', '#bac968', '#343925',
              '#f0779a', '#a7d2ab', '#edbd71', '#9dcfcc', '#cfda87'),
    'night': ('#161827', '#c0caf5', '#828caf', '#7aa2f7', '#272b46',
              '#bb9af7', '#7dcfff', '#7aa2f7', '#c0caf5', '#9ece6a'),
}


def px(value):
    return float(value.removesuffix('px'))


def render(scene, font_file):
    w, h = scene['width'], scene['height']
    base, foreground, dim, accent, band, *tokens = parts[scene['theme']]
    syntax = dict(zip(['keyword', 'type', 'function', 'variable', 'string'], tokens))
    syntax.update(comment='#809a72', number='#b5cea8')
    ox, scale, dy = map(float, re.findall(r'[-+]?[\d.]+', scene['world']['transform']))
    top = px(scene['viewport']['top'])
    viewport_height = px(scene['viewport']['height'])
    gutter = px(scene['stage']['--gutter'])
    size, line_height = [px(scene['stage'][key]) for key in ('--size', '--lh')]
    tab = px(scene['stage']['--tab-height'])
    img = Image.new('RGB', (w, h), base)
    draw = ImageDraw.Draw(img)
    medium = ImageFont.truetype(font_file, 14)
    draw.rectangle((0, 0, w, tab), fill='#0e1218')
    draw.rectangle((0, 0, 148, tab), fill=base)
    draw.line((0, tab-1, w, tab-1), fill='#343941')
    draw.line((0, 1, 148, 1), fill=accent, width=2)
    draw.text((18, tab/2), 'GO', fill='#79cad7', font=medium, anchor='lm')
    draw.text((47, tab/2), 'main.go', fill=foreground, font=medium, anchor='lm')
    draw.text((124, tab/2), '×', fill=dim, font=medium, anchor='mm')

    viewport = Image.new('RGB', (w, round(viewport_height)), base)
    draw_rows = ImageDraw.Draw(viewport)
    font = ImageFont.truetype(font_file, max(8, round(size*scale)))
    numeral = ImageFont.truetype(font_file, max(8, round(size*scale*.57)))
    row_height = line_height*scale
    for row in scene['rows']:
        y = (px(row['style']['top'])+dy)*scale
        middle = y+row_height/2
        if y+row_height<0 or y>viewport_height:
            continue
        active = 'current' in row['className'].split()
        if active:
            draw_rows.rectangle((0, y, w, y+row_height), fill=band)
            draw_rows.rectangle((0, y, 2, y+row_height), fill=accent)
        number, source = row['children']
        draw_rows.text((gutter*scale+ox-size*.52, middle), number['text'], fill=foreground if active else dim,
                       font=numeral, anchor='rm')
        x = gutter*scale+ox
        for run in source['children']:
            role = run['className'].split()[0]
            color = dim if 'ghost' in row['className'] else syntax.get(role, foreground)
            pieces = run['children'] if run['children'] else [run]
            for piece in pieces:
                text = piece['text']
                kind = piece['className']
                if kind == 'caret':
                    draw_rows.rectangle((x, middle-size*.48, x+2, middle+size*.48), fill='#f2f4dc')
                    continue
                dy_letter = 0
                letter_font = font
                if kind == 'fresh':
                    lift, grow = map(float, re.findall(r'[-+]?[\d.]+', piece['style']['transform']))
                    dy_letter = lift
                    letter_font = ImageFont.truetype(font_file, round(font.size*grow))
                draw_rows.text((x, middle+dy_letter), text, fill=color, font=letter_font, anchor='lm')
                x += font.getlength(text)
    lens = scene.get('lens', {}).get('transform', '')
    if lens:
        x, y, roll = map(float, re.findall(r'[-+]?[\d.]+', lens))
        viewport = viewport.rotate(-roll, resample=Image.Resampling.BICUBIC,
                                   translate=(x, y), fillcolor=base)
    img.paste(viewport, (0, round(top)))
    if scene['terminal']:
        draw.rectangle((0, h-64, w, h), fill='#111520')
        draw.line((0, h-64, w, h-64), fill='#343b4f')
        draw.text((w*.04, h-54),'TERMINAL',fill=foreground,font=medium)
        draw.text((w*.04, h-32),'› go run main.go',fill=dim,font=medium)
    return img


with TemporaryDirectory(prefix='go-code-preview-') as tmp:
    font_file = Path(tmp) / 'JetBrainsMono-Regular.woff2'
    shutil.copyfile(root/'assets/fonts/JetBrainsMono-Regular.woff2', font_file)
    subprocess.run(['woff2_decompress',str(font_file)],check=True)
    for model in sorted((root/'dist/preview-model').glob('*.json')):
        frame = render(json.loads(model.read_text()),str(font_file.with_suffix('.ttf')))
        frame.save(root/'docs/screenshots'/f'{model.stem}.png')
        if model.stem=='typing':
            frame.save(root/'preview.png')
