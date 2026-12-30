"""Red Narrows viaduct and No. 27, a three-unit industrial freight consist."""
from math import atan2, cos, hypot, pi, sin, tau

from kit import box, cyl, tube, torus


# Red lead primer showing through vermilion bridge paint, blued steel hardware.
ink, iron, slate, zinc, silver = 0x191F24, 0x2B3840, 0x4C616A, 0x899392, 0xCCD0C1
rust, oxide, red, flame, chip = 0x683A29, 0x8D3327, 0xC8472E, 0xE76036, 0xF88A51
cream, gold, amber, brass = 0xFFE7B0, 0xFFD124, 0xE69424, 0xBC773A
blue, teal, sea, glass = 0x153942, 0x126D75, 0x299398, 0x163142
signs = (-1, 1)
columns = (-5.96, -2.50, 2.50, 5.96)
spans = ((-4.59, 4.18), (0, 5.0), (4.59, 4.18))


def zone(x, z):
    return int(x > 0) + 2 * int(z < 0)


def sides():
    return (('f', 1), ('b', -1))


def bolt(x, y, z, r=.038, color=zinc):
    cyl((x, y, z), r, .036, color, 'z', 6)


def bar(x1, y1, x2, y2, z, width, depth, color):
    dx, dy = x2 - x1, y2 - y1
    box(((x1+x2)/2, (y1+y2)/2, z), (hypot(dx, dy), width, depth),
        color, rot=(0, 0, atan2(dy, dx)))


def stencil(digits, x, y, z, scale, color, face=1):
    """Condensed painted numerals with broken joints."""
    segments = ((0, 1, 1, 0), (-.5, .5, 0, 1), (.5, .5, 0, 1),
                (0, 0, 1, 0), (-.5, -.5, 0, 1), (.5, -.5, 0, 1), (0, -1, 1, 0))
    for i, digit in enumerate(digits):
        for j in {'0': '012456', '2': '02346', '4': '1235', '7': '025', '8': '0123456'}[digit]:
            u, v, w, h = segments[int(j)]
            cx = x + ((i-(len(digits)-1)*.5)*1.62 + u)*scale*face
            box((cx, y+v*scale, z), ((.21+.7*w)*scale, (.21+.7*h)*scale, .009), color)


def pier(x, z):
    # Keep every shoe, rivet and plate within .38 of the post centre.
    box((x, .13, z), (.76, .26, .76), 0x80796B, .035)
    box((x, .297, z), (.736, .074, .736), iron, .012)
    box((x, 1.54, z), (.465, 2.42, .40), oxide)
    for s in signs:
        box((x, 1.54, z+s*.23), (.59, 2.42, .076), red, .009)
        box((x+s*.261, 1.54, z), (.06, 2.42, .236), rust)
        for t in signs:
            cyl((x+t*.305, .367, z+s*.30), .044, .073, zinc, n=6)
        for y, h in ((.57, .47), (2.555, .35)):
            box((x, y, z+s*.29), (.606, h, .05), iron)
            for t in signs:
                for v in signs:
                    bolt(x+t*.22, y+v*(h/2-.08), z+s*.32, .035)
        box((x+s*.235, 1.598, z+.273), (.022, 1.53, .014), flame)
    for y in (.804, 2.365):
        box((x, y, z), (.64, .066, .646), slate, .009)
    box((x, 2.785, z), (.75, .11, .75), ink, .017)
    box((x, 2.701, z), (.684, .058, .68), zinc)


