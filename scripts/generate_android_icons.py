#!/usr/bin/env python3
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path("android/app/src/main/res")
SIZES = {"mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192}
FONT_PATH = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def icon(size, background="#101318", foreground="#c8ff34", transparent=False):
    image = Image.new("RGBA", (size,size), (0,0,0,0) if transparent else background)
    draw = ImageDraw.Draw(image)
    margin = int(size*.13)
    if not transparent:
        draw.rounded_rectangle((margin,margin,size-margin,size-margin), radius=int(size*.20), fill=foreground)
        fg = background
    else:
        fg = foreground
    font = ImageFont.truetype(FONT_PATH, int(size*.70))
    bbox = draw.textbbox((0,0),"B",font=font,stroke_width=0)
    x=(size-(bbox[2]-bbox[0]))/2-bbox[0]
    y=(size-(bbox[3]-bbox[1]))/2-bbox[1]-int(size*.03)
    draw.text((x,y),"B",font=font,fill=fg)
    return image

def main():
    for density,size in SIZES.items():
        folder=ROOT/f"mipmap-{density}"
        folder.mkdir(parents=True,exist_ok=True)
        regular=icon(size)
        regular.save(folder/"ic_launcher.png")
        regular.save(folder/"ic_launcher_round.png")
    foreground=icon(432,transparent=True)
    folder=ROOT/"drawable"
    folder.mkdir(parents=True,exist_ok=True)
    foreground.save(folder/"ic_launcher_foreground.png")
    anydpi=ROOT/"mipmap-anydpi-v26"
    anydpi.mkdir(parents=True,exist_ok=True)
    (anydpi/"ic_launcher.xml").write_text("""<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/ic_launcher_background"/><foreground android:drawable="@drawable/ic_launcher_foreground"/></adaptive-icon>""",encoding="utf-8")
    (anydpi/"ic_launcher_round.xml").write_text("""<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/ic_launcher_background"/><foreground android:drawable="@drawable/ic_launcher_foreground"/></adaptive-icon>""",encoding="utf-8")
    colors=ROOT/"values"
    colors.mkdir(parents=True,exist_ok=True)
    (colors/"ic_launcher_background.xml").write_text("""<resources><color name="ic_launcher_background">#101318</color></resources>""",encoding="utf-8")
if __name__=="__main__":
    main()
