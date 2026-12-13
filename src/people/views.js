export const classViews=[
 {id:'between-classes',building:'fgh',zh:'下课路上',en:'Between classes',view:[-109.55,55.97,-104.85,57.14,1.46,1.04]},
 {id:'courtyard-chat',building:'stevenson',zh:'课间交谈',en:'Courtyard conversation',view:[-5.15,23.16,-7.84,23.56,1.57,1.37]},
 {id:'peabody-walk',building:'wyatt',zh:'结伴上课',en:'On the way to class',view:[279.35,480.1,277.6,487.2,1.46,1.14]},
 {id:'commons-path',building:'commons',zh:'林荫步道',en:'Commons paths',view:[374,325,355,316,1.68,1.56]},
 {id:'sarratt-crossing',building:'sarratt',zh:'课间人流',en:'Passing period',view:[-183,-211,-194,-171,1.68,1.52]}
]
export const previews=Object.fromEntries(classViews.map(v=>[v.id,v.view]))
