"""Breakaway assemblies for the Meridian set, VOLT vendor and Nova Rush cabinet.

Dimensions are in final, floor-centred world units (Y up, player at +Z).
"""
from math import cos, sin, pi, tau

from kit import part, box, cyl, tube, ball, torus


INK, RUBBER, GUN, IRON = 0x141722, 0x282831, 0x39424E, 0x596471
ZINC, STEEL, NICKEL = 0x899697, 0xB9C7C9, 0xE0EBE7
BRASS, GOLD, COPPER, ENAMEL = 0xB68A48, 0xEDC378, 0xC16B3B, 0xEB9147
IVORY, PAPER, AMBER, RED = 0xE6D4A4, 0xFFF0CD, 0xFFB21C, 0xDF362E
NAVY, BLUE, JADE, PCB = 0x254560, 0x398AD5, 0x27B090, 0x1E695A
PINK, CYAN = 0xFF367F, 0x39E4ED
SIDES = (-1, 1)
WIRE = (RED, AMBER, JADE, BLUE, IVORY, RUBBER)


def _screw(x, y, z, r=.017, metal=STEEL):
    cyl((x, y, z), r, .009, metal, 'z', 10)
    box((x, y, z + .005), (r * 1.4, r * .29, .003), INK, rot=(0, 0, .67))


def _lock(x, y, z):
    cyl((x, y, z), .063, .025, GUN, 'z')
    cyl((x, y, z + .014), .054, .025, STEEL, 'z', bevel=.005)
    cyl((x, y, z + .028), .036, .006, BRASS, 'z')
    box((x, y, z + .032), (.011, .049, .006), INK)
    box((x + .006, y - .009, z + .033), (.016, .009, .006), INK)


def _outline(w, h, r):
    # Rounded rectangle, half extents w,h. Also used for the degaussing coil.
    for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for j in range(5):
            a = i * pi / 2 + j * pi / 8
            yield sx * (w - r) + r * cos(a), sy * (h - r) + r * sin(a)


def _loom(path, count, radius=.009, axis=0):
    for i in range(count):
        shift = (i - (count - 1) / 2) * radius * 2.04
        tube([(x + (axis == 0) * shift, y + (axis == 1) * shift,
               z + (axis == 2) * shift) for x, y, z in path], radius, WIRE[i % 6])


def _electrolytic(x, y, z, r, height, color=NAVY):
    cyl((x, y + height / 2, z), r, height, color, n=12)
    cyl((x, y + height, z), .89 * r, .009, STEEL, n=12)
    box((x, y + height * .51, z + r * .987), (r * .42, height * .88, .005), 0x91B1B9)
    for a in (.78, -.78):
        box((x, y + height + .005, z), (r * 1.26, .002, r * .09), IRON, rot=(0, a, 0))


def _speaker(x, y, z, r):
    """Stamped basket, paper cone and ferrite magnet, facing the grille."""
    cyl((x, y, z - .68*r), .56*r, .44*r, GUN, 'z', 20)
    cyl((x, y, z - .88*r), .47*r, .095*r, ZINC, 'z')
    for i in range(6):
        a = i * tau / 6
        tube([(x + r*d*cos(a), y + r*d*sin(a), z - r*b)
              for d, b in ((.40, .55), (.60, .45), (.94, .12))], .064*r, STEEL)
    cyl((x, y, z - .085*r), r, .10*r, IRON, 'z', 24)
    cyl((x, y, z - .03*r), .83*r, .064*r, 0x423A36, 'z', 24)
    torus((x, y, z), .78*r, .091*r, RUBBER, 'z')
    torus((x, y, z), .52*r, .018*r, 0x746151, 'z', 18)
    ball((x, y, z), (.31*r, .31*r, .18*r), INK)
    for s in SIDES:
        for t in SIDES:
            box((x + s*.69*r, y + t*.69*r, z - .11*r), (.31*r, .31*r, .16*r), ZINC)
            _screw(x + s*.73*r, y + t*.73*r, z - .027*r, r*.074, GUN)


def _lamp(x, y, z, width):
    box((x, y, z - .126), (width, .28, .043), 0x9AA9AC, .014)
    for s in SIDES:
        box((x, y + s*.132, z - .075), (width, .018, .123), NICKEL, rot=(s * .38, 0, 0))
        u = x + s*(width/2 - .056)
        box((u, y, z - .035), (.089, .16, .18), IVORY, .018)
        cyl((u - s*.054, y, z), .06, .052, ZINC, 'x')
    cyl((x, y, z), .051, width - .24, 0xDBFAFF, 'x')
    box((x, y + .019, z + .048), (width - .27, .014, .005), 0xFFFFFF)


