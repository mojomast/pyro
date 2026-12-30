"""Breakaway assemblies in targets.js model space (+Y up, cab nose +X)."""
from math import asin, atan2, cos, hypot, pi, sin, tau

from kit import part, box, cyl, tube, ball, torus


SIDES = (-1, 1)
BLACK, HOSE, IRON, STEEL, SILVER = 0x11161F, 0x242733, 0x384353, 0x788997, 0xC0CED2
RED, AMBER, IVORY, COPPER = 0xD63C26, 0xFFB332, 0xF4EACB, 0xB96335


def angles(count, start=0):
    return (start + i * tau / count for i in range(count))


def pin(p, r=.016, axis='y', color=SILVER):
    cyl(p, r, r * .83, color, axis, 6)


def taxi_drive():
    part('ladder_frame', 'metal')
    for s in SIDES:
        z = s * .55
        box((0, .493, z), (3.45, .151, .107), IRON, .016)
        tube([(1.24, .722, s * .33), (.92, .502, s * .32),
              (.54, .366, s * .32), (-.87, .366, s * .32),
              (-1.23, .56, s * .32), (-1.46, .41, s * .39),
              (-1.84, .39, s * .52)], .039, 0x897972, 8)
        cyl((-.58, .366, s * .32), .083, .49, STEEL, 'x', 10)
        for x in (-1.255, 1.255):
            cyl((x, .53, s * .64), .043, .37, SILVER, n=8)
            tube([(x + .082 * cos(i * tau / 10), .36 + i * .006,
                   s * .64 + .082 * sin(i * tau / 10)) for i in range(57)],
                 .015, 0xBC5228)
    for x in (-1.255, .73, 1.255):
        box((x, .512, 0), (.104, .102, 1.1), STEEL)
        if x != .73:
            cyl((x, .423, 0), .052, 1.75, IRON, 'z', 10)
    ball((-1.255, .422, 0), (.181, .135, .169), STEEL)
    cyl((-.31, .422, 0), .051, 1.91, 0x9AA4A8, 'x', 10)
    for x, r in ((.56, .109), (.72, .146), (.87, .187)):
        cyl((x, .465, 0), r, .173, STEEL, 'x', 10)
        cyl((x + .054, .465, 0), r + .013, .026, SILVER, 'x', 10)

    part('trunk_spare', 'rubber')
    box((-1.47, .707, 0), (.721, .055, 1.42), 0x414553, .025)
    torus((-1.45, .841, -.257), .245, .09, HOSE, n=28)
    cyl((-1.45, .841, -.257), .183, .137, STEEL, n=20)
    torus((-1.45, .907, -.257), .165, .017, SILVER, n=18)
    for a in angles(8):
        cyl((-1.45 + .117 * cos(a), .91, -.257 + .117 * sin(a)), .032, .009, BLACK, n=8)
    pin((-1.45, .93, -.257), .052)
    box((-1.45, .813, .36), (.45, .153, .349), 0x963324, .028)
    for z in (.263, .465):
        box((-1.45, .89, z), (.46, .026, .035), STEEL, .005)
        box((-1.216, .834, z), (.019, .072, .042), SILVER)
    tube([(-1.45, .888, .293), (-1.45, .951, .293),
          (-1.45, .951, .435), (-1.45, .888, .435)], .019, BLACK)


