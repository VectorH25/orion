# ORION – Ligne de Front : kit modulaire « FPS sci-fi » (chanfreins à 45°, panneaux blindés à joints en creux,
# baies profondes bleu-acier, sas, piliers d'angle, corniches, socles) et props de premier plan
# (caisse de fret, caisse, barrière biseautée, borne-balise, terminal, caillebotis).
# Blender : X = largeur du module, -Y = extérieur (devient +Z en glTF), Z = hauteur ; façade à Y = 0, le module s'enfonce vers +Y.
# Matières (le jeu les remplace par nom) : sf_peint (alliage peint, teinté par structure), sf_metal (métal brossé sombre),
# sf_vitre, sf_noir, sf_balise (ambre sobre), sf_ecran (cyan atténué), sf_grille (caillebotis ajouré).
import bpy, bmesh, math
from mathutils import Vector, Matrix

OUT = '/home/claude/sfkit/sf_kit.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(n, c, r=.5, m=0.):
    x = bpy.data.materials.new(n); x.use_nodes = True; b = x.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; return x
M = {k: mat(k, c, r, m) for k, c, r, m in [
    ('sf_peint', (.55, .56, .55), .55, .4), ('sf_metal', (.12, .13, .14), .45, .8), ('sf_vitre', (.02, .04, .06), .06, .3),
    ('sf_noir', (.02, .02, .025), .7, .2), ('sf_balise', (.9, .5, .15), .4, 0), ('sf_ecran', (.1, .5, .6), .3, 0), ('sf_grille', (.2, .21, .22), .5, .7)]}

ROOT = {}
def racine(nom):
    o = bpy.data.objects.new(nom, None); bpy.context.collection.objects.link(o); ROOT[nom] = o; return o

def boite(root, m, x0, x1, y0, y1, z0, z1, bv=0., seg=1, rot=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.)
    for v in bm.verts: v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    if rot: bmesh.ops.rotate(bm, verts=bm.verts, cent=Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)), matrix=rot)
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); o.data.materials.append(M[m]); o.parent = root
    if bv > 0:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bv; md.segments = seg; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(40)
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='b'); o.select_set(False)
    return o

def profil(root, m, pts, y0, y1, bv=0.):
    """profil (x, z) extrudé en Y"""
    bm = bmesh.new(); a = [bm.verts.new((x, y0, z)) for x, z in pts]; b = [bm.verts.new((x, y1, z)) for x, z in pts]; n = len(pts)
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); o.data.materials.append(M[m]); o.parent = root
    if bv > 0:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bv; md.segments = 1; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(40)
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='b'); o.select_set(False)
    return o

W, H, D = 1.5, 3.2, .3   # demi-largeur, hauteur, profondeur d'un module de façade

def fond(r, y0=.03):  # plaque de fond sombre : elle se lit dans les joints en creux (en retrait derrière la vitre pour les baies)
    boite(r, 'sf_metal', -W, W, y0, D, 0, H)
def nervures(r):  # montants de bord et bandeau, en saillie, chanfreinés
    for x in (-W + .04, W - .04): boite(r, 'sf_metal', x - .05, x + .05, -.1, .04, 0, H, bv=.025)
    boite(r, 'sf_metal', -W, W, -.08, .03, 1.58, 1.68, bv=.02)

# --- mur : deux plaques blindées chanfreinées, joints en creux, évent
r = racine('mur'); fond(r); nervures(r)
boite(r, 'sf_peint', -W + .1, W - .1, -.06, .04, .12, 1.52, bv=.06); boite(r, 'sf_peint', -W + .1, W - .1, -.06, .04, 1.74, 3.08, bv=.06)
boite(r, 'sf_peint', -W + .35, -.05, -.09, -.04, 2.1, 2.9, bv=.03)   # plaque de renfort
boite(r, 'sf_noir', .35, 1.05, -.075, -.02, .38, .72)                   # évent
for i in range(5): boite(r, 'sf_metal', .37, 1.03, -.09, -.06, .42 + i * .065, .445 + i * .065)