def _crt(arcade):
    """Short-neck colour tube. Depth t runs from the panel to the socket."""
    if arcade:
        cx, cy, cz, w, h, depth, angle = 0, 2.282, .275, 1.00, .552, 1.18, -.383
    else:
        cx, cy, cz, w, h, depth, angle = -.239, 2.0203, .694, .889, .602, 1.555, 0
    rotation = (angle, 0, 0)

    def p(x, y, t):
        return (cx + x, cy + y*cos(angle) + depth*t*sin(angle),
                cz + y*sin(angle) - depth*t*cos(angle))

    def disc(t, radius, length, color, n=24):
        cyl(p(0, 0, t), radius, length, color, 'z', n, rot=rotation)

    part('mask_and_tension_band', 'metal')
    box(p(0, 0, .061), (2*w, 2*h, .118*depth), 0x56656C, .067, rotation)
    box(p(0, 0, .024), (1.94*w, 1.91*h, .047*depth), 0x263542, .024, rotation)
    for i in range(-16, 17):
        box(p(0, i*h*.055, 0), ((1.88 - .09*(i/16)**6)*w, .009, .004), 0x435259, rot=rotation)
    for t, color in ((.018, STEEL), (.092, ZINC)):
        tube([p(x, y, t) for x, y in _outline(w-.006, h-.006, .09)], .018, color, closed=True)
    for s in SIDES:
        for t in SIDES:
            x, y = s*(w-.012), t*(h-.016)
            box(p(x, y, .069), (.118, .113, .043), ZINC, .015, rotation)
            cyl(p(x, y, .049), .031, .039, BRASS, 'z', 6, rot=rotation)

    part('graphite_glass_funnel', 'glass')
    # Thick faceplate, dark conductive coating and narrowing bell.
    box(p(0, 0, .151), (1.956*w, 1.954*h, .161*depth), 0x445054, .089, rotation)
    ball(p(0, 0, .279), (.916*w, .918*h, .259*depth), 0x485357, 28)
    ball(p(0, 0, .387), (.739*w, .773*h, .216*depth), 0x465155, 26)
    ball(p(0, 0, .49), (.513*w, .607*h, .164*depth), 0x424D51, 22)
    tube([p(x, y, .226) for x, y in _outline(.902*w, .89*h, .21)], .032, RUBBER, 8, True)
    for s in SIDES:
        for t in SIDES:
            box(p(s*w*.63, t*h*.885, .228), (.082, .082, .092), IVORY, .012, rotation)
            tube([p(s*w*.91, t*h*.82, .17), p(s*w*.58, t*h*.64, .425),
                  p(s*w*.29, t*h*.30, .619)], .009, STEEL)
    anode = p(.258, h*.805, .364)
    ball(anode, (.116, .065, .109), 0x702F29, 16)
    ball(p(.258, h*.855, .372), (.069, .059, .076), 0xB63A28)

    part('deflection_yoke', 'metal')
    disc(.601, .307, .077, IVORY)
    disc(.64, .269, .092, 0x7C3A20)
    disc(.688, .219, .126, RUBBER)
    disc(.739, .177, .063, IVORY)
    for i in range(16):
        a = tau*i/16
        # Bundled saddle windings with four insulating separators.
        def winding(delta, radius, t):
            return p(radius*cos(a + delta), radius*sin(a + delta), t)

        tube([winding(da, radius, t) for da, radius, t in
              ((-.104, .272, .598), (-.104, .295, .627), (-.086, .216, .704),
               (-.072, .173, .746), (0, .157, .761), (.079, .173, .746),
               (.096, .216, .704), (.102, .295, .627), (.102, .272, .598))],
             .019, (ENAMEL, COPPER, 0xEDAE67, COPPER)[i % 4])
        if not i % 4:
            tube([winding(.194, .302, .6), winding(.194, .319, .632),
                  winding(.194, .196, .753)], .022, IVORY)
    for t, r, c in ((.624, .308, 0xC87338), (.656, .265, ENAMEL), (.70, .229, BRASS),
                    (.763, .171, IVORY), (.786, .128, STEEL)):
        torus(p(0, 0, t), r, .014, c, 'z', 24, rotation)
    box(p(0, -.173, .733), (.219, .066, .096), PCB, .009, rotation)
    for i in range(5):
        cyl(p(.041*(i-2), -.209, .733), .01, .045, GOLD, 'y', 8, rot=rotation)

    part('electron_gun_and_rgb_socket', 'glass')
    disc(.828, .091, .276*depth, 0x6F9194)
    for j in range(4):
        t = .799 + .023*j
        disc(t, .124, .019, (RUBBER, IRON)[j % 2])
        a = .43*j + .51
        box(p(.128*cos(a), .128*sin(a), t), (.091, .038, .017), 0x947051, rot=(angle, 0, a))
    disc(.918, .088, .065, NICKEL)
    disc(.949, .123, .049, IVORY)
    box(p(0, 0, .982), (.484, .347, .028), 0x27816A, .009, rotation)
    disc(.999, .106, .03, 0xBBA97A)
    for i in range(10):
        a = tau*i/10
        cyl(p(.082*cos(a), .082*sin(a), 1.013), .012, .017, STEEL, 'z', 8, rot=rotation)
    for s in SIDES:
        for i, color in enumerate((RED, JADE, BLUE)):
            box(p(s*.177, .106*(i-1), 1.005), (.079, .054, .052), RUBBER, .006, rotation)
            box(p(s*.177, .106*(i-1), 1.026), (.054, .021, .009), color, rot=rotation)
            for dy in (-.018, .018):
                box(p(s*.119, .106*(i-1) + dy, .994), (.044, .008, .009), GOLD, rot=rotation)
    return anode, p(0, -.208, .733), p(0, -.156, .99)


def _flyback(x, y, z, anode, high):
    """Line transformer, focus trim pots, ferrite return and anode lead."""
    box((x, y+.15, z), (.27, .305, .236), RUBBER, .032)
    cyl((x, y+.206, z), .147, .302, GUN, n=18)
    for i in range(5):
        cyl((x, y+.109+i*.043, z), .15, .013, INK)
    for i in range(2):
        cyl((x, y+.124+i*.118, z+.149), .047, .071, 0x813829, 'z', 12)
        _screw(x, y+.124+i*.118, z+.186, .031, IVORY)
    box((x+.173, y+.201, z), (.081, .366, .092), INK, .009)
    box((x+.088, y+.369, z), (.247, .058, .092), INK)
    cyl((x, y+.418, z), .047, .091, RED, n=12)
    ax, ay, az = anode
    tube([(x, y+.44, z), (x, high-.234, z+.027), (x-.038, high-.083, z+.082),
          (x-.13, high-.01, z+.18), (x-.27, high, z+.23), (ax+.154, high-.024, az-.072),
          (ax+.055, ay+.091, az-.022), anode], .023, RED, 8)


