"""Shared Blender (bpy) helpers for the game's 3D-rendered art: materials, rounded shapes, light, camera, rendering.
Needs `pip install bpy numpy pillow` in its own environment; the game itself never needs it."""
import bpy, math, os, sys
from mathutils import Vector, Matrix, Euler
rad = math.radians
C = None

def reset(samples=48):
    global C
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; C = bpy.context
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02
    try: s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: s.cycles.use_denoising = False
    s.cycles.max_bounces = 6; s.cycles.sample_clamp_indirect = 4; s.cycles.seed = 3
    s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    s.render.use_persistent_data = True
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
    # a soft room: warm above, teal dusk below, so metal has something to reflect
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); ramp = nt.nodes.new('ShaderNodeValToRGB'); mr = nt.nodes.new('ShaderNodeMapRange')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0]); mr.inputs[1].default_value = -1; nt.links.new(sep.outputs['Z'], mr.inputs[0]); nt.links.new(mr.outputs[0], ramp.inputs[0])
    e = ramp.color_ramp.elements; e[0].color = (.012,.03,.035,1); e[1].color = (.75,.62,.46,1); m = e.new(.5); m.color = (.10,.14,.15,1); n = e.new(.72); n.color = (.34,.31,.27,1)
    nt.links.new(ramp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .75
    return s

def area(loc, target, size, power, color=(1,1,1)):
    d = bpy.data.lights.new('a', 'AREA'); d.size = size; d.energy = power; d.color = color; o = bpy.data.objects.new('a', d); C.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o

def lights(k=1, r=1, even=False):
    """even=True lights both sides alike, so a sprite can be mirrored without its highlights jumping."""
    if even:
        area((0,-5*r,7.5*r), (0,0,1*r), 3*r, 640*k*r*r, (1,.94,.84))
        for x in (-1,1): area((x*6*r,-3*r,3*r), (0,0,1*r), 3.5*r, 110*k*r*r, (.8,.92,1)); area((x*4*r,5*r,5*r), (0,0,1.2*r), 2.5*r, 260*k*r*r, (1,.85,.65))
        return
    area((-4*r,-5*r,7*r), (0,0,1*r), 2.6*r, 620*k*r*r, (1,.93,.82)); area((5*r,-4*r,3*r), (0,0,1*r), 4*r, 130*k*r*r, (.75,.9,1)); area((2*r,5*r,5*r), (0,0,1.2*r), 2.5*r, 330*k*r*r, (1,.85,.65))

def camera(target, elev, width, res, dist=30, aspect=1, azim=0):
    d = bpy.data.cameras.new('c'); d.type = 'ORTHO'; o = bpy.data.objects.new('c', d); C.collection.objects.link(o); s = C.scene; s.camera = o
    s.render.resolution_x = res; s.render.resolution_y = round(res*aspect); d.ortho_scale = max(width, width*aspect)
    e, a = rad(elev), rad(azim); v = Vector((math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e))); t = Vector(target); o.location = t+v*dist; o.rotation_euler = (-v).to_track_quat('-Z','Y').to_euler(); return o

# ----- materials -----
def lin(h):
    h = h.lstrip('#'); return tuple((v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4) for v in (int(h[i:i+2],16)/255 for i in (0,2,4)))+(1,)
def _mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; return m, nt, nt.nodes['Principled BSDF']
def _noise(nt, scale, detail=4, rough=.6):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], n.inputs['Vector']); return n
def _ramp(nt, src, a, b, ca=(0,0,0,1), cb=(1,1,1,1)):
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = a; r.color_ramp.elements[1].position = b; r.color_ramp.elements[0].color = ca; r.color_ramp.elements[1].color = cb; nt.links.new(src, r.inputs[0]); return r
def _mix(nt, fac, a, b, mode='MIX'):
    m = nt.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = mode
    for sock, v in ((m.inputs[0], fac), (m.inputs[6], a), (m.inputs[7], b)):
        if hasattr(v, 'links') or hasattr(v, 'is_output'): nt.links.new(v, sock)
        else: sock.default_value = v
    return m.outputs[2]
