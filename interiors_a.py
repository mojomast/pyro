"""Breakaway contents and trim for the archive, armchair and wheel stacks."""

from math import asin, atan2, cos, pi, sin, tau

from kit import part, box, cyl, tube, ball, torus


SIDES = (-1, 1)
BRASS = 0xDEA65B
STEEL = 0xB5BEC2
INK = 0x332D2D


class _Frame:
    """Place parts in the local coordinates of a carton, backrest or wheel."""

    def __init__(self, origin, axes=((1, 0, 0), (0, 1, 0), (0, 0, 1))):
        self.origin = origin
        self.axes = axes
        u, v, w = axes
        self.rot = (atan2(v[2], w[2]), asin(max(-1, min(1, -u[2]))), atan2(u[1], u[0]))

    def __call__(self, x, y, z):
        return tuple(o + x * u + y * v + z * w
                     for o, u, v, w in zip(self.origin, *self.axes))

    def turn(self, axis, angle, at=(0, 0, 0)):
        a, b = (axis + 1) % 3, (axis + 2) % 3
        axes = list(self.axes)
        u, v = axes[a], axes[b]
        c, s = cos(angle), sin(angle)
        axes[a] = tuple(c * i + s * j for i, j in zip(u, v))
        axes[b] = tuple(c * j - s * i for i, j in zip(u, v))
        return _Frame(self(*at), axes)

    def block(self, center, size, color, bevel=0):
        box(self(*center), size, color, bevel, rot=self.rot)

    def pin(self, center, radius, height, color, axis='y', n=12):
        cyl(self(*center), radius, height, color, axis=axis, n=n, rot=self.rot)


def _binders(f, w, h, d, index):
    # Rounded cloth spines, metal finger pulls and stepped paper signatures.
    cloth = (0x315969, 0x83382E, 0x486453, 0x2B394E, 0xA15334, 0x637783)
    pitch = (w - .12) / 6
    for j in range(6):
        if j in (0, 3):
            part(f'Ledger files {index}-{j // 3}', 'paper')
        x, z = (j - 2.5) * pitch, d * .5 - .065 - .014 * (j % 3)
        top = h - .077 - .021 * ((j + index) % 4)
        color = cloth[(index + j) % len(cloth)]
        f.block((x, (top + .05) / 2, z - .023), (pitch - .01, top - .05, .046), color, .014)
        for s in SIDES:
            f.block((x + s * (pitch / 2 - .014), (top + .05) / 2, z - d / 2 + .072),
                    (.016, top - .05, d - .19), color)
            f.pin((x + .056 * s, .106, z), .011, .01, STEEL, 'z', 8)
        for k, paper in enumerate((0xF4E5BF, 0xD7C9A2, 0xFFF0CE)):
            height = top - .145 + .011 * ((j + k) % 3)
            f.block((x + (k - 1) * (pitch - .052) / 3, .086 + height / 2, z - d / 2 + .07),
                    ((pitch - .055) / 3, height, d - .24 + .009 * k), paper)
        f.block((x, top - .201, z + .002), (pitch - .073, .27, .008), 0xF8EBCD)
        f.block((x, top - .110, z + .008), (pitch - .072, .039, .005), 0xB45A35)
        for k, length in enumerate((.099, .079, .048)):
            f.block((x - .056 + length / 2, top - .17 - .036 * k, z + .008),
                    (length, .009, .005), INK)
        f.pin((x, .215, z + .004), .048, .012, STEEL, 'z')
        f.pin((x, .215, z + .011), .034, .005, 0x251F1E, 'z')