def substructure(part):
    for side, s in sides():
        for i, x in enumerate(columns):
            part(side+str(i), 'Riveted trestle pier', 'metal', 'support', zone(x, s), mass=10)
            pier(x, s*2.04)

    for i, x in enumerate(columns):
        part(f't{i}', 'Transverse tie girder', 'metal', 'beam', zone(x, 0), f'f{i},b{i}', 5)
        box((x, 2.62, 0), (.16, .32, 3.32), oxide)
        for y in (2.435, 2.805):
            box((x, y, 0), (.45, .068, 3.316), red, .009)
        for j in range(-2, 3):
            box((x, 2.62, j*.715), (.41, .30, .055), rust)
        for s in signs:
            box((x, 2.62, 1.6*s), (.53, .416, .116), iron)

    for side, s in sides():
        for i, j in enumerate((0, 2)):
            a, b = columns[j]+.38, columns[j+1]-.38
            z = 2.04*s
            part(side+'x'+str(i), 'Trestle knee braces', 'metal', 'beam', zone(a, s),
                 f'{side}{j},{side}{j+1}', 4)
            for k in signs:
                x = a if k == -1 else b
                bar(x-k*.085, 2.58, (a+b)/2, .58, z, .16, .19, red)
                bar(x-k*.085, 2.58, (a+b)/2, .58, z+.11*s, .068, .04, oxide)
                box((x-k*.066, 2.58, z), (.124, .366, .34), iron)
            box(((a+b)/2, .549, z), (b-a-.01, .164, .23), oxide)
            box(((a+b)/2, .629, z+.13*s), (.48, .302, .065), iron)
            for dx in (-.15, 0, .15):
                bolt((a+b)/2+dx, .602, z+.17*s)

        for i, x in enumerate((-3.318, 3.318)):
            j = 2*i
            part(side+'p'+str(i), 'Flanged pressure main', 'metal', 'beam', zone(x, s),
                 f't{j},t{j+1}', 5)
            z, y = s*1.18, 3.147
            cyl((x, y, z), .212, 6.62, teal, 'x', 16)
            cyl((x, y+.289, z-.138*s), .046, 6.62, brass, 'x', 8)
            for u in (columns[j], columns[j+1]):
                box((u, 2.908, z), (.285, .127, .47), iron, .013)
                cyl((u, y, z), .236, .167, zinc, 'x', 12)
            for dx in (-3.24, .26, 3.24):
                for k in signs:
                    cyl((x+dx+k*.036, y, z), .286, .058, slate, 'x', 12)
                for k in range(6):
                    a = tau*k/6
                    cyl((x+dx, y+.247*cos(a), z+.247*sin(a)), .022, .154, silver, 'x', 6)
            for dx in (-1.54, -1.39, 1.48):
                cyl((x+dx, y, z), .216, .079, amber, 'x', 16)


def truss(x, length, s):
    z = 2.04*s
    for y, k in ((2.95, -1), (4.28, 1)):
        box((x, y, z), (length, .142, .38), oxide)
        box((x, y+k*.075, z), (length, .06, .58), red, .009)
        box((x, y-k*.069, z), (length, .043, .466), flame)
        for i in range(5):
            box((x-length*.4+i*length*.2, y, z+.216*s), (.039, .136, .065), rust)
    half = length*.5-.134
    for k in signs:
        box((x+k*half, 3.615, z), (.173, 1.267, .372), red)
        box((x+k*half, 3.615, z+.19*s), (.064, 1.116, .043), oxide)
    for j in range(4):
        u = x-half+j*half/2
        a, b = (3.018, 4.212) if j % 2 == 0 else (4.212, 3.018)
        bar(u, a, u+half/2, b, z, .187, .272, red)
        bar(u, a, u+half/2, b, z+s*.148, .116, .038, flame)
        bar(u, a, u+half/2, b, z+s*.17, .038, .013, oxide)
    for j in range(5):
        u = x-half+j*half/2
        k = 1 if j % 2 == 0 else -1
        y = 3.033 if k == 1 else 4.197
        edge = j in (0, 4)
        if edge:
            u += .062 if j == 0 else -.062
        for t in signs:
            box((u, y, z+t*.216), (.374 if edge else .524, .314, .06), oxide, .016)
            box((u, y, z+t*.252), (.333 if edge else .486, .274, .022), red)
            for v in signs:
                for w in signs:
                    bolt(u+v*(.105 if edge else .169), y+w*.076, z+t*.268, .034, iron)
        if not edge:
            box((u, y+k*.161, z+s*.178), (.175, .175, .04), rust, rot=(0, 0, pi/4))
    # Eroded edges on the outer flange.
    for j, width in enumerate((.44, .09, .18, .35, .075, .261)):
        box((x+(j-2.5)*length*.15, 2.859, z+s*.292), (width, .012, .007), chip)


def deck(x, length):
    box((x, 4.657, 0), (length, .22, 4.88), slate, .012)
    for z in (-2.04, -.94, 0, .94, 2.04):
        box((x, 4.48, z), (length, .158, .157), iron)
        box((x, 4.412, z), (length, .044, .417), zinc)
    for i in range(5):
        u = x+(i-2)*length*.203
        box((u, 4.488, 0), (.102, .124, 4.76), slate)
        for s in signs:
            box((u, 4.586, s*2.408), (.172, .276, .09), iron)
            bolt(u, 4.646, s*2.455, .043, silver)
    for s in signs:
        box((x, 4.727, s*2.442), (length, .049, .054), zinc)
        box((x, 4.52, s*2.378), (length, .11, .047), rust)