def taxi_engine():
    part('v8_block', 'metal')
    box((1.227, .62, 0), (.627, .286, .423), 0x485467, .044)
    box((1.227, .474, 0), (.59, .078, .371), 0x272B34, .031)
    for s in SIDES:
        for y, z, w, h, d, color in (
                (.761, .164, .594, .29, .215, STEEL),
                (.89, .236, .615, .085, .246, SILVER),
                (.944, .264, .587, .094, .193, 0x344D69)):
            box((1.227, y, s * z), (w, h, d), color, .019, (s * .48, 0, 0))
        for i in range(4):
            x = 1.024 + .136 * i
            box((x, .994, s * .266), (.079, .048, .092), BLACK, .008, (s * .48, 0, 0))
            pin((x, 1.024, s * .247), .015)
            tube([(x, .836, s * .315), (x, .787, s * .397),
                  (x - .055, .651, s * .401), (x - .136, .604, s * .341)],
                 .034, 0x94604C, 8)
            tube([(x, .994, s * .303), (x, 1.014, s * .35),
                  (x - .046, .984, s * .393)], .011, 0xE3A343)
        tube([(.937, .984, s * .393), (1.458, .984, s * .393),
              (1.51, .892, s * .41)], .015, HOSE)
        cyl((1.134, .601, s * .341), .055, .546, 0x785045, 'x', 10)

    part('intake_manifold', 'metal')
    cyl((1.235, 1.003, 0), .099, .506, IRON, 'x', 12)
    for i in range(8):
        x, s = 1.011 + .061 * i, (-1) ** i
        tube([(x, .902, s * .168), (x, 1.032, s * .139),
              (x, 1.079, s * .063), (x, 1.071, -s * .032),
              (x, 1.036, -s * .065)], .032, (0x9FA7AB, SILVER)[i % 2], 8)
    for s in SIDES:
        cyl((1.219, 1.041, s * .167), .017, .501, 0xC58D49, 'x', 8)
    cyl((1.464, 1.016, 0), .112, .084, STEEL, 'x', 12)
    tube([(1.417, 1.036, .052), (1.435, 1.073, .152), (1.435, 1.074, .355),
          (1.385, 1.024, .462), (1.295, .984, .558)], .062, HOSE, 10)
    for i in range(8):
        cyl((1.435, 1.074, .153 + i * .028), .069, .012,
            SILVER if i in (0, 7) else 0x414352, 'z', 10)
    box((1.2, .939, .599), (.319, .201, .284), BLACK, .025)
    for i in range(8):
        box((1.071 + i * .036, 1.043, .599), (.018, .018, .234), IRON)

    part('serpentine_drive', 'rubber')
    # Belt centres in the YZ plane, ordered around the accessory drive.
    pulleys = [(-.291, .73, .087), (-.176, .945, .067), (.163, .938, .074),
               (.328, .785, .071), (.238, .632, .064), (0, .57, .111)]
    # Match the outgoing and incoming tangents even on unequal pulley radii.
    normals = []
    for (z, y, r), (nz, ny, nr) in zip(pulleys, pulleys[1:] + pulleys[:1]):
        normals.append(atan2(nz - z, ny - y) - pi / 2 +
                       asin((r - nr) / hypot(nz - z, ny - y)))
    belt = []
    for i, (z, y, r) in enumerate(pulleys):
        cyl((1.537, y, z), r * 1.18, .121, STEEL, 'x', 12)
        cyl((1.595, y, z), r, .055, BLACK, 'x', 16)
        cyl((1.625, y, z), r * .72, .012, IRON, 'x', 12)
        pin((1.635, y, z), r * .31, 'x')
        if i == 1:
            for a in angles(10):
                cyl((1.521, y + .079 * cos(a), z + .079 * sin(a)),
                    .012, .089, COPPER, 'x', 6)
        start = normals[i - 1]
        arc = (normals[i] - start) % tau
        for j in range(5):
            a = start + arc * j / 4
            belt.append((y + r * cos(a), z + r * sin(a)))
    for x in (1.597, 1.615):
        tube([(x, y, z) for y, z in belt], .012, 0x191A22, closed=True)
    cyl((1.59, .755, .031), .079, .066, STEEL, 'x', 14)
    pin((1.635, .755, .031), .027, 'x', BLACK)

    part('radiator_fans', 'metal')
    box((1.736, .795, 0), (.061, .491, 1.189), 0x24303D, .013)
    for i in range(26):
        box((1.768, .797, -.531 + i * .0425), (.012, .441, .01), STEEL)
    for i in range(12):
        box((1.774, .594 + i * .037, 0), (.008, .01, 1.116), 0x586773)
    for s in SIDES:
        box((1.728, .793, .587 * s), (.098, .488, .086), BLACK, .016)
        box((1.722, .795 + s * .235, 0), (.108, .042, 1.144), STEEL, .009)
        z = s * .266
        torus((1.688, .793, z), .203, .015, BLACK, 'x')
        for a in angles(7):
            box((1.688, .793 + .114 * cos(a), z + .114 * sin(a)),
                (.024, .162, .061), 0x53616A, .007, (a, .25, 0))
        cyl((1.685, .793, z), .06, .063, IRON, 'x', 12)
        pin((1.651, .793, z), .018, 'x')
    cyl((1.711, 1.031, -.456), .047, .053, SILVER, n=10)
    pin((1.711, 1.058, -.456), .024, color=RED)
    tube([(1.713, .969, -.591), (1.604, 1.033, -.591), (1.528, 1.041, -.49),
          (1.478, .938, -.334)], .037, HOSE, 8)

    part('battery_and_fluids', 'metal')
    box((1.285, .91, -.608), (.355, .22, .261), 0x213046, .014)
    box((1.285, 1.023, -.608), (.379, .041, .282), BLACK, .008)
    box((1.285, 1.047, -.608), (.182, .009, .128), IVORY)
    for i in range(4):
        box((1.291, 1.053, -.642 + i * .022), (.125, .005, .009), RED if not i else IRON)
    for s, color in zip(SIDES, (RED, HOSE)):
        x = 1.285 + s * .137
        cyl((x, 1.056, -.65), .031, .034, color, n=10)
        pin((x, 1.077, -.65), .017)
        tube([(x, 1.062, -.65), (x, 1.073, -.555), (x - .051, 1.04, -.469),
              (x - .103, .876, -.432)], .015, color)
    for x, y, z, color in ((.978, .986, -.57, AMBER), (1.543, .925, .606, 0x2E82CC)):
        box((x, y - .077, z), (.184, .183, .231), 0xD0CBBB, .033)
        cyl((x, y + .034, z), .053, .041, color, n=10)
        pin((x, y + .057, z), .019, color=BLACK)


def taxi_seats():
    part('cabin_floor', 'fabric')
    box((-.118, .671, 0), (1.931, .102, 1.638), 0x393C46, .022)
    box((.837, .935, 0), (.078, .516, 1.569), 0x52535B, .018)
    for s in SIDES:
        z = .418 * s
        box((.48, .733, z), (.511, .027, .57), HOSE, .012)
        for i in range(7):
            box((.302 + .057 * i, .749, z), (.022, .009, .501), IRON)
        for x in (-.516, .303):
            box((x, .985, s * .817), (.776, .52, .062), 0x53505A, .024)
            box((x, 1.025, s * .769), (.472, .057, .105), 0x302C32, .018)
            box((x + .136, 1.144, s * .78), (.17, .049, .033), SILVER, .01)
            cyl((x + .232, .855, s * .782), .097, .022, BLACK, 'z', 14)
            for i in range(-3, 4):
                box((x + .232, .855 + i * .02, s * .768),
                    (.158 - .006 * i * i, .009, .008), STEEL)
        box((.263, 1.789, z), (.228, .052, .481), 0x9C9187, .018)
        cyl((.373, 1.798, z), .018, .483, HOSE, 'z', 8)
        box((.26, 1.759, z), (.121, .012, .213), IVORY, .004)
        for i in range(3):
            box((.231 + i * .032, 1.752, z), (.014, .005, .168), AMBER if i == 0 else STEEL)
    tube([(.371, 1.835, 0), (.413, 1.782, 0), (.372, 1.696, 0)], .017, HOSE)
    box((.368, 1.693, 0), (.052, .119, .363), HOSE, .019, (0, .09, -.108))
    box((.34, 1.696, .003), (.012, .087, .323), 0xA0BAC4, .005, (0, .09, -.108))
    box((-.231, 1.819, 0), (.203, .066, .257), 0x746D65, .02)
    for s in SIDES:
        box((-.231, 1.784, s * .057), (.13, .019, .094), 0xFFE6AD, .009)
    for z, w in ((-.401, .118), (-.24, .057)):
        tube([(.751, 1.031, z), (.678, .843, z)], .016, IRON)
        box((.667, .831, z), (.043, .095, w), BLACK, .01, (0, 0, -.38))

    for s, name in zip(SIDES, ('driver', 'passenger')):
        part(name + '_bucket', 'fabric')
        z = s * .431
        for t in SIDES:
            box((.008, .781, z + .198 * t), (.442, .102, .046), IRON, .008)
            cyl((-.207, 1.466, z + .107 * t), .016, .212, SILVER, n=8)
        box((.009, .906, z), (.544, .17, .559), 0x484452, .063)
        box((-.193, 1.215, z), (.166, .588, .553), 0x544F5E, .061, (0, 0, .14))
        box((-.216, 1.595, z), (.178, .176, .366), 0x494452, .047)
        for i in range(-2, 3):
            box((.04, .991, z + i * .07), (.427, .044, .067),
                0x696674, .014)
            box((-.114, 1.234, z + i * .07), (.052, .42, .067),
                0x676371, .016, (0, 0, .14))
        for t in SIDES:
            box((.026, .995, z + .22 * t), (.443, .093, .102), 0x3C3843, .035)
            box((-.113, 1.226, z + .219 * t), (.131, .483, .103),
                0x413E49, .04, (0, 0, .14))
            tube([(.22, 1.031, z + .196 * t), (-.031, 1.031, z + .196 * t),
                  (-.065, 1.116, z + .196 * t), (-.105, 1.403, z + .196 * t)],
                 .006, 0xB8A68D)
        box((-.031, .993, s * .127), (.07, .114, .045), BLACK, .01)
        box((-.031, 1.051, s * .127), (.054, .014, .039), RED)

    part('rear_bench', 'fabric')
    box((-.702, .868, 0), (.562, .249, 1.498), 0x403E49, .068)
    box((-.922, 1.21, 0), (.186, .614, 1.504), 0x514E5A, .063, (0, 0, .13))
    for i in range(-6, 7):
        box((-.658, .998, i * .105), (.397, .046, .101), 0x625F6C, .019)
        box((-.83, 1.238, i * .105), (.052, .418, .101), 0x686573, .021, (0, 0, .13))
    for s in SIDES:
        box((-.893, 1.555, s * .445), (.141, .167, .34), 0x454352, .048)
        tube([(-.88, 1.497, s * .692), (-.81, 1.434, s * .629),
              (-.771, 1.067, s * .194), (-.748, 1.01, s * .181)], .024, HOSE)
        box((-.746, 1.041, s * .181), (.068, .076, .07), 0xB83328, .013)


