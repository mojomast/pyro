"""Twin stills, recovery plant and drop hammer. Coordinates are Y-up, front +Z."""
from math import atan2, cos, hypot, pi, sin, tau

from kit import ball, box, cyl, torus, tube


INK, IRON, SLATE, STEEL, SILVER = 0x14232C, 0x293D49, 0x46606B, 0x789198, 0xB9CDCA
PETROL, TEAL, JADE = 0x0C525D, 0x10848A, 0x39B3AA
RUST, FIRE, APRICOT, GOLD = 0xA73D1F, 0xF76420, 0xFF9B42, 0xFFCA21
IVORY, BRASS, RED, GLASS = 0xF8ECD1, 0xDB9950, 0xCD3827, 0x70E3DA


def studs(x, y, z, radius, count, size, color=SILVER):
    for i in range(count):
        a = tau * (i + .5) / count
        cyl((x + radius*cos(a), y + radius*sin(a), z), size, size*1.3, color, 'z', 6)


def dial(x, y, z, r, angle):
    """Enamel gauge; z is the back mounting surface."""
    cyl((x, y, z+.058), r, .13, INK, 'z', 20, .015)
    cyl((x, y, z+.133), .88*r, .03, BRASS, 'z', 20)
    cyl((x, y, z+.151), .78*r, .014, IVORY, 'z', 20)
    for i in range(11):
        a = (i-5)*.42
        box((x+.61*r*sin(a), y+.61*r*cos(a), z+.16),
            (.067*r, .18*r, .01), RED if i > 7 else IRON, rot=(0, 0, -a))
    box((x+.19*r*sin(angle), y+.19*r*cos(angle), z+.17),
        (.095*r, .82*r, .012), RED, rot=(0, 0, -angle))
    cyl((x, y, z+.18), .12*r, .02, INK, 'z', 8)


def wheel(x, y, z, r):
    torus((x, y, z), r, .041, RED, 'z', 16)
    for i in range(3):
        box((x, y, z), (2*r, .044, .042), RED, rot=(0, 0, i*pi/3))
    cyl((x, y, z), .098, .13, RUST, 'z', 10)
    cyl((x, y, z+.076), .057, .036, BRASS, 'z', 6)


def rail(x1, x2, y, z, bays):
    for i in range(bays+1):
        x = x1 + (x2-x1)*i/bays
        box((x, y+.415, z), (.06, .83, .06), FIRE)
        box((x, y+.075, z), (.116, .15, .09), SLATE)
    for h, d in ((.42, .038), (.83, .065)):
        box(((x1+x2)/2, y+h, z), (x2-x1+.065, d, d), APRICOT)


def ladder(x, bottom, top, z):
    for side in (-1, 1):
        u = x + side*.34
        box((u, (bottom+top+.68)/2, z), (.068, top-bottom+.68, .092), FIRE)
        for y in (bottom+.13, top-.10):
            box((u, y, z-.085), (.088, .105, .17), SLATE)
        box((u, top+.65, z), (.08, .075, .104), INK)
    steps = round((top-bottom)/.30)
    for i in range(steps):
        box((x, bottom+.08+i*(top-bottom)/steps, z), (.65, .052, .075), SILVER)


def girder(x, y, z, length, depth, height, along_z=False):
    for dy in (-1, 1):
        box((x, y+dy*(height-.055)/2, z), (length, .055, depth), SLATE)
    box((x, y, z), (length*.4 if along_z else length, height-.06,
                    depth if along_z else depth*.4), IRON)
    if not along_z:
        for i in range(6):
            box((x+length*(i-2.5)/6, y, z), (.055, height-.08, depth-.05), STEEL)