def _folders(f, w, h, d, index):
    part(f'Suspended records {index}', 'paper')
    for s in SIDES:
        f.block((s * (w / 2 - .078), h - .198, 0), (.026, .054, d - .106), 0x636764)
        for end in SIDES:
            f.block((s * (w / 2 - .078), (h - .165) / 2, end * (d / 2 - .06)),
                    (.032, h - .24, .037), 0x918C78)
    f.block((0, .046, 0), (w - .097, .026, d - .092), 0xAA7645)
    manila = (0xE1B879, 0xD59859, 0xE4C98E, 0xB38452, 0x9B9E74)
    tabs = (0xBC4833, 0x51858A, 0xCC852D, 0x65824A)
    pitch = (d - .182) / 8
    for j in range(8):
        z = (3.5 - j) * pitch
        color = manila[(index + j) % 5]
        top = h - .16
        for s in SIDES:
            f.block((0, (top + .081) / 2, z + s * (pitch / 2 - .01)),
                    (w - .217, top - .081, .012), color)
        f.block((0, top, z - pitch / 2 + .01), (w - .098, .02, .018), 0x9F9B87)
        for s in SIDES:
            height = top - .075 + .012 * ((j + s) % 4)
            f.block((.014 * s, .101 + height / 2, z + s * (pitch - .04) / 4),
                    (w - .319, height, (pitch - .044) / 2), 0xF6EBD3 if s > 0 else 0xD9C9A4)
        x = ((j + index) % 3 - 1) * .358
        f.block((x, top + .045, z - pitch / 2 + .01), (.27, .095, .019), tabs[(j + index) % 4])
        f.block((x, top + .046, z - pitch / 2 + .021), (.212, .052, .006), 0xFFF0D5)
        f.block((x - .029, top + .046, z - pitch / 2 + .025), (.118, .011, .004), 0x554C43)
    # Classification slip and bent wire paper clip on the leading folder.
    z = pitch * 4
    f.block((-.205, h - .355, z), (.54, .285, .01), 0xF6E5BD)
    for j, length in enumerate((.316, .45, .377, .26)):
        f.block((-.424 + length / 2, h - .275 - j * .053, z + .006),
                (length, .027 if not j else .011, .006), 0x9B3B29 if not j else 0x826145)
    tube([f(x, h - y, z + .014) for x, y in
          ((-.075, .244), (-.075, .163), (-.097, .152), (-.119, .163),
           (-.119, .274), (-.09, .289), (-.06, .274), (-.06, .188))], .006, STEEL)


def _shipping_tag(f, w, h, d, index):
    part(f'Carton seals {index}', 'paper', False)
    front = d / 2
    # Folded corner tape, recessed lid joint, two staples and a hanging lot tag.
    f.block((0, h - .111, front + .007), (w - .035, .009, .007), 0x784628)
    for side in SIDES:
        f.block((side * (w / 2 - .078), .11, front + .003), (.121, .14, .008), 0xC68E4E)
        f.block((side * (w / 2 + .003), .11, front - .07), (.008, .14, .12), 0xC68E4E)
        f.block((side * (w / 2 - .081), h - .06, front + .014), (.081, .011, .008), STEEL)
    x = w * .226
    tag = f.turn(2, -.1 if index % 2 else .13, (x, h - .312, front + .022))
    tag.block((0, 0, 0), (.222, .304, .012), 0xF7D79C, .004)
    tag.block((0, -.129, .007), (.218, .04, .006), 0xA83326)
    tag.pin((0, .103, .007), .037, .009, 0xA17544, 'z')
    tag.pin((0, .103, .013), .018, .005, INK, 'z')
    tube([f(x - .021, h - .085, front + .014), tag(0, .103, .02),
          f(x + .028, h - .085, front + .014)], .007, 0x8A572B)
    for j, length in enumerate((.138, .102, .066)):
        tag.block((-.071 + length / 2, .036 - j * .032, .007), (length, .013, .005), 0x644639)
    for j in range(10):
        tag.block((-.078 + .017 * j, -.071, .007), (.006 if j % 3 else .013, .046, .005), INK)