def track(x, length):
    count = round(length/.39)
    timber = (0x865737, 0x694330, 0x976746, 0x775039)
    for i in range(count):
        u = x + ((i+.5)/count-.5)*length
        box((u, 4.831, 0), (.268, .122, 3.32), timber[i % 4], .009)
        for s in signs:
            box((u, 4.906, .98*s), (.21, .032, .414), ink)
            for t in signs:
                box((u, 4.937, .98*s+t*.129), (.1, .038, .065), zinc)
    for s in signs:
        box((x, 4.955, s*.98), (length, .083, .095), iron)
        box((x, 5.001, s*.98), (length, .041, .144), silver, .007)


def guard(x, length, s):
    z, half = s*2.31, length/2-.084
    box((x, 4.846, z), (length, .149, .078), iron)
    tube([(x-half, 4.81, z), (x-half, 5.423, z), (x-half+.069, 5.491, z),
          (x+half-.069, 5.491, z), (x+half, 5.423, z), (x+half, 4.81, z)], .035, amber, 8)
    cyl((x, 5.163, z), .021, half*2, zinc, 'x', 6)
    for i in range(5):
        u = x+(i-2)*half/2
        if 0 < i < 4:
            box((u, 5.172, z), (.045, .635, .045), amber)
        box((u, 4.852, z), (.095, .162, .113), slate)
        bolt(u, 4.84, z+s*.056, .027)
    for t in signs:
        box((x+t*half*.75, 4.852, z+s*.041), (.29, .071, .011), cream)


def superstructure(part):
    for i, (x, length) in enumerate(spans):
        for side, s in sides():
            part(f'{side}w{i}', 'Warren truss', 'metal', 'beam', zone(x, s),
                 f'{side}{i},{side}{i+1}', 10)
            truss(x, length-.012, s)
        part(f'd{i}', 'Bridge deck', 'metal', 'beam', zone(x, 0), f'fw{i},bw{i}', 11)
        deck(x, length-.012)
        part(f'r{i}', 'Sleepers and running rails', 'wood', 'beam', zone(x, 0), f'd{i}', 6)
        track(x, length-.012)
        for side, s in sides():
            part(f'{side}g{i}', 'Catwalk handrail', 'metal', 'wall', zone(x, s), f'd{i}', 2)
            guard(x, length-.015, s)


def chassis(left, right, paint):
    x, length = (left+right)/2, right-left
    box((x, 5.934, 0), (length-.24, .257, 2.78), iron, .038)
    box((x, 5.55, 0), (length*.35, .49, 1.375), ink, .065)
    for s in signs:
        box((x, 5.994, s*1.394), (length-.25, .113, .05), paint)
        for i in range(5):
            u = x+(i-2)*length*.198
            box((u, 5.882, s*1.399), (.172, .057, .022), cream)
        u = x+s*(length/2-.22)
        box((u, 5.73, 0), (.166, .372, 2.49), ink)
        box((x+s*(length/2-.127), 5.584, 0), (.25, .176, .344), rust, .02)
        for t in signs:
            cyl((u+s*.099, 5.694, .882*t), .148, .224, slate, 'x', 10)
        # Two trucks per vehicle, with axle boxes and equalizers proud of the tyres.
        truck = x+s*(length/2-.868)
        for dx in (-.373, .373):
            u = truck+dx
            cyl((u, 5.373, 0), .089, 2.443, iron, 'z', 8)
            for t in signs:
                for r, depth, offset, col, n in ((.348, .174, .983, slate, 16),
                                                  (.289, .078, 1.056, ink, 16),
                                                  (.182, .094, 1.117, iron, 10),
                                                  (.093, .067, 1.276, zinc, 8)):
                    cyl((u, 5.373, t*offset), r, depth, col, 'z', n)
                box((u, 5.387, t*1.22), (.263, .261, .101), iron, .033)
        for t in signs:
            box((truck, 5.694, t*1.15), (1.2, .142, .144), iron, .023)
            box((truck, 5.315, t*1.179), (.709, .1, .124), slate)
            for d in signs:
                bar(truck+d*.39, 5.377, truck+d*.485, 5.729, t*1.193, .113, .087, slate)
                for j in range(4):
                    cyl((truck+d*.093, 5.396+j*.063, 1.166*t), .084, .047, zinc, n=8)