def foundation(part):
    for zone in range(4):
        s = 1 if zone % 2 else -1
        z = 2.57 if zone < 2 else -3.43
        for i, u in enumerate((2.52, 5.58)):
            x = u*s
            part(f'p{zone}{i}', f'Boiler stanchion {zone+1}{"AB"[i]}', 'metal',
                 'support', zone, '', 9)
            box((x, 1.26, z), (.38, 2.52, .48), PETROL)
            for d in (-1, 1):
                box((x, 1.26, z+d*.265), (.55, 2.52, .078), TEAL, .012)
            for h in (.085, 2.435):
                box((x, h, z), (.70, .17, .70), IRON, .022)
                for d in (-1, 1):
                    cyl((x+d*.22, h, z+.351), .049, .036, SILVER, 'z', 6)
            for d in (-1, 1):
                box((x, 1.26, z+d*.3215), (.30, .68, .095), PETROL)
            if i:
                # Seat both truss ends flush with the stanchion proxy.
                for h in (.26, 2.32):
                    box((x, h, z+(.3215 if zone >= 2 else -.3215)),
                        (.34, .26, .095), STEEL)
        part(f'b{zone}', f'Transverse sill {zone+1}', 'metal', 'beam', zone,
             f'p{zone}0,p{zone}1', 7)
        girder(s*4.125, 2.71, z, 4.35, .76, .38)

    for j, s in enumerate((-1, 1)):
        for i, u in enumerate((2.52, 5.58)):
            part(f'r{j}{i}', f'Longitudinal rail {j*2+i+1}', 'metal', 'beam', j+2,
                 f'b{j},b{j+2}', 7)
            girder(u*s, 3.01, -.68, .58, 8., .22, True)
        for zone, z, depth in ((j, 1.385, 3.87), (j+2, -2.615, 4.13)):
            part(f'd{zone}', f'Checker plate {zone+1}', 'metal', 'beam', zone,
                 f'r{j}0,r{j}1', 8)
            box((s*4.125, 3.205, z), (4.35, .17, depth), SLATE, .022)
            for u in (2.005, 6.245):
                box((s*u, 3.24, z), (.099, .12, depth-.02), APRICOT)
            for i in range(6):
                box((s*4.125, 3.295, z+depth*(i-2.5)/6), (4.11, .01, .022), IRON)

        part(f'br{j}', f'Riveted side truss {j+1}', 'metal', 'wall', j+2,
             f'p{j}1,p{j+2}1', 5)
        for k in (-1, 1):
            box((s*5.58+k*.069, 1.3, -.43), (.13, .16, hypot(5.16, 2.14)),
                PETROL, rot=(k*atan2(2.14, 5.16), 0, 0))
            for h in (.26, 2.32):
                box((s*5.58, h, -.43+k*2.56), (.34, .33, .142), SLATE)
        box((s*5.58, 1.3, -.43), (.32, .45, .48), SLATE, .022)
        for k in (-1, 1):
            cyl((s*5.75, 1.3+k*.115, -.43), .053, .06, BRASS, 'x', 6)

    part('walk', 'Loading bay footbridge', 'metal', 'beam', 0, 'd0,d1', 6)
    girder(0, 3.05, 2.63, 3.90, 1.38, .50)
    rail(-1.89, 1.89, 3.30, 3.24, 4)
    box((0, 3.055, 3.28), (3.84, .39, .08), INK)
    for s in (-1, 1):
        for i in range(5):
            box((s*(.48+i*.292), 3.055, 3.33), (.135, .35, .025), APRICOT,
                rot=(0, 0, s*.55))
        box((s*.116, 3.055, 3.33), (.307, .09, .025), IVORY, rot=(0, 0, s*.57))

    part('land', 'Valve station landing', 'metal', 'beam', 0, 'd0', 4)
    girder(-4.125, 3.19, 3.87, 4.35, 1.10, .22)
    part('fence', 'Landing guardrail', 'metal', 'prop', 0, 'land', 2)
    rail(-6.23, -3.42, 3.30, 4.35, 3)
    part('steps', 'Loading ladder', 'metal', 'prop', 0, 'land', 3)
    ladder(-2.75, .16, 3.30, 4.59)


