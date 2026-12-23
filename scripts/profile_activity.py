#!/usr/bin/env python3
"""Build a branded profile contribution chart from GitHub's visible daily calendar."""
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from xml.sax.saxutils import escape
from hashlib import sha1
import json, math, re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

ROOT = Path(__file__).resolve().parents[1]
USER = "jagdeepisb"
PIN = "1f9ca2f3aa37acb341a67ff0b844067a711c7790"
FONT_BASE = f"https://raw.githubusercontent.com/jagdeepisb/eqwitty-evaluate-a-business/{PIN}/report-kit/fonts/"
FONT_FILES = {
    "S": ("SpaceGrotesk-Bold.ttf", "f8eb245d1ec7fd02d77f5a9b55ef6afc4c9ed1c1"),
    "D": ("DMSans-Regular.ttf", "9b1d3099a7b431b026c597c5b41be79a155adc62"),
}
INK, MUTED, PAPER, BLUE, RULE, TINT, LINK = "#111111", "#666666", "#FFFFFF", "#3B82F6", "#E5E5E5", "#EAF2FF", "#174DA5"
START = "<!-- ACTIVITY:START -->"
END = "<!-- ACTIVITY:END -->"

def request(url):
    with urlopen(Request(url, headers={"User-Agent": "Eqwitty-profile-activity/1.0", "Accept": "*/*"}), timeout=35) as r:
        if r.status != 200:
            raise RuntimeError(f"HTTP {r.status}")
        return r.read()

def days_between(start, end):
    return [start+timedelta(days=i) for i in range((end-start).days+1)]