def _edges(nt, radius):    # 1 on convex and concave edges
    bv = nt.nodes.new('ShaderNodeBevel'); bv.samples = 6; bv.inputs[0].default_value = radius; geo = nt.nodes.new('ShaderNodeNewGeometry'); dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    nt.links.new(bv.outputs[0], dot.inputs[0]); nt.links.new(geo.outputs['Normal'], dot.inputs[1]); return dot.outputs['Value']

def paint(color, wear='#96703a', rough=.36, worn=1):
    """Old enamel on tin: colour drifts a little, edges and scratches show brass."""
    m, nt, b = _mat('paint'+color); c = lin(color); n = _noise(nt, 3.2, 5); r = _ramp(nt, n.outputs['Fac'], .3, .75, tuple(v*.72 for v in c[:3])+(1,), tuple(min(1,v*1.18) for v in c[:3])+(1,)); col = r.outputs[0]
    if worn:
        e = _ramp(nt, _edges(nt, .07), .972, .996, (1,1,1,1), (0,0,0,1)); f = _noise(nt, 14, 8, .75); g = _ramp(nt, f.outputs['Fac'], .43, .56)
        k = _mix(nt, 1, e.outputs[0], g.outputs[0], 'MULTIPLY'); s = _noise(nt, 26, 6, .8); sp = _ramp(nt, s.outputs['Fac'], .70, .73); k = _mix(nt, 1, k, sp.outputs[0], 'LIGHTEN'); col = _mix(nt, k, col, lin(wear))
    nt.links.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = .35; b.inputs['Coat Roughness'].default_value = .18
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .12; bp.inputs['Distance'].default_value = .02; nt.links.new(_noise(nt, 30, 4).outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal']); return m
def metal(color='#c08a35', rough=.32):
    m, nt, b = _mat('metal'+color); c = lin(color); r = _ramp(nt, _noise(nt, 5, 6).outputs['Fac'], .3, .7, tuple(v*.6 for v in c[:3])+(1,), tuple(min(1,v*1.25) for v in c[:3])+(1,)); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = rough; return m
def plain(color, rough=.4, coat=0):
    m, nt, b = _mat('plain'+color); b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; return m
def glazed(color, rough=.22):   # cream finger and eye enamel with faint brown specks
    m, nt, b = _mat('glazed'+color); c = lin(color); r = _ramp(nt, _noise(nt, 9, 6, .7).outputs['Fac'], .62, .78, c, lin('#a5774a')); nt.links.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = .5; b.inputs['Coat Roughness'].default_value = .1; return m
THUMB = 1                                                              # how rough the thumbed surface is; portraits turn it down
def clay(color, scale=1):
    """Modelling clay: matt, a touch of light inside it, thumbed surface with faint finger ridges."""
    m, nt, b = _mat('clay'+color); c = lin(color); r = _ramp(nt, _noise(nt, 2.2*scale, 3).outputs['Fac'], .25, .8, tuple(v*.82 for v in c[:3])+(1,), tuple(min(1,v*1.1) for v in c[:3])+(1,)); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .52; b.inputs['Subsurface Weight'].default_value = .18; b.inputs['Subsurface Radius'].default_value = (.12,.07,.05); b.inputs['Subsurface Scale'].default_value = .5; b.inputs['Coat Weight'].default_value = .12; b.inputs['Coat Roughness'].default_value = .4
    w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.inputs['Scale'].default_value = 7*scale; w.inputs['Distortion'].default_value = 9; w.inputs['Detail'].default_value = 1; w.inputs['Detail Scale'].default_value = .6; tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    patch = _ramp(nt, _noise(nt, 1.7*scale, 1).outputs['Fac'], .5, .64); ridge = _mix(nt, 1, w.outputs['Color'], patch.outputs[0], 'MULTIPLY')
    b1 = nt.nodes.new('ShaderNodeBump'); b1.inputs['Strength'].default_value = .16*THUMB**2; b1.inputs['Distance'].default_value = .02; nt.links.new(ridge, b1.inputs['Height'])
    b2 = nt.nodes.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .42*THUMB; b2.inputs['Distance'].default_value = .07; nt.links.new(_noise(nt, 3.6*scale, 3, .5).outputs['Fac'], b2.inputs['Height']); nt.links.new(b1.outputs[0], b2.inputs['Normal']); nt.links.new(b2.outputs[0], b.inputs['Normal']); return m
def wood(color='#8a5228', dark='#4a2812', scale=1, axis=0):
    m, nt, b = _mat('wood'+color+str(axis)); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = tuple(.35*scale if i == axis else 4.5*scale for i in range(3)); nt.links.new(tc.outputs['Object'], mp.inputs[0])
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 8; n.inputs['Distortion'].default_value = .8; nt.links.new(mp.outputs[0], n.inputs[0]); r = _ramp(nt, n.outputs['Fac'], .32, .7, lin(dark), lin(color)); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .5; b.inputs['Coat Weight'].default_value = .2; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .3; bp.inputs['Distance'].default_value = .02; nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal']); return m
def glow(color, power=3):
    m, nt, b = _mat('glow'+color); b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = power; b.inputs['Base Color'].default_value = lin(color); return m

# ----- shapes: every one returns an object, smooth shaded, optionally parented -----
def _done(o, mat, parent=None, loc=None, rot=None, scale=None):
    if mat: o.data.materials.clear(); o.data.materials.append(mat)
    if hasattr(o.data, 'polygons'): o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons))
    if loc is not None: o.location = loc
    if rot is not None: o.rotation_euler = [rad(a) for a in rot]
    if scale is not None: o.scale = scale
    if parent: o.parent = parent
    return o