def _power_block(x, y, z):
    box((x, y+.016, z), (.553, .032, .423), ZINC, .009)
    box((x, y+.206, z), (.431, .337, .236), IRON, .012)
    for s in SIDES:
        box((x, y+.20, z+s*.136), (.279, .262, .127), 0xC47824, .033)
        for i in range(-4, 5):
            box((x, y+.20+i*.023, z+s*.197), (.244, .012, .018), GOLD if i % 3 else ENAMEL)
        for t in SIDES:
            cyl((x+s*.237, y+.036, z+t*.167), .022, .025, BRASS, n=6)
            cyl((x+s*.186, y+.209, z+t*.085), .013, .367, STEEL, n=8)
        box((x+.149*s, y+.377, z), (.042, .021, .275), ZINC)
    box((x, y+.38, z), (.208, .012, .112), IVORY)
    for i in range(3):
        box((x-.016, y+.387, z-.028+i*.025), (.137-.021*i, .003, .01), GUN)


def _television():
    anode, yoke, rgb = _crt(False)
    part('phenolic_mainboard', 'metal')
    box((0, 1.379, -.264), (2.176, .042, 1.098), 0x966434, .012)
    for s in SIDES:
        box((s*1.042, 1.344, -.242), (.075, .056, 1.177), ZINC)
        for t in SIDES:
            cyl((s*1.042, 1.407, -.246+t*.475), .024, .017, STEEL, n=6)
    for i in range(10):
        x = -.387 + i*.085
        box((x, 1.402, -.383), (.009, .005, .765), 0xC19150)
        box((x, 1.355, -.324), (.016, .007, .867), 0xC28747)
        _electrolytic(x, 1.401, -.685 + (i % 3)*.039, .033, .102+.026*(i % 4), (NAVY, RUBBER, 0x853B29)[i % 3])
        for j in range(2):
            z = -.397 + .179*j + .024*(i % 2)
            cyl((x, 1.441, z), .019, .094, IVORY, 'z', 8)
            tube([(x, 1.403, z-.063), (x, 1.441, z-.063),
                  (x, 1.441, z+.063), (x, 1.403, z+.063)], .006, STEEL, 4)
            for k in range(3):
                cyl((x, 1.441, z-.026+k*.019), .02, .009, WIRE[(i+k) % 6], 'z', 8)
    for x in (-.873, -.61, .571, .84):
        box((x, 1.456, -.028), (.197, .112, .107), ZINC, .012)
        cyl((x, 1.516, -.028), .034, .011, INK, n=10)
        for i in range(4):
            box((x-.065+i*.046, 1.459, .031), (.021, .069, .012), IVORY)
    part('mains_transformer', 'metal')
    _power_block(-.791, 1.4, -.494)
    for x in (-1.001, -.85, -.697):
        _electrolytic(x, 1.403, -.164, .062, .257, 0x274664)
    part('line_output_stage', 'metal')
    _flyback(.78, 1.4, -.517, anode, 2.654)
    box((.681, 1.54, -.258), (.381, .272, .027), STEEL)
    for i in range(9):
        box((.505+.044*i, 1.54, -.213), (.016, .276, .085), ZINC)
    part('channel_tuners', 'metal')
    for y in (2.2003, 2.5223):
        box((.969, y, .301), (.343, .273, .45), ZINC, .022)
        for i in range(6):
            box((.969, y+.137, .124+i*.065), (.294, .018, .024), STEEL)
            cyl((1.141, y, .124+i*.065), .029, .016, GUN, 'x', 10)
        cyl((.969, y, .549), .107, .092, BRASS, 'z')
        cyl((.969, y, .638), .047, .177, STEEL, 'z', 10)
        for s in SIDES:
            _screw(.969+s*.128, y+.099, .529)
    _loom([(.969, 2.223, .092), (1.041, 2.108, -.046), (1.087, 1.667, -.162),
           (.986, 1.409, -.161)], 3)
    part('radio_speaker', 'fabric')
    _speaker(.968, 1.672, .682, .191)
    _loom([(.961, 1.655, .533), (1.061, 1.501, .363), (1.00, 1.424, .209)], 2)
    part('sweep_harness', 'rubber')
    _loom([rgb, (-.24, 1.75, -.876), (.103, 1.715, -.846), (.336, 1.568, -.767),
           (.394, 1.424, -.478)], 6, .011, 1)
    _loom([yoke, (-.287, 1.733, -.545), (-.44, 1.648, -.477),
           (-.446, 1.438, -.272)], 4, .012)
    for x in (-.446, .394):
        box((x, 1.431, -.272 if x < 0 else -.478), (.132, .062, .075), IVORY, .009)
    for s in SIDES:
        part('recordings_left' if s < 0 else 'recordings_right', 'paper')
        # Cases packed spine-out in the low walnut console.
        box((s*.752, .584, .014), (1.374, .049, 1.413), 0xB46A3E, .012)
        for j in range(2):
            for i in range(7):
                x, z = s*.752+(i-3)*.18, .351-j*.688
                c = (0x90302B, 0x256266, NAVY, 0xEAB251, 0x3A3235)[(i+3*j+s) % 5]
                box((x, .779, z), (.17, .338, .606), c, .013)
                box((x, .8, z+.304), (.124, .195, .009), IVORY)
                box((x, .711, z+.31), (.118, .025, .005), c)
                for k in range(3):
                    box((x, .858-.024*k, z+.31), (.097-.014*k, .01, .004), INK)
                box((x, .95, z+.108), (.113, .006, .313), PAPER)
                box((x, .954, z+.191), (.106, .005, .034), c)
    _tv_fittings()


