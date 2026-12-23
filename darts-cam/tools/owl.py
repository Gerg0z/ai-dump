import bpy,math,sys,os
from mathutils import Vector,Euler,Matrix
R=math.radians
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
MATS={}
def mat(c,rough=.55,metal=0,emit=0,sheen=.0,coat=0):
    if isinstance(c,str): c=tuple(((int(c[i:i+2],16)/255)**2.2) for i in(1,3,5))
    key=(c,rough,metal,emit,sheen,coat)
    if key in MATS:return MATS[key]
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if sheen:b.inputs['Sheen Weight'].default_value=sheen
    if coat:b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.1
    if emit:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=emit
    MATS[key]=m;return m
PAR=[None]
def add(ob,m,parent=None):
    if m:ob.data.materials.append(m)
    for p in ob.data.polygons:p.use_smooth=True
    if parent or PAR[0]:ob.parent=parent or PAR[0]
    return ob
def sph(l,s,m,rot=(0,0,0),parent=None,seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,location=l,rotation=[R(a) for a in rot]);o=bpy.context.object;o.scale=s if hasattr(s,'__len__') else (s,s,s);return add(o,m,parent)
def cone(l,r1,r2,d,m,rot=(0,0,0),parent=None,bev=.03,v=40):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r1,radius2=r2,depth=d,location=l,rotation=[R(a) for a in rot]);o=bpy.context.object;add(o,m,parent)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4;b.limit_method='ANGLE'
    return o
def tor(l,R1,r,m,rot=(0,0,0),parent=None,sc=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R1,minor_radius=r,major_segments=64,minor_segments=16,location=l,rotation=[R(a) for a in rot]);o=bpy.context.object
    if sc:o.scale=sc
    return add(o,m,parent)
def box(l,s,m,rot=(0,0,0),parent=None,bev=.04):
    bpy.ops.mesh.primitive_cube_add(size=1,location=l,rotation=[R(a) for a in rot]);o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);add(o,m,parent)
    b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4;return o
def poly(pts,th,m,loc=(0,0,0),rot=(0,0,0),parent=None,bev=.02):
    # flat shape in the x-z plane, given a thickness
    me=bpy.data.meshes.new('p');n=len(pts);v=[(x,-th/2,z) for x,z in pts]+[(x,th/2,z) for x,z in pts]
    me.from_pydata(v,[],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]);o=bpy.data.objects.new('p',me);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=[R(a) for a in rot]
    me.materials.append(m)
    if parent or PAR[0]:o.parent=parent or PAR[0]
    b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3;return o
def empty(l,rot=(0,0,0),parent=None):
    o=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(o);o.location=l;o.rotation_euler=[R(a) for a in rot]
    if parent or PAR[0]:o.parent=parent or PAR[0]
    return o
def dart(l,rot,parent=None,col='#ff3b45',s=1):
    e=empty(l,rot,parent);s*=.9;e.scale=(s,s,s)
    st=mat('#d9dde2',.2,1);bar=mat('#8d949e',.3,1);fl=mat(col,.4)
    cone((0,0,.62),.018,.002,.34,st,parent=e,bev=0);cone((0,0,.27),.062,.045,.42,bar,parent=e,bev=.01)
    for z in(.14,.2,.26,.32,.38):tor((0,0,z),.06,.012,mat('#4a4f57',.4,1),parent=e)
    cone((0,0,-.07),.03,.03,.3,mat('#15181d',.4),parent=e,bev=0)
    for a in(0,90):poly([(-.17,-.5),(-.19,-.3),(0,-.12),(.19,-.3),(.17,-.5),(0,-.44)],.014,fl,parent=e,rot=(0,0,a+45),bev=.004)
    return e
