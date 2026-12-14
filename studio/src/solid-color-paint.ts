import * as THREE from 'three';
import type {CompatibilityCore,PreviewMaterial} from './core';
import {sparkFacePaintGLSL} from './face-paint-shader';
import {sparkTextureColorGLSL} from './texture-color-shader';
import {nativeBlendOptions} from './material-blend';

const vertexShader=`
#ifdef PAINT_FILE
varying vec2 paintUv;
#endif
#ifdef PAINT_BASE_POSITION
attribute vec3 paintBasePosition;
#endif
uniform mat4 paintVideoProjection;
uniform vec2 paintVideoScale;
varying vec2 paintCameraUv;
${sparkFacePaintGLSL}
void main(){
 vec4 base=vec4(position,1.0);
 #ifdef PAINT_FILE
 paintUv=uv;
 #endif
 #ifdef PAINT_BASE_POSITION
 vec4 cameraBase=vec4(paintBasePosition,1.0);
 #else
 vec4 cameraBase=base;
 #endif
 paintCameraUv=sparkFacePaintCameraUv(paintVideoProjection*modelMatrix,cameraBase,paintVideoScale);
 gl_Position=projectionMatrix*modelViewMatrix*base;
}`;
const fragmentShader=`
#ifdef PAINT_FILE
uniform sampler2D paintImage;
uniform int paintImageMode;
varying vec2 paintUv;
${sparkTextureColorGLSL}
#endif
uniform sampler2D paintCameraTexture;
uniform vec3 paintControls;
uniform vec4 paintDiffuse;
uniform float paintOpacity;
uniform bool paintActive;
varying vec2 paintCameraUv;
${sparkFacePaintGLSL}
void main(){
 vec4 cameraValue=vec4(0.5,0.5,0.5,1.0);
 if(paintActive)cameraValue=texture2D(paintCameraTexture,paintCameraUv);
 vec4 diffuse=paintDiffuse;
 #ifdef PAINT_FILE
 diffuse*=sparkTextureColor(texture2D(paintImage,paintUv),paintImageMode);
 #endif
 vec4 color=sparkFacePaintColor(cameraValue,diffuse,paintControls);
 gl_FragColor=vec4(color.rgb,color.a*paintOpacity);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

/** Solid colorTexture paint. emissive.xy holds the authored brightness and
 * background influence; they are not a light. Without a camera frame the
 * shader uses luma 0.5, which is the recovered mix constant. */
export function createCompiledColorPaintMaterial(core:CompatibilityCore,value:PreviewMaterial,image?:{texture:THREE.Texture;decodeMode:number},deformed=false):THREE.ShaderMaterial{
  const empty=value.omitted_features.includes('compiledColorPaintMissingDiffuse');
  if(!image&&!empty&&!value.omitted_features.includes('compiledColorPaintSolid'))throw new Error('Compiled paint image binding is missing.');
  const brightness=value.emissive[0],influence=value.emissive[1];
  const controls=core.facePaintUniforms({paint_brightness:brightness,background_influence:influence}).controls;
  if(controls.length<3||controls.some(item=>!Number.isFinite(item)))throw new Error('Solid color paint controls are incomplete.');
  const material=new THREE.ShaderMaterial({
    name:value.name+' (color paint)',
    defines:{...(image?{PAINT_FILE:1}:{}),...(deformed?{PAINT_BASE_POSITION:1}:{})},
    vertexShader,fragmentShader,
    uniforms:{
      paintVideoProjection:{value:new THREE.Matrix4()},
      paintVideoScale:{value:new THREE.Vector2(1,1)},
      paintCameraTexture:{value:null},
      paintControls:{value:new THREE.Vector3(controls[0],controls[1],controls[2])},
      paintDiffuse:{value:new THREE.Vector4(value.color[0],value.color[1],value.color[2],value.color[3])},
      ...(image?{paintImage:{value:image.texture},paintImageMode:{value:image.decodeMode}}:{}),
      paintOpacity:{value:value.opacity},
      paintActive:{value:false},
    },
    ...nativeBlendOptions(5,true),
    side:value.double_sided||value.cull_mode==='none'?THREE.DoubleSide:value.cull_mode==='front'?THREE.BackSide:THREE.FrontSide,
    depthTest:value.depth_test,depthWrite:value.depth_write,
  });
  material.userData.sparkMaterialFamily=image?'colorPaintFile':empty?'colorPaintMissingDiffuse':'colorPaintSolid';
  return material;
}