def _tv_fittings():
    part('brass_screen_binding', 'metal', False)
    for r, color, z in ((.015, 0xB58447, .867), (.007, GOLD, .879)):
        tube([(-.239+x, 2.0203+y, z) for x, y in _outline(.89, .617, .106)], r, color, 8, True)
    part('speaker_slats_and_pilot', 'metal', False)
    for j in range(13):
        box((.969, 1.445+j*.037, .843), (.358, .013, .017), GOLD, .003)
    for s in SIDES:
        box((.969+s*.171, 1.667, .85), (.013, .477, .017), BRASS, .004)
    cyl((.969, 1.38, .844), .031, .019, GUN, 'z')
    ball((.969, 1.38, .856), (.021, .021, .014), 0xFB4420)
    for y in (2.2003, 2.5223):
        for i in range(20):
            a = i*tau/20
            cyl((.969+.098*cos(a), y+.098*sin(a), .911), .006, .084, IRON, 'z', 6)
    for s in SIDES:
        part('cooling_left' if s < 0 else 'cooling_right', 'metal', False)
        for j in range(13):
            box((s*1.256, 1.685+j*.055, -.356), (.026, .018, .675), 0x45938A, .006)
        for t in SIDES:
            box((s*1.251, 2.02, -.356+t*.35), (.023, .782, .024), 0x184D4A, .006)
            for u in SIDES:
                cyl((s*1.265, 2.02+u*.369, -.356+t*.35), .016, .012, BRASS, 'x', 8)
        # Matching ventilation slots on the rear crown.
        for i in range(11):
            box((s*(.421+.051*i), 2.771, -.449), (.031, .008, .472), 0x133639, .004)
    part('antenna_pivots', 'metal', False)
    for s in SIDES:
        ball((s*.134, 2.93, -.252), (.053, .053, .052), BRASS)
        tube([(s*.14, 2.932, -.253), (s*.321, 3.061, -.277)], .024, ZINC, 10)
        tube([(s*.307, 3.051, -.275), (s*.333, 3.07, -.279)], .03, GOLD, 10)
    part('rear_terminal_panel', 'metal', False)
    box((0, 1.672, -.984), (1.934, .324, .033), 0x193F40, .014)
    for i in range(4):
        x = -.791+i*.144
        cyl((x, 1.671, -1.01), .056, .05, (RED, IVORY, INK, AMBER)[i], 'z')
        cyl((x, 1.671, -1.046), .038, .029, STEEL, 'z', 6)
    for i in range(5):
        x = .001+i*.199
        cyl((x, 1.679, -1.015), .064, .067, INK, 'z')
        box((x, 1.679, -1.052), (.015, .098, .009), IVORY, rot=(0, 0, .39*i))


def _digit(x, y, z, number, u, color):
    # Seven segment legends, with the top, middle and bottom bars first.
    for segment in ('acdefg', 'fg', 'abcef', 'abcfg', 'bdfg',
                    'abcdg', 'abcdeg', 'afg', 'abcdefg', 'abcdfg')[number]:
        if segment in 'abc':
            box((x, y + (1-'abc'.index(segment))*u, z), (u, .23*u, .003), color)
        else:
            box((x + (-.49 if segment in 'de' else .49)*u,
                 y + (.5 if segment in 'df' else -.5)*u, z), (.23*u, u, .003), color)


def _soda(x, y, z, color):
    cyl((x, y, z), .148, .414, color, n=12)
    for s in SIDES:
        cyl((x, y+s*.219, z), .127, .036, STEEL, n=12)
        cyl((x, y+s*.207, z), .138, .019, color, n=12)
        cyl((x, y+s*.189, z), .149, .014, IVORY, n=12)
        # Bend the printed V around both sides of the cylinder.
        tube([(x+s*.149*sin(a), y+b, z+s*.149*cos(a)) for a, b in
              ((-.46, .087), (-.26, 0), (-.1, -.085), (.27, 0), (.63, .087))],
             .014, PAPER, 4)
    cyl((x, y+.238, z), .095, .005, ZINC, n=10)
    box((x, y+.244, z-.012), (.041, .009, .078), NICKEL)
    box((x, y+.249, z-.024), (.022, .003, .029), IRON)