def drop_hammer(part):
    # Cantilever the frangible lower header from the two posts, clear of the deck.
    part('sight', 'Glass blowdown header', 'glass', 'wall', 1, 'p10,p11', 3)
    for x in (2.52, 5.58):
        box((x, .82, 3.5395), (.38, .48, 1.201), PETROL, .04)
        cyl((x, .90, 4.14), .405, .44, SLATE, 'x', 16, .03)
        cyl((x, .90, 4.54), .16, .14, BRASS, 'z', 12)
    cyl((4.05, .90, 4.14), .33, 2.69, GLASS, 'x', 20)
    for x in (2.79, 3.04, 5.06, 5.31):
        cyl((x, .9, 4.14), .38, .086, BRASS, 'x', 16)
    for i in range(9):
        box((3.29+.19*i, .90, 4.469), (.028, .18 if i % 2 else .10, .018), PETROL)
    box((4.05, 1.076, 4.416), (2.01, .041, .024), IVORY)

    part('pin', 'Striped hammer release', 'metal', 'pin', 1, 'd1', 2)
    box((4.05, 3.06, 4.15), (2.06, .48, 1.66), GOLD, .05)
    box((4.05, 3.06, 5.005), (2.04, .456, .06), INK, .018)
    for i in range(-2, 3):
        box((4.05+.347*i, 3.06, 5.047), (.194, .42, .038), GOLD, rot=(0, 0, -.53))
    for x in (3.10, 5.00):
        cyl((x, 3.06, 5.05), .068, .066, SILVER, 'z', 6)
    for d in (-1, 1):
        cyl((4.05+d*1.063, 3.06, 4.55), .175, .10, INK, 'x', 12)
        cyl((4.05+d*1.132, 3.06, 4.55), .118, .05, GOLD, 'x', 8)

    part('ram', 'Cast iron drop hammer', 'metal', 'weight', 1, 'pin', 18)
    box((4.05, 3.445, 4.15), (1.82, .29, 1.54), INK, .048)
    for i in range(3):
        box((4.05, 3.76+.34*i, 4.15), (1.72, .34, 1.46), FIRE, .033)
    for d in (-1, 1):
        x = 4.05+d*.633
        box((x, 4.10, 4.15), (.165, 1.10, 1.55), IRON, .018)
        for h in (3.74, 4.46):
            cyl((x, h, 4.94), .06, .055, SILVER, 'z', 6)
        box((4.05+.147*d, 4.10, 4.899), (.392, .129, .036), IVORY,
            rot=(0, 0, d*.59))
    box((4.05, 4.69, 4.15), (.74, .16, .80), SLATE, .025)
    torus((4.05, 4.83, 4.15), .22, .074, IRON, 'z', 16)


def number(x, y, z, digit):
    # Tangent strokes wrap the two-digit stencil around the pressure shell.
    for ox, segments in ((-.32, 'abdefg'), (.32, 'be' if digit == 1 else 'abcfg')):
        for seg, dx, dy in (('a', 0, .49), ('b', .214, .25), ('c', 0, 0),
                            ('d', -.214, .25), ('e', .214, -.25), ('f', -.214, -.25),
                            ('g', 0, -.49)):
            if seg not in segments:
                continue
            for off in ((-.12, .12) if dx == 0 else (0,)):
                a = (ox+dx+off)/1.35
                box((x+1.352*sin(a), y+dy, z+1.352*cos(a)),
                    (.25 if off else .106, .109 if off else .47, .021), IVORY,
                    rot=(0, a, 0))


