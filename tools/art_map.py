"""Cut the approved world-map screenshot into separate pieces for the scrolling map: medals, scenery, controls, cloth grain. Run after art.py."""
import cv2, numpy as np
from art_lib import load, save, rmask, smooth, weave
raw=load('map.png'); H,W=raw.shape[:2]; yy,xx=np.mgrid[0:H,0:W]
def poly(pts,soft=.7):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.round(np.array(pts)*16).astype(np.int32)],255,cv2.LINE_AA,4); return cv2.GaussianBlur(m,(0,0),soft).astype(np.float32)/255
def put(n,img,al,box,q=90):
    x0,y0,x1,y1=box; out=img.copy(); out[...,3]=al*255 if al.max()<=1.01 else al; save(n,out[y0:y1,x0:x1],q)
def cut(n,pts,box,sure=5,q=90,holes=()):
    """outline by hand, edge by grabCut"""
    x0,y0,x1,y1=box; p=poly(pts,0.01)>.5; g=np.zeros((H,W),np.uint8); g[p]=cv2.GC_PR_FGD; g[cv2.erode(p.astype(np.uint8),np.ones((2*sure+1,)*2,np.uint8))>0]=cv2.GC_FGD
    for cx,cy,r in holes: cv2.circle(g,(cx,cy),r,cv2.GC_PR_BGD,-1)
    a,b=max(0,y0-30),max(0,x0-30); s=g[a:y1+30,b:x1+30].copy()
    cv2.grabCut(raw[a:y1+30,b:x1+30,:3].astype(np.uint8).copy(),s,None,np.zeros((1,65)),np.zeros((1,65)),5,cv2.GC_INIT_WITH_MASK)
    f=np.zeros((H,W),np.uint8); f[a:y1+30,b:x1+30]=((s==1)|(s==3)); f=cv2.morphologyEx(f,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    k,l,st,_=cv2.connectedComponentsWithStats(f); f=(st[l,4]>200)&(l>0); put(n,raw,cv2.GaussianBlur(f.astype(np.float32),(0,0),.8),box,q); return f
# --- fixed controls
hud=raw.copy(); smooth(hud,800,42,896,86,(3,3),1.5,1); smooth(hud,236,1312,800,1418,(6,6),2.5); smooth(hud,392,90,628,130,(6,2),1.5,1); smooth(hud,70,856,240,898,(10,5),2,1)
title=np.maximum(rmask(raw.shape,309,14,703,97,34,.8),np.maximum(rmask(raw.shape,298,34,714,76,20,.8),rmask(raw.shape,374,88,641,133,20,.8)))
put('map_title',hud,title,(290,6,722,140)); put('map_coin',hud,rmask(raw.shape,751,34,902,93,29,.8),(744,28,910,100)); 
c=np.zeros((H,W),np.uint8); cv2.circle(c,(962,64),39,255,-1,cv2.LINE_AA); put('map_gear',hud,c.astype(np.float32),(916,18,1008,110))
put('map_play',hud,rmask(raw.shape,142,1268,880,1472,98,.8),(130,1256,892,1486)); put('map_plaque',hud,rmask(raw.shape,44,832,258,922,24,.8),(36,824,266,930))
# --- pieces
R=[(578,392),(590,378),(612,380),(630,392),(640,388),(630,372),(628,350),(640,342),(652,320),(690,312),(714,309),(727,316),(730,328),(750,338),(753,360),(759,376),(756,410),(742,418),(718,428),(722,446),(738,446),(742,424),(760,418),(778,436),(776,482),(758,494),(738,478),(724,466),(716,486),(700,508),(676,502),(648,500),(630,488),(626,468),(640,452),(640,430),(632,412),(600,410)]
robot=cut('map_robot',R,(570,300,790,515),4,92,((757,437,8),(757,475,9)))
bridge=cut('map_bridge',[(398,672),(402,640),(400,596),(402,576),(430,576),(432,598),(470,590),(505,586),(545,592),(578,612),(580,592),(608,592),(610,640),(614,700),(552,700),(545,665),(515,642),(480,642),(452,660),(438,678)],(390,570,622,706),3,92)
cut('map_blocks',[(50,1040),(86,1030),(86,962),(150,946),(206,962),(208,1032),(224,1040),(226,1068),(250,1080),(248,1140),(255,1146),(300,1146),(316,1165),(300,1190),(270,1205),(275,1216),(330,1200),(382,1212),(380,1226),(330,1212),(270,1230),(252,1210),(262,1190),(300,1170),(250,1156),(248,1172),(200,1180),(160,1170),(158,1142),(66,1144),(52,1130)],(44,940,390,1236),4)
cut('map_spools',[(846,918),(905,902),(964,918),(962,940),(954,950),(954,1016),(968,1034),(964,1056),(905,1070),(862,1062),(856,1076),(818,1086),(780,1074),(778,1056),(786,1046),(786,1014),(778,998),(800,986),(836,984),(858,992),(858,944)],(770,894,976,1092),4)
cut('map_cog',[(836,1118),(846,1090),(870,1076),(900,1072),(935,1082),(952,1110),(946,1142),(920,1162),(880,1166),(848,1148)],(830,1068,958,1170),3,92)
cut('map_bell',[(764,1122),(770,1108),(786,1104),(802,1112),(806,1126),(796,1140),(776,1140)],(758,1098,812,1146),3)
cut('map_dome',[(22,366),(44,350),(44,270),(60,232),(98,216),(102,204),(124,204),(128,216),(168,232),(192,268),(192,348),(216,364),(214,386),(170,398),(70,398),(24,386)],(16,198,222,404),4)
put('map_blueprint',raw,poly([(0,456),(258,416),(338,580),(200,602),(190,612),(152,660),(144,660),(150,620),(80,646),(76,638),(100,612),(18,620),(0,560)]),(0,410,344,666))
cut('map_lamp',[(0,0),(150,0),(160,26),(206,56),(235,99),(229,114),(62,186),(46,180),(45,148),(50,108),(38,150),(36,372),(0,372)],(0,0,244,372),4,92)
cut('map_cabinet',[(774,196),(800,187),(800,142),(818,130),(866,130),(880,142),(880,188),(888,188),(888,128),(896,112),(932,112),(940,128),(940,190),(950,190),(968,140),(1000,132),(1004,116),(1023,116),(1023,400),(924,400),(920,378),(952,368),(954,350),(778,348)],(768,106,1024,404),4,90)
put('map_pocket',raw,poly([(1040,398),(1004,430),(960,452),(880,472),(836,498),(812,545),(812,600),(828,625),(806,664),(850,676),(940,672),(1040,664)],5),(790,384,1024,694))
# --- medals: lettering out, the robot's hands and the track stubs gone
def medal(n,cx,cy,rx,ry,ears,face,mirror=False,keep=None):
    m=raw.copy(); b=110
    if mirror: m[:,cx:cx+b]=raw[:,cx-b+1:cx+1][:,::-1]
    d=np.hypot(xx-face[0],yy-face[1]); disc=d<face[2]-2; lum=m[...,:3].min(2); hue=m[...,2]-m[...,0]
    ink=disc&((lum>118)|((m[...,1]>150)&(m[...,2]>190)&(lum>85))) if mirror else disc&(m[...,2]>108)
    ink&=~((xx<face[0]-20)&(yy<face[1]-26)) if not mirror else (d<face[2]-14); ink=cv2.dilate(ink.astype(np.uint8),np.ones((11,11),np.uint8)).astype(bool)&disc
    if keep: ink&=~((np.abs(xx-keep[0])<keep[2])&(np.abs(yy-keep[1])<keep[3]))
    ref=disc&~ink&(d<face[2]-5); X=(xx-cx)/80; Y=(yy-cy)/80; F=np.stack([np.ones_like(X),X,Y,X*X,Y*Y,X*Y],2).astype(np.float32); al=cv2.GaussianBlur(ink.astype(np.float32),(0,0),2)[...,None]
    for c in range(3): f=F@np.linalg.lstsq(F[ref],m[...,c][ref],rcond=None)[0]; m[...,c]=m[...,c]*(1-al[...,0])+f*al[...,0]
    a=np.zeros((H*4,W),np.uint8)[:H]; big=np.zeros((2*b*4,2*b*4),np.uint8); q=lambda x,y:(int((x-cx+b)*4),int((y-cy+b)*4))
    cv2.ellipse(big,(q(cx,cy),(int(rx*8),int(ry*8)),0),255,-1)
    for x,y,r in ears: cv2.circle(big,q(x,y),int(r*4),255,-1)
    out=m[cy-b:cy+b,cx-b:cx+b].copy(); out[...,3]=cv2.resize(big,(2*b,2*b),interpolation=cv2.INTER_AREA); save(n,out,92)
medal('node_done',555,917,76.5,77,((479,915,17),(632,915,16.5)),(555,914,63),keep=(556,953,24,24))
medal('node_now',556,473,81,80,((474,473,18.5),(638,473,18.5)),(556,472,68),mirror=True)
medal('node_locked',541,254,75.5,72.5,((461,248,17.5),(613,248,17)),(541,250,60),keep=(540,287,18,22))
# --- cloth as light and dark specks over nothing, so any colour can be laid beneath
for n,p,sd in (('grain1',raw[715:885,720:1000,:3],21),('grain2',raw[150:300,640:772,:3],22)):
    t=weave(p,384,sd).mean(2); save('map_'+n,np.dstack([np.where(t>0,255,0)]*3+[np.clip(np.abs(t)*1.9,0,255)]),60)