def _ledger_trim(x, y, z, i, phase):
    part(f'Tooled ledger {phase}', 'paper', False)
    w = 1.13 + .12 * sin(i * 7 + phase)
    d = .83 + .07 * cos(i * 4)
    f = _Frame((x + .052 * sin(i * 5), y + .19 * (i + 1), z)).turn(1, .07 * sin(i + phase) + phase * .037)
    for s in SIDES:
        f.block((s * (w / 2 - .069), .003, 0), (.011, .006, d - .12), 0xD39954)
        f.block((0, .003, s * (d / 2 - .062)), (w - .126, .006, .009), 0xD39954)
        for t in SIDES:
            f.block((s * (w / 2 - .05), .006, t * (d / 2 - .047)), (.094, .013, .085), BRASS, .006)
            f.pin((s * (w / 2 - .066), .014, t * (d / 2 - .063)), .011, .006, INK, n=8)
    f.pin((0, .005, 0), .151, .009, BRASS, n=24)
    f.pin((0, .011, 0), .129, .007, 0x592C21, n=24)
    for j in range(8):
        f.turn(1, j * tau / 8).block((0, .016, .067), (.024, .006, .076), 0xEEC484)
    f.pin((0, .017, 0), .035, .009, BRASS)
    # A folded satin marker peeks between signatures on the fore-edge.
    for j, shade in enumerate((0x91372E, 0xB34833)):
        z = .112 + j * .032
        f.block((w / 2 + .022, -.065, z), (.102, .008, .032), shade)
        f.block((w / 2 + .071, -.112 - .01 * j, z), (.008, .099 + j * .02, .032), shade)
    for side in SIDES:
        x = side * w * .25
        f.block((x, -.095, d / 2 + .033), (.067, .076, .011), BRASS, .004)
        f.block((x, -.095, d / 2 + .04), (.039, .049, .006), 0x785334)
        f.block((x, -.087, d / 2 + .044), (.008, .041, .005), 0xFFE3A8)
    for y, width in ((-.083, .229), (-.106, .146)):
        f.block((0, y, d / 2 + .029), (width, .009, .005), 0x67482F)


def _archive():
    cartons = [(.812 * s, .29, .6 * t, 1.56, .845, 1.13, .012 * s * t)
               for s in SIDES for t in SIDES]
    cartons.extend(((-.82, 1.135, .59, 1.47, .86, 1.08, -.068),
                    (-.79, 1.135, -.59, 1.47, .86, 1.1, .023),
                    (.78, 1.135, -.62, 1.54, .86, 1.08, -.03),
                    (-.57, 1.995, .24, 1.61, .95, 1.31, -.14)))
    for i, (x, y, z, w, h, d, yaw) in enumerate(cartons):
        f = _Frame((x, y, z)).turn(1, yaw)
        contents = _binders if i in (0, 3, 4, 7) else _folders
        contents(f, w, h, d, i)
        if i in (1, 3, 4, 7):
            _shipping_tag(f, w, h, d, i)
    _ledger_trim(-.59, 2.945, .21, 1, 4)
    _ledger_trim(.79, 1.135, .548, 4, 0)


OAK = 0xB06B39
JUTE = 0xC39560
COTTON = 0xF4E3BC
WIRE = 0x525A62


def _seat_frame(f):
    part('Mortised oak rails', 'wood')
    for s in SIDES:
        f.block((0, .575, s * 1.081), (2.85, .216, .142), OAK, .019)
        f.block((s * 1.343, .575, 0), (.164, .216, 2.023), 0x90522B, .015)
        for t in SIDES:
            corner = f.turn(1, s * t * pi / 4, (s * 1.115, .561, t * .861))
            corner.block((0, 0, 0), (.431, .155, .119), 0xD08C4F, .012)
            for a in SIDES:
                corner.pin((.105 * a, .08, 0), .025, .015, WIRE, n=6)
                f.pin((s * 1.343, .575 + a * .054, t * 1.152), .026, .015, 0xE2A866, 'z')
    part('Striped jute seat webbing', 'fabric')
    # Alternate levels at the crossings; the dark red selvedges follow each strap.
    for j in range(-1, 2):
        for cross in (False, True):
            band = f.turn(1, pi / 2 if cross else 0, (0, 0, .16))
            x = j * .575
            length, mid = (2.74, 0) if cross else (2.17, -.16)
            y = .519 if cross else .494
            band.block((x, y, mid), (.218, .022, length), JUTE)
            for side in SIDES:
                band.block((x + side * .079, y + .012, mid), (.015, .005, length), 0x873525)
                band.pin((x, y + .013, mid + side * (length / 2 - .05)), .018, .01, WIRE, n=8)
        for k in range(-1, 2):
            if (k + j) % 2:
                z = .16 + k * .575
                f.block((j * .575, .538, z), (.218, .018, .248), 0xD6AC75)
                for s in SIDES:
                    f.block((j * .575 + s * .079, .548, z), (.015, .004, .248), 0x903C29)


