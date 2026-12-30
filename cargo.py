"""Shipping crate, hardware and a crated vintage industrial dynamo."""
from math import cos, sin, pi, atan2, hypot, tau
from kit import part, box, cyl, torus, tube

iron, steel, nickel, patina = 0x393834, 0x827d71, 0xbeb7a1, 0x6c4830
brass, red, black, copper = 0xcf9149, 0xb2371d, 0x191919, 0xc27744


def build(index):
    height, width, depth = 2.67, 2.85, 2.45
    serial = 0

    def timber(name, pos, size, rotation, mark=''):
        nonlocal serial
        serial += 1
        part(name, 'wood', False, plank=serial, mark=mark)
        box(pos, size, 0xffffff, .014, rotation)

    for side in range(4):
        yaw = side*pi/2
        length, z = (depth, width/2) if side % 2 else (width, depth/2)
        edge = length/2 if side % 2 else length/2+.151
        axis = 'x' if side % 2 else 'z'

        def pos(x, y, offset):
            return (x*cos(yaw)+(z+offset)*sin(yaw), y, (z+offset)*cos(yaw)-x*sin(yaw))

        def plank(name, x, y, offset, size, angle=0, mark=''):
            # Euler XYZ takes the beam from horizontal to diagonal and then onto a face.
            from mathutils import Matrix
            rot = (Matrix.Rotation(yaw, 3, 'Y') @ Matrix.Rotation(angle, 3, 'Z')).to_euler()
            timber(name, pos(x, y, offset), size, rot, mark)

        def bolt(x, y, offset, r=.032):
            cyl(pos(x, y, offset), r*1.48, .009, iron, axis, 12)
            cyl(pos(x, y, offset+.006), r*1.22, .008, steel, axis, 12)
            cyl(pos(x, y, offset+.018), r, .024, nickel, axis, 6, .004)

        for i in range(6):
            mark = ('manifest' if side % 2 == 0 else 'up') if i == 4 else ''
            if i == 1 and side % 2 == 0:
                mark = 'stamp'
            plank('Side slat', 0, (i+.5)*height/6, -.074,
                  (length-(.29 if side % 2 else .018), height/6-.014, .14), mark=mark)
        for s in [-1, 1]:
            y = height-.154 if s > 0 else .154
            plank('Edge rail', 0, y, .075, (edge*2-.005, .302, .15))
            part('Corner shoes', 'metal', False, mount=serial)
            for t in [-1, 1]:
                x = t*(edge-.234)
                box(pos(x, y, .161), (.473, .306, .033), iron, .009, (0, yaw, 0))
                box(pos(x, y+s*.144, .18), (.457, .024, .016), steel, .006, (0, yaw, 0))
                box(pos(x-t*.211, y, .182), (.023, .29, .012), patina, .003, (0, yaw, 0))
                for dx, dy in [(-.116, .068), (-.116, -.068), (.133, 0)]:
                    bolt(x+t*dx, y+dy, .18, .032)
                cyl(pos(t*(edge-.574), y, .15), .024, .011, iron, axis, 9)

            x = s*(length/2-.152)
            plank('Upright', x, height/2, .076, (height-.623, .291, .15), pi/2)
            part('Strap irons', 'metal', False, mount=serial)
            for t in [-1, 1]:
                y = height/2+t*(height/2-.404)
                for a in [-1, 1]:
                    bolt(x+a*.07, y, .154, .022)
                box(pos(x, y-t*.14, .165), (.298, .079, .025), iron, .007, (0, yaw, 0))
                box(pos(x, y-t*.14, .18), (.27, .041, .008), 0xe68324, .003, (0, yaw, 0))
        dx, dy = length-.77, height-.814
        angle = atan2(dy, dx)*(-1 if side % 2 else 1)
        plank('Diagonal brace', 0, height/2, .083, (hypot(dx, dy), .305, .16), angle)
        part('Coach bolts', 'metal', False, mount=serial)
        for s in [-1, 1]:
            for t in [-1, 1]:
                x = s*(hypot(dx,dy)/2-.098)
                bolt(x*cos(angle)-t*.073*sin(angle), height/2+x*sin(angle)+t*.073*cos(angle), .165)
        if side % 2:
            # Folding carry handle, riveted mounting tabs and hinge pins.
            for s in [-1, 1]:
                box(pos(.295*s, 1.38, .195), (.14, .24, .071), iron, .017, (0, yaw, 0))
                for t in [-1, 1]:
                    bolt(.295*s, 1.38+t*.081, .231, .019)
                cyl(pos(.295*s, 1.38, .256), .044, .195, steel, 'z')
            tube([pos(x, y, .262) for x, y in [(-.28,1.38),(-.25,1.17),(-.19,1.13),
                 (.19,1.13),(.25,1.17),(.28,1.38)]], .029, nickel, 10)

    for i in range(6):
        timber('Lid plank', (0,height-.058,(i-2.5)*(depth-.28)/6),
               (width-.296,(depth-.28)/6-.009,.114), (-pi/2,0,0))
    dynamo()


