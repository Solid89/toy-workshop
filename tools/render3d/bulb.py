"""The lightbulb of the hint tool: warm glass on a brass screw base. python bulb.py out.png (run with the bpy environment)."""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import reset, lights, camera, metal, lin, rad
def obj(mat, smooth=True):
    o = bpy.context.object; o.data.materials.append(mat)
    if smooth: bpy.ops.object.shade_smooth()
    return o
def glow(name, color, power, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .05
    b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = power; return m
def main(out):
    reset(64); lights()
    glass, brass, dark = glow('glass', '#ffc62e', .28, .08), metal('#c99438', .26), metal('#6b4a1c', .4)
    # the bulb: a ball drawn down into a neck, turned from one outline
    pts = [(0.36, .62), (.40, .80), (.52, 1.02)]+[(.82*math.cos(rad(a)), 1.52+.82*math.sin(rad(a))) for a in range(-38, 91, 6)]
    n = 64; verts = [(r*math.cos(2*math.pi*k/n), r*math.sin(2*math.pi*k/n), z) for r, z in pts for k in range(n)]
    faces = [(i*n+k, i*n+(k+1)%n, (i+1)*n+(k+1)%n, (i+1)*n+k) for i in range(len(pts)-1) for k in range(n)]
    me = bpy.data.meshes.new('bulb'); me.from_pydata(verts, [], faces); me.update(); o = bpy.data.objects.new('bulb', me); bpy.context.collection.objects.link(o); o.data.materials.append(glass)
    for p in me.polygons: p.use_smooth = True
    for i in range(4):
        bpy.ops.mesh.primitive_torus_add(major_radius=.36, minor_radius=.085, location=(0, 0, .56-i*.14), major_segments=64, minor_segments=20, rotation=(rad(5), 0, 0)); obj(brass)
    bpy.ops.mesh.primitive_cylinder_add(radius=.34, depth=.5, location=(0, 0, .36), vertices=64); obj(dark, False)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.2, location=(0, 0, .03), segments=48); o = obj(dark); o.scale = (1, 1, .7)
    camera((0, 0, 1.18), 14, 2.75, 320); bpy.context.scene.camera.rotation_euler.rotate_axis('Z', rad(-22))
    bpy.context.scene.render.filepath = out; bpy.ops.render.render(write_still=True)
if __name__ == '__main__': main(sys.argv[1])