def taxi_dash():
    # The driver looks toward +X; instruments and radio face -X.
    part('instrument_panel', 'metal')
    box((.68, 1.123, 0), (.245, .395, 1.565), 0x555360, .055)
    box((.667, 1.306, 0), (.324, .095, 1.607), HOSE, .034)
    box((.555, 1.227, 0), (.031, .068, 1.511), 0x935A38, .008)
    box((.546, 1.186, 0), (.021, .014, 1.498), 0xC69C72)
    box((.547, 1.084, .418), (.041, .16, .426), 0x403E49, .016)
    box((.52, 1.124, .418), (.021, .03, .117), SILVER, .007)
    box((.519, 1.298, -.408), (.142, .213, .453), BLACK, .044)
    for z, r, needle in ((-.545, .051, .54), (-.409, .079, -1.81), (-.273, .051, -.38)):
        cyl((.448, 1.296, z), r, .016, STEEL, 'x', 20)
        cyl((.437, 1.296, z), .89 * r, .009, BLACK, 'x', 20)
        for j in range(13):
            a = (j - 6) * .373
            box((.431, 1.296 + .714 * r * cos(a), z + .714 * r * sin(a)),
                (.005, r * (.25 if j % 3 == 0 else .13), .005),
                0xA1FFCA if j < 11 else RED, rot=(a, 0, 0))
        tube([(.425, 1.296, z), (.425, 1.296 + r * .65 * cos(needle),
                                z + r * .65 * sin(needle))], .004, 0xFF6C32)
        pin((.423, 1.296, z), .008, 'x')
    for j in range(5):
        box((.432, 1.262, -.428 + j * .01), (.004, .011, .006), 0xB1F18F)
    for z in (-.702, -.144, .144, .687):
        box((.519, 1.244, z), (.055, .115, .079), BLACK, .009)
        for j in range(4):
            box((.491, 1.212 + j * .022, z), (.015, .008, .065), STEEL)

    part('steering_column', 'rubber')
    tube([(.667, 1.046, -.409), (.393, 1.12, -.409), (.271, 1.223, -.409)], .044, IRON, 10)
    torus((.271, 1.223, -.409), .188, .023, BLACK, 'x', 28, (0, 0, -.42))
    for t in SIDES:
        box((.27, 1.223, -.409 + .111 * t), (.041, .042, .157), HOSE, .01)
        box((.244, 1.223, -.409 + .113 * t), (.016, .024, .039), STEEL, .004)
        tube([(.356, 1.175, -.409), (.337, 1.19, -.409 + .195 * t),
              (.319, 1.243, -.409 + .241 * t)], .011, STEEL)
        cyl((.318, 1.246, -.409 + .245 * t), .021, .073, HOSE, 'z', 8)
    tube([(.271, 1.223, -.409), (.195, 1.05, -.409)], .025, HOSE)
    box((.262, 1.226, -.409), (.067, .111, .183), 0x3C3C47, .024, (0, 0, -.42))
    box((.227, 1.241, -.409), (.012, .027, .061), SILVER, .005, (0, 0, -.42))

    part('taximeter_radio', 'metal')
    box((.49, 1.097, 0), (.159, .375, .224), 0x34313A, .018)
    box((.403, 1.2, 0), (.024, .123, .205), BLACK, .009)
    box((.389, 1.224, 0), (.009, .031, .121), 0x65D8BC)
    for i in range(6):
        box((.387, 1.164, -.076 + i * .03), (.012, .017, .022), STEEL)
    for i in range(3):
        z = (i - 1) * .069
        cyl((.396, 1.068, z), .028, .035, BLACK, 'x', 12)
        box((.376, 1.08, z), (.008, .017, .006), (0x58AEFE, IVORY, RED)[i])
    box((.55, 1.36, 0), (.102, .045, .189), IRON, .008)
    box((.531, 1.43, 0), (.123, .122, .305), BLACK, .017)
    box((.467, 1.444, -.031), (.011, .073, .196), 0x3E201F)
    # Seven-segment fare: 12.50.
    for z, segments in zip((-.101, -.063, -.015, .023), ('bc', 'abdeg', 'acdfg', 'abcdef')):
        for seg, dy, dz in zip('abcdefg', (2, 1, -1, -2, -1, 1, 0), (0, 1, 1, 0, -1, -1, 0)):
            if seg in segments:
                box((.458, 1.444 + .013 * dy, z + .012 * dz),
                    (.005, .021 if dz else .005, .005 if dz else .02), 0xFF7542)
    box((.458, 1.42, -.04), (.005, .006, .006), 0xFF7542)
    for i, color in enumerate((RED, AMBER, 0x7DD696)):
        box((.462, 1.396 + .03 * i, .098), (.02, .019, .057), color, .004)
    tube([(.595, 1.41, .115), (.64, 1.378, .155), (.677, 1.33, .177)], .01, BLACK)
    # Dispatch microphone, push-to-talk switch and coiled return lead.
    box((.425, 1.131, .161), (.074, .155, .081), HOSE, .019, (0, 0, -.17))
    for i in range(4):
        box((.392 + .004 * i, 1.142 + .014 * i, .161), (.009, .006, .059), STEEL)
    box((.411, 1.117, .202), (.033, .053, .013), RED, .004)
    tube([(.418, 1.069, .161)] +
         [(.415 + .019 * cos(i * pi / 4), 1.046 - .003 * i,
           .161 + .019 * sin(i * pi / 4)) for i in range(57)] +
         [(.44, .848, .161), (.491, .854, .145), (.51, .947, .087)], .007, BLACK, 5)
    box((.072, .871, 0), (.533, .213, .185), IRON, .019)
    for x in (-.096, .055):
        cyl((x, .979, 0), .057, .012, BLACK, n=16)
        torus((x, .984, 0), .057, .007, STEEL, n=14)
    cyl((.055, 1.039, 0), .046, .125, IVORY, n=12)
    cyl((.055, 1.101, 0), .053, .018, 0x773E24, n=12)
    box((.056, 1.112, 0), (.065, .008, .024), 0x43241C, .003, (0, .32, 0))