def still(part, j, s):
    x, z, label = s*4.05, 1.12, str(j+1)

    def ring(y, r, h, color, bevel=0):
        cyl((x, y, z), r, h, color, n=32, bevel=bevel)

    part(f'pot{j}', 'Furnace '+label, 'metal', 'wall', j, f'd{j}', 11)
    ring(4.18, 1.31, 1.76, PETROL, .05)
    ring(3.41, 1.47, .22, IRON)
    ring(3.555, 1.405, .075, BRASS)
    for i in range(3, 22):
        a = tau*i/24
        box((x+1.326*sin(a), 4.18, z+1.326*cos(a)), (.086, 1.13, .13),
            TEAL, rot=(0, a, 0))
    ring(4.92, 1.47, .19, SLATE)
    ring(5.027, 1.425, .066, INK)
    for dz, r in ((-.30, .151), (.22, .244)):
        cyl((s*5.384, 4.80, z+dz), r, .288, RUST, 'x', 12)
    for dz, radius, length, color in ((1.31, .636, .39, IRON), (1.515, .58, .092, STEEL),
                                      (1.582, .466, .08, INK), (1.632, .382, .034, RUST)):
        cyl((x, 4.18, z+dz), radius, length, color, 'z', 24)
    studs(x, 4.18, z+1.57, .521, 12, .036)
    for i in range(-2, 3):
        box((x, 4.18+i*.113, z+1.655), (.61-i*i*.044, .053, .025),
            APRICOT if abs(i) < 2 else FIRE)

    part(f'vat{j}', 'Pressure still '+label, 'metal', 'wall', j, f'pot{j}', 12)
    ring(6.24, 1.35, 2.36, TEAL)
    for y in (5.16, 7.32):
        ring(y, 1.47, .20, SLATE)
        ring(y, 1.478, .062, SILVER)
        for i in range(20):
            a = tau*(i+.5)/20
            cyl((x+1.408*sin(a), y+(.108 if y < 6 else -.108), z+1.408*cos(a)),
                .043, .055, BRASS, n=6)
    for y in (5.43, 7.05):
        ring(y, 1.37, .07, JADE)
    for y, r in ((6.13, .319), (6.84, .216)):
        cyl((s*2.69, y, z), r, .236, SLATE, 'x', 16)
    cyl((x, 6.20, -.223), .244, .27, SLATE, 'z', 16)
    number(x, 6.23, z, j+1)
    a = x-s*.932
    for y in (5.65, 6.82):
        cyl((a, y, z+1.127), .126, .50, BRASS, 'z', 10)
        cyl((a, y, z+1.35), .126, .18, IRON, n=10)
    cyl((a, 6.235, z+1.35), .074, 1.12, GLASS, n=10)
    for i in range(5):
        box((a, 5.89+i*.175, z+1.42), (.08, .022, .02), IVORY)
    cyl((x+s*.926, 6.22, z+1.093), .194, .59, SLATE, 'z', 12)
    dial(x+s*.926, 6.22, z+1.385, .342, s*.88)

    part(f'fin{j}', 'Reflux condenser '+label, 'metal', 'wall', j, f'vat{j}', 10)
    ring(8.255, 1.225, 1.67, IRON)
    ring(7.56, 1.39, .28, FIRE)
    for i in range(8):
        ring(7.796+.142*i, 1.39, .06, SILVER if i % 2 else STEEL)
    ring(8.99, 1.47, .246, FIRE)
    ring(9.11, 1.42, .073, BRASS)
    for dz, r in ((-.30, .151), (.22, .244)):
        cyl((s*5.384, 8.99, z+dz), r, .288, RUST, 'x', 12)
    for dx in (-.65, .65):
        box((x+dx, 7.55, 2.365), (.18, .25, .45), SLATE)
    ball((x, 9.09, z), (1.31, .55, 1.31), JADE, 24)
    ring(9.565, .80, .15, SLATE)
    for i in range(16):
        a = tau*i/16
        cyl((x+1.36*sin(a), 9.15, z+1.36*cos(a)), .049, .072, INK, n=6)

    part(f'cap{j}', 'Steam separator '+label, 'metal', 'roof', j, f'fin{j}', 7)
    h = 1.93 if j == 0 else .94
    ring(9.64+h/2, .68, h, IVORY, .034)
    ring(9.76, .82, .165, IRON)
    ring(9.963, .692, .144, FIRE)
    if not j:
        for i in range(4):
            ring(10.27+i*.192, .78, .068, STEEL)
    ring(9.54+h, .751, .188, TEAL)
    ring(9.689+h, .84, .105, SLATE)
    ring(9.775+h, .75, .076, INK)
    ring(9.844+h, .81, .070, FIRE)
    ring(9.885+h, .65, .032, INK)
    for d in (-1, 1):
        u = x+d*.88
        cyl((u, 9.69+h*.45, z), .102, h*.9, BRASS, n=12)
        for y in (9.78, 9.53+h*.9):
            cyl((x+d*.75, y, z), .107, .29, BRASS, 'x', 12)
            cyl((u, y, z), .14, .127, RUST, n=10)

    part(f'loop{j}', 'External return '+label, 'metal', 'prop', j, f'pot{j},fin{j}', 5)
    for dz, r, paint, u in ((-.30, .117, SILVER, 6.02), (.22, .202, FIRE, 6.36)):
        # Bend both elbows into the wide flanges, outside the vessel proxy.
        def point(v, y):
            return (s*v, y, z+dz)
        tube([point(5.528, 4.80), point(u-.28, 4.80), point(u-.14, 4.838),
              point(u-.038, 4.94), point(u, 5.08), point(u, 8.71),
              point(u-.038, 8.85), point(u-.14, 8.952), point(u-.28, 8.99),
              point(5.528, 8.99)], r, paint, 12)
        for y in (4.80, 8.99):
            cyl(point(5.607, y), r*1.34, .158, SLATE, 'x', 12)
        for y in (5.43, 6.91, 8.43):
            cyl(point(u, y), r*1.28, .15, IRON, n=12)
            cyl(point(u, y+.036), r*1.31, .034, BRASS, n=12)