def _springs(f):
    for row in range(-1, 2):
        part(f'Hourglass spring row {row + 2}', 'metal')
        z = .16 + row * .575
        for column in range(-1, 2):
            x = column * .575
            wire = []
            for step in range(61):
                t = step / 60
                angle = tau * 4 * t
                radius = .131 + .09 * (2 * t - 1) ** 2
                wire.append(f(x + radius * cos(angle), .56 + .38 * t, z + radius * sin(angle)))
            tube(wire, .017, WIRE)
            for y in (.56, .94):
                tube([f(x + .221 * cos(i * tau / 16), y, z + .221 * sin(i * tau / 16))
                      for i in range(16)], .016, 0x697077, n=5, closed=True)
    part('Eight way lashing and border wire', 'fabric')
    tube([f(s * .867, .94, .16 + t * .867) for s, t in
          ((1, 1), (-1, 1), (-1, -1), (1, -1))], .019, WIRE, closed=True)
    for j in range(-1, 2):
        pos = j * .575
        for cross in (False, True):
            band = f.turn(1, pi / 2 if cross else 0, (0, 0, .16))
            a, b = (-1.27, 1.27) if cross else (-1.18, .942)
            tube([band(pos, .669, a), band(pos, .958, -.867),
                  band(pos, .958, .867), band(pos, .669, b)], .011, 0xE8BB78)
        for k in range(-1, 2):
            z = .16 + k * .575
            for s in SIDES:
                tube([f(pos - .2875, .96, z - .2875 * s),
                      f(pos + .2875, .96, z + .2875 * s)], .009, JUTE, n=5)
                ball(f(pos + s * .221, .95, z), (.026, .027, .034), 0xB17E49, n=8)
    part('Burlap, coir and seat batting', 'fabric')
    for y, width, thickness, color, bevel in (
        (.997, 1.847, .052, 0x8F5C35, .018),
        (1.076, 1.861, .112, 0xDBAA5B, .047),
        (1.183, 1.797, .113, COTTON, .052),
        (1.247, 1.693, .04, 0xFFF0D4, .017),
    ):
        f.block((0, y, .32), (width, thickness, width), color, bevel)
    f.pin((0, 1.061, 1.232), .067, 1.78, 0xBD8651, 'x', 16)
    for j in range(-9, 10):
        tube([f(j * .09 - .019, 1.106, 1.279), f(j * .09, 1.06, 1.301),
              f(j * .09 + .019, 1.013, 1.278)], .007, COTTON, n=5)


