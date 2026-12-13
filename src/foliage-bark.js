// Rob Tuytel, Bark Brown 02, CC0. https://polyhaven.com/a/bark_brown_02
// Decode in linear space for the normal map. ImageBitmap ignores Texture.flipY.
import diffuse from './materials/bark_brown_02_diff.jpg'
import normal from './materials/bark_brown_02_nor_gl.jpg'
export async function barkMaps(T,low){
 const decode=async (bytes,color)=>{
   const options={imageOrientation:'flipY',colorSpaceConversion:'none'}
   if(low)Object.assign(options,{resizeWidth:1024,resizeHeight:1024,resizeQuality:'high'})
   const image=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}),options)
   const texture=new T.Texture(image)
   if(color)texture.colorSpace=T.SRGBColorSpace
   texture.wrapS=texture.wrapT=T.RepeatWrapping
   texture.anisotropy=low?2:6
   texture.needsUpdate=true
   return texture
 }
 try{
   const [map,normalMap]=await Promise.all([decode(diffuse,true),low?null:decode(normal,false)])
   return {map,normalMap,normalScale:new T.Vector2(.72,.72)}
 }catch{ return null }
}
