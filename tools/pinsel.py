"""Pinsel-Schriftzug (eigene Zeichnung, keine fremde Schrift): Buchstaben als Strich-Skelette,
jeder Strich als Bündel aus Borsten mit ausgefransten Enden und trockenen Lücken. Ausgabe: SVG-Pfade.
Aufruf: python3 tools/pinsel.py "MORE COMING SOON" > datei.svg            (Druckbuchstaben)
        python3 tools/pinsel.py --schrift "More coming soon" > datei.svg   (Schreibschrift, verbunden)"""
import math, random, sys

def bogen(cx, cy, rx, ry, a0, a1, n=14):
    return [(cx + rx*math.cos(math.radians(a)), cy + ry*math.sin(math.radians(a))) for a in [a0 + (a1 - a0)*i/(n - 1) for i in range(n)]]

# Skelette, Versalhöhe 100, y nach unten; Breite je Buchstabe
B = {
 "M": (54, [[(2,100),(3,52),(5,0)], [(5,2),(27,62)], [(27,62),(50,0)], [(50,2),(51,50),(53,100)]]),
 "O": (48, [bogen(24,50,22,49,-100,265,22)]),
 "R": (44, [[(2,0),(1,50),(3,100)], [(1,3),(26,2),(40,14),(39,34),(26,48),(4,50)], [(16,50),(30,74),(43,100)]]),
 "E": (40, [[(3,0),(2,50),(3,100)], [(0,3),(38,0)], [(2,50),(32,48)], [(0,98),(40,100)]]),
 "C": (44, [bogen(25,50,22,49,-38,-322,20)]),
 "I": (18, [[(9,0),(8,50),(10,100)], [(0,2),(18,0)], [(0,99),(18,100)]]),
 "N": (46, [[(2,100),(3,50),(3,0)], [(3,2),(43,98)], [(43,100),(44,50),(45,0)]]),
 "G": (48, [bogen(25,50,22,49,-38,-322,20), [(26,56),(47,55)], [(46,55),(46,98)]]),
 "S": (42, [[(38,12),(28,1),(12,2),(3,14),(4,30),(16,44),(28,52),(39,64),(40,82),(30,98),(12,99),(1,86)]]),
}

def glatt(pts, n):                      # Catmull-Rom, gleichmäßig neu abgetastet
    if len(pts) == 2: pts = [pts[0], pts[0], pts[1], pts[1]]
    else: pts = [pts[0]] + pts + [pts[-1]]
    roh = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i-1], pts[i], pts[i+1], pts[i+2]
        for k in range(8):
            t = k/8; t2, t3 = t*t, t*t*t
            roh.append(tuple(.5*((2*p1[j]) + (-p0[j] + p2[j])*t + (2*p0[j] - 5*p1[j] + 4*p2[j] - p3[j])*t2 + (-p0[j] + 3*p1[j] - 3*p2[j] + p3[j])*t3) for j in (0, 1)))
    roh.append(pts[-2])
    L = [0]
    for a, b in zip(roh, roh[1:]): L.append(L[-1] + math.dist(a, b))
    out, j = [], 0
    for i in range(n):
        s = L[-1]*i/(n - 1)
        while j < len(L) - 2 and L[j+1] < s: j += 1
        f = (s - L[j])/((L[j+1] - L[j]) or 1)
        out.append((roh[j][0] + (roh[j+1][0] - roh[j][0])*f, roh[j][1] + (roh[j+1][1] - roh[j][1])*f))
    return out, L[-1]