def taxi_trim():
    part('wiper_linkage', 'rubber', False)
    for s in SIDES:
        z = .414 * s
        tube([(.986, 1.359, z - .232), (.968, 1.398, z - .17),
              (.927, 1.446, z + .025)], .013, IRON)
        tube([(.967, 1.39, z - .318), (.927, 1.43, z),
              (.897, 1.46, z + .307)], .014, BLACK)
        tube([(.958, 1.416, z - .164), (.927, 1.45, z),
              (.92, 1.455, z + .147)], .009, STEEL)
        cyl((.985, 1.343, z - .232), .029, .055, BLACK, n=8)

    for s, name in zip(SIDES, ('left', 'right')):
        part(name + '_brightwork', 'metal', False)
        box((-.115, 1.304, .933 * s), (1.995, .031, .024), SILVER, .006)
        box((-.157, 1.572, .936 * s), (.029, .516, .016), STEEL)
        tube([(-1.128, 1.322, .928 * s), (-.826, 1.805, .928 * s),
              (.401, 1.805, .928 * s), (.871, 1.333, .928 * s)], .014, SILVER)
        box((.662, 1.349, 1.057 * s), (.017, .101, .187), BLACK, .008)
        box((.65, 1.349, 1.057 * s), (.01, .081, .164), 0x9CBECB, .004)
        box((.767, 1.348, 1.175 * s), (.076, .035, .017), 0xFF9825, .008)

    part('grille_badge', 'metal', False)
    for s in SIDES:
        box((1.922, .886, s * .455), (.045, .318, .026), SILVER, .009)
        box((1.922, .895 + .164 * s, 0), (.045, .025, .93), SILVER, .009)
        box((1.91, .72, s * .826 - .02), (.046, .065, .181), 0xFF8422, .013)
    ball((1.934, .895, 0), (.028, .059, .119), SILVER)
    ball((1.946, .895, 0), (.023, .046, .105), 0x214874)
    tube([(1.97, .895, -.063), (1.97, .895, -.018), (1.97, .915, 0),
          (1.97, .895, .018), (1.97, .895, .063)], .006, IVORY)
    cyl((1.978, .914, .675), .071, .033, STEEL, 'x', 10)
    cyl((1.998, .914, .675), .049, .021, BLACK, 'x', 10)
    for t in SIDES:
        pin((2.009, .924, .675 + .021 * t), .012, 'x', COPPER)

    part('rear_finish_panel', 'metal', False)
    box((-1.888, .948, 0), (.035, .203, .611), IRON, .014)
    box((-1.907, .948, 0), (.011, .16, .556), 0xF7B63C, .005)
    for i, rows in enumerate(((7, 5, 7, 5, 7), (6, 5, 6, 5, 5), (0, 0, 7, 0, 0),
                              (5, 5, 7, 1, 1), (7, 1, 7, 4, 7), (2, 6, 2, 2, 7))):
        for j, bits in enumerate(rows):
            for k in range(3):
                if bits & (4 >> k):
                    box((-1.915, .991 - j * .022, (i - 2.5) * .076 + (k - 1) * .018),
                        (.008, .022, .018), 0x19243C)
    for s in SIDES:
        pin((-1.916, 1.001, s * .239), .011, 'x')
        box((-1.907, .963, s * .596), (.019, .129, .102), IVORY, .008)
        for i in range(4):
            box((-1.907, .956, s * (.693 + i * .058)), (.015, .129, .015), 0xFF5940)
    cyl((-1.471, 1.266, -.686), .046, .047, BLACK, n=10)
    tube([(-1.471, 1.283, -.686), (-1.58, 1.863, -.686)], .009, STEEL)
    ball((-1.58, 1.863, -.686), (.017, .021, .017), BLACK, 8)


BRONZE, GOLD, GILT, PATINA = 0x805332, 0xD19A48, 0xFFE19A, 0x38716E
OBSIDIAN, GEODE, AMETHYST, LILAC, ICE = 0x30243F, 0x513378, 0x9040D5, 0xD394FF, 0xFADEFF