def boxcar(part):
    x = -4.68
    wine, brick = 0x692622, 0xAD392C
    part('van', 'Sliding-door boxcar', 'wood', 'wall', 0, 'car0', 9)
    box((x, 7.258, 0), (3.768, 2.378, 2.574), wine, .042)
    for s in signs:
        for j in range(-9, 10):
            u = x+j*.193
            box((u, 7.254, s*1.309), (.178, 2.193, .057),
                (brick, 0xB8432E, 0xA63223, 0xBE4C2D)[j % 4])
        for j in (-1.81, -1.29, -.79, .79, 1.29, 1.81):
            box((x+j, 7.267, s*1.369), (.087, 2.345, .09), oxide)
            for y in (6.284, 8.245):
                bolt(x+j, y, s*1.421, .029, brass)
        # Sliding steel door, track, rollers, anti-rack ribs and center latch.
        box((x, 7.23, s*1.375), (1.408, 2.147, .113), oxide, .016)
        for j in range(-4, 5):
            box((x, 7.245+j*.222, s*1.435), (1.304, .132, .079), brick, .019)
        for t in signs:
            box((x+t*.635, 7.257, s*1.496), (.063, 2.062, .045), flame)
            box((x, 7.257+t*1.103, s*1.437), (2.36, .063, .196), iron)
            box((x+t*.502, 8.259, s*1.48), (.225, .145, .093), slate)
            bolt(x+t*.502, 8.255, s*1.532, .044, zinc)
            box((x+t*1.27, 6.181, s*1.421), (.911, .088, .038), cream)
            box((x+t*1.46, 7.768, s*1.421), (.626, .416, .038), wine)
        stencil('08', x-1.46*s, 7.766, s*1.445, .152, cream, s)
        for j, w in enumerate((.438, .32, .386, .14)):
            box((x+1.46*s, 7.87-j*.075, s*1.445), (w, .038, .014), cream)
        cyl((x-.38*s, 7.189, s*1.527), .026, 1.994, zinc, n=8)
        for y in (6.335, 7.192, 8.086):
            box((x-.38*s, y, s*1.524), (.143, .097, .099), iron)
        bar(x-.38*s, 7.192, x+.044*s, 7.105, s*1.565, .067, .047, brass)
        for j in range(-4, 5):
            box((x+s*1.899, 7.237, j*.28), (.075, 2.283, .11), brick)
        for j in (-1, 0, 1):
            box((x+s*1.937, 7.267+j*.997, 0), (.054, .144, 2.615), oxide)
    part('lid', 'Ribbed van roof', 'metal', 'roof', 0, 'van', 4)
    box((x, 8.526, 0), (3.982, .145, 2.952), iron, .04)
    for s in signs:
        box((x, 8.639, s*.71), (3.918, .089, 1.45), slate, .021, (s*.107, 0, 0))
        for i in range(-4, 5):
            box((x+i*.451, 8.69, s*.703), (.063, .073, 1.45), zinc, rot=(s*.107, 0, 0))