def strich(pts, R, W=13, borsten=9):
    n = max(8, int(sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))/5))
    mitte, laenge = glatt(pts, n)
    nrm = []
    for i in range(n):
        a, b = mitte[max(0, i-1)], mitte[min(n-1, i+1)]; dx, dy = b[0]-a[0], b[1]-a[1]; l = math.hypot(dx, dy) or 1
        nrm.append((-dy/l, dx/l))
    druck = R.uniform(.85, 1.1)
    out = []
    for k in range(borsten):
        o = (k/(borsten - 1) - .5)*W*druck + R.uniform(-1, 1)
        rand = abs(k/(borsten - 1) - .5)*2                     # außen trockener
        dick = W/borsten*(R.uniform(2.2, 3.2) if rand < .6 else R.uniform(1, 1.8))
        a, e = R.uniform(0, .03 + .08*rand), 1 - R.uniform(0, .03 + .12*rand)
        phase, frq = R.uniform(0, 9), R.uniform(.08, .2)
        teil, stuecke = [], []
        for i in range(n):
            t = i/(n - 1)
            luecke = rand > .7 and math.sin(phase + i*frq*3.1) + R.uniform(-.3, .3) > 1.15 - .3*t
            if a <= t <= e and not luecke:
                w = .25*math.sin(i*.5 + phase)
                teil.append((mitte[i][0] + nrm[i][0]*(o + w), mitte[i][1] + nrm[i][1]*(o + w)))
            elif len(teil) > 1: stuecke.append(teil); teil = []
            else: teil = []
        if len(teil) > 1: stuecke.append(teil)
        for s in stuecke:
            out.append((round(dick, 1), "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in s)))
    # Spritzer am Strichende
    if R.random() < .35:
        x, y = mitte[-1]; out.append((round(R.uniform(1.5, 3), 1), f"M{x + R.uniform(-6, 6):.1f} {y + R.uniform(-4, 6):.1f}l.1 .1"))
    return out

def satz(text, seed=7):
    R = random.Random(seed); x, teile = 0, []
    for ch in text:
        if ch == " ": x += 30; continue
        w, striche = B[ch]
        dreh, hoch, schraeg = R.uniform(-2.5, 2.5), R.uniform(-4, 4), R.uniform(.96, 1.06)
        w = w*.78; cx = x + w/2
        for s in striche:
            pts = []
            for px, py in s:
                px, py = px*.78*schraeg + R.uniform(-1.2, 1.2), py + R.uniform(-1.5, 1.5)
                rx, ry = px - w*.78/2, py - 50; c, si = math.cos(math.radians(dreh)), math.sin(math.radians(dreh))
                pts.append((cx + rx*c - ry*si, 50 + hoch + rx*si + ry*c))
            teile += strich(pts, R)
        x += w + 15
    return x - 15, teile

# Schreibschrift: Grundlinie y=100, x-Höhe y=56; jeder Buchstabe läuft von links unten nach rechts weiter
S = {
 "M": (60, [(0,100),(4,62),(10,22),(15,6),(20,16),(22,52),(23,100),(26,60),(33,22),(40,10),(45,22),(46,60),(48,100),(54,98),(60,92)]),
 "o": (36, [(0,94),(5,74),(14,57),(24,58),(29,72),(25,92),(14,100),(5,93),(6,76),(16,61),(28,58),(36,60)]),
 "r": (26, [(0,94),(5,72),(8,57),(9,78),(9,100),(10,80),(13,64),(18,57),(24,55),(28,52)]),
 "e": (30, [(0,96),(11,84),(21,70),(22,60),(16,55),(8,62),(6,80),(12,98),(22,100),(30,94)]),
 "c": (31, [(0,94),(8,72),(19,57),(26,60),(20,56),(10,64),(6,82),(12,98),(23,100),(31,94)]),
 "m": (50, [(0,95),(4,72),(8,56),(10,78),(10,100),(13,72),(19,57),(25,62),(26,82),(26,100),(29,72),(35,57),(41,62),(42,82),(43,100),(50,94)]),
 "i": (20, [(0,95),(6,74),(10,56),(9,80),(12,100),(20,94)]),
 "n": (34, [(0,95),(4,72),(8,56),(10,78),(10,100),(13,72),(19,57),(25,62),(26,82),(27,100),(34,94)]),
 "g": (38, [(0,94),(8,72),(20,57),(28,60),(20,56),(10,62),(6,78),(12,96),(22,96),(28,80),(29,58),(29,92),(28,124),(22,141),(12,144),(6,135),(12,118),(26,104),(38,95)]),
 "s": (27, [(0,95),(9,74),(13,56),(17,70),(22,86),(18,100),(8,100),(4,93),(14,98),(27,94)]),
}
PUNKTE = {"i": (10.5, 38)}

def schrift(text, seed=11, W=10, borsten=8):
    R = random.Random(seed); teile, x = [], 0
    for wort in text.split(" "):
        pts, hoch, vor = [], False, ""
        for ch in wort:
            w, z = S[ch]; dy = R.uniform(-2, 2)
            z = [(px + x, py + dy) for px, py in z]
            while hoch and len(z) > 2 and z[0][1] - dy > 64: z = z[1:]   # nach einem oben endenden o oben weiter, ohne Knick nach unten
            if vor == "r" and ch == "e": z = [(px + x, py + dy) for px, py in [(2,76),(13,74),(22,67),(22,58),(15,55),(8,62),(6,80),(12,98),(22,100),(30,94)]]   # e hängt am Fähnchen des r: Querstrich zuerst
            pts += z; hoch, vor = ch == "o", ch
            if ch in PUNKTE: teile += [(5.5, f"M{PUNKTE[ch][0] + x + 14:.1f} {PUNKTE[ch][1]:.1f}l1.5 -.8")]
            x += w + 3
        x += 34
        # Schräglage nach rechts und Druck: Abstriche breit, Aufstriche dünn
        n = max(20, int(sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))/2.5))
        mitte, _ = glatt(pts, n)
        mitte = [(px + (100 - py)*.28, py) for px, py in mitte]
        nrm, druck = [], []
        for i in range(n):
            a, b = mitte[max(0, i-1)], mitte[min(n-1, i+1)]; dx, dy = b[0]-a[0], b[1]-a[1]; l = math.hypot(dx, dy) or 1
            nrm.append((-dy/l, dx/l)); druck.append(.28 + .72*max(0, dy/l))
        druck = [sum(druck[max(0, i-3):i+4])/len(druck[max(0, i-3):i+4]) for i in range(n)]   # weich
        for k in range(borsten):
            o = (k/(borsten - 1) - .5)*W; rand = abs(k/(borsten - 1) - .5)*2
            dick = W/borsten*(R.uniform(2, 2.8) if rand < .6 else R.uniform(.9, 1.6))
            a, e = R.uniform(0, .01 + .02*rand), 1 - R.uniform(0, .01 + .03*rand)
            phase, teil, stuecke = R.uniform(0, 9), [], []
            for i in range(n):
                t = i/(n - 1)
                luecke = rand > .7 and math.sin(phase + i*.21) + R.uniform(-.3, .3) > 1.1 - .5*(1 - druck[i])
                if a <= t <= e and not luecke:
                    q = o*druck[i]; teil.append((mitte[i][0] + nrm[i][0]*q, mitte[i][1] + nrm[i][1]*q))
                elif len(teil) > 1: stuecke.append(teil); teil = []
                else: teil = []
            if len(teil) > 1: stuecke.append(teil)
            for st in stuecke: teile.append((round(dick, 1), "M" + "L".join(f"{px:.1f} {py:.1f}" for px, py in st)))
    return x - 34 + 30, teile

if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "--schrift": W, teile = schrift(a[1] if len(a) > 1 else "More coming soon"); box = f"-8 0 {W + 16:.0f} 160"
    else: W, teile = satz(a[0] if a else "MORE COMING SOON"); box = f"-12 -14 {W + 24:.0f} 128"
    nach = {}
    for d, p in teile: nach.setdefault(d, []).append(p)
    pf = "".join(f'<path stroke-width="{d}" d="{"".join(ps)}"/>' for d, ps in sorted(nach.items()))
    print(f'<svg viewBox="{box}" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">{pf}</svg>')