def gallery(part):
    part('steam', 'Live steam crossover', 'metal', 'beam', 0, 'vat0,vat1', 7)
    for y, r, paint in ((6.13, .246, FIRE), (6.84, .142, SILVER)):
        cyl((0, y, 1.12), r, 5.144, paint, 'x', 20)
        for x in (-2.47, -1.39, 1.39, 2.47):
            cyl((x, y, 1.12), r+.077, .15, IRON, 'x', 16)
            cyl((x, y, 1.12), r+.082, .044, BRASS, 'x', 16)
    for x in (-2.36, 2.36):
        box((x, 6.38, 1.12), (.197, 1.36, .566), SLATE, .025)
    cyl((0, 6.34, 1.12), .415, 1.15, TEAL, n=20, bevel=.05)
    cyl((0, 6.34, 1.56), .283, .46, STEEL, 'z', 16)
    cyl((0, 6.34, 1.852), .124, .213, BRASS, 'z', 10)
    wheel(0, 6.34, 1.97, .512)

    for j, s in enumerate((-1, 1)):
        part(f'bay{j}', f'Inspection gallery {j+1}', 'metal', 'beam', j, f'fin{j}', 5)
        girder(3.92*s, 7.52, 3.215, 4.04, 1.25, .20)
        rail(-4.82 if not j else 1.96, -1.96 if not j else 5.88, 7.62, 3.772, 4)
        # Caged amber signal at the outboard end of each gallery.
        u, w = 5.76*s, 3.54
        cyl((u, 8.08, w), .057, .92, IRON, n=10)
        cyl((u, 8.54, w), .155, .126, SLATE, n=12)
        cyl((u, 8.718, w), .122, .24, APRICOT, n=12, bevel=.022)
        for dx in (-.096, .096):
            for dz in (-.096, .096):
                cyl((u+dx, 8.728, w+dz), .012, .26, IRON, n=6)
        cyl((u, 8.86, w), .158, .054, IRON, n=12)
    part('span', 'Upper service bridge', 'metal', 'beam', 0, 'bay0,bay1', 5)
    girder(0, 7.52, 3.215, 3.8, 1.25, .20)
    for z in (2.66, 3.772):
        rail(-1.836, 1.836, 7.62, z, 4)
    part('climb', 'Condenser ladder', 'metal', 'prop', 0, 'land,bay0', 3)
    ladder(-5.36, 3.30, 7.62, 4.01)