def _chair_back(f):
    back = f.turn(0, -.123, (0, 1.86, -1.01))
    part('Back stiles and crest rail', 'wood')
    for s in SIDES:
        back.block((s * 1.103, 0, 0), (.167, 2.135, .22), OAK, .022)
        back.block((0, s * .975, 0), (2.071, .172, .197), 0x965131, .014)
        for t in SIDES:
            back.pin((s * 1.103, t * .974, .11), .037, .021, 0xE5AF72, 'z')
            back.block((s * .957, t * .906, .111), (.279, .046, .023), WIRE)
            for a in SIDES:
                back.pin((s * .957 + a * .105, t * .906, .128), .015, .014, STEEL, 'z', 6)
    part('Back suspension and spring clips', 'metal')
    for j in range(-2, 3):
        x = j * .403
        wave = []
        for step in range(65):
            t = step / 64
            wave.append(back(x + .123 * sin(t * tau * 8), -.872 + 1.744 * t,
                             .105 + .077 * sin(t * pi)))
        tube(wave, .016, 0x757881)
        for side in SIDES:
            back.block((x, side * .895, .114), (.117, .104, .048), 0x373E42, .008)
            back.pin((x, side * .91, .14), .019, .014, STEEL, 'z', 6)
    for j in range(-2, 3):
        back.block((0, j * .328, -.049), (2.065, .144, .023), JUTE)
        for t in SIDES:
            back.block((0, j * .328 + t * .053, -.034), (2.065, .013, .009), 0x493B34)
    part('Tufting pad and button cords', 'fabric')
    pad = f.turn(0, -.123, (0, 2.09, -.66))
    pad.block((0, 0, -.109), (2.049, 1.512, .126), 0xC09960, .055)
    pad.block((0, 0, .001), (1.969, 1.459, .116), COTTON, .056)
    for row in range(-1, 2):
        count = 4 if row else 3
        for j in range(count):
            x, y = (j - (count - 1) / 2) * .48, row * .43
            pad.pin((x, y, -.061), .012, .263, 0x78492F, 'z', 6)
            pad.pin((x, y, .061), .049, .012, 0xBB8A58, 'z')
            pad.block((x, y, -.179), (.105, .045, .021), 0x8D643C)


def _chair_arm(f, s):
    part(f'Arm posts and rail {s}', 'wood')
    x = 1.32 * s
    for z in (-.813, .119, 1.077):
        f.block((x, 1.097, z), (.162, 1.031, .153), OAK, .019)
        f.pin((x, 1.548, z), .031, .182, 0xD5A469, 'x')
    f.block((x, 1.611, .106), (.224, .126, 2.124), 0x8C4827, .019)
    f.block((x, .865, .053), (.172, .133, 2.14), 0x9C5634, .013)
    for z in (-.622, -.34, .44, .744):
        f.block((x + s * .106, 1.236, z), (.017, .807, .14), JUTE)
        for y in (.853, 1.617):
            f.pin((x + s * .117, y, z), .023, .018, WIRE, 'x', 8)
    part(f'Rolled arm stuffing {s}', 'fabric')
    center = f(1.38 * s, 1.762, .115)
    cyl(center, .235, 2.081, 0xE7C48E, 'z', n=20, bevel=.03)
    for z in (-.735, -.327, .111, .549, .957):
        torus(f(1.38 * s, 1.762, z), .236, .014, 0xAE7445, 'z', n=18)
    for j, color in enumerate((0xB48B5B, COTTON, 0xAA7746, 0xF2D6A4, 0x815135)):
        f.pin((1.38 * s, 1.762, 1.162 + j * .01), .213 - .04 * j, .014, color, 'z', 20)
    f.block((x, 1.128, 1.192), (.312, .783, .102), COTTON, .047)