# --- baie : ouverture profonde, tableau chanfreiné, vitre bleu-acier en retrait, meneau anguleux
r = racine('baie'); fond(r, .24); nervures(r)
X0, X1, Z0, Z1 = -.92, .92, 1.0, 2.62
boite(r, 'sf_peint', -W + .1, X0 - .08, -.06, .04, .12, 3.08, bv=.06); boite(r, 'sf_peint', X1 + .08, W - .1, -.06, .04, .12, 3.08, bv=.06)
boite(r, 'sf_peint', X0 - .08, X1 + .08, -.06, .04, .12, Z0 - .1, bv=.06); boite(r, 'sf_peint', X0 - .08, X1 + .08, -.06, .04, Z1 + .1, 3.08, bv=.06)
for (a, b, c, d) in [(X0 - .1, X0, Z0 - .1, Z1 + .1), (X1, X1 + .1, Z0 - .1, Z1 + .1)]: boite(r, 'sf_metal', a, b, -.07, .24, c, d, bv=.03)
boite(r, 'sf_metal', X0, X1, -.12, .24, Z0 - .12, Z0, bv=.05)   # appui chanfreiné
boite(r, 'sf_metal', X0, X1, -.07, .24, Z1, Z1 + .1, bv=.03)
boite(r, 'sf_vitre', X0, X1, .2, .22, Z0, Z1)
boite(r, 'sf_metal', -.035, .035, .12, .2, Z0, Z1); boite(r, 'sf_metal', X0, X1, .12, .2, 1.98, 2.04)
for s in (-1, 1): boite(r, 'sf_metal', -.03, .03, .12, .2, Z1 - .5, Z1, rot=Matrix.Rotation(s * .785, 3, 'Y'))  # goussets anguleux

# --- sas : encadrement chanfreiné, vantail en retrait, bandeau ambre
r = racine('sas'); fond(r, .22); nervures(r)
boite(r, 'sf_peint', -W + .1, -.98, -.06, .04, .12, 3.08, bv=.06); boite(r, 'sf_peint', .98, W - .1, -.06, .04, .12, 3.08, bv=.06); boite(r, 'sf_peint', -.98, .98, -.06, .04, 2.66, 3.08, bv=.06)
profil(r, 'sf_metal', [(-.98, 0), (-.8, 0), (-.8, 2.4), (-.6, 2.56), (.6, 2.56), (.8, 2.4), (.8, 0), (.98, 0), (.98, 2.62), (-.98, 2.62)], -.1, .2)
boite(r, 'sf_peint', -.78, .0, .16, .2, 0, 2.38, bv=.02); boite(r, 'sf_peint', .0, .78, .16, .2, 0, 2.38, bv=.02)
boite(r, 'sf_noir', -.02, .02, .14, .2, 0, 2.38); boite(r, 'sf_balise', -.5, .5, -.12, -.08, 2.78, 2.86)

# --- pilier d'angle : gros chanfrein à 45°
r = racine('angle'); boite(r, 'sf_metal', -.3, .3, -.3, .3, 0, H, bv=.14)
boite(r, 'sf_peint', -.33, .33, -.33, .33, 1.55, 1.7, bv=.05)

# --- corniche chanfreinée (dessus) et socle
r = racine('corniche'); profil(r, 'sf_peint', [(-W, 0), (W, 0), (W, .3), (W, .42), (-W, .42)], -.22, D)
boite(r, 'sf_metal', -W, W, -.26, -.2, -.04, .06)
r = racine('socle'); profil(r, 'sf_metal', [(-W, 0), (W, 0), (W, .22), (W, .34), (-W, .34)], -.08, D, bv=.05)

# --- caisse de fret militaire 6 × 2,6 × 2,4 (X = longueur 6, -Y = face avant)
r = racine('fret'); L2, H2, P2 = 3., 2.6, 1.2
boite(r, 'sf_peint', -L2 + .12, L2 - .12, -P2 + .1, P2 - .1, .12, H2 - .12)
for i in range(13):  # ondes de tôle
    x = -L2 + .4 + i * .43
    for s in (-1, 1): boite(r, 'sf_peint', x - .1, x + .1, s * (P2 - .06) - .05, s * (P2 - .06) + .05, .2, H2 - .2, bv=.03)
for sx in (-1, 1):
    for sy in (-1, 1):
        for sz in (0, 1): boite(r, 'sf_metal', sx * L2 - (.26 if sx > 0 else 0), sx * L2 + (0 if sx > 0 else .26), sy * P2 - (.26 if sy > 0 else 0), sy * P2 + (0 if sy > 0 else .26), sz * (H2 - .26), sz * (H2 - .26) + .26, bv=.04)
        boite(r, 'sf_metal', sx * L2 - (.14 if sx > 0 else 0), sx * L2 + (0 if sx > 0 else .14), sy * P2 - (.14 if sy > 0 else 0), sy * P2 + (0 if sy > 0 else .14), .26, H2 - .26)
    for z in (.0, H2 - .14): boite(r, 'sf_metal', -L2, L2, sx * P2 - (.12 if sx > 0 else 0), sx * P2 + (0 if sx > 0 else .12), z, z + .14)
for y in (-.55, .55):
    boite(r, 'sf_metal', L2 - .02, L2 + .05, y - .03, y + .03, .3, H2 - .3)
    for z in (.5, H2 - .5): boite(r, 'sf_metal', L2, L2 + .08, y - .12, y + .12, z - .04, z + .04)