def tanker(part):
    x, y = -.355, 7.399
    paint = 0xF59623
    part('tank', 'LPG pressure vessel', 'metal', 'prop', 0, 'car1', 12)
    cyl((x, y, 0), 1.213, 3.426, paint, 'x', 32)
    for s in signs:
        # Stepped dished heads and dark steel straps above the saddles.
        for dx, r, length, col in ((1.752, 1.185, .139, 0xE57B1B),
                                    (1.86, 1.134, .134, paint),
                                    (1.968, 1.019, .139, paint),
                                    (2.056, .829, .114, amber),
                                    (2.125, .558, .065, amber)):
            cyl((x+s*dx, y, 0), r, length, col, 'x', 24, .027)
        u = x+s*1.266
        box((u, 6.267, 0), (.373, .399, 2.02), iron, .038)
        for dx, r, width, col in ((1.256, 1.253, .154, iron),
                                  (1.256, 1.259, .044, slate),
                                  (1.68, 1.224, .041, brass),
                                  (1.014, 1.22, .11, cream)):
            cyl((x+s*dx, y, 0), r, width, col, 'x', 32)
        for t in signs:
            box((u, 6.535, t*.94), (.224, .168, .207), slate)
            bolt(u, 6.552, 1.047*t, .056, silver)
        # Transport placard with a stylized droplet.
        u = x+.243*s
        for size, offset, color in ((.744, 1.218, ink), (.68, 1.246, cream), (.59, 1.271, red)):
            box((u, y, offset*s), (size, size, .034), color, .01, (0, 0, pi/4))
        cyl((u, y-.067, 1.295*s), .116, .022, cream, 'z', 12)
        box((u, y+.028, 1.298*s), (.17, .17, .019), cream, rot=(0, 0, pi/4))
        for i in range(3):
            box((x+.842*s, y-.178+i*.079, 1.218*s), (.214, .037, .019), ink)
        for t in signs:
            u = x-.639*s+t*.207
            box((u, 6.104, s*1.331), (.122, .07, .117), iron)
            tube([(u, 6.111, s*1.331), (u, 8.158, s*1.331),
                  (u, 8.528, s*.911), (u, 8.645, s*.697)], .036, iron, 8)
        for i in range(9):
            box((x-.639*s, 6.302+i*.227, s*1.331), (.455, .039, .053), slate)
        for i in range(2):
            box((x-.639*s, 8.31+i*.176, s*(1.16-i*.189)), (.455, .039, .053), slate)
    part('dome', 'Tanker fill tower', 'metal', 'roof', 0, 'tank', 3)
    box((x, 8.729, 0), (1.97, .086, 1.485), iron, .016)
    for r, h, v, col in ((.447, .124, 8.814, slate), (.371, .282, 8.97, red),
                         (.419, .079, 9.146, zinc), (.34, .046, 9.206, iron)):
        cyl((x, v, 0), r, h, col, n=16, bevel=.012)
    for i in range(10):
        a = tau*i/10
        cyl((x+.375*sin(a), 9.194, .375*cos(a)), .032, .05, ink, n=6)
    for s in signs:
        u = x+s*.912
        tube([(u, 8.743, s*.665), (u, 9.299, s*.665), (u, 9.387, s*.58),
              (u, 9.387, -s*.58), (u, 9.299, -s*.665), (u, 8.743, -s*.665)], .034, amber)
        for h in (9.015, 9.293):
            cyl((x+.284*s, h, s*.665), .029, 1.27, amber, 'x', 6)
        cyl((x-.351*s, 9.015, s*.665), .031, .571, amber, n=6)