def gear(x, y, z, r, teeth, phase=0):
    """Pierced bronze wheel with four spokes and a stone bearing."""
    torus((x, y, z), .84 * r, .112 * r, BRONZE, 'z', teeth)
    for a in angles(teeth, phase):
        box((x + .974 * r * cos(a), y + .974 * r * sin(a), z),
            (.203 * r, 2.5 * r / teeth, .183 * r), GOLD, rot=(0, 0, a))
    for a in angles(4, phase + .38):
        box((x + .46 * r * cos(a), y + .46 * r * sin(a), z),
            (.82 * r, .136 * r, .139 * r), GOLD, rot=(0, 0, a))
        pin((x + .64 * r * cos(a), y + .64 * r * sin(a), z + .078 * r),
            r * .058, 'z', GILT)
    cyl((x, y, z), .331 * r, .33 * r, PATINA, 'z', 10)
    cyl((x, y, z + .151 * r), .23 * r, .124 * r, GOLD, 'z', 8)
    pin((x, y, z + .228 * r), .121 * r, 'z', OBSIDIAN)


def jewel(x, y, z, r, color=LILAC):
    box((x, y, z), (r, r, .33 * r), BRONZE, r * .077, (0, 0, pi / 4))
    box((x, y, z + .156 * r), (.803 * r, .803 * r, .168 * r), GILT,
        rot=(0, 0, pi / 4))
    box((x, y, z + .251 * r), (.625 * r, .625 * r, .344 * r), color,
        .125 * r, (0, 0, pi / 4))


def golem_core():
    part('vertebral_column', 'crystal')
    cyl((0, 2.01, -.269), .114, 1.366, AMETHYST, n=6)
    for i in range(9):
        y = 1.355 + .153 * i
        r = .164 + .032 * cos(i * .88)
        cyl((0, y, -.269), r, .113, (GEODE, OBSIDIAN, PATINA)[i % 3], 'y', 8, .022)
        cyl((0, y + .044, -.269), r + .009, .024, GOLD, n=8)
        for s in SIDES:
            tube([(s * .151, y, -.281), (s * (r + .079), y + .057, -.347),
                  (s * (r + .107), y + .098, -.322)], .039, GEODE, 5)
    for a in angles(3):
        tube([(.132 * cos(a + i * .363), 1.351 + i * .053,
               -.269 + .132 * sin(a + i * .363)) for i in range(24)], .016, LILAC)

    part('lunar_drive', 'metal')
    cyl((0, 1.463, -.124), .155, .877, PATINA, 'x', 10)
    for s in SIDES:
        cyl((.331 * s, 1.463, -.124), .184, .078, BRONZE, 'x', 10, .012)
        tube([(s * .415, 1.443, -.152), (s * .509, 1.607, .074),
              (s * .34, 1.729, .202), (s * .095, 1.73, .237)], .05, GOLD, 6)
        gear(.319 * s, 1.542, .184, .117, 12, .21)
    cyl((0, 1.502, .058), .094, .313, OBSIDIAN, 'z', 8)
    gear(0, 1.502, .184, .207, 22)
    jewel(0, 1.502, .25, .115)

    part('eclipse_heart', 'crystal')
    # Cut hexagonal amethyst surrounded by two intersecting ecliptic rings.
    center = (0, 2.087, .105)
    cyl(center, .239, .58, AMETHYST, n=6, bevel=.151)
    cyl((0, 2.087, .255), .159, .258, LILAC, 'z', 6, .076)
    cyl((0, 2.087, .371), .089, .078, ICE, 'z', 6, .029)
    for s in SIDES:
        torus(center, .31, .021, GOLD if s > 0 else PATINA, 'y', 26, (.38, 0, s * .65))
        cyl((0, 2.087 + .26 * s, .105), .116, .081, BRONZE, n=8, bevel=.013)
        cyl((0, 2.087 + .305 * s, .105), .083, .045, GILT, n=8)
        for a in angles(6):
            tube([(.081 * cos(a), 2.087 + s * .259, .105 + .081 * sin(a)),
                  (.225 * cos(a), 2.087 + s * .121, .105 + .225 * sin(a)),
                  (.225 * cos(a), 2.087, .105 + .225 * sin(a))], .009, 0xE8B1FF, 5)

    part('solar_aperture', 'metal')
    torus((0, 2.087, .435), .325, .048, PATINA, 'z', 24)
    torus((0, 2.087, .48), .311, .018, GOLD, 'z', 24)
    for i, a in enumerate(angles(24)):
        major = i % 3 == 0
        box((.32 * cos(a), 2.087 + .32 * sin(a), .487),
            (.127 if major else .068, .035 if major else .014, .027),
            GILT if major else GOLD, rot=(0, 0, a))
        if major:
            pin((.354 * cos(a), 2.087 + .354 * sin(a), .505), .021, 'z', GEODE)
    for s in SIDES:
        gear(s * .506, 2.159, .373, .149, 16, s * .112)
        cyl((s * .506, 2.159, .215), .053, .309, GOLD, 'z', 8)
    for s in SIDES:
        part_name = 'west' if s < 0 else 'east'
        part(part_name + '_ribs', 'crystal')
        for i in range(4):
            y = 1.811 + .184 * i
            r = (.486, .637, .715, .65)[i]
            rib = [(.071, y + .13, -.304), (.69 * r, y + .075, -.387),
                   (r, y, -.205), (r, y - .048, .039), (.81 * r, y - .063, .241),
                   (.303, y - .017, .33)]
            tube([(s * x, h, z) for x, h, z in rib], .068, (GEODE, AMETHYST)[i % 2], 6)
            tube([(s * (x + .027), h + .057, z) for x, h, z in rib], .013, LILAC, 5)
            cyl((s * r, y - .026, -.072), .079, .067, BRONZE, 'z', 8)
            cyl((s * r, y - .029, -.049), .082, .016, GOLD, 'z', 8)
        tube([(s * .088, 2.463, -.201), (s * .489, 2.458, -.085),
              (s * .879, 2.321, -.037), (s * 1.11, 2.308, -.025)], .098, PATINA, 8)