# --- the owl. b/bl: feathers, belly; lids: how far the eyelids are down; wing angles
def owl(o):
    PAR[0]=None;root=empty((0,0,0));PAR[0]=root
    b=mat(o.get('body','#7a4a2b'),.75,sheen=.35);d=mat(o.get('dark','#54301b'),.75,sheen=.35);bl=mat(o.get('belly','#f0d9b0'),.8,sheen=.3);ora=mat('#ff9a1f',.4,coat=.3)
    sph((0,0,.95),(.98,.84,1.0),b)
    sph((0,-.2,.86),(.76,.72,.82),bl)
    for r,(z,n) in enumerate(((1.12,3),(.88,4),(.63,3))):
        for i in range(n):
            x=(i-(n-1)/2)*.29;y=-.2-.72*math.sqrt(max(0,1-(x/.76)**2-((z-.86)/.82)**2));
            if not o.get('shirt'):sph((x,y+.015,z),(.085,.035,.06),d,rot=(0,0,0),seg=20)
    # feet
    for s in(-1,1):
        for a in(-1,0,1):sph((s*.4+a*.15,-.62-(.06 if a==0 else 0),.06),(.095,.2,.085),ora,rot=(0,0,-a*14),seg=24)
    # tail
    sph((0,.75,.45),(.4,.35,.2),d,rot=(35,0,0))
    H=empty((0,-.04,1.72),o.get('head',(0,0,0)));PAR[0]=root
    sph((0,0,.1),(1.03,.88,.84),b,parent=H)
    if not o.get('noears'):
        for s in(-1,1):
            cone((s*.68,.02,.78),.24,.02,.62,b,rot=(0,s*30,0),parent=H,bev=.0);cone((s*.68,-.09,.76),.13,.01,.42,d,rot=(0,s*30,0),parent=H,bev=0)
    # face: heart of lighter feathers, bullseye eyes
    for s in(-1,1):sph((s*.41,-.42,.1),(.53,.42,.53),bl,parent=H)
    lid=o.get('lid',(.0,.0));tilt=-o.get('tilt',0);look=o.get('look',(0,0))
    for k,s in enumerate((-1,1)):
        E=empty((s*.41,-.70,.13),(0,0,s*10),H)
        sph((0,0,0),(.385,.25,.385),mat('#fdfdf8',.12,coat=1),parent=E)
        lx,lz=look
        for rad,c,y in((.285,'#19a35b',-.0),(.215,'#f6ecd2',-.012),(.165,'#e3263a',-.022),(.1,'#0b0b0e',-.03)):
            # rings painted on the eyeball: thin lens in front of it
            dd=math.sqrt(max(0,1-((abs(lx)*.5)/.385)**2));sph((lx*.1,-.25+.062+y-.0,lz*.1),(rad,.075,rad),mat(c,.12,coat=1),parent=E)
        sph((.07+lx*.1,-.292,.09+lz*.1),(.042,.02,.042),mat('#ffffff',.1,emit=1.5),parent=E,seg=16)
        L=lid[k] if hasattr(lid,'__len__') else lid
        if L>0:
            # eyelid: a cap a little bigger than the eye, cut off below
            sph((0,0,0),(.42,.30,.42),d,parent=E);c=bpy.context.object;bo=c.modifiers.new('b','BOOLEAN');bo.operation='DIFFERENCE';bo.solver='EXACT'
            z0=.42-.84*L;bpy.ops.mesh.primitive_cube_add(size=2,location=(0,0,z0-1));cu=bpy.context.object;cu.parent=E;cu.rotation_euler=(0,R(s*tilt),0);cu.location=(0,0,0);cu.location=Vector((0,0,z0))+cu.rotation_euler.to_matrix()@Vector((0,0,-1));cu.hide_render=True;cu.display_type='WIRE';bo.object=cu
        if o.get('brow') is not None:
            sph((0,-.2,.43),(.3,.09,.075),d,rot=(0,-s*o['brow'],0),parent=E,seg=24)
    cone((0,-.93,-.12),.15,.015,.36,ora,rot=(196,0,0),parent=H,bev=.0)
    if o.get('mouth')=='open':sph((0,-.86,-.36),(.13,.09,.1),mat('#7a1420',.6),parent=H,seg=24)
    # wings
    W=[]
    for s,(sx,sy) in zip((-1,1),o.get('wings',((12,0),(12,0)))):
        w=empty((s*.86,-.04,1.32),(sy,-s*sx,0),root);sph((s*.06,0,-.44),(.2,.38,.6),d if not o.get('sleeve') else mat(o['sleeve'],.7),parent=w)
        for i in range(3):sph((s*.06,-.17+i*.17,-.95+abs(i-1)*.06),(.1,.13,.2),b,parent=w,seg=24)
        W.append(w)
    if o.get('dart') is not None:
        k=o['dart'];s=(-1,1)[k];dart((s*.06,-.26,-1.0),o.get('drot',(75,0,0)),W[k],o.get('flight','#ff3b45'),1.15)
    if o.get('shirt'):
        c1,c2=o['shirt'];sph((0,-.02,.88),(1.03,.92,.92),mat(c1,.7));sh=bpy.context.object;sh.name='shirt'
        if c2:
            for x in(-.62,-.32,0,.32,.62):
                m2=mat(c2,.7);t=tor((x,-.02,.88),1,.05,m2,rot=(0,90,0));k=math.sqrt(1-(x/1.03)**2);t.scale=(.92*k,.92*k,1.0)
        for s in(-1,1):poly([(0,0),(s*.38,.12),(s*.3,-.16)],.06,mat(o.get('collar','#ffffff'),.7),loc=(0,-.9,1.42),rot=(-18,0,0))
    return root,H,W