boite(r, 'sf_balise', -1.2, -.4, -P2 - .02, -P2 + .02, H2 - .55, H2 - .45)

# --- caisse 1 × 1 × 1 à coins renforcés
r = racine('caisse'); boite(r, 'sf_peint', -.46, .46, -.46, .46, .04, .96, bv=.04)
for s in (-1, 1): boite(r, 'sf_peint', -.36, .36, s * .5 - .03, s * .5 + .03, .16, .84, bv=.02); boite(r, 'sf_peint', s * .5 - .03, s * .5 + .03, -.36, .36, .16, .84, bv=.02)
for sx in (-1, 1):
    for sy in (-1, 1):
        for sz in (0, 1): boite(r, 'sf_metal', sx * .5 - (.14 if sx > 0 else 0), sx * .5 + (0 if sx > 0 else .14), sy * .5 - (.14 if sy > 0 else 0), sy * .5 + (0 if sy > 0 else .14), sz * .86, sz * .86 + .14, bv=.03)

# --- barrière modulaire biseautée 2,6 × 1,1 × 0,7 (profil dans le plan YZ, longueur en X)
def profil_x(root, m, pts, x0, x1, bv=0.):
    bm = bmesh.new(); a = [bm.verts.new((x0, y, z)) for y, z in pts]; b = [bm.verts.new((x1, y, z)) for y, z in pts]; n = len(pts)
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); o.data.materials.append(M[m]); o.parent = root
    if bv > 0:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bv; md.segments = 1; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(40)
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='b'); o.select_set(False)
    return o
r = racine('barriere'); profil_x(r, 'sf_peint', [(-.35, .1), (.35, .1), (.35, .2), (.2, .95), (.12, 1.1), (-.12, 1.1), (-.2, .95), (-.35, .2)], -1.28, 1.28, bv=.03)
boite(r, 'sf_metal', -1.3, 1.3, -.37, .37, 0, .1, bv=.03)
for sx in (-1.02, 1.02): boite(r, 'sf_metal', sx - .1, sx + .1, -.39, .39, 0, .16, bv=.03)
boite(r, 'sf_balise', -.9, .9, -.285, -.265, .6, .66, rot=Matrix.Rotation(-.19, 3, 'X'))
boite(r, 'sf_noir', -1.0, 1.0, -.31, -.27, .3, .34, rot=Matrix.Rotation(-.19, 3, 'X'))

# --- borne-balise (poteau 5,6 m)
r = racine('borne'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.16, radius2=.11, depth=4.4); bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, 2.3))
me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); o.data.materials.append(M['sf_metal']); o.parent = r
boite(r, 'sf_metal', -.32, .32, -.32, .32, 0, .14, bv=.06); boite(r, 'sf_peint', -.18, .18, -.18, .18, 4.45, 5.25, bv=.06)
boite(r, 'sf_balise', -.12, .12, -.2, -.17, 4.6, 5.1); boite(r, 'sf_metal', -.22, .22, -.22, .22, 5.25, 5.35, bv=.03)

# --- terminal de contrôle 4 × 1,1 × 1,6 (dessus incliné côté -Y, écran en retrait)
r = racine('terminal'); profil_x(r, 'sf_peint', [(-.8, 0), (.8, 0), (.8, 1.1), (-.35, 1.1), (-.8, .8)], -2., 2., bv=.04)
ang = math.atan2(.3, .45)
boite(r, 'sf_noir', -1.82, 1.82, -.575 - .25, -.575 + .25, .95 - .012, .95 + .004, rot=Matrix.Rotation(ang, 3, 'X'))
boite(r, 'sf_ecran', -1.7, 1.7, -.575 - .2, -.575 + .2, .95 + .004, .95 + .014, rot=Matrix.Rotation(ang, 3, 'X'))
boite(r, 'sf_noir', -1.85, 1.85, -.82, -.78, .05, .72)
boite(r, 'sf_metal', -2.02, 2.02, -.82, .82, 0, .08, bv=.03)

# --- caillebotis 3 × 0,2 × 3 : cadre et grille ajourée (texture du jeu)
r = racine('grille'); boite(r, 'sf_grille', -1.45, 1.45, -1.45, 1.45, .17, .19)
for s in (-1, 1): boite(r, 'sf_metal', -1.5, 1.5, s * 1.45 - .05, s * 1.45 + .05, 0, .2); boite(r, 'sf_metal', s * 1.45 - .05, s * 1.45 + .05, -1.5, 1.5, 0, .2)
boite(r, 'sf_metal', -1.5, 1.5, -.04, .04, .02, .17)

import os; os.makedirs('/home/claude/sfkit', exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False, export_normals=True)
print('OK', OUT, sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
