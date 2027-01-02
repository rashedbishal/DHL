"""Makes the sample pictures used while taking the manual's screenshots. Usage: demo-files.py <output folder>"""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageOps

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
PICS = ROOT + '/resources/js/assets/practice/'

def font(size, bold=True):
    for path in ('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if bold else ''), 'DejaVuSans.ttf'):
        try: return ImageFont.truetype(path, size)
        except OSError: pass
    return ImageFont.load_default(size)

def save(im, name, kb=290):
    for q in (86, 78, 70, 62, 54, 46, 38, 30):
        im.save(f'{OUT}/{name}', quality=q, method=6)
        if os.path.getsize(f'{OUT}/{name}') <= kb * 1024: return

def photo(src, name, size, center=(.5, .5)):
    save(ImageOps.fit(Image.open(PICS + src).convert('RGB'), size, Image.LANCZOS, centering=center), name)

def house(name, left):  # the house without the dark lawn, 3:4
    save(Image.open(PICS + 'hero-exterior.webp').convert('RGB').crop((left, 0, left + 540, 720)).resize((1500, 2000), Image.LANCZOS), name)

house('lake-view-card.webp', 1100)
house('lake-view-front.webp', 1130)
photo('living-room.webp', 'lake-view-living-room.webp', (1500, 2000), (.7, .5))
photo('wellness.webp', 'lake-view-gym.webp', (1500, 2000))
house('home-banner.webp', 1040)
photo('hero-exterior.webp', 'wide-photo.webp', (1920, 1080))
photo('living-room.webp', 'news-picture.webp', (1200, 630))
photo('interior-composite.webp', 'event-photo.webp', (1920, 1080))
photo('wellness.webp', 'career-banner.webp', (1920, 1080))
Image.open(PICS + 'hero-exterior.webp').convert('RGB').crop((0, 0, 810, 1080)).resize((3000, 4000)).save(f'{OUT}/phone-photo.jpg', quality=95)  # over 1 MB, so the browser shrinks it

def person(name, size, coat):
    w, h = size; im = Image.new('RGB', size, '#d9dfdc'); d = ImageDraw.Draw(im); cx = w / 2
    d.ellipse((cx - w*.42, h*.66, cx + w*.42, h*1.5), fill=coat)
    d.polygon([(cx - w*.1, h*.67), (cx + w*.1, h*.67), (cx, h*.9)], fill='white')
    d.rectangle((cx - w*.07, h*.52, cx + w*.07, h*.7), fill='#b98a68'); d.ellipse((cx - w*.17, h*.2, cx + w*.17, h*.62), fill='#c99a78')
    d.pieslice((cx - w*.18, h*.16, cx + w*.18, h*.56), 180, 360, fill='#2b2623'); save(im, name)
person('director-photo.webp', (1080, 1350), '#26413c'); person('customer-photo.webp', (400, 400), '#6a4a3a'); person('md-photo.webp', (1080, 1350), '#1f2d3d')

im = Image.new('RGB', (800, 800), '#123c36'); d = ImageDraw.Draw(im)
for y, t, s, c in ((230, 'OPEN HOUSE', 86, '#f2c35b'), (360, 'This Friday', 64, 'white'), (460, '10 am to 5 pm', 50, 'white'), (600, 'Visit our office', 40, '#cfe3dd')):
    d.text((400, y), t, font=font(s), fill=c, anchor='mm')
d.rectangle((30, 30, 770, 770), outline='#f2c35b', width=6); save(im, 'popup-open-house.webp')

def logo(name, color):
    im = Image.new('RGBA', (700, 200), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.polygon([(20, 110), (100, 30), (180, 110)], fill='#d99a2b'); d.rectangle((45, 110, 155, 175), fill='#d99a2b')
    d.text((215, 102), 'YOUR LOGO', font=font(72), fill=color, anchor='lm'); im.save(f'{OUT}/{name}')
logo('logo-dark.png', '#1d2420'); logo('logo-white.png', 'white')

# Floor plans: rooms as fractions of one apartment, (name, left, top, right, bottom).
ROOMS = [('BED 1', 0, 0, .36, .4), ('BATH 1', .36, 0, .54, .22), ('BATH 2', .36, .22, .54, .4), ('BED 2', .54, 0, 1, .4),
         ('LIVING / DINING', 0, .4, .62, .82), ('KITCHEN', .62, .4, 1, .64), ('BED 3', .62, .64, 1, 1), ('VERANDA', 0, .82, .62, 1)]
def apartment(d, x, y, w, h, flip=False, size=30):
    for name, a, b, c, e in ROOMS:
        if flip: a, c = 1 - c, 1 - a
        box = (x + a*w, y + b*h, x + c*w, y + e*h)
        d.rectangle(box, outline='#20262b', width=9, fill='#eef3f1' if 'BATH' in name or 'KITCHEN' in name else '#e7efe3' if 'VERANDA' in name else 'white')
        d.text(((box[0]+box[2])/2, (box[1]+box[3])/2), name, font=font(size), fill='#20262b', anchor='mm')
def plan(name, size, title, draw):
    im = Image.new('RGB', size, 'white'); d = ImageDraw.Draw(im); draw(d)
    d.text((size[0]/2, size[1] - 55), title, font=font(46), fill='#20262b', anchor='mm'); save(im, name, 900)
plan('plan-type-a.webp', (2400, 1920), 'TYPE A  ·  1,250 SFT', lambda d: apartment(d, 150, 110, 2100, 1640, size=52))
plan('plan-type-b.webp', (2400, 1920), 'TYPE B  ·  1,180 SFT', lambda d: apartment(d, 150, 110, 2100, 1640, True, 52))
def floor(d):
    apartment(d, 90, 110, 940, 1560, size=30); apartment(d, 1370, 110, 940, 1560, True, 30)
    d.rectangle((1030, 110, 1370, 780), outline='#20262b', width=9, fill='#f4efe2'); d.text((1200, 445), 'STAIRS', font=font(34), fill='#20262b', anchor='mm')
    d.rectangle((1030, 780, 1370, 1120), outline='#20262b', width=9, fill='#f4efe2'); d.text((1200, 950), 'LIFT', font=font(34), fill='#20262b', anchor='mm')
    d.rectangle((1030, 1120, 1370, 1670), outline='#20262b', width=9, fill='white'); d.text((1200, 1395), 'LOBBY', font=font(34), fill='#20262b', anchor='mm')
    d.text((560, 1745), 'TYPE A', font=font(44), fill='#8a5a00', anchor='mm'); d.text((1840, 1745), 'TYPE B', font=font(44), fill='#8a5a00', anchor='mm')
plan('plan-full-floor.webp', (2400, 1920), 'TYPICAL FLOOR PLAN  ·  1ST TO 9TH', floor)

page = Image.new('RGB', (1240, 1754), 'white'); ImageDraw.Draw(page).text((120, 140), 'Sample document', font=font(60), fill='black'); page.save(f'{OUT}/sample-document.pdf')
print(len(os.listdir(OUT)), 'sample files in', OUT)