def dynamo():
    part('Packing skid', 'wood')
    for i in range(6):
        box((0,.067,(i-2.5)*.349),(2.54,.117,.334),0xb78a58,.009)
    for s in [-1,1]:
        box((s*.965,.215,0),(.242,.195,2.06),0x936537,.018)
        for z in [-.88,.88]:
            cyl((s*.965,.32,z),.041,.033,steel,n=6)
    part('Tubular frame', 'metal')
    for x in [-1.062,1.062]:
        loop=[(x,y,z) for y,z in [(.38,-.8),(.38,.8),(.42,.89),(.54,.937),(2.18,.937),
             (2.27,.884),(2.31,.79),(2.31,-.79),(2.27,-.884),(2.18,-.937),(.54,-.937),(.42,-.89)]]
        tube(loop,.062,iron,12,True)
        for z in [-.65,.65]:
            box((x,.355,z),(.305,.113,.29),black,.035)
    for z in [-.844,.844]:
        cyl((0,.404,z),.053,2.13,steel,'x')
        cyl((0,2.27,z),.053,2.13,steel,'x')
    part('Enamel housing', 'metal')
    box((0,1.08,-.245),(1.87,1.19,1.032),0x225455,.093)
    box((0,.55,.01),(1.94,.147,1.664),0x203738,.026)
    for x in [-.83,.83]:
        for i in range(9):
            box((x,.85+i*.08,-.34),(.285,.034,.94),steel,.007)
    part('Armature', 'metal')
    for radius, z, height, col in [(.625,.317,.312,iron),(.58,.495,.079,red),(.49,.558,.086,black),
                                     (.159,.616,.22,steel),(.107,.724,.04,brass)]:
        cyl((-.238,1.202,z),radius,height,col,'z',40,.012)
    for i in range(24):
        a = tau*i/24
        box((-.238+.327*cos(a),1.202+.327*sin(a),.617),(.317,.028,.052),nickel,.006,(0,0,a+.18))
        if not i%3:
            cyl((-.238+.542*cos(a),1.202+.542*sin(a),.54),.032,.026,nickel,'z',6)
    part('Fan guard', 'metal')
    for r in [.175,.237,.297,.36,.42,.479,.5]:
        torus((-.238,1.202,.684),r,.009,iron,'z',48)
    for i in range(5):
        a = tau*i/5
        box((-.238+.32*cos(a),1.202+.32*sin(a),.694),(.38,.022,.031),steel,.004,(0,0,a))
    part('Pressure dial', 'glass')
    box((.683,1.493,.524),(.531,.65,.382),0x18494c,.039)
    for r,z,col in [(.212,.722,iron),(.184,.745,brass),(.16,.769,0xf1e3bd)]:
        cyl((.683,1.532,z),r,.024,col,'z',36)
    for i in range(17):
        a=i*pi*1.5/16-pi*.25
        box((.683+.133*cos(a),1.532+.133*sin(a),.784),(.029,.011,.006),red if i<4 else black,rot=(0,0,a))
    box((.719,1.571,.79),(.15,.012,.007),red,rot=(0,0,.823))
    cyl((.683,1.532,.795),.025,.012,black,'z')
    part('Porcelain terminals', 'glass')
    for x in [.546,.833]:
        cyl((x,.955,.495),.106,.387,brass,'z',10)
        for j in range(5):
            cyl((x,.955,.512+j*.048),.116,.028,0xdacaac,'z')
        tube([(x,.955,.704),(x,.905,.8),(x-.06,.76,.825),(x-.13,.695,.795),(.34,.635,.562)],.023,red if x<.7 else black)
    part('Field windings', 'metal')
    for x in [-.625,.625]:
        cyl((x,1.106,-.756),.23,.962,iron)
        for i in range(14):
            torus((x,.72+.056*i,-.756),.236,.024,copper)
    part('Red enamel hood', 'metal')
    box((0,2.005,-.08),(1.966,.394,1.329),red,.097)
    box((0,2.016,-.08),(1.971,.044,1.346),0x842818,.017)
    for x in [-.699,.699]:
        cyl((x,2.221,-.12),.132,.067,brass,'y',12,.009)
        box((x,2.26,-.12),(.212,.042,.046),iron,.008)
    part('Service booklet', 'paper')
    for i in range(6):
        box((.039,2.22+.017*i,.18),(.695,.016,.816),0xf0e7d0 if i<5 else 0x356373,.004,(0,.14,0))
    for i in range(6):
        box((.027,2.319,.28-i*.039),(.469,.004,.012),0xefdcb7,rot=(0,.14,0))
    for s in [-1,1]:
        part('Canvas tie down', 'fabric')
        x = s*.905
        box((x,1.41,1.022),(.109,2.166,.025),0xa47842,.007)
        box((x,2.469,0),(.109,.025,2.066),0x9e743c,.007)
        box((x,1.41,-1.022),(.109,2.166,.025),0xa47842,.007)
        box((x,1.801,1.044),(.158,.18,.026),brass,.013)
        box((x,1.801,1.062),(.108,.095,.015),iron)
