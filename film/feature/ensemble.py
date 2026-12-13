from engine import *
from shots import *
from riders import rider
from walkers import walker
from math import atan2
def apply(s):
 paths=json.loads((P.parent/'people/routes574.json').read_text())
 group=b.data.collections.new('Passing period | walks and wheels')
 s.collection.children.link(group)
 idx=0
 def place(k,r,kind,m,side,velocity):
  nonlocal idx
  idx+=1
  start,end=cuts[k];center=(start+end)*.5
  pts=[Vector((x,-z,y)) for x,y,z in paths[r]['path']]
  d=[0]
  for a,c in zip(pts,pts[1:]):d.append(d[-1]+(c-a).length)
  def point(distance):
   i=max(1,min(len(pts)-1,next((j for j,v in enumerate(d) if v>distance),len(pts)-1)))
   return pts[i-1].lerp(pts[i],(distance-d[i-1])/(d[i]-d[i-1]))
  obj=walker(s,idx,abs(velocity),start) if kind=='walk' else rider(s,kind,idx,abs(velocity))
  for item in [obj,*obj.children_recursive]:
   if s.collection.objects.get(item.name):
    group.objects.link(item);s.collection.objects.unlink(item)
  obj['route']=r;obj['mode']=kind;obj['shot']=k
  last=None
  for f in range(start-2,end+4,2):
   t=m+velocity*(f-center)/24
   p=point(t)
   axis=(point(t+1.2)-point(t-1.2)).normalized()
   obj.location=p+Vector((-axis.y*side,axis.x*side,.011))
   if velocity<0:axis=-axis
   angle=atan2(axis.y,axis.x)
   if last is not None:angle+=2*math.pi*round((last-angle)/math.tau)
   last=angle
   obj.rotation_euler.z=angle
   obj.keyframe_insert(data_path='location',frame=f);obj.keyframe_insert(data_path='rotation_euler',frame=f,index=2)
  for t,v in [(start-2,True),(start-1,False),(end+1,False),(end+2,True)]:
   for item in [obj,*obj.children_recursive]:
    item.hide_render=v;item.keyframe_insert(data_path='hide_render',frame=t)
 for zone,entries in {
 'wyatt':[(31,'walk',36,.39,1.32),(31,'walk',35.5,1.0,1.41),(31,'walk',41.6,-.94,-1.24),(31,'bike',25.7,-.27,3.38)],
 'ingram':[(188,'walk',11,-.4,1.39),(188,'walk',11.36,.33,1.34),(192,'bike',14,.33,-3.74),(169,'walk',25,-.25,-1.22),(169,'scooter',10,.2,3.5),(113,'walk',17,.35,1.4)],
 'library':[(76,'bike',14.9,-.34,3.78),(76,'walk',12.69,.54,-1.36),(76,'walk',21.73,.56,1.21),(32,'walk',4,.31,-1.33),(32,'walk',4.37,-.44,-1.28)],
 'esb':[(10,'scooter',12.8,-.42,3.52),(10,'walk',19,.51,-1.25),(10,'walk',24,.33,1.26),(10,'walk',24.5,-.26,1.29),(78,'bike',11.2,.33,-3.98),(78,'walk',6,-.56,1.33),(337,'walk',8,.39,1.42),(337,'walk',8.28,-.29,1.38),(9,'walk',9,-.45,-1.42)],
 'isis':[(39,'walk',5,-.52,-1.30),(39,'walk',5.33,.22,-1.29),(39,'scooter',11.77,.52,3.14)],
 'gym':[(79,'walk',31,.21,-1.37),(21,'walk',34,.37,1.28),(169,'bike',19,.4,-3.65)],
 'gold':[(5,'walk',16,-.41,1.37),(5,'walk',15.6,.26,1.35),(6,'walk',10,.37,1.34),(0,'scooter',8,.24,3.17),(188,'bike',12,.33,3.78),(192,'walk',9,.22,1.27),(169,'walk',23,.36,-1.23)]
 }.items():
  for item in entries:place(zone,*item)
 print('CAST',idx,len(group.objects),flush=True)