def acc(n,H,W,root):
    g=mat('#ffc53d',.18,1);bk=mat('#111318',.35,coat=.5)
    if n=='egg':
        pts=36;me=bpy.data.meshes.new('egg');v=[];f=[];rings=14
        for r in range(rings+1):
            t=r/rings*1.45
            for i in range(pts):
                a=i/pts*2*math.pi;zz=.86*math.cos(t);rr=.98*math.sin(t)
                if r==rings:zz+=(.13 if i%4<2 else -.07)
                v.append((rr*math.cos(a),rr*.9*math.sin(a),zz))
        for r in range(rings):
            for i in range(pts):f.append((r*pts+i,r*pts+(i+1)%pts,(r+1)*pts+(i+1)%pts,(r+1)*pts+i))
        me.from_pydata(v,[],f);e=bpy.data.objects.new('egg',me);bpy.context.collection.objects.link(e);e.parent=H;e.location=(.04,.05,.42);e.rotation_euler=(R(-6),R(9),0);me.materials.append(mat('#fff6e6',.45))
        for p in me.polygons:p.use_smooth=True
        s=e.modifiers.new('s','SOLIDIFY');s.thickness=.05
        for x,y,z,q in((-.45,-.55,.98,.09),(.35,-.72,.83,.07),(.05,-.45,1.2,.06)):sph((x,y,z),(q,.05,q),mat('#e8b98a',.6),parent=H,seg=16)
    if n=='propeller':
        sph((0,.02,.52),(.8,.72,.52),mat('#2f7bff',.6),parent=H)
        for i,c in enumerate(('#ff3b45','#ffc53d','#19a35b')):
            t=tor((0,.02,.52),.5,.055,mat(c,.6),rot=(0,90,60*i),parent=H,sc=(1.0,1.0,1));t.scale=(1.0,1.5,1)
        tor((0,.02,.62),.76,.07,mat('#ff3b45',.6),parent=H,sc=(1,.9,1));cone((0,.02,1.13),.03,.03,.22,bk,parent=H)
        for s in(-1,1):sph((s*.24,.02,1.26),(.25,.075,.025),mat('#ffc53d',.4),rot=(s*18,0,14),parent=H)
        sph((0,.02,1.27),.055,mat('#ff3b45',.4),parent=H)
    if n=='cap':
        sph((0,.06,.5),(.84,.78,.55),mat('#e3263a',.6),parent=H);tor((0,.06,.56),.79,.055,mat('#a3101f',.6),parent=H,sc=(1,.93,1))
        sph((.0,.93,.52),(.5,.42,.06),mat('#a3101f',.6),rot=(-14,0,0),parent=H);sph((0,.06,1.06),.06,mat('#ffffff',.5),parent=H)
    if n=='glasses':
        for s in(-1,1):tor((s*.41,-1.0,.13),.4,.045,bk,rot=(90,0,s*10),parent=H)
        cone((0,-1.03,.18),.035,.035,.16,bk,rot=(0,90,0),parent=H,bev=0);poly([(-.0,0),(-.27,.16),(-.27,-.16)],.12,mat('#2f7bff',.6),loc=(0,-.98,1.18),parent=root);poly([(0,0),(.27,.16),(.27,-.16)],.12,mat('#2f7bff',.6),loc=(0,-.98,1.18),parent=root);sph((0,-1.02,1.18),.07,mat('#1b55c9',.6),parent=root)
    if n=='headband':
        t=tor((0,0,.55),.86,.1,mat('#ff5a36',.85),parent=H,sc=(1,.88,1.25));tor((0,0,.55),.9,.035,mat('#ffffff',.85),parent=H,sc=(1,.88,1))
        for w,s in zip(W,(-1,1)):tor((s*.06,0,-.72),.25,.085,mat('#ff5a36',.85),parent=w,sc=(.75,1.2,1.2))
    if n=='flatcap':
        c=mat('#5d6b57',.9);sph((0,-.06,.62),(.92,.92,.34),c,rot=(9,0,0),parent=H);sph((0,-.78,.5),(.58,.36,.07),mat('#434f3f',.9),rot=(14,0,0),parent=H);sph((0,-.02,.95),.06,c,parent=H)
        for s in(-1,1):sph((s*.2,-1.0,-.3),(.25,.09,.1),mat('#e9e4da',.9),rot=(0,s*18,0),parent=H);sph((s*.42,-.95,-.27),(.12,.06,.07),mat('#e9e4da',.9),rot=(0,-s*35,0),parent=H)
    if n=='shades':
        for s in(-1,1):box((s*.41,-1.0,.12),(.74,.1,.56),mat('#07080b',.06,coat=1),rot=(0,0,s*9),parent=H,bev=.12)
        box((0,-1.03,.27),(.24,.08,.1),bk,parent=H);tor((0,-.12,1.28),.74,.06,g,rot=(28,0,0),parent=root,sc=(1,.98,1));cone((0,-.98,.92),.17,.17,.06,g,rot=(90,0,0),parent=root)
    if n=='mohawk':
        for i in range(7):
            a=R(-52+i*22);cone((0,.0+.80*math.sin(a),.12+.82*math.cos(a)),.13,.015,.62-.05*abs(i-3),mat(('#ff2e93','#ff5a36')[i%2],.6),rot=(-math.degrees(a),0,0),parent=H,bev=0,v=16)
    if n=='cyborg':
        s=1;me=mat('#aeb6c2',.22,1);tor((s*.41,-.98,.13),.41,.075,me,rot=(90,0,10),parent=H);sph((s*.42,-.90,.13),(.38,.2,.38),mat('#250307',.1,coat=1),rot=(0,0,10),parent=H);sph((s*.425,-1.07,.13),(.14,.06,.14),mat('#ff1c2e',.2,emit=9),parent=H)
        sph((.55,.0,.42),(.56,.78,.6),me,parent=H)
        for x,z in((.98,.42),(.8,.75)):sph((x,-.35,z),.05,bk,parent=H,seg=16)
        cone((.72,.05,1.15),.035,.02,.5,me,parent=H,bev=0);sph((.72,.05,1.42),.07,mat('#ff1c2e',.2,emit=9),parent=H,seg=20);sph((1.0,-.04,.88),(.2,.4,.62),me,parent=W[1]);W[1].children[-1].location=(.08,0,-.44)
    if n=='king':
        cr=empty((0,.02,.80),(0,0,0),H);tor((0,0,0),.6,.09,g,parent=cr);N=8
        pts=[]
        for i in range(N):
            a=i/N*2*math.pi+R(22.5);x,y=.6*math.cos(a),.6*math.sin(a);cone((x,y,.24),.2,.01,.44,g,parent=cr,bev=0,v=4);sph((x,y,.5),.075,mat(('#e3263a','#19a35b')[i%2],.08,coat=1),parent=cr,seg=20)
        sph((0,0,.05),(.55,.55,.3),mat('#7d0d22',.8,sheen=.6),parent=cr)
        cp=sph((0,.3,.9),(1.32,.75,1.08),mat('#b0132b',.75,sheen=.5),parent=root);
        for i in range(17):
            a=R(200+i*140/16);sph((.86*math.cos(a),-.1+.82*math.sin(a),1.36-.08*math.cos(R(i*22))),.14,mat('#fffaf0',.95),parent=root,seg=20)
    if n=='whistle':
        w=empty((0,-1.03,.98),(0,0,25),root);cone((0,0,0),.13,.13,.13,g,rot=(90,0,0),parent=w);box((.16,0,.075),(.26,.12,.11),g,parent=w);tor((0,-.1,1.25),.76,.025,bk,rot=(24,0,0),parent=root)
    if n=='confetti':
        import random;random.seed(4)
        for i in range(34):
            a=random.uniform(-1.9,1.9);box((a,random.uniform(-.3,.5),random.uniform(1.2,3.3)),(.1,.02,.07),mat(random.choice(['#ff3b45','#ffc53d','#19a35b','#2f7bff','#ffffff']),.5),rot=[random.uniform(0,360) for _ in range(3)],parent=root,bev=.005)
    if n=='trophy':
        t=empty((0,-1.18,.62),(0,0,0),root);cone((0,0,.42),.13,.34,.5,g,parent=t);cone((0,0,.1),.05,.05,.25,g,parent=t);cone((0,0,-.05),.22,.18,.1,bk,parent=t)
        for s in(-1,1):tor((s*.34,0,.45),.14,.035,g,rot=(90,0,0),parent=t)