def diesel(part):
    part('motor', 'Diesel long hood', 'metal', 'prop', 1, 'car2', 10)
    box((3.392, 6.97, 0), (2.544, 1.805, 1.95), teal, .064)
    box((3.39, 7.884, 0), (2.557, .12, 2.021), sea, .026)
    for s in signs:
        z = .989*s
        box((3.39, 6.866, z), (2.536, .226, .05), cream)
        box((3.39, 6.686, z), (2.536, .105, .05), amber)
        box((2.72, 7.391, z), (1.015, .655, .068), blue, .041)
        for i in range(9):
            box((2.291+i*.107, 7.388, s*1.032), (.044, .549, .079), slate)
        for i in range(3):
            u = 3.519+i*.439
            box((u, 7.387, z), (.394, .713, .056), sea, .022)
            box((u, 6.329, z), (.397, .413, .054), blue, .011)
            for j in range(6):
                box((u, 7.325+j*.062, s*1.031), (.309, .037, .044), blue)
            box((u+.088, 7.137, s*1.033), (.118, .038, .049), silver)
            bolt(u-.13, 6.21, s*1.024, .026)
        for j in range(3):
            box((2.328+j*.289, 6.333, z), (.255, .426, .05), blue)
        box((2.172, 6.104, s*1.316), (.122, .07, .117), iron)
        tube([(2.172, 6.111, s*1.316), (2.172, 6.967, s*1.316),
              (2.251, 7.054, s*1.316), (4.64, 7.054, s*1.316)], .035, gold, 8)
        for j in range(3):
            cyl((3+j*.78, 6.565, s*1.316), .022, .95, amber, n=6)
        cyl((3.37, 6.515, s*1.316), .018, 2.386, zinc, 'x', 6)
        for i in range(7):
            box((2.105, 7.015+i*.109, .446*s), (.085, .062, .813), blue)

    part('stack', 'Turbo exhaust and cooling fan', 'metal', 'roof', 1, 'motor', 3)
    cyl((2.893, 8.011, 0), .649, .126, ink, n=24, bevel=.017)
    for j in range(10):
        a = tau*j/10
        box((2.893+.317*cos(a), 8.081, .317*sin(a)), (.5, .045, .123), slate,
            rot=(0, -a+.206, 0))
    cyl((2.893, 8.115, 0), .154, .085, zinc, n=12)
    for r in (.397, .591):
        torus((2.893, 8.11, 0), r, .026, iron, n=18)
    box((4.077, 8.102, 0), (.885, .305, 1.17), blue, .051)
    for s in signs:
        for r, v, h, col in ((.207, 8.264, .097, slate), (.156, 8.539, .522, iron),
                              (.191, 8.814, .07, zinc), (.148, 8.851, .013, ink)):
            cyl((4.077, v, s*.282), r, h, col, n=12)

    part('cab', 'Switcher cab No. 27', 'metal', 'wall', 1, 'car2', 8)
    box((5.385, 6.866, 0), (1.387, 1.594, 2.702), teal, .035)
    box((5.385, 8.157, 0), (1.377, 1.067, 2.69), sea, .022)
    for s in signs:
        # Recessed window seals, blue skylight reflections, and sun visors.
        box((5.388, 8.143, s*1.37), (1.228, .853, .077), ink, .042)
        for t in signs:
            u = 5.388+t*.289
            box((u, 8.149, s*1.414), (.529, .734, .031), glass, .014)
            box((u, 8.343, s*1.431), (.499, .265, .007), 0x43768B)
            box((u, 8.181, s*1.431), (.499, .038, .008), 0x65939D)
            box((5.385+s*.693, 8.125, .633*t), (.012, .822, 1.134), ink)
            box((5.385+s*.7, 8.126, .633*t), (.005, .721, 1.039), glass)
            box((5.385+s*.703, 8.327, .633*t), (.003, .239, 1.012), 0x43768B)
        box((5.385, 8.578, s*1.444), (1.34, .062, .252), blue, rot=(s*.207, 0, 0))
        box((5.385, 7.588, s*1.373), (1.35, .072, .073), cream)
        box((5.385, 6.866, s*1.37), (1.37, .226, .062), cream)
        box((5.385, 6.686, s*1.37), (1.37, .105, .062), amber)
        stencil('27', 5.384, 7.268, 1.357*s, .216, cream, s)
        for j in range(3):
            box((5.39, 6.166+j*.176, s*1.436), (.656, .052, .209), zinc)
        for t in signs:
            u = 5.385+t*.54
            tube([(u, 6.199, s*1.342), (u, 6.199, s*1.466),
                  (u, 7.434, s*1.466), (u, 7.434, s*1.342)], .031, amber, 8)
    part('visor', 'Cab canopy and horns', 'metal', 'roof', 1, 'cab', 3)
    box((5.424, 8.787, 0), (1.799, .174, 3.01), blue, .034)
    box((5.424, 8.884, 0), (1.754, .129, 2.969), cream, .054)
    box((5.414, 8.984, 0), (.72, .157, 1.008), teal, .039)
    for s in signs:
        cyl((5.611, 9.106, s*.23), .086, .608, zinc, 'x', 10)
        cyl((5.93, 9.106, s*.23), .141, .137, brass, 'x', 10)
        cyl((6.002, 9.106, s*.23), .108, .02, ink, 'x', 10)

    part('nose', 'Short hood and headlamps', 'metal', 'prop', 1, 'car2', 5)
    box((6.367, 6.764, 0), (.466, 1.391, 1.992), teal, .059)
    box((6.376, 7.455, 0), (.487, .12, 1.991), sea, .029)
    for s in signs:
        box((6.367, 6.864, s*1.001), (.444, .227, .017), cream)
        box((6.367, 6.686, s*1.001), (.444, .105, .017), amber)
        for r, u, col in ((.176, 6.621, ink), (.141, 6.673, brass), (.114, 6.7, 0xFFF5CC)):
            cyl((u, 7.171, s*.622), r, .079, col, 'x', 16)
        for v, col in ((6.393, amber), (6.61, cream)):
            box((6.604, v, s*.479), (.022, .159, .981), col, rot=(-s*.321, 0, 0))
        box((6.327, 6.1, s*1.27), (.301, .066, .117), iron)
        tube([(6.231, 6.111, 1.27*s), (6.231, 7.041, 1.27*s),
              (6.627, 7.041, 1.27*s), (6.68, 6.988, 1.27*s),
              (6.68, 6.106, 1.27*s), (6.423, 6.106, 1.27*s)], .033, gold, 8)


def train(part):
    for i, (a, b, paint, rests) in enumerate(((-6.72, -2.64, oxide, 'r0'),
                                              (-2.62, 1.91, amber, 'r1'),
                                              (1.93, 6.72, teal, 'r1,r2'))):
        part(f'car{i}', 'Bogie frame and wheelsets', 'metal', 'beam', zone(a+b, 0), rests, 9)
        chassis(a, b, paint)
    boxcar(part)
    tanker(part)
    diesel(part)