class Calendar(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.cells, self.counts, self.tips = {}, {}, {}
        self.current = None
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("data-date") and ("ContributionCalendar-day" in a.get("class", "") or "data-level" in a):
            day = date.fromisoformat(a["data-date"])
            if a.get("id"):
                self.cells[a["id"]] = day
            if a.get("data-count", "").isdigit():
                self.counts[day] = int(a["data-count"])
        if tag == "tool-tip" and a.get("for"):
            self.current = a["for"]
            self.tips.setdefault(self.current, [])
    def handle_data(self, data):
        if self.current is not None:
            self.tips[self.current].append(data)
    def handle_endtag(self, tag):
        if tag == "tool-tip":
            self.current = None
    def result(self):
        counts = dict(self.counts)
        for key, day in self.cells.items():
            label = " ".join(self.tips.get(key, []))
            m = re.search(r"\b(No|[\d,]+)\s+contributions?\b", label, re.I)
            if m:
                value = 0 if m[1].lower() == "no" else int(m[1].replace(",", ""))
                if day in counts and counts[day] != value:
                    raise ValueError(f"Conflicting count for {day}")
                counts[day] = value
        return counts

def metrics(counts, today):
    start = today-timedelta(days=364)
    dates = days_between(start,today)
    missing = set(dates)-counts.keys()
    if missing:
        raise ValueError(f"Calendar incomplete: {len(missing)} days missing")
    if any(type(counts[d]) is not int or counts[d]<0 for d in dates):
        raise ValueError("Invalid contribution count")
    monday = today-timedelta(days=today.weekday())
    weeks = [monday-timedelta(weeks=i) for i in range(9,-1,-1)]
    totals = [sum(counts[d] for d in days_between(w,min(w+timedelta(days=6),today))) for w in weeks]
    stats = [
        ("10-week contributions", sum(totals), ""),
        ("Best week", max(totals), "contributions"),
        ("This week so far", totals[-1], "contributions"),
    ]
    # Do not promote zero-valued headline metrics; retain honest zero bars.
    return weeks, totals, [(label,v,suffix) for label,v,suffix in stats if v>0]

def load_fonts():
    out = {}
    for role,(name,expected) in FONT_FILES.items():
        data=request(FONT_BASE+name)
        actual=sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
        if actual!=expected:
            raise ValueError(f"Canonical font identity mismatch: {name}")
        out[role]=TTFont(BytesIO(data))
    return out

def render(weeks, totals, stats, fonts):
    # Exact canonical Eqwitty font glyphs converted to SVG paths; no font fallback.
    W,H=900,492
    elements=[]
    def text(s,x,y,size,role="D",color=INK,tracking=.35,max_width=None,center=False):
        f=fonts[role]; gs=f.getGlyphSet(); cmap=f.getBestCmap(); sc=size/f["head"].unitsPerEm
        paths=[]; cursor=0
        for ch in s:
            name=cmap.get(ord(ch))
            if name is None: raise ValueError(f"Missing glyph {ch!r}")
            pen=SVGPathPen(gs); gs[name].draw(pen)
            if pen.getCommands():
                paths.append(f'<path transform="translate({cursor:.4f} 0)" d="{pen.getCommands()}"/>')
            cursor+=f["hmtx"][name][0]+tracking/sc
        width=max(0,cursor*sc-tracking)
        if max_width is not None and width>max_width: raise ValueError(f"Text overflow {s}: {width:.1f} > {max_width}")
        left=x-width/2 if center else x
        if left<0 or left+width>W: raise ValueError(f"Text out of bounds: {s}")
        elements.append(f'<g fill="{color}" transform="translate({left:.3f} {y}) scale({sc:.8f} {-sc:.8f})">{"".join(paths)}</g>')
    def rect(x,y,w,h,fill,stroke="none"):
        elements.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{stroke}"/>')
    def line(x,y,x2,y2,color=RULE,dash=""):
        a=f' stroke-dasharray="{dash}"' if dash else ""
        elements.append(f'<path d="M{x} {y}L{x2} {y2}" stroke="{color}" fill="none"{a}/>')
    rect(.5,.5,W-1,H-1,PAPER,RULE)
    text("GITHUB ACTIVITY",40,38,14,"S",LINK,.85,820)
    text("Building cadence",40,84,35,"S",INK,.75,820)
    line(40,105,860,105)
    # Single row of positive metrics.
    for i,(label,val,suffix) in enumerate(stats):
        x=40+i*(840/len(stats)); y=134
        text(label,x,y,15,"D",MUTED,.35,262)
        value=f"{val:,}"
        text(value,x,y+39,31,"S",INK,.5,250)
        if suffix:
            text(suffix,x,y+60,13,"D",MUTED,.35,250)
    # If all values are absent, don't publish a misleading empty brag card.
    if not stats: raise ValueError("No positive contribution metrics")
    line(40,217,860,217)
    text("Weekly contributions",40,252,22,"S",INK,.5,820)
    text("Week starting (Monday)",40,278,15,"D",MUTED,.35,820)
    # Common linear baseline, sensible scale, exact count atop each bar.
    peak=max(totals)
    if not peak: raise ValueError("No contributions in the ten-week window")
    step=max(1,10**int(math.floor(math.log10(peak)))//2)
    top=math.ceil(peak/step)*step
    chart_top,base=321,434
    left,right=40,860; pitch=(right-left)/10
    line(left,base,right,base,RULE)
    for i,(week,val) in enumerate(zip(weeks,totals)):
        cx=left+pitch*(i+.5); ht=val/top*(base-chart_top)
        if ht>0: rect(round(cx-22,2),round(base-ht,2),44,round(ht,2),BLUE if i==9 else TINT)
        text(f"{val:,}",cx,base-ht-9,15,"S",LINK if i==9 else INK,.2,77,True)
        text(week.strftime("%d %b"),cx,459,13,"D",MUTED,.15,78,True)
        if i==9: text("This week",cx,479,11,"S",LINK,.2,78,True)
    desc="; ".join(f"{label}: {v} {suffix}".strip() for label,v,suffix in stats)
    desc+=". Weekly totals: "+", ".join(f"{w.isoformat()}: {n}" for w,n in zip(weeks,totals))
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc"><title id="title">GitHub activity: Building cadence</title><desc id="desc">{escape(desc)}</desc>{"".join(elements)}</svg>\n'

def update():
    today=datetime.now(timezone.utc).date()
    start=today-timedelta(days=364)
    # GitHub may serve one calendar year per request even when the range
    # spans December and January. Fetch each year independently.
    counts={}
    for year in range(start.year,today.year+1):
        lo=date(year,1,1)
        hi=min(date(year,12,31),today)
        url=f"https://github.com/users/{USER}/contributions?"+urlencode({"from":lo.isoformat(),"to":hi.isoformat()})
        p=Calendar(); p.feed(request(url).decode("utf-8"))
        year_counts={d:n for d,n in p.result().items() if lo<=d<=hi}
        print(f"Calendar {year}: {len(year_counts)} days returned")
        for d,n in year_counts.items():
            if d in counts and counts[d]!=n:
                raise ValueError(f"Conflicting year calendars: {d}")
            counts[d]=n
    missing=set(days_between(start,today))-counts.keys()
    if missing:
        # The undated public calendar also supplies the rolling past year.
        p=Calendar(); p.feed(request(f"https://github.com/users/{USER}/contributions").decode("utf-8"))
        for d,n in p.result().items():
            if d in missing: counts[d]=n
    remaining=set(days_between(start,today))-counts.keys()
    if remaining:
        print("Missing calendar dates:",", ".join(str(d) for d in sorted(remaining)))
    weeks,totals,stats=metrics(counts,today)
    svg=render(weeks,totals,stats,load_fonts())
    import xml.etree.ElementTree as ET
    ET.fromstring(svg)
    readme=ROOT/"README.md"
    old=readme.read_text(encoding="utf-8")
    block=f'{START}\n\n<img src="assets/github-activity.svg" alt="GitHub activity: ten-week contributions, best week and this week so far" width="900">\n\n{END}'
    if START in old or END in old:
        if old.count(START)!=1 or old.count(END)!=1 or old.index(START)>old.index(END):
            raise ValueError("Invalid activity section markers")
        left, rest=old.split(START,1); _,right=rest.split(END,1)
        new=left+block+right
    else:
        new=old.rstrip()+"\n\n"+block+"\n"
    if new.partition(START)[0] != old.partition(START)[0] or new.partition(END)[2] != old.partition(END)[2]:
        raise ValueError("Unexpected edits outside the activity section")
    # Only publish after complete source validation and successful rendering.
    (ROOT/"assets/github-activity.svg").write_text(svg,encoding="utf-8")
    readme.write_text(new,encoding="utf-8")
    print("Verified weekly totals:",totals,"metrics:",stats)

def check_profile():
    import xml.etree.ElementTree as ET
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    assert readme.count(START) == readme.count(END) == 1
    assert readme.index(START) < readme.index(END)
    assert not re.search(r"jagdeepisb/(?:tryeqwitty|create-pitch-deck)(?:/|\b)", readme + FONT_BASE, re.I)
    assert len(set(re.findall(r"github.com/jagdeepisb/(eqwitty-[a-z-]+)", readme))) == 9
    for asset in re.findall(r'assets/[a-z-]+[.]svg', readme):
        ET.parse(ROOT / asset)
    editions = json.loads((ROOT / "scripts" / "editions.json").read_text(encoding="utf-8"))
    assert len(editions) == 9
    stable, _, previews = readme.partition("## Educational previews")
    for name, edition in editions.items():
        version, prompt = edition
        assert re.fullmatch(r"v[0-9]+[.][0-9]+[.][0-9]+(?:-preview[.][0-9]+)?", version)
        preview = "-preview." in version
        section = previews if preview else stable
        base = f"https://github.com/{USER}/{name}"
        release = f"tag/{version}" if preview else "latest"
        assert section.count(f"({base}/blob/{version}/{prompt})") == 1, name
        assert section.count(f"({base}/releases/{release})") == 1, name
        assert readme.count(f"({base}/releases/") == 1, name
        assert readme.count(f"({base})") == 1, name


def self_test():
    check_profile()
    today=date(2026,12,11)
    counts={d:0 for d in days_between(today-timedelta(days=364),today)}
    for i in range(15): counts[today-timedelta(days=i)]=2
    w,t,s=metrics(counts,today)
    assert len(t)==10 and sum(t)==30 and t[-1]==10
    assert [label for label,_,_ in s]==["10-week contributions","Best week","This week so far"]
    assert [v for _,v,_ in s]==[30,14,10]
    del counts[today]
    try: metrics(counts,today)
    except ValueError: pass
    else: raise AssertionError("Missing days must fail")
    p=Calendar();p.feed('<td class="ContributionCalendar-day" id="d1" data-date="2026-12-11" data-level="1"></td><tool-tip for="d1">1,234 contributions on December 11th.</tool-tip><td id="d2" data-date="2026-12-10" data-level="0"></td><tool-tip for="d2">No contributions on December 10th.</tool-tip>')
    assert p.result()=={date(2026,12,11):1234,date(2026,12,10):0}
    print("Calendar parser, three metrics, week boundaries and missing-day tests passed")

if __name__=="__main__":
    self_test() if "--self-test" in sys.argv else update()