def recovery(part, j, s):
    zone, x, label = j+2, s*3.235, str(j+1)
    part(f'drum{j}', 'Steam receiver '+label, 'metal', 'prop', zone, f'd{zone}', 10)
    cyl((x, 4.53, -2.625), 1.105, 3.04, IVORY, 'z', 28)
    for d in (-1, 1):
        z = -2.625+d*1.52
        ball((x, 4.53, z), (1.104, 1.104, .41), STEEL, 20)
        cyl((x, 4.53, z), 1.16, .147, PETROL, 'z', 28)
        cyl((x, 4.53, z+d*.396), .51, .17, IRON, 'z', 20)
        z = -2.625+d*.93
        box((x, 3.54, z), (1.93, .48, .285), SLATE, .035)
        cyl((x, 4.53, z), 1.133, .166, FIRE, 'z', 28)
    cyl((x, 4.53, -4.64), .391, .072, TEAL, 'z', 20)
    studs(x, 4.53, -4.67, .311, 8, .036)
    for i in range(3):
        cyl((x, 5.646, -2.625+(i-1)*.46), .112, .24, BRASS, n=12)
    for z in (-3.31, -2.04):
        cyl((s*2.195, 4.53, z), .303, .24, PETROL, 'x', 16)

    part(f'vent{j}', 'Relief valves '+label, 'metal', 'prop', zone, f'drum{j}', 4)
    box((x, 5.855, -2.625), (.47, .178, 1.54), SLATE, .024)
    for i in range(3):
        z = -2.625+(i-1)*.46
        h = 1.64-.31*i
        cyl((x, 5.944+h/2, z), .127, h, BRASS, n=12)
        for y in (6.063, 5.748+h):
            cyl((x, y, z), .172, .13, PETROL, n=12)
        cyl((x, 5.926+h, z), .16, .08, RED, n=12)
        cyl((x, 5.97+h, z), .104, .022, INK, n=12)
    cyl((x, 6.466, -2.625), .071, 1.21, STEEL, 'z', 10)

    x, z = s*5.44, -3.43
    part(f'fan{j}', 'Induced draft fan '+label, 'metal', 'wall', zone, f'd{zone}', 8)
    box((x, 4.11, z), (1.626, 1.62, 1.70), PETROL, .085)
    cyl((x, 4.14, z-.85), .715, .175, STEEL, 'z', 20, .032)
    cyl((x, 4.14, z-.95), .607, .06, INK, 'z', 20)
    for i in range(8):
        a = tau*i/8
        box((x+.365*sin(a), 4.14+.365*cos(a), z-.99), (.167, .426, .038),
            SLATE, rot=(0, 0, .33-a))
    cyl((x, 4.14, z-1.012), .185, .11, FIRE, 'z', 14)
    cyl((x, 5.69, z), .682, 1.54, TEAL, n=20)
    for i in range(7):
        cyl((x, 5.028+i*.205, z), .802, .080, SLATE if i % 2 else STEEL, n=20)
    cyl((x, 6.365, z), .736, .19, FIRE, n=20)
    cyl((x, 6.20, -2.74), .25, .32, SLATE, 'z', 16)

    part(f'flue{j}', 'Banded chimney '+label, 'metal', 'roof', zone, f'fan{j}', 7)
    height = 5.28 if j else 3.23
    cyl((x, 6.46+height/2, z), .446, height, IRON, n=20)
    for i in range(4):
        cyl((x, 6.46+height*(i+.5)/4, z), .463, height/4-.048,
            IVORY if i % 2 == 0 else FIRE, n=20)
    for y in (6.57, 6.46+height/2, 6.39+height):
        cyl((x, y, z), .532, .125, STEEL, n=20)
    cyl((x, 6.46+height, z), .403, .03, INK, n=20)

    part(f'feed{j}', 'Jacket water feed '+label, 'metal', 'prop', zone, f'fan{j},vat{j}', 5)
    tube([(x, 6.2, -2.58), (x, 6.2, -1.64), (x-s*.072, 6.2, -1.46),
          (x-s*.25, 6.2, -1.39), (s*4.31, 6.2, -1.39), (s*4.13, 6.2, -1.32),
          (s*4.05, 6.2, -1.14), (s*4.05, 6.2, -.358)], .18, BRASS, 12)
    for u, w in ((x, -2.476), (s*4.05, -.462)):
        cyl((u, 6.2, w), .25, .208, IRON, 'z', 16)