def shelf(s, depth):
    z = 2.424+depth/2
    for u in (2.535, 4.23, 5.925):
        box((s*u, .336, z), (.177, .201, depth), iron, .014)
        if u != 4.23:
            box((s*u, .336, 2.463), (.473, .388, .077), slate)
    for i in range(6):
        box((s*4.23, .476, z+(i-2.5)*depth/6), (4.056, .106, depth/6-.016),
            (0x83543B, 0xA96B3E, 0xAB7748)[i % 3], .009)
    box((s*4.23, .393, z+depth/2), (4.083, .231, .062), slate, .009)
    for j in range(7):
        bolt(s*(2.534+j*.565), .397, z+depth/2+.035, .039, silver)


def drop_rig(part):
    # The latch sticks forward from the high joint. No part of the ingot stack
    # reaches back into the truss, so its entire swept box clears the bridge.
    x, z = 3.87, 3.384
    part('tray', 'Transformer platform', 'wood', 'beam', 1, 'f2,f3', 4)
    shelf(1, 1.877)
    part('fuse', 'Timber switchgear cabinet', 'wood', 'prop', 1, 'tray', 4)
    box((x, .796, z), (2.064, .522, 1.261), 0x97542E, .025)
    box((x, 1.077, z), (2.127, .071, 1.338), 0xC47F44, .012)
    for s in signs:
        box((x, .789, z+s*.636), (1.767, .419, .068), blue)
        for j in range(-1, 2):
            u = x+j*.574
            box((u, .792, z+s*.681), (.538, .376, .043), teal, .017)
            for k in range(4):
                box((u-.081, .708+k*.054, z+s*.703), (.242, .024, .019), ink)
            box((u+.159, .797, z+s*.726), (.067, .187, .062), silver)
        for t in signs:
            box((x+.964*t, .782, z+s*.642), (.108, .482, .062), brass)
            bolt(x+.964*t, .949, z+s*.677, .03, ink)
        for j in range(6):
            box((x+1.035*s, .779, z+(j-2.5)*.214), (.038, .419, .048), rust)

    part('pin', 'Striped release pin', 'metal', 'pin', 1, 'fw2', 3)
    box((x, 3.939, 2.424), (1.18, .601, .17), iron, .031)
    box((x, 3.919, 3.228), (1.118, .466, 1.512), amber, .045)
    for s in signs:
        box((x+s*.456, 3.918, 3.211), (.202, .637, 1.453), ink, .025)
        box((x+s*.567, 3.921, 3.257), (.039, .34, 1.356), gold)
        for dz in (-.477, .512):
            cyl((x+s*.593, 3.924, 3.234+dz), .081, .065, iron, 'x', 6)
    box((x, 3.916, 3.978), (1.506, .663, .157), ink, .042)
    box((x, 3.916, 4.066), (1.443, .575, .067), gold, .019)
    for j in range(-2, 3):
        u = x+.237*j
        bar(u-.12, 3.663, u+.12, 4.169, 4.105, .119, .018, 0x101318)
    for s in signs:
        for t in signs:
            bolt(x+s*.665, 3.916+t*.224, 4.108, .031, iron)
    for r, v, depth, color in ((.249, 4.129, .092, ink), (.202, 4.186, .076, amber),
                                (.158, 4.239, .097, gold), (.099, 4.292, .06, ink)):
        cyl((x, 3.916, v), r, depth, color, 'z', 16, .009)
    torus((x, 3.853, 4.39), .186, .04, gold, 'z', 16)
    cyl((x, 3.979, 4.342), .052, .127, zinc, 'z', 10)

    part('drop', 'Cast iron counterweight', 'metal', 'weight', 1, 'pin', 18)
    box((x, 3.465, z), (.828, .227, .72), ink, .037)
    for i in range(5):
        box((x, 2.407+.211*i, z), (1.406, .203, 1.197), (slate, iron)[i % 2], .029)
    for s in signs:
        u = x+s*.501
        box((u, 2.843, z), (.134, 1.108, 1.252), ink, .014)
        box((u, 2.861, z+.632), (.081, .921, .036), zinc)
        for t in signs:
            bolt(u, 2.849+t*.42, z+.659, .063, silver)
        box((x+.707*s, 2.835, z), (.044, 1.018, .191), rust)
    box((x, 2.844, z+.607), (.761, .72, .049), ink, .039)
    for v in (2.683, 2.961):
        for s in signs:
            bar(x, v, x+.272*s, v+.151, z+.643, .091, .026, cream)


