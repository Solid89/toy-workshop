import sys; sys.path.insert(0,'/home/user/tw35/repo/tools/render3d')
from kit import reset, lights, camera, render, area
import robot as R
which=sys.argv[-1]
reset(64); lights(); area((0,-7,2.2),(0,0,2.0),4,150,(1,.95,.9)); r=R.Robot(); r.parts()
p=dict(R.REST,yaw=14,headyaw=8,headroll=-4,lh=(-1.16,-.52,2.35),lhd=(-.30,-.1,1),lc=.03,rh=(1.02,-.42,1.05),look=(.06,-.05),mouth='grin',brow=.9,browa=-8,tilt=-2)
if which=='win': p.update(yaw=0,headroll=0,lh=(-1.15,-.4,2.75),lhd=(-.3,-.1,1),rh=(1.15,-.4,2.75),rhd=(.3,-.1,1),rc=.03,look=(0,0),tilt=0)
p.update(x=0,y=0,z=0); r.pose(**p)
camera((0,0,1.62),6,4.1,900); render(f'/tmp/claude-0/s/609696677324/scratchpad/ipadmock/bot_{which}.png')