def pump_room(part, j, s):
    """Service the flywheels from the passage, shutoff valves from the apron."""
    label = str(j+1)
    part(f'pump{j}', 'Condensate pump '+label, 'metal', 'prop', j, f'r{j}0', 7)
    y, z = 1.604, .575

    def axle(u, r, w, color, bevel=0):
        cyl((s*u, y, z), r, w, color, 'x', 20, bevel)

    for v in (z-.455, z+.455):
        box((s*2.86, 2.815, v), (1.19, .17, .29), SLATE, .024)
        box((s*3.075, 2.406, v), (.46, .704, .216), PETROL, .025)
        for d in (-1, 1):
            cyl((s*3.075, 2.556, v+d*.11), .06, .062, BRASS, 'z', 6)
    axle(3.025, .685, .782, TEAL, .055)
    axle(2.692, .717, .14, PETROL)
    axle(2.502, .26, .403, BRASS, .032)
    axle(2.251, .168, .426, IRON)
    axle(2.094, .116, .116, SILVER)
    # Spoked cast flywheel with a bright rim and hexagonal hub bolts.
    torus((s*2.26, y, z), .715, .088, FIRE, 'x', 24)
    torus((s*2.213, y, z), .775, .028, APRICOT, 'x', 24)
    for i in range(8):
        a = tau*i/8
        box((s*2.26, y+.419*cos(a), z+.419*sin(a)), (.101, .557, .093),
            RUST, rot=(a, 0, 0))
        cyl((s*2.14, y+.627*cos(a), z+.627*sin(a)), .041, .16, BRASS, 'x', 6)
    axle(3.496, .454, .27, IRON)
    axle(4.098, .512, 1.066, SLATE, .035)
    for i in range(8):
        axle(3.686+.114*i, .588, .045, STEEL)
    axle(4.642, .553, .151, TEAL, .028)
    axle(4.75, .416, .112, IRON)
    for i in range(-3, 4):
        box((s*4.813, y+i*.088, z), (.028, .041, .69-i*i*.027), STEEL)
    x = s*3.08
    cyl((x, y, 1.318), .236, .528, SLATE, 'z', 16)
    cyl((x, y, 1.565), .275, .12, BRASS, 'z', 16)
    studs(x, y, 1.633, .204, 8, .032, INK)
    cyl((x, y, 1.74), .104, .276, STEEL, 'z', 12)
    wheel(x, y, 1.91, .388)
    tube([(s*3.1, 1.04, z), (s*3.1, .83, z), (s*3.16, .69, z),
          (s*3.30, .63, z), (s*4.20, .63, z), (s*4.34, .69, z),
          (s*4.4, .83, z), (s*4.4, 1.18, z)], .101, BRASS, 10)
    for u in (3.42, 4.08):
        cyl((s*u, .63, z), .14, .092, IRON, 'x', 12)
    box((s*4.136, 2.219, z), (.689, .371, .642), FIRE, .04)
    dial(s*4.136, 2.219, z+.314, .247, -.69*s)

    part(f'cool{j}', 'Brine radiator '+label, 'metal', 'wall', j+2, f'b{j+2}', 5)
    x, z = s*4.05, -3.43
    box((x, 1.68, z), (1.855, 1.56, .456), INK, .042)
    for d in (-1, 1):
        u = x+d*.894
        box((u, 1.68, z), (.19, 1.68, .654), TEAL, .022)
        for y in (1.04, 2.33):
            cyl((u, y, z+.327), .052, .043, SILVER, 'z', 6)
        for i in range(10):
            box((x, 1.061+.138*i, z+d*.27), (1.605, .045, .154),
                STEEL if i % 2 else SLATE, rot=(d*.42, 0, 0))
    for y in (.97, 2.386):
        box((x, y, z), (1.776, .138, .707), PETROL)


def build(part):
    foundation(part)
    drop_hammer(part)
    for j, s in enumerate((-1, 1)):
        pump_room(part, j, s)
        still(part, j, s)
        recovery(part, j, s)
    gallery(part)
    part('main', 'Recovery manifold', 'metal', 'beam', 2, 'drum0,drum1', 7)
    for z in (-3.31, -2.04):
        cyl((0, 4.53, z), .221, 4.15, TEAL, 'x', 16)
        for x in (-1.98, -.63, .63, 1.98):
            cyl((x, 4.53, z), .291, .17, STEEL, 'x', 12)
    for x in (-.97, .97):
        cyl((x, 4.53, -2.675), .143, 1.27, BRASS, 'z', 12)
    box((0, 4.53, -3.31), (1.04, .95, .70), PETROL, .055)
    dial(0, 4.53, -2.96, .404, .62)