def _drinks(row):
    # Match the five displayed cans at their scaled shelf centres. Give some
    # lanes fewer cans; the spring-loaded followers sit behind the last one.
    colors = (0xEB3936, 0x35BDCE, 0xFFAF14, 0x8AC650, 0xF7562D)
    levels = ((4, 2, 4, 3, 3), (3, 4, 2, 4, 3), (4, 3, 4, 2, 4))[row]
    y = 1.002 + row*.604
    xc = -.26894
    pitch = .35595
    part(f'tray_{row}_slides', 'metal')
    box((xc, y+.01, -.363), (1.84, .07, 1.242), ZINC, .009)
    box((xc, y+.166, -.962), (1.841, .317, .039), IRON, .013)
    for i in range(6):
        x = xc + (i-2.5)*pitch
        box((x, y+.117, -.07), (.018, .154, 1.751), 0x8198A0)
        tube([(x, y+.183, -.958), (x, y+.246, -.892), (x, y+.246, .588),
              (x, y+.204, .734), (x, y+.135, .764)], .012, STEEL)
    for i, count in enumerate(levels):
        x = xc+(i-2)*pitch
        stop = .408 - .334*(count-1) - .164
        for s in SIDES:
            box((x+s*.091, y+.049, -.364), (.041, .018, 1.21), IVORY)
        box((x, y+.211, stop), (.244, .316, .035), GUN, .016)
        box((x, y+.212, stop-.024), (.12, .266, .029), 0x94ACB1)
        cyl((x, y+.139, stop-.071), .065, .158, GUN, 'x', 12)
        cyl((x, y+.139, stop-.071), .042, .168, STEEL, 'x', 10)
        box((x, y+.076, (stop-.937)/2), (.073, .011, .937+stop), STEEL)
    for first, last in ((0, 2), (2, 5)):
        part(f'tray_{row}_stock_{first}', 'metal')
        for i in range(first, last):
            for j in range(levels[i]):
                _soda(xc+(i-2)*pitch, y+.291, .408-.334*j, colors[(i+3*row) % 5])

    part(f'tray_{row}_gates', 'metal', False)
    for i in range(5):
        x = xc+(i-2)*pitch
        color = colors[(i+3*row) % 5]
        for s in SIDES:
            u = x+.124*s
            box((u, y+.071, .95), (.046, .145, .09), GUN, .012)
            cyl((u, y+.111, .997), .02, .016, STEEL, 'z', 8)
        tube([(x-.124, y+.124, .95), (x-.107, y+.155, .973),
              (x+.107, y+.155, .973), (x+.124, y+.124, .95)], .012, STEEL)
        box((x-.064, y, 1.085), (.047, .032, .005), color)
        code = (2-row)*5+i+1
        _digit(x-.009, y, 1.086, code//10, .014, INK)
        _digit(x+.022, y, 1.086, code % 10, .014, INK)
        box((x+.064, y, 1.085), (.027, .012, .005), JADE)


def _cold_deck():
    part('sealed_compressor', 'metal')
    x, z = -.621, -.449
    box((x, .246, z), (.917, .042, .831), IRON, .018)
    for s in SIDES:
        for t in SIDES:
            cyl((x+.314*s, .283, z+.267*t), .062, .06, RUBBER, n=10)
            cyl((x+.314*s, .318, z+.267*t), .034, .034, ZINC, n=6)
            tube([(x+.314*s, .305, z+.267*t), (x+.186*s, .321, z+.143*t)], .035, GUN)
    cyl((x, .541, z), .337, .396, 0x232D36, n=24, bevel=.036)
    for s in SIDES:
        ball((x, .544+s*.154, z), (.336, .154, .336), 0x252F39, 20)
    torus((x, .576, z), .335, .02, IRON)
    box((x, .477, z+.337), (.182, .11, .019), PAPER)
    for j in range(4):
        box((x-.016, .511-j*.021, z+.349), (.12-.021*j, .008, .004), INK)
    box((-.255, .532, -.459), (.159, .281, .228), RUBBER, .026)
    _electrolytic(-.159, .273, -.654, .079, .377)
    tube([(-.158, .631, -.657), (-.146, .693, -.587), (-.19, .614, -.45)], .019, RED)
    tube([(-.712, .65, -.179), (-.72, .701, -.039), (-.641, .783, .01),
          (-.244, .793, .01), (.016, .762, -.152), (.192, .761, -.457),
          (.304, .684, -.809)], .028, COPPER, 8)
    tube([(-.313, .456, -.294), (-.133, .46, -.231), (.065, .484, -.302),
          (.124, .398, -.526), (.235, .322, -.853)], .034, 0x9A5831, 8)
    part('condenser_and_impeller', 'metal')
    box((.636, .231, -.481), (1.027, .048, 1.178), ZINC, .009)
    for i in range(24):
        box((.254+.036*i, .536, -.87), (.011, .535, .207), 0x71929E)
    for j in range(6):
        y = .319+.084*j
        cyl((.666, y, -.861), .023, .913, COPPER, 'x', 8)
        if j < 5:
            s = (-1)**j
            tube([(.666+s*(.456+.042*sin(a*pi/6)), y+.042*(1-cos(a*pi/6)), -.861)
                  for a in range(7)], .023, ENAMEL, 8)
    x, y = .777, .567
    cyl((x, y, -.413), .124, .421, IRON, 'z', 16)
    for s in SIDES:
        box((x+.329*s, .562, -.338), (.044, .616, .218), GUN, .009)
        for t in SIDES:
            tube([(x, y, -.336), (x+.319*s, y+.271*t, -.336)], .021, ZINC)
            _screw(x+.328*s, y+.258*t, -.225, .024)
    torus((x, y, -.196), .32, .022, RUBBER, 'z', 28)
    for i in range(7):
        a = i*tau/7
        box((x+.181*cos(a), y+.181*sin(a), -.161), (.215, .104, .036),
            0x9EAFB6, .017, (.45, 0, a+.26))
    cyl((x, y, -.159), .103, .136, GUN, 'z', 16)
    cyl((x, y, -.079), .038, .034, BRASS, 'z', 6)
    for r in (.12, .18, .243, .313):
        torus((x, y, -.066), r, .008, STEEL, 'z', 22)
    for s in SIDES:
        tube([(x+s*.336, y-.257, -.239), (x+s*.259, y-.201, -.061),
              (x-s*.259, y+.201, -.061), (x-s*.336, y+.257, -.239)], .01, STEEL)

    part('delivery_chute', 'rubber')
    box((-.242, .392, .631), (1.734, .065, .811), GUN, .019, (.109, 0, 0))
    box((-.242, .622, .245), (1.735, .392, .058), IRON, .018, (-.19, 0, 0))
    for s in SIDES:
        box((-.242+s*.859, .575, .582), (.049, .47, .706), ZINC, .015)
        cyl((-.242+s*.821, .72, .845), .036, .062, NAVY, 'x', 10)
    for i in range(16):
        box((-1.017+i*.103, .426, .646), (.037, .031, .728), RUBBER, .007, (.109, 0, 0))


def _vendor_panel():
    part('payment_stack', 'metal')
    box((.967, 1.897, .112), (.451, 1.731, .065), IRON, .017)
    box((.966, 2.287, .222), (.418, .775, .044), PCB, .009)
    for j in range(3):
        x = .837+.128*j
        for i in range(4):
            y = 2.295-.102*i
            box((x, y, .321), (.087, .077, .154), RUBBER, .009)
            cyl((x, y, .402), .029, .042, GOLD, 'z', 8)
        for i in range(7):
            box((x-.044+i*.014, 2.485, .251), (.008, .205, .01), GOLD)
    box((.969, 2.519, .28), (.334, .131, .055), INK, .009)
    for j in range(3):
        x = .836+j*.129
        cyl((x, 1.381, .318), .06, .519, NAVY, n=12)
        for i in range(7):
            cyl((x, 1.141+.061*i, .319), .062, .013, BRASS if j == 1 else STEEL, n=12)
    box((.968, 1.756, .476), (.392, .233, .647), GUN, .033)
    for y in (1.704, 1.809):
        cyl((.969, y, .795), .047, .348, RUBBER, 'x', 12)
        for s in SIDES:
            cyl((.969+.132*s, y, .795), .049, .026, ZINC, 'x', 12)
    _loom([(.788, 2.496, .318), (.733, 2.415, .368), (.719, 1.894, .437),
           (.793, 1.768, .628)], 5, .011, 2)
    _loom([(1.076, 2.61, .162), (1.134, 2.643, -.083), (1.158, 2.56, -.411),
           (1.158, 1.089, -.471), (1.104, .928, -.47), (.799, .772, -.433),
           (.788, .615, -.443)], 4, .013)
    for y in (1.138, 1.812, 2.487):
        box((1.176, y, -.449), (.129, .051, .103), RUBBER, .012)
    for s in SIDES:
        box((.968+s*.179, 1.915, -.443), (.041, 1.819, 1.083), GUN, .013)
        for i in range(3):
            box((.968+s*.179, 1.002+i*.604, -.47), (.067, .061, 1.16), ZINC, .008)

    part('key_legends_and_change_cup', 'metal', False)
    x = .96954
    for i in range(12):
        u, y = x+(i % 3-1)*.11865, 2.303-(i//3)*.104
        if i < 9 or i == 10:
            _digit(u, y, 1.1585, i+1 if i < 9 else 0, .019, INK)
        else:
            for s in SIDES:
                box((u, y, 1.1585), (.046, .008, .004), PAPER if i == 11 else GUN,
                    rot=(0, 0, s*.78))
    for s in SIDES:
        _screw(x+s*.187, 2.641, 1.125)
        _screw(x+s*.187, 1.178, 1.125)
        box((x, 1.755+s*.05, 1.155), (.225, .011, .016), GUN)
    cyl((x, 1.447, 1.14), .078, .021, INK, 'z')
    box((x, 1.416, 1.162), (.138, .04, .043), ZINC, .01)
    _lock(x, 1.066, 1.085)

    part('hinges_and_service_grille', 'metal', False)
    for y in (1.168, 2.565):
        box((-1.314, y, 1.024), (.117, .261, .04), 0xAD2020, .01)
        cyl((-1.276, y, 1.057), .031, .331, ZINC, n=12)
        for s in SIDES:
            cyl((-1.276, y+s*.108, 1.057), .04, .083, STEEL, n=12)
            _screw(-1.345, y+s*.097, 1.046, .013)
    for j in range(12):
        box((x, .295+j*.046, 1.093), (.41, .014, .033), 0x86202C, .004, (.32, 0, 0))
    for s in SIDES:
        box((x+s*.21, .55, 1.092), (.019, .578, .028), 0x9C2027, .007)
    part('illuminated_header_lips', 'metal', False)
    for s in SIDES:
        box((0, 3.061+s*.211, 1.077), (2.394, .03, .045), STEEL, .008)
        box((0, 3.061+s*.211, 1.101), (2.376, .009, .006), NICKEL)
        for t in SIDES:
            _screw(t*1.138, 3.061+s*.211, 1.102, .012, IRON)


def _vending():
    for row in range(3):
        _drinks(row)
    _cold_deck()
    part('sign_fluorescent', 'glass')
    _lamp(0, 3.063, .813, 2.29)
    _vendor_panel()


def _arcade_controls(s):
    player = 1 if s < 0 else 2
    color = PINK if s < 0 else CYAN
    stick = 1.22*(.446*s-.205)
    z = .94185
    part(f'player_{player}_switches', 'metal')
    box((stick, 1.608, z), (.373, .029, .315), ZINC, .014)
    cyl((stick, 1.515, z), .085, .167, RUBBER, n=12)
    cyl((stick, 1.471, z), .028, .169, STEEL, n=10)
    cyl((stick, 1.413, z), .057, .042, IVORY, n=8)
    for i in range(4):
        a = i*pi/2
        x, u = stick+.121*cos(a), z+.121*sin(a)
        box((x, 1.532, u), (.067, .111, .142), INK, .008, (0, -a, 0))
        box((x, 1.477, u), (.052, .026, .113), RED, rot=(0, -a, 0))
        for t in SIDES:
            box((x+.043*t*sin(a), 1.438, u-.043*t*cos(a)), (.019, .051, .013), GOLD)
        tube([(x, 1.417, u), (x, 1.394, u-.038), (stick+.134, 1.407, .745),
              (stick+.237, 1.44, .629)], .009, WIRE[i])

    for i in range(3):
        x, u = 1.22*(.446*s+.01+.143*i), .9683-.04255*i
        cyl((x, 1.567, u), .058, .134, (PINK, AMBER, CYAN)[i], n=12)
        cyl((x, 1.6, u), .076, .048, RUBBER, n=8)
        box((x, 1.478, u), (.065, .083, .168), INK, .008)
        box((x, 1.465, u+.058), (.073, .052, .04), RED)
        for t in SIDES:
            box((x, 1.413, u+.046*t), (.034, .059, .011), GOLD)
            tube([(x, 1.395, u+.046*t), (x-.036, 1.386, u-.061),
                  (x-.061, 1.401+.012*t, .715), (stick+.231+.022*t, 1.441, .632)],
                 .009, RUBBER if t < 0 else WIRE[i])
    box((stick+.236, 1.443, .619), (.126, .075, .088), IVORY, .009)

    part(f'player_{player}_escutcheon', 'metal', False)
    torus((stick, 1.649, z), .153, .009, color, n=28)
    for i in range(4):
        a = i*pi/2
        x, u = stick+.185*cos(a), z+.185*sin(a)
        for t in SIDES:
            box((x-.012*t*sin(a), 1.648, u+.012*t*cos(a)), (.037, .005, .009), color,
                rot=(0, -a+t*.72, 0))
    for i in range(3):
        x, u = 1.22*(.446*s+.01+.143*i), .9683-.04255*i
        tube([(x+.085*cos(j*tau/20), 1.649, u+.085*sin(j*tau/20))
              for j in range(20)], .005, (PINK, AMBER, CYAN)[i], 5, True)
    # Separate white start buttons and one/two player pictograms.
    x = stick+.272
    cyl((x, 1.652, 1.112), .056, .016, IRON, n=16)
    cyl((x, 1.668, 1.112), .043, .026, PAPER, n=16, bevel=.005)
    for i in range(player):
        px = x+.092+i*.059
        box((px, 1.649, 1.079), (.021, .006, .021), color)
        box((px, 1.649, 1.108), (.041, .006, .023), color)
        for t in SIDES:
            box((px+t*.012, 1.649, 1.132), (.013, .006, .03), color)
    for dx in (-.252, .756):
        cyl((stick+dx, 1.649, 1.112), .019, .013, STEEL, n=8)
        box((stick+dx, 1.657, 1.112), (.006, .004, .025), GUN)


def _coin_door():
    part('coin_validators', 'metal')
    for s in SIDES:
        x = s*.21228
        # Vertical acceptor rails, brass cradle, reject ramp and trip switch.
        for t in SIDES:
            box((x+t*.096, .839, .473), (.021, .45, .397), ZINC, .009)
            box((x+t*.079, .819, .68), (.053, .415, .027), STEEL, .007)
            _screw(x+t*.079, .997, .698)
            _screw(x+t*.079, .663, .698)
            box((x+t*.036, .942, .632), (.019, .234, .137), BRASS, .008)
        for y, z in ((.967, .401), (.833, .535), (.744, .368)):
            cyl((x, y, z), .062, .177, 0x9C7743, 'x', 14)
            cyl((x, y, z), .025, .241, STEEL, 'x', 8)
        box((x, .639, .522), (.158, .024, .367), IRON, rot=(.36, 0, 0))
        box((x, .552, .411), (.161, .083, .115), INK, .013)
        tube([(x+.047, .575, .418), (x+.017, .644, .347), (x-.059, .658, .304)], .008, STEEL)
        _loom([(x, .537, .394), (x+.106*s, .589, .26), (.413*s, .768, .232),
               (.436*s, 1.138, .299), (.534*s, 1.194, .374)], 3)
    box((0, 1.061, .491), (.113, .139, .278), RUBBER, .013)
    for i in range(5):
        box((-.04+.02*i, 1.055, .634), (.013, .054, .012), IVORY)

    part('cash_box', 'metal')
    box((0, .227, .354), (.844, .05, .56), GUN, .012)
    for s in SIDES:
        box((s*.407, .363, .354), (.028, .263, .555), ZINC, .009)
        box((0, .361, .354+s*.265), (.813, .246, .029), IRON, .008)
        box((0, .482, .354+s*.265), (.822, .029, .043), STEEL, .009)
    box((0, .364, .646), (.27, .099, .031), INK, .012)
    box((0, .393, .67), (.231, .026, .036), ZINC, .006)
    for i in range(35):
        n = 1+(i*11 % 7 + 3*(i//7)) % 6
        x = -.32+.106*(i % 7)+.009*cos(i*2)
        z = .164+.094*(i//7)+.005*sin(i)
        for j in range(n):
            cyl((x+.006*cos(j), .26+.017*j, z+.006*sin(j)), .043, .016,
                (STEEL, BRASS, ZINC, GOLD)[(i+j) % 4], n=10)

    part('coin_door_trim', 'metal', False)
    _lock(0, .858, .84)
    for s in SIDES:
        x = .21228*s
        box((x, .584, .877), (.164, .091, .023), INK, .009)
        box((x, .557, .892), (.162, .031, .035), ZINC, .009)
        box((x, .765, .844), (.19, .08, .015), 0xF4D88F, .006)
        _digit(x-.047, .766, .854, 2, .024, INK)
        _digit(x-.012, .766, .854, 5, .024, INK)
        tube([(x+.057, .783, .854), (x+.032, .783, .854), (x+.027, .767, .854),
              (x+.032, .75, .854), (x+.057, .75, .854)], .003, INK, 4)
        box((x+.043, .767, .854), (.005, .052, .004), INK)
        for t in SIDES:
            _screw(.429*s, .733+t*.348, .836, .024)
            box((x+.091*t, .941, .864), (.019, .236, .051), ZINC, .008)
        cyl((-.474, .733+s*.218, .828), .031, .178, GUN, n=12)
        cyl((-.474, .733+s*.218, .828), .032, .07, ZINC, n=12)


def _game_pcb():
    part('game_logic_board', 'metal')
    # Component side faces toward the access opening; solder tracks on reverse.
    box((-.05, .816, -.609), (1.57, .816, .038), PCB, .01)
    for s in SIDES:
        box((-.05+s*.812, .767, -.626), (.065, 1.163, .108), 0xB48C5D, .008)
        for y in (.308, 1.264):
            box((-.05+s*.812, y, -.807), (.072, .083, .374), 0x886443, .009)
            box((-.05+s*.812, y, -.988), (.137, .139, .021), IRON, .007)
        for t in SIDES:
            _screw(-.05+s*.761, .816+t*.376, -.587, .016, GOLD)
    for i in range(25):
        x = -.759+i*.057
        y = .575+.022*(i % 7)
        tube([(x, 1.184, -.631), (x, y+.131, -.631), (x+.063, y+.068, -.631),
              (x+.063, .475, -.631)], .005, 0x68A472, 4)
        for j in range(4):
            box((x, .707+j*.123, -.634), (.013, .019, .009), STEEL)
    for i in range(5):
        x = -.669+.248*i
        for j in range(4):
            y = .622+j*.149
            box((x, y, -.559), (.198, .082, .047), INK, .009)
            for k in range(8):
                box((x-.083+.0236*k, y, -.584), (.011, .113, .022), STEEL)
            if j >= 2:
                box((x, y, -.534), (.113, .059, .006), PAPER)
                box((x, y+.014, -.53), (.091, .016, .005), (NAVY, RED, JADE)[(i+j) % 3])
                box((x, y-.009, -.53), (.049, .008, .005), GUN)
            else:
                cyl((x-.071, y+.014, -.536), .009, .009, IRON, 'z', 8)
    for j in range(2):
        box((.567, .656+j*.23, -.556), (.175, .111, .069), 0xC52F2B, .008)
        for i in range(8):
            x = .496+.02*i
            y = .656+j*.23
            box((x, y, -.517), (.012, .072, .009), INK)
            box((x, y+.017*((i+j) % 2*2-1), -.507), (.012, .027, .019), PAPER)
    for i in range(6):
        cyl((.48+.076*(i % 3), 1.013+.096*(i//3), -.541), .032, .102, NAVY, 'z', 10)
        cyl((.48+.076*(i % 3), 1.013+.096*(i//3), -.487), .03, .008, STEEL, 'z', 10)
    for i in range(28):
        if i != 6:
            box((-.654+i*.046, .476, -.586), (.032, .117, .012), GOLD)
    box((-.034, .433, -.568), (1.349, .081, .113), 0x254478, .008)
    for i in range(7):
        box((-.584+i*.183, .447, -.508), (.123, .026, .009), BLUE)

    part('isolation_and_fuses', 'metal')
    box((-.447, .215, -.255), (1.276, .056, .554), ZINC, .014)
    _power_block(-.748, .245, -.251)
    _electrolytic(-.308, .245, -.249, .119, .327, 0x1C6BAB)
    torus((-.308, .328, -.249), .122, .014, STEEL, n=16)
    for i in range(4):
        x = -.094+i*.068
        box((x, .261, -.253), (.059, .038, .382), GUN)
        cyl((x, .31, -.257), .026, .296, 0xB5DADC, 'z', 10)
        for s in SIDES:
            cyl((x, .31, -.257+s*.121), .03, .061, BRASS, 'z', 10)


def _monitor_chassis():
    anode, yoke, rgb = _crt(True)
    part('monitor_chassis', 'metal')
    box((0, 1.422, -.444), (2.207, .049, .822), IRON, .018)
    box((0, 1.469, -.436), (2.076, .032, .731), 0xA4773B, .009)
    for s in SIDES:
        box((1.09*s, 1.989, -.164), (.055, 1.092, .089), ZINC, .009, (-.383, 0, 0))
        box((1.09*s, 1.653, -.436), (.051, .076, .761), ZINC, .009)
        for i in range(3):
            cyl((1.126*s, 1.656, -.209-.239*i), .022, .033, STEEL, 'x', 6)
    _flyback(.754, 1.485, -.673, anode, 2.763)
    for i in range(6):
        _electrolytic(-.898+.157*i, 1.485, -.653, .063, .174+.039*(i % 3))
        box((-.91+.13*i, 1.519, -.391), (.094, .061, .148), IVORY, .008)
    box((-.574, 1.612, -.228), (.793, .234, .032), ZINC)
    for i in range(13):
        box((-.939+.06*i, 1.612, -.176), (.018, .232, .113), STEEL)
    _loom([rgb, (-.128, 1.598, -.833), (-.22, 1.556, -.773), (-.38, 1.492, -.711)], 4)
    _loom([yoke, (.183, 1.697, -.555), (.247, 1.526, -.492)], 4)


def _arcade_fittings():
    part('marquee_retainers', 'metal', False)
    for s in SIDES:
        z = .706-.024*s
        y = 3.184+s*.207
        box((0, y, z), (2.355, .038, .042), 0x201F31, .009, (-.116, 0, 0))
        box((0, y+s*.012, z+.02), (2.313, .009, .01), 0x8B68AA)
        for x in (-1.105, -.41, .41, 1.105):
            _screw(x, y, z+.023, .013)
    part('monitor_pinstriping', 'metal', False)
    for s in SIDES:
        for u, color in ((.999, 0x984D96), (.981, 0x514679)):
            box((s*u, 2.304, .425), (.01, 1.023, .013), color, rot=(-.383, 0, 0))
        for t in SIDES:
            cyl((s*1.327, 2.288+t*.451, -.385), .033, .018, GUN, 'x', 12)
            cyl((s*1.339, 2.288+t*.451, -.385), .021, .014, STEEL, 'x', 6)
    part('speaker_guards', 'metal', False)
    for s in SIDES:
        x = s*.83936
        for i in range(9):
            box((x, .675+.036*i, .758), (.329, .011, .014), 0x583789)
        for t in SIDES:
            box((x+.166*t, .82, .756), (.016, .379, .019), GUN, .004)
            for u in SIDES:
                _screw(x+.166*t, .82+u*.161, .765, .013)


def _arcade():
    _monitor_chassis()
    for s in SIDES:
        _arcade_controls(s)
    _coin_door()
    _game_pcb()
    part('stereo_drivers', 'fabric')
    for s in SIDES:
        _speaker(.83936*s, .821, .699, .186)
        _loom([(.839*s, .771, .579), (.973*s, .696, .433), (.967*s, .483, -.067),
               (.851*s, .432, -.396), (.474*s, .445, -.539)], 2)
    part('control_and_power_loom', 'rubber')
    for s in SIDES:
        x = s*.54412-.014
        _loom([(x, 1.446, .63), (x+.089*s, 1.416, .433), (.821*s, 1.405, .099),
               (.954*s, 1.199, -.243), (.941*s, .829, -.307),
               (.859*s, .52, -.364), (.53*s, .425, -.521)], 6, .011)
        for y, z in ((1.189, -.243), (.829, -.307)):
            box((s*.948, y, z), (.148, .038, .049), IVORY, .01)
    _loom([(-.71, .584, -.403), (-.526, .685, -.384), (-.221, .554, -.425),
           (.056, .432, -.518)], 4, .014, 1)
    part('marquee_lightbox', 'glass')
    _lamp(0, 3.176, .328, 2.178)
    _arcade_fittings()


def build(index):
    {4: _television, 5: _vending, 6: _arcade}[index]()