def _chair_trim(f):
    # Follow the arm-end ellipsoids; keep the original buttons and nailheads clear.
    for s in SIDES:
        part(f'Cast brass rosette {s}', 'metal', False)
        x = 1.38 * s
        torus(f(x, 1.762, 1.416), .09, .011, BRASS, 'z')
        torus(f(x, 1.762, 1.384), .224, .01, 0xE5AB5D, 'z', n=32)
        for j in range(8):
            angle = j * tau / 8
            points = []
            for radius, arc in ((.092, 0), (.146, -.224), (.18, -.166), (.219, 0),
                                (.18, .166), (.146, .224)):
                z = 1.254 + .164 * (1 - (radius / .372) ** 2) ** .5
                points.append(f(x + radius * cos(angle + arc), 1.762 + radius * sin(angle + arc), z))
            tube(points, .009, 0xEDBC72, closed=True)
            ball(f(x + .166 * cos(angle), 1.762 + .166 * sin(angle), 1.403),
                 (.014, .014, .012), BRASS, n=8)
        part(f'Side panel welt {s}', 'fabric', False)
        path = []
        for y, z, start in ((1.321, .925, 0), (1.321, -.756, 1), (.92, -.756, 2), (.92, .925, 3)):
            for j in range(5):
                a = (start + j / 4) * pi / 2
                path.append(f(s * 1.608, y + .093 * sin(a), z + .093 * cos(a)))
        tube(path, .013, 0xD58754, closed=True)
        for y in (.875, 1.366):
            for j in range(13):
                ball(f(s * 1.609, y, -.732 + j * .136), (.013, .016, .016), BRASS, n=8)
    part('Seat saddle stitch', 'fabric', False)
    for j in range(-14, 15):
        f.block((j * .055, 1.045, 1.386), (.035, .009, .008), 0xF3BD80)
    for x in (-.757, .757):
        f.block((x, 1.064, 1.388), (.043, .013, .008), 0xF6C990)
    part('Brass foot collars', 'metal', False)
    for s in SIDES:
        for t in SIDES:
            torus(f(1.23 * s, .109, 1.05 * t), .118, .014, BRASS, n=16)


def _armchair():
    # workshop.finish() centers the model between the back and the arm fronts.
    f = _Frame((0, 0, -.02708248))
    _seat_frame(f)
    _springs(f)
    _chair_back(f)
    for s in SIDES:
        _chair_arm(f, s)
    _chair_trim(f)


def _tread(f, index):
    # Four staggered ribs. The tips sit just above the 0.794-radius tread skin;
    # alternating angles open up channels between the blocks at the shoulders.
    count = 28
    colors = (0x414146, 0x46464B, 0x404044, 0x424247)
    for j in range(count):
        for side in SIDES:
            for shoulder in (False, True):
                angle = (j + .5 + (.27 if shoulder else 0)) * tau / count
                y = side * (.158 if shoulder else .053)
                depth = .795
                if index == 8 and cos(angle) > .95:
                    # Compress the contact patch of the upright wheel.
                    depth = .782 if side == -1 else .792
                block = f.turn(1, angle).turn(2, side * (-.12 if shoulder else .16),
                                             (0, y, depth))
                block.block((0, 0, 0), (.155, .082, .022), colors[(j + index + shoulder) % 4])


def _valve_and_brakes(f, index):
    # Only the two top wheels and the upright one have an exposed spoke face.
    # The JS wheel has a dark backing at y=.1705 and spoke roots at y=.177.
    f.pin((0, .1735, 0), .332, .005, 0x82878A, n=32)
    for j in range(14):
        slot = f.turn(1, j * tau / 14).turn(1, .43, (0, .177, .276))
        slot.block((0, 0, 0), (.012, .003, .089), 0x303135)
    red = 0xCB3722 if index != 7 else 0xDF8025
    pad = f.turn(1, -pi / 5)
    pad.block((0, .203, .291), (.172, .051, .101), red, .018)
    for s in SIDES:
        pad.pin((s * .055, .23, .292), .013, .009, 0xE4D7B9, n=6)
    pad.block((0, .23, .29), (.058, .007, .019), 0xF6E2C4)
    valve = f.turn(1, pi / 5)
    for y, radius, height, color, facets in (
        (.192, .027, .026, 0x242328, 10), (.209, .024, .015, STEEL, 6),
        (.234, .014, .04, BRASS, 10), (.262, .018, .029, 0x232429, 8),
        (.273, .0185, .009, red, 8),
    ):
        valve.pin((0, y, .365), radius, height, color, n=facets)
    for j in range(3):
        f.turn(1, 1.664 + .105 * j).block((0, .268, .439), (.04, .017, .044), 0x77797C)
    f.pin((0, .292, 0), .043, .008, BRASS if index == 8 else STEEL, n=8)
    f.pin((0, .297, 0), .023, .006, INK, n=6)