def golem_head():
    part('oracle_skull', 'stone')
    cyl((0, 2.577, .01), .174, .295, GEODE, n=8)
    for y in (2.48, 2.562, 2.644):
        cyl((0, y, .01), .196, .031, GOLD, n=10)
    box((0, 2.887, .115), (.636, .51, .493), OBSIDIAN, .107)
    for s in SIDES:
        cyl((.324 * s, 2.893, .12), .184, .117, BRONZE, 'x', 10, .024)
        cyl((.387 * s, 2.893, .12), .138, .036, PATINA, 'x', 10)
        pin((.414 * s, 2.893, .12), .081, 'x', GOLD)
        tube([(s * .293, 2.874, .184), (s * .238, 2.667, .357),
              (s * .133, 2.582, .448), (0, 2.582, .448)], .052, BRONZE, 6)
        for i in range(3):
            x = (.037 + i * .069) * s
            cyl((x, 2.656, .45 - i * .014), .03, .126, 0xC8BBA2, n=6, bevel=.009)
    gear(0, 3.018, .377, .132, 14)
    part('scrying_lenses', 'crystal')
    cyl((0, 2.818, .329), .048, .477, GOLD, 'x', 8)
    for s in SIDES:
        x = .203 * s
        for z, r, length, color in ((.373, .133, .163, PATINA), (.452, .125, .052, GOLD),
                                    (.481, .107, .039, OBSIDIAN), (.511, .084, .055, AMETHYST)):
            cyl((x, 2.818, z), r, length, color, 'z', 12, .008)
        ball((x, 2.818, .531), (.071, .071, .051), LILAC, 10)
        box((x, 2.818, .579), (.021, .083, .024), ICE, .009, (0, 0, s * .225))
        tube([(x, 2.847, .343), (s * .361, 2.981, .32), (s * .236, 3.095, .075),
              (.05 * s, 3.113, .06)], .024, GOLD)


def golem_limbs(s, name):
    part(name + '_leg', 'crystal')
    for x, y, z, r in ((.37, 1.381, -.118, .162), (.478, .926, -.072, .167),
                       (.525, .49, .009, .119)):
        cyl((x * s, y, z), r, .303, BRONZE, 'x', 10, .035)
        for t in SIDES:
            cyl((x * s + t * .154, y, z), r * .742, .046, PATINA, 'x', 8)
            pin((x * s + .18 * t, y, z), .061, 'x', GOLD)
    gear(.478 * s, .926, .104, .134, 14)
    for t in SIDES:
        tube([((.37 + t * .085) * s, 1.399, -.111), ((.478 + t * .09) * s, .925, -.073),
              ((.525 + t * .073) * s, .45, .008)], .069, GEODE if t < 0 else AMETHYST, 6)
    for x, y, z in ((.426, 1.155, -.094), (.501, .712, -.031)):
        cyl((s * x, y, z), .176, .078, BRONZE, n=8, bevel=.014)
        cyl((s * x, y, z), .181, .027, GOLD, n=8)
        jewel(s * x, y, z + .168, .112)
    for i in (-1, 0, 1):
        x = s * (.547 + .191 * i)
        tube([(s * .525, .49, 0), (x, .422, .257), (x, .407, .555 - i * .026)],
             .067, GEODE, 6)
        cyl((x, .407, .524 - i * .026), .082, .081, GOLD, 'z', 8)

    part(name + '_shoulder', 'metal')
    x = 1.14 * s
    ball((x, 2.289, -.021), (.29, .283, .279), PATINA)
    torus((x, 2.289, -.021), .274, .029, GOLD, 'x', 16)
    gear(x, 2.289, .246, .245, 24)
    jewel(x, 2.289, .318, .145)
    for t in SIDES:
        tube([(s * (1.111 + t * .104), 2.327, -.059),
              (s * (1.299 + t * .123), 1.94, .077),
              (s * (1.389 + t * .115), 1.694, .255)], .078,
             AMETHYST if t > 0 else GEODE, 6)
    cyl((1.377 * s, 1.701, .252), .176, .427, BRONZE, 'x', 10, .019)
    pin((1.612 * s, 1.701, .252), .104, 'x', GOLD)
    part(name + '_gauntlet', 'crystal')
    for i in (-1, 0, 1):
        x = s * (1.35 + .201 * i)
        z = .839 - i * .036
        tube([(s * (1.377 + .107 * i), 1.711, .257),
              (s * (1.402 + .12 * i), 1.444, .431), (x, 1.168, .671),
              (x, 1.107, z), (x, .96, z + .021)], .065, (GEODE, AMETHYST, GEODE)[i + 1])
        cyl((x, 1.09, z), .083, .079, GOLD, 'x', 8)
        pin((x, 1.093, z + .095), .046, 'z', LILAC)
    for y, z, r, color in ((1.481, .415, .233, BRONZE), (1.457, .43, .246, GILT),
                            (1.309, .521, .226, PATINA)):
        cyl((s * 1.393, y, z), r, .071 if color != GILT else .021,
            color, 'y', 8, rot=(-.546, 0, 0))
    jewel(s * 1.393, 1.466, .655, .161)


def golem_trim():
    part('zodiac_plinth', 'metal', False)
    # Match the ten planar faces of the base; leave the lip exposed.
    for i, a in enumerate(angles(10, pi / 10)):
        for y, width in ((.061, .856), (.163, .877)):
            box((1.411 * sin(a), y, 1.411 * cos(a)), (width, .018, .046),
                BRONZE, rot=(0, a, 0))
        for j in range(-3, 4):
            x = j * .108
            box((x * cos(a) + 1.418 * sin(a), .111, 1.418 * cos(a) - x * sin(a)),
                (.047, .084 if not j else .047, .043), LILAC if not j else GOLD,
                rot=(0, a, 0))

    part('crown_seal', 'metal', False)
    jewel(0, 3.132, .687, .168)
    for s in SIDES:
        tube([(0, 3.093, .711), (.152 * s, 3.192, .7),
              (.308 * s, 3.131, .702), (.451 * s, 3.187, .677)], .022, GOLD)
        pin((s * .305, 3.137, .713), .037, 'z', PATINA)

    part('heart_bezel', 'metal', False)
    for i, a in enumerate(angles(8, pi / 8)):
        x, y = .359 * cos(a), 2.087 + .359 * sin(a)
        box((x, y, .749), (.11, .087, .077), BRONZE, .013, (0, 0, a))
        pin((x, y, .79), .034, 'z', GILT)
        pin((x, y, .809), .017, 'z', GEODE)

    for s, name in zip(SIDES, ('west', 'east')):
        part(name + '_pauldron', 'metal', False)
        x = s * 1.208
        jewel(x, 2.183, .554, .139)
        for t in SIDES:
            tube([(x, 2.171, .574), (x + .24 * t, 2.209 - s * t * .057, .565 - s * t * .03),
                  (x + .344 * t, 2.294 - s * t * .072, .525 - s * t * .04)], .024, BRONZE)
            pin((x + t * .24, 2.209 - s * t * .057, .589 - s * t * .03), .029, 'z', GOLD)
        cyl((s * 1.584, 2.285, -.085), .191, .106, PATINA, 'x', 8, .013)
        cyl((s * 1.637, 2.285, -.085), .156, .039, BRONZE, 'x', 8)
        torus((s * 1.661, 2.285, -.085), .117, .018, GOLD, 'x', 8)
        pin((s * 1.661, 2.285, -.085), .074, 'x', LILAC)