def empty(parent=None, loc=(0,0,0), rot=(0,0,0)):
    o = bpy.data.objects.new('e', None); C.collection.objects.link(o); o.location = loc; o.rotation_euler = [rad(a) for a in rot]; o.parent = parent; return o
def box(size, mat, parent=None, loc=(0,0,0), rot=(0,0,0), r=.08, seg=5, taper=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o = C.object
    for v in o.data.vertices:
        if taper and v.co.z < 0: v.co.x *= taper[0]; v.co.y *= taper[1]
        v.co = Vector((v.co.x*size[0], v.co.y*size[1], v.co.z*size[2]))
    b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = seg; b.limit_method = 'NONE'; n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); return _done(o, mat, parent, loc, rot)
def ball(size, mat, parent=None, loc=(0,0,0), rot=(0,0,0), sub=5):
    s = size if hasattr(size, '__len__') else (size,)*3
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1); o = C.object
    for v in o.data.vertices: v.co = Vector((v.co.x*s[0], v.co.y*s[1], v.co.z*s[2]))
    return _done(o, mat, parent, loc, rot)
def cyl(r, h, mat, parent=None, loc=(0,0,0), rot=(0,0,0), r2=None, bevel=.03, seg=4, n=64):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h); o = C.object
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.angle_limit = rad(40); w = o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return _done(o, mat, parent, loc, rot)
def ring(R, r, mat, parent=None, loc=(0,0,0), rot=(0,0,0), scale=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=72, minor_segments=20); return _done(C.object, mat, parent, loc, rot, scale)
def capsule(a, b, r, mat, parent=None, r2=None):
    return tube([a, b], r, mat, parent, radii=[1, (r2 or r)/r])
def tube(pts, r, mat, parent=None, radii=None, closed=False, smooth=True, caps=True):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 8; cu.resolution_u = 16; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER' if smooth and len(pts) > 2 else 'POLY')
    seq = sp.bezier_points if sp.type == 'BEZIER' else sp.points; seq.add(len(pts)-1)
    for i, p in enumerate(pts):
        if sp.type == 'BEZIER': seq[i].co = p; seq[i].handle_left_type = seq[i].handle_right_type = 'AUTO'
        else: seq[i].co = (*p, 1)
        seq[i].radius = radii[i] if radii else 1
    sp.use_cyclic_u = closed; o = bpy.data.objects.new('t', cu); C.collection.objects.link(o); cu.materials.append(mat); o.parent = parent
    if not closed and caps:
        for i, p in ((0, pts[0]), (-1, pts[-1])): ball(r*(radii[i] if radii else 1), mat, o, p, sub=4)
    return o
