# The White Tower, straightened to a frontal view like the other fronts. Not Moria's photo:
# "HaMigdal HaLavan (The White Tower), Ramla IMG 5224.JPG" by Deror_avi, Wikimedia Commons, CC BY-SA 3.0
# (https://commons.wikimedia.org/wiki/File:HaMigdal_HaLavan_(The_White_Tower),_Ramla_IMG_5224.JPG).
# The input is a 649 x 1565 view of that photo (tools/streets/originals/white-tower-source.png). Height: 27 m to the top
# of the masonry (Wikipedia), the railing on top is extra. Changes: straightened, sky and surroundings removed.
# Usage: python3 white_tower.py   -> cover/facades/white-tower.webp, build/white_tower.json
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
import numpy as np, cv2
from PIL import Image
im=np.asarray(Image.open(HERE + '/originals/white-tower-source.png').convert('RGB'))[...,::-1].copy()
h0,w0=im.shape[:2]
src=np.float32([(110,640),(545,640),(568,1500),(90,1500)])
W=478; H=860*1.06
dst=np.float32([(0,0),(W,0),(W,H),(0,H)])
Hm=cv2.getPerspectiveTransform(src,dst)
# outline of the tower and the ruin in front (source px)
poly=np.int32([(178,45),(450,45),(450,126),(490,126),(492,355),(500,360),(502,610),(512,612),(548,1200),(560,1205),(588,1215),(595,1260),(605,1530),(88,1530),(92,1500),(106,640),(132,620),(136,365),(146,358),(148,126),(178,126)])
a=np.zeros((h0,w0),np.uint8); cv2.fillPoly(a,[poly],255)
b,g,r=[im[...,i].astype(int) for i in range(3)]
sky=(b>r+25)&(b>130)&(b>=g)
a[sky]=0
a[(r>190)&(g>150)&(b<90)]=0   # the yellow gate in front
a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
corners=np.float32([[0,0],[w0,0],[w0,h0],[0,h0]]).reshape(-1,1,2)
c=cv2.perspectiveTransform(corners,Hm).reshape(-1,2)
T=np.array([[1,0,-c[:,0].min()],[0,1,-c[:,1].min()],[0,0,1]])
M=T@Hm; ow=int(c[:,0].max()-c[:,0].min()); oh=int(c[:,1].max()-c[:,1].min())
o=cv2.warpPerspective(im,M,(ow,oh),flags=cv2.INTER_CUBIC); oa=cv2.warpPerspective(a,M,(ow,oh))
ys,xs=np.where(oa>128); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
o=o[y0:y1,x0:x1]; oa=oa[y0:y1,x0:x1]
# masonry top / ground in the output
def mp(p): q=cv2.perspectiveTransform(np.float32([[p]]),M)[0,0]; return q[0]-x0,q[1]-y0
top=mp((320,126))[1]; base=mp((320,1528))[1]
print('out',o.shape,'masonry top y',top,'ground y',base)
ppm=(base-top)/27.0
print('ppm',ppm,'height m',o.shape[0]/ppm,'width m',o.shape[1]/ppm, 'tower front width m', (mp((568,1500))[0]-mp((90,1500))[0])/ppm)

w_m, h_m = o.shape[1]/ppm, o.shape[0]/ppm
im2 = Image.fromarray(np.dstack([o[...,::-1],oa])); th = round(h_m*8.18*1.075*3)   # 3 x its full-screen size, as the other photos
im2 = im2.resize((round(im2.size[0]*th/im2.size[1]), th), Image.LANCZOS)
im2.save(ROOT + '/cover/facades/white-tower.webp', 'WEBP', quality=85, method=6, alpha_quality=85)
json.dump(dict(file='cover/facades/white-tower.webp', w=round(w_m, 2), h=round(h_m, 2), kind='photo', label='המגדל הלבן',
               source='Wikimedia Commons, Deror_avi, CC BY-SA 3.0'), open(HERE + '/build/white_tower.json', 'w', encoding='utf8'), ensure_ascii=False)
print('white tower', round(w_m, 2), 'x', round(h_m, 2), 'm', im2.size)