CYAN, BLUE, WHITE, ORANGE = 0x52EFFF, 0x196995, 0xEBFDFF, 0xEF7822


def radial(a, r, y, offset=0):
    return (r * sin(a) + offset * cos(a), y, r * cos(a) - offset * sin(a))


def reactor_heart():
    part('flux_column', 'crystal')
    cyl((0, 1.75, 0), .113, 1.814, BLUE, n=12)
    for a in angles(6):
        cyl(radial(a, .111, 1.75), .023, 1.717, CYAN, n=6)
    for i in range(6):
        y = 1.03 + i * .288
        cyl((0, y, 0), .148, .209, 0x783825, n=16)
        for j in range(-2, 3):
            cyl((0, y + j * .04, 0), .158, .031, 0xDE8549 if j else AMBER, n=16)
        cyl((0, y + .109, 0), .166, .021, SILVER, n=16)

    part('torus_chamber', 'crystal')
    torus((0, 1.75, 0), .327, .131, BLUE, n=28)
    for i, color in enumerate((SILVER, CYAN, WHITE, CYAN, SILVER)):
        h = .055 * (i - 2)
        torus((0, 1.75 + h, 0), .327 + (.13 ** 2 - h ** 2) ** .5, .022, color, n=24)
    for s, name in zip(SIDES, ('aft', 'front')):
        part(name + '_field_coils', 'metal')
        for a in angles(12, pi / 12):
            if s * cos(a) < 0:
                continue
            loop = [(.205, -.157), (.205, .157), (.257, .222), (.368, .23),
                    (.474, .18), (.524, .086), (.524, -.086), (.474, -.18),
                    (.368, -.23), (.257, -.222)]
            tube([radial(a, r, 1.75 + h) for r, h in loop], .038, COPPER, 8, True)
            for t in SIDES:
                box(radial(a, .346, 1.75 + t * .23), (.106, .101, .079),
                    IRON, .011, (0, a, 0))
                pin(radial(a, .346, 1.75 + t * .285), .024)
            box(radial(a, .528, 1.75), (.092, .109, .082), STEEL, .012, (0, a, 0))
            box(radial(a, .574, 1.75), (.048, .07, .013), AMBER, rot=(0, a, 0))


def reactor_end(s, name):
    # All of the inductor fits inside the stock .492-radius plasma shaft.
    part(name + '_inductor', 'metal')
    for d, r, h, color in ((.36, .308, .093, STEEL), (.435, .346, .064, IRON),
                           (.592, .277, .271, HOSE), (.743, .381, .073, SILVER),
                           (.811, .409, .079, IRON), (.876, .358, .066, COPPER)):
        cyl((0, 1.75 + s * d, 0), r, h, color, n=16, bevel=.009)
    for i in range(5):
        cyl((0, 1.75 + s * (.476 + i * .052), 0), .305, .036,
            COPPER if i % 2 else 0xE09457, n=20)
    for i, a in enumerate(angles(8)):
        cyl(radial(a, .346, 1.75 + s * .585), .027, .363, SILVER, n=8)
        cyl(radial(a, .346, 1.75 + s * .448), .047, .083, STEEL, n=6)
        box(radial(a, .394, 1.75 + s * .597), (.067, .239, .059), IRON,
            .012, (0, a, 0))
        box(radial(a, .426, 1.75 + s * .597), (.028, .151, .012),
            CYAN if i % 2 else IVORY, rot=(0, a, 0))

    y = 1.75 + s * 1.324
    part(name + '_turbopump', 'metal')
    cyl((0, y - .048 * s, 0), .444, .389, IRON, n=20, bevel=.018)
    cyl((0, y + .159 * s, 0), .518, .075, STEEL, n=24)
    cyl((0, y + .203 * s, 0), .414, .027, BLACK, n=24)
    cyl((0, y + .246 * s, 0), .141, .126, SILVER, n=12, bevel=.02)
    pin((0, y + .304 * s, 0), .076, color=IRON)
    for a in angles(16):
        box(radial(a, .261, y + .256 * s), (.066, .043, .282), STEEL,
            rot=(0, a + .317, 0))
        pin(radial(a, .465, y + .204 * s), .024, color=IRON)
    for d, r, h, color in ((.237, .493, .056, STEEL), (.291, .364, .064, BLUE),
                           (.362, .426, .094, IRON), (.413, .39, .026, CYAN)):
        cyl((0, y - s * d, 0), r, h, color, n=20)
    for a in angles(8):
        box(radial(a, .363, y - s * .295), (.082, .076, .111), SILVER, rot=(0, a, 0))

    part(name + '_coolant_header', 'metal')
    for r, d, color in ((.612, .082, COPPER), (.823, -.079, STEEL),
                        (1.107, -.112, BLUE), (1.196, .119, COPPER)):
        torus((0, y + d * s, 0), r, .058, color, n=24)
    for i, a in enumerate(angles(12)):
        box(radial(a, .882, y + .043 * s), (.268, .224, .337), IRON, .027, (0, a, 0))
        box(radial(a, .882, y + .163 * s), (.227, .039, .298), STEEL, .008, (0, a, 0))
        for j in range(4):
            box(radial(a, .786 + j * .063, y + .189 * s), (.168, .018, .031),
                0xC06B3B if i % 2 else HOSE, rot=(0, a, 0))
        tube([radial(a, r, y + s * d) for r, d in
              ((.414, .026), (.534, .026), (.609, .081), (.741, .081))], .039, STEEL)
        cyl(radial(a, 1.144, y), .053, .311, SILVER, n=8)
        cyl(radial(a, 1.144, y + .032 * s), .082, .061, IRON, n=8)
        pin(radial(a, 1.144, y + .167 * s), .039, color=AMBER)

    part(name + '_busbars', 'metal')
    for a in angles(8, pi / 8):
        for t in SIDES:
            tube([radial(a, r, y - s * d, t * dx) for r, d, dx in (
                (.407, .342, .065), (.564, .342, .065), (.684, .264, .121),
                (.967, .264, .121), (1.095, .183, .127), (1.171, .14, .127))],
                .029, ORANGE if t > 0 else HOSE, 6)
        box(radial(a, .814, y - .274 * s), (.343, .077, .076), STEEL, .009, (0, a, 0))
        for t in SIDES:
            pin(radial(a, .814, y - .321 * s, .113 * t), .026, color=IRON)
        box(radial(a, .968, y - .175 * s), (.146, .228, .137), BLUE, .014, (0, a, 0))
        box(radial(a, .968, y - .295 * s), (.105, .022, .076), CYAN, rot=(0, a, 0))