CH={
 'face':dict(turn=0,zoom=1.75,cz=1.86,lid=.1,tilt=8,brow=10,wings=((12,0),(12,0))),
 'l1':dict(body='#c9a26a',dark='#a57f49',belly='#fff0cf',lid=.42,tilt=-6,acc=['egg'],noears=1,wings=((8,0),(34,-12)),dart=1,drot=(20,120,0),flight='#8fd3ff',look=(0,-.2)),
 'l2':dict(cz=1.62,zoom=.95,body='#4d8f5a',dark='#2f6a3c',belly='#eaf3cf',lid=0,acc=['propeller'],noears=1,wings=((46,0),(100,-22)),dart=1,drot=(8,40,0),flight='#ffc53d',mouth='open'),
 'l3':dict(body='#3f6fb5',dark='#28508c',belly='#dce9fb',lid=.22,tilt=0,acc=['cap'],noears=1,wings=((14,0),(128,-22)),dart=1,drot=(8,62,0),flight='#ff3b45',head=(0,8,0)),
 'l4':dict(body='#8a5a34',dark='#63391c',belly='#f3dfba',lid=.12,acc=['glasses'],wings=((12,0),(128,-22)),dart=1,drot=(8,62,0),flight='#2f7bff',look=(.2,.1)),
 'l5':dict(body='#c06a2b',dark='#8f4917',belly='#ffe6bf',lid=.18,tilt=10,acc=['headband'],wings=((40,-10),(128,-22)),dart=1,drot=(8,62,0),flight='#ff5a36',brow=14),
 'l6':dict(body='#6d5a4c',dark='#4a3b30',belly='#e6d8c6',lid=.32,tilt=4,acc=['flatcap'],noears=1,wings=((14,0),(128,-22)),dart=1,drot=(8,62,0),flight='#19a35b'),
 'l7':dict(body='#5a4696',dark='#3c2c6e',belly='#e6dcfb',lid=0,acc=['shades'],wings=((36,-14),(128,-22)),dart=1,drot=(8,62,0),flight='#ffc53d',head=(0,-7,0)),
 'l8':dict(body='#23262f',dark='#121419',belly='#d9d9de',lid=.26,tilt=14,brow=18,acc=['mohawk'],shirt=('#ff2e93','#ffd23d'),collar='#111318',wings=((62,-10),(128,-22)),dart=1,drot=(8,62,0),flight='#ff2e93'),
 'l9':dict(cz=1.62,zoom=.95,body='#4a5568',dark='#2d3646',belly='#c6d0de',lid=(.3,0),tilt=16,acc=['cyborg'],noears=1,wings=((14,0),(128,-22)),dart=1,drot=(8,62,0),flight='#ff1c2e'),
 'l10':dict(cz=1.6,zoom=.97,body='#f2efe8',dark='#c9b989',belly='#fffdf6',lid=.24,tilt=12,brow=12,acc=['king'],noears=1,wings=((26,-10),(128,-22)),dart=1,drot=(8,62,0),flight='#ffc53d'),
 'ref':dict(lid=.1,tilt=8,brow=8,acc=['whistle'],shirt=('#fbfbfb','#15171c'),collar='#15171c',wings=((16,-8),(150,0))),
 'hero':dict(lid=.1,tilt=8,brow=10,wings=((58,-8),(128,-22)),dart=1,drot=(8,62,0),mouth='open',look=(.1,.1)),
 'win':dict(zoom=.88,cz=1.7,lid=0,mouth='open',wings=((148,0),(148,0)),acc=['confetti','trophy'],look=(0,.3)),
 'sad':dict(lid=.5,tilt=-16,wings=((4,0),(4,0)),head=(12,6,0),look=(0,-.5)),
}
def scene(o,out,px,samples,az=0):
    reset();MATS.clear()
    root,H,W=owl(o)
    for a in o.get('acc',[]):acc(a,H,W,root)
    root.rotation_euler=(0,0,R(o.get('turn',-14)))
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=samples;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5
    sc.render.film_transparent=True;sc.render.resolution_x=px;sc.render.resolution_y=int(px*1.12);sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Punchy'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.4,.55,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
    def area(l,e,s,c):
        d=bpy.data.lights.new('a','AREA');d.energy=e;d.size=s;d.color=c;ob=bpy.data.objects.new('a',d);sc.collection.objects.link(ob);ob.location=l;ob.rotation_euler=(Vector((0,0,1.4))-Vector(l)).to_track_quat('-Z','Y').to_euler()
    area((-3.2,-4.5,5),520,2.6,(1,.95,.88));area((4,-3,2.2),130,3,(.7,.8,1));area((2.6,3.4,4.2),700,1.6,(1,.35,.3));area((-3.4,2.6,3),300,1.6,(1,.6,.3))
    c=bpy.data.cameras.new('c');c.lens=62;co=bpy.data.objects.new('c',c);sc.collection.objects.link(co);co.location=(0,-9.2,2.15);co.rotation_euler=(Vector((0,0,o.get('cz',1.52)))-co.location).to_track_quat('-Z','Y').to_euler();sc.camera=co
    c.lens=74*o.get('zoom',1);c.shift_x=.045 if o.get('dart') is not None else 0;sc.render.filepath=out;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
    if px>300:pass
    bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    px,sm=int(sys.argv[1]),int(sys.argv[2])
    for k in (sys.argv[3:] or CH):scene(CH[k],os.path.abspath(f'r{px}_{k}.png'),px,sm)