def _casing(f, index):
    # Copper-coated bead wire at each rim seat, with a belt beneath the crown.
    for s in SIDES:
        tube([f(.51 * sin(i * tau / 24), s * .211, .51 * cos(i * tau / 24))
              for i in range(24)], .029, 0xAC7955, n=5, closed=True)
    tube([f(.694 * sin(i * tau / 28), 0, .694 * cos(i * tau / 28))
          for i in range(28)], .069, 0x57575A, n=6, closed=True)
    if index in (4, 7, 8):
        # Individual cords turn up from the bead, over the crown and back down.
        for j in range(24):
            cord = f.turn(1, j * tau / 24)
            tube([cord(0, y, r) for y, r in ((-.211, .507), (-.242, .638),
                  (-.161, .736), (0, .764), (.161, .736), (.242, .638), (.211, .507))],
                 .012, 0x968B76, n=5)


def _rotor(f, index):
    part(f'Vented brake disc {index}', 'metal')
    # Two friction plates sandwich open cooling channels. The hub extends
    # through the central hat to the five stud positions on the original rim.
    for s in SIDES:
        f.pin((0, s * .034, 0), .343, .029, 0x9FA5A7, n=32)
    for j in range(18):
        vane = f.turn(1, j * tau / 18)
        vane.block((0, 0, .251), (.019, .042, .172), 0x67584E)
        vane.turn(1, .32, (0, .05, .266)).block((0, 0, 0), (.011, .005, .117), 0x43444A)
    if index == 8:
        part('Wheel hub and bearing', 'metal')
    f.pin((0, -.027, 0), .169, .197, 0x54565B, n=24)
    f.pin((0, .081, 0), .151, .026, 0x747478, n=20)
    f.pin((0, .114, 0), .074, .054, 0x33363D)
    f.pin((0, .142, 0), .051, .015, BRASS, n=6)
    f.pin((0, -.167, 0), .081, .113, 0x797D7C)
    for j in range(5):
        f.turn(1, j * tau / 5).pin((0, .118, .107), .016, .06, STEEL, n=8)
    if index == 8:
        part('Opposed piston brake caliper', 'metal')
    caliper = f.turn(1, -pi / 5)
    for s in SIDES:
        caliper.block((0, s * .061, .278), (.211, .024, .103), 0x392D28)
        caliper.block((0, s * .097, .301), (.235, .056, .157), 0xBF3623, .019)
        caliper.block((s * .077, 0, .366), (.051, .197, .042), 0xA62B1A)
        caliper.pin((s * .077, .126, .336), .016, .014, STEEL, n=6)
        caliper.pin((s * .048, .126, .279), .038, .015, 0xE35633)


def _wheels():
    # Offsets from the workshop's final bounding-box recenter operation.
    origin = _Frame((.00253801, -.0005, -.06253694))
    wheels = [origin.turn(1, i * .62, (-.84 + sin(2 * i) * .051, .3 + .599 * i, -.405))
              for i in range(5)]
    wheels.extend(origin.turn(1, i * 2.8, (.872 - .042 * i, .3 + .599 * i, -.283))
                  for i in range(3))
    wheels.append(origin.turn(0, pi / 2 - .05, (.213, .807, .895)).turn(2, -.19))
    for i, f in enumerate(wheels):
        _rotor(f, i)
        if i in (4, 7, 8):
            part(f'Beads and radial ply {i}', 'rubber')
        _casing(f, i)
    for group in ((0, 1), (2, 3), (4,), (5, 6), (7,), (8,)):
        part(f'Directional tread {group[0]}', 'rubber', False)
        for i in group:
            _tread(wheels[i], i)
            if i in (4, 7, 8):
                _valve_and_brakes(wheels[i], i)


def build(index):
    {1: _archive, 2: _armchair, 3: _wheels}[index]()