def reactor_valve(s, name):
    part(name + '_service_valve', 'metal', False)
    x, z = -.442 * s, 1.264 * s
    # Offset riser between the diagonal guards and the open viewing port.
    tube([(x, .61, 1.189 * s), (x, .736, 1.189 * s), (x, .832, z),
          (x, 1.91, z), (x, 2.113, 1.201 * s), (x, 2.206, 1.118 * s),
          (x, 2.283, 1.095 * s), (x, 2.891, 1.095 * s)], .059, 0xAF6A43, 10)
    for y, depth in ((.918, z), (1.423, z), (2.532, 1.095 * s)):
        cyl((x, y, depth), .103, .078, STEEL, n=12)
        cyl((x, y, depth), .107, .022, IRON, n=12)
        for a in angles(6):
            pin((x + .079 * sin(a), y + .045, depth + .079 * cos(a)), .012)
    ball((x, 1.17, z), (.136, .15, .116), 0x93633C)
    for depth, r, h, color in ((1.372, .101, .096, STEEL), (1.433, .071, .061, IRON),
                               (1.488, .034, .087, SILVER)):
        cyl((x, 1.17, depth * s), r, h, color, 'z', 10)
    torus((x, 1.17, 1.533 * s), .166, .022, RED, 'z', 20)
    for a in angles(5, .42):
        tube([(x, 1.17, 1.507 * s), (x + .165 * cos(a), 1.17 + .165 * sin(a), 1.533 * s)],
             .014, RED)
    pin((x, 1.17, 1.541 * s), .044, 'z')
    # Pressure dial with separate scale, warning sector and pointer.
    for depth, r, h, color in ((1.335, .058, .143, GOLD), (1.422, .151, .089, HOSE),
                               (1.463, .14, .025, SILVER), (1.479, .122, .013, IVORY)):
        cyl((x, 1.736, depth * s), r, h, color, 'z', 20)
    for i in range(19):
        a = (i - 9) * .254
        box((x + .097 * sin(a), 1.736 + .097 * cos(a), 1.489 * s),
            (.008, .03 if i % 3 == 0 else .014, .006), RED if i > 14 else BLACK, rot=(0, 0, -a))
    tube([(x - .017 * s, 1.716, 1.498 * s), (x + .063 * s, 1.809, 1.498 * s)], .007, RED)
    pin((x, 1.736, 1.502 * s), .016, 'z', IRON)
    box((x, 1.688, 1.49 * s), (.067, .013, .009), STEEL)


def reactor_wiring(s, name):
    part(name + '_feeds', 'rubber', False)
    # Cables drape along the sides, clear of the existing vertical glass rods.
    for i, color in enumerate((HOSE, ORANGE, SILVER, HOSE)):
        z = (.279 + .068 * i) * s
        tube([(1.238 * s, .6, z), (1.238 * s, .808, z), (1.321 * s, 1.036, z),
              ((1.38 + .017 * i) * s, 1.278 + .025 * i, z),
              (1.361 * s, 1.565, z + .05 * s), (1.26 * s, 1.842, z + .096 * s),
              (1.199 * s, 2.035, z + .096 * s), (1.198 * s, 2.393, z),
              (1.238 * s, 2.658, z), (1.238 * s, 2.899, z)], .026, color)
        for y in (.765, 2.731):
            cyl((1.238 * s, y, z), .033, .138, STEEL, n=8)
    for x, y, z in ((1.238, .831, .381), (1.358, 1.568, .433), (1.238, 2.66, .381)):
        box((x * s, y, z * s), (.108, .064, .324), IRON, .014)
        for t in SIDES:
            pin(((x + .058) * s, y, z * s + .119 * t), .017, 'x')
    box((1.205 * s, 2.263, .405 * s), (.136, .253, .341), HOSE, .028)
    box((1.277 * s, 2.263, .405 * s), (.026, .189, .294), STEEL, .012)
    for i in range(4):
        box((1.295 * s, 2.266, (.306 + .065 * i) * s), (.021, .117, .039),
            AMBER if i == 3 else CYAN, .005)


def reactor_trim():
    part('hatch_impeller', 'metal', False)
    cyl((0, 3.587, 0), .407, .037, IRON, n=24, bevel=.009)
    cyl((0, 3.607, 0), .362, .018, BLACK, n=24)
    for a in angles(12):
        box(radial(a, .206, 3.627), (.088, .023, .283), STEEL, rot=(0, a + .377, 0))
    for r in (.145, .245, .356):
        torus((0, 3.654, 0), r, .012, IRON, n=24)
    for a in angles(6):
        box(radial(a, .215, 3.663), (.028, .017, .354), IRON, rot=(0, a, 0))
        pin(radial(a, .379, 3.671), .023)
    cyl((0, 3.655, 0), .098, .076, IRON, n=12)
    pin((0, 3.699, 0), .049, color=AMBER)
    for s, name in zip(SIDES, ('fore', 'aft')):
        reactor_valve(s, name)
        reactor_wiring(s, name)


def build(index):
    if index == 7:
        taxi_drive()
        taxi_engine()
        taxi_seats()
        taxi_dash()
        taxi_trim()
    elif index == 8:
        golem_core()
        golem_head()
        for s, name in zip(SIDES, ('west', 'east')):
            golem_limbs(s, name)
        golem_trim()
    elif index == 9:
        reactor_heart()
        for s, name in zip(SIDES, ('lower', 'upper')):
            reactor_end(s, name)
        reactor_trim()
    else:
        raise ValueError(f'Unsupported target: {index}')
