// Additional outdoor camera positions. Reuse the parent building's guide and
// map marker so the historic sequence of Blender cameras stays unchanged.
export const lawns=[
 {id:'west-clover',parent:'kirkland',en:'Kirkland Hall · Front lawn',view:[-32.25,-371.6,-38,-368.15,.32,.23]},
 {id:'sony-turf',parent:'sony',en:'17th & Horton (Sony Building) · Terrace garden',view:[573.70,459,571.1,464.2,1.27,.49]},
 {id:'court-grass',parent:'stevenson',en:'Stevenson Center · Garden',view:[-23,-7.6,-19,-4.2,1.43,.27]}
]
export const findLawn=id=>lawns.find(o=>o.id===id)
export const lawnAt=key=>lawns.find(o=>o.parent===key)