def prism(outline, depth, mat, parent=None, loc=(0,0,0), rot=(0,0,0), bevel=.03, seg=4, holes=()):
    """Extruded 2D outline in the XZ plane, facing -Y."""
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = max(.001, depth/2-bevel); cu.bevel_depth = bevel; cu.bevel_resolution = seg; cu.offset = -bevel
    for ln in (outline, *holes):
        sp = cu.splines.new('POLY'); sp.points.add(len(ln)-1); sp.use_cyclic_u = True
        for i, (x, y) in enumerate(ln): sp.points[i].co = (x, y, 0, 1)
    o = bpy.data.objects.new('p', cu); C.collection.objects.link(o); o.matrix_world = Matrix.Identity(4); dg = C.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    me.transform(Matrix.Rotation(rad(90), 4, 'X')); o = bpy.data.objects.new('p', me); C.collection.objects.link(o); w = o.modifiers.new('n', 'EDGE_SPLIT'); w.split_angle = rad(35); return _done(o, mat, parent, loc, rot)
def lathe(profile, mat, parent=None, loc=(0,0,0), rot=(0,0,0), n=72, warp=None, sub=0):
    """Turned shape: profile of (radius, z) from bottom to top. warp(angle, r, z) -> radius lets it ripple."""
    vs, fs = [], []
    for r, z in profile:
        for i in range(n): a = 2*math.pi*i/n; q = warp(a, r, z) if warp else r; vs.append((math.cos(a)*q, math.sin(a)*q, z))
    for j in range(len(profile)-1):
        for i in range(n): k = (i+1)%n; fs.append((j*n+i, j*n+k, (j+1)*n+k, (j+1)*n+i))
    fs.append(tuple(range(n-1,-1,-1))); fs.append(tuple((len(profile)-1)*n+i for i in range(n)))
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new('l', me); C.collection.objects.link(o)
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return _done(o, mat, parent, loc, rot)
def merge(objs, mat, voxel=.03, smooth=8, parent=None, loc=(0,0,0), rot=(0,0,0)):
    """Press several shapes into one soft lump of clay."""
    bpy.context.view_layer.update(); dg = C.evaluated_depsgraph_get(); import bmesh; bm = bmesh.new()
    for o in [q for o in objs for q in (o, *o.children)]: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); bm.from_mesh(me)
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    for o in objs:
        for c in list(o.children): bpy.data.objects.remove(c)
        bpy.data.objects.remove(o)
    o = bpy.data.objects.new('m', me); C.collection.objects.link(o); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5; return _done(o, mat, parent, loc, rot)
def lumpy(o, strength=.03, size=.5):
    t = bpy.data.textures.new('l', 'CLOUDS'); t.noise_scale = size; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = strength; d.mid_level = .5; d.texture_coords = 'OBJECT' if False else 'LOCAL'; return o
def gear(R, teeth, depth, mat, parent=None, loc=(0,0,0), rot=(0,0,0), tooth=.2, hole=.0, spokes=0, bevel=.02):
    pts = []
    for i in range(teeth):
        a = 2*math.pi*i/teeth; w = 2*math.pi/teeth
        for f, r in ((-.27, R*(1-tooth)), (-.2, R), (.2, R), (.27, R*(1-tooth))): pts.append((math.cos(a+f*w)*r, math.sin(a+f*w)*r))
    circ = lambda x, y, r, n=32: [(x+math.cos(-2*math.pi*i/n)*r, y+math.sin(-2*math.pi*i/n)*r) for i in range(n)]
    holes = ([circ(0,0,hole)] if hole else []) + [circ(math.cos(2*math.pi*i/spokes)*R*.47, math.sin(2*math.pi*i/spokes)*R*.47, R*.17) for i in range(spokes)]
    return prism(pts, depth, mat, parent, loc, rot, bevel, 3, holes)

def hide(objs, on=True):
    for o in objs:
        o.hide_render = on; hide(o.children, on)
def render(path):
    s = C.scene; s.render.filepath = path; so = os.dup(1); dn = os.open(os.devnull, os.O_WRONLY); os.dup2(dn, 1)
    try: bpy.ops.render.render(write_still=True)
    finally: os.dup2(so, 1); os.close(so); os.close(dn)
