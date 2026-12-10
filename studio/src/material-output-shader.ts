/** Original OutputAlpha/Premultiply/Delinearize/AlphaTest in preserved main
 * composition order. Activation and fragment-stage inputs are explicit.
 * This library is not yet connected to the accepted application renderer.
 */
export const sparkMaterialOutputGLSL=`
struct SparkMaterialOutput { vec4 color; bool discarded; };
SparkMaterialOutput sparkMaterialOutput(vec4 color,float opacity,float threshold,
 bool applyOpacity,bool premultiply,bool delinearize,bool alphaTest){
 if(applyOpacity)color.a*=opacity;
 if(premultiply)color.rgb*=color.a;
 if(delinearize)color.rgb=pow(max(color.rgb,vec3(0.0)),vec3(0.4545454680919647));
 return SparkMaterialOutput(color,alphaTest&&color.a<=threshold);
}
`;