def winch(part):
    part('walk', 'Winch platform', 'wood', 'beam', 0, 'f0,f1', 4)
    shelf(-1, 1.391)
    part('hoist', 'Powered cable drum', 'metal', 'prop', 0, 'walk', 7)
    x, y, z = -3.807, 1.24, 3.103
    box((x, .621, z), (2.106, .17, 1.15), blue, .026)
    cyl((x, y, z), .391, 1.32, rust, 'x', 16)
    for i in range(16):
        cyl((x+(i-7.5)*.073, y, z), .426, .072, (brass, 0x9B5630, 0xD08946)[i % 3],
            'x', 16, .013)
    for s in signs:
        cyl((x+.647*s, y, z), .549, .106, iron, 'x', 20, .013)
        cyl((x+.705*s, y, z), .486, .063, teal, 'x', 16)
        box((x+.824*s, .996, z), (.196, .647, .814), teal, .039)
        cyl((x+.897*s, y, z), .234, .284, slate, 'x', 12)
        cyl((x+1.045*s, y, z), .129, .043, silver, 'x', 8)
        for t in signs:
            cyl((x+.822*s, .723, z+t*.49), .067, .07, zinc, n=6)
    box((x-.819, 1.089, z+.457), (.384, .384, .28), iron, .036)
    cyl((x-.819, 1.089, z+.659), .089, .199, brass, 'z', 10)
    torus((x-.819, 1.089, z+.745), .26, .042, flame, 'z', 16)
    for i in range(4):
        a = tau*i/4+.4
        bar(x-.819, 1.089, x-.819+.25*cos(a), 1.089+.25*sin(a), z+.741, .04, .04, red)

    part('rungs', 'Inspection ladder', 'metal', 'wall', 0, 'd0', 3)
    for s in signs:
        box((-5.333+s*.288, 2.685, 2.838), (.069, 4.264, .09), amber, .009)
        box((-5.333+s*.288, 4.645, 2.654), (.104, .138, .359), slate)
        box((-5.333+s*.288, 3.002, 2.654), (.104, .138, .359), iron)
    for i in range(13):
        cyl((-5.333, .69+i*.327, 2.838), .037, .593, zinc, 'x', 8)


def signal(part):
    part('sign', 'Clearance board', 'metal', 'prop', 0, 'fw1', 2)
    box((0, 2.911, 2.378), (1.288, .513, .078), zinc, .023)
    box((0, 2.911, 2.417), (1.23, .461, .028), ink, .012)
    stencil('2', -.153, 2.918, 2.434, .152, cream)
    stencil('4', .153, 2.918, 2.434, .152, cream)
    box((0, 2.772, 2.436), (.052, .052, .012), cream)
    for s in signs:
        for t in signs:
            bolt(s*.565, 2.911+t*.177, 2.434, .024)
            bar(s*.393, 2.911+t*.154, s*.463, 2.911+t*.09, 2.436, .038, .012, amber)
            bar(s*.393, 2.911+t*.154, s*.323, 2.911+t*.09, 2.436, .038, .012, amber)
        box((s*.393, 2.911, 2.436), (.041, .261, .012), amber)

    part('lamp', 'Block signal', 'metal', 'prop', 0, 'd0', 3)
    x, z = -6.227, 2.754
    box((x, 4.615, 2.703), (.432, .231, .453), iron, .018)
    cyl((x, 5.633, z), .071, 1.978, zinc, n=10)
    for y in (4.815, 5.869, 6.513):
        cyl((x, y, z), .116, .135, iron, n=10)
    box((x, 6.956, z), (.757, 1.451, .191), ink, .092)
    box((x, 6.956, z+.097), (.682, 1.373, .067), zinc, .032)
    box((x, 6.956, z+.144), (.611, 1.298, .067), iron, .032)
    for s, color in ((1, 0xFF3823), (-1, 0x204644)):
        y = 6.956+s*.296
        for r, offset, col in ((.264, .195, ink), (.214, .253, slate), (.174, .29, color)):
            cyl((x, y, z+offset), r, .068, col, 'z', 16, .011)
        box((x, y+.228, z+.307), (.51, .055, .34), ink, .014, (.106, 0, 0))
        if s > 0:
            cyl((x-.047, y+.061, z+.327), .051, .016, 0xFFBB74, 'z', 8)


def build(part):
    substructure(part)
    superstructure(part)
    train(part)
    drop_rig(part)
    winch(part)
    signal(part)
