import {publicAsset} from './public-asset';
import {resolveCompiledSkins} from './skin-palette';
import {bodyManifestUpdate} from './body-ports';
import {withImageCollections} from './source-scene';
import {projectAuthoredPbrFaceImages} from './authored-pbr-face-image';
import {recoverCompiledMultiplyMaterials,recoverCompiledPbrSurfaces} from './compiled-material-recovery';
import type {PatchPlayback} from './patch-material';
import {stringifyFloatInputs} from './float-json';
import {prepareFaceBlend as prepareFaceBlendOperation,type PreparedFaceBlend} from './prepared-face-blend';
import type {ParticleTickRequest,ParticleTickResult,ParticleTransformRequest,ParticleTransformResult,
  ParticleRandomState,ParticleRandomRequest,ParticleRandomResult,ParticleSeededTickRequest,ParticleSeededTickResult,
  ParticleInitializeRequest,ParticleInitialized,ParticleEmitterState,ParticleConfigFields,ParticleResolvedConfig,
  ParticleConfigApplyRequest,ParticleConfigApplied,ParticleRenderRequest,ParticleSortRequest,ParticleDefaultPrefab,
  ParticleClearRequest,ParticleCleared} from './particle-types';
export interface SourceDocument { original_json:string; original_sha256:string|null; representation:string }
export interface PreservedPackage {sha256:string;archive_hex:string;source_member:string|null;root_document:string;added_files?:Record<string,string>}
export interface PackageAsset {path:string;sha256:string;bytes:number;data_hex:string}
export interface SceneNode { id:string; document:string; pointer:string; parent:string|null; identifier:string|null; model:string; name:string; category:string; properties_json:string }
export interface PreviewFace {face_id:number;eyes_mode:string;mouth_mode:string;draw_halo:boolean;resolution:string;distortion_mode:string;material_enabled:boolean;extracted_texture_ids:string[]}
export interface PreviewNode {id:string;name:string;model:string;parent:string|null;transform:{position:number[];rotation:number[];scale:number[]};local_matrix:number[];visible:boolean;asset_locator:string|null;material_ids:string[];light:{kind:string;color:number[];intensity:number}|null;face:PreviewFace|null}
export interface PreviewMaterial {source_node_id:string;name:string;kind:string;color:number[];color_encoding:string;emissive:number[];emissive_strength:number;metallic:number;roughness:number;shininess:number;clearcoat?:{strength:number;roughness:number};opacity:number;blend_mode:string;cull_mode:string;double_sided:boolean;depth_test:boolean;depth_write:boolean;alpha_test:number;vertex_color_enabled:boolean;omitted_features:string[];diffuse_texture_id:string|null;texture_bindings?:Record<string,string>;emissive_face_texture_id?:string|null;diffuse_texture_transform:Record<string,unknown>|null;image_textures?:Record<string,{texture_id:string;scale:number}>;specular_color?:number[]|null}
export interface PreviewScene {compiled_document?:string;nodes:PreviewNode[];materials:Record<string,PreviewMaterial>;notes:string[];mesh_instances:number;dynamic_face_meshes:number}
export interface CompiledSceneBase {
  identifier:string;name:string;hidden:boolean;material_identifier:string;layer_identifier:string;
  rendering_order_decimal:string;render_pass:string;transform:PreviewNode['transform'];local_matrix:number[];
  stored_global_transform:PreviewNode['transform'];camera_visibility:Record<string,boolean>;
  output_visibility:Record<string,boolean>;animation_mask:Record<string,boolean>;
}
export interface CompiledSceneAsset {pointer:string;model:string;identifier:string;file_name:string|null;source_identifier:string|null}
export interface CompiledSceneObject {
  pointer:string;model:string;parent_identifier:string|null;base:CompiledSceneBase;prefab_identifier:string|null;
  surfaces:{pointer:string;identifier:string;material_identifier:string;joints:unknown[]}[];
  face:{face_id_decimal:string;eyes:string;mouth:string;halo:string;distortion:string;distortion_strength:number}|null;
  tracker_face_id_decimal:string|null;
  prototype_identifier?:string|null;
}
export interface CompiledBlockPrototype {pointer:string;identifier:string;file_name:string}
export interface CompiledBlockLink {host_document:string;host_pointer:string;host_identifier:string;prototype_identifier:string;target_document:string}
export interface CompiledInstanceLayout {
  mounts:{instance_id:string;source_document:string;host_object_key:string|null}[];
  objects:{key:string;instance_id:string;source_document:string;source_pointer:string;source_identifier:string;model:string;parent_key:string|null}[];
  resources:{key:string;instance_id:string;source_document:string;source_pointer:string;identifier:string;kind:'prefab'|'material'|'texture';model:string}[];
  references:{owner_object_key:string;source_pointer:string;kind:'prefab'|'material';identifier:string;target_resource_key:string|null}[];
  issues:{pointer:string;message:string}[];
}
export interface CompiledSceneGraph {
  format_version:number;camera_identifier:string;camera_near:number;camera_far:number;scripting_world_unit:string;
  objects:CompiledSceneObject[];prefabs:CompiledSceneAsset[];materials:CompiledSceneAsset[];textures:CompiledSceneAsset[];
  block_prototypes?:CompiledBlockPrototype[];
  issues:{pointer:string;message:string}[];playback_implemented:boolean;
}
export interface PngImage {width:number;height:number;rgba:number[];source_sha256:string;rgba_sha256:string;ignored_ancillary_chunks:string[]}
export interface MeshData {source_sha256:string;positions:number[];normals:number[]|null;tangents:number[]|null;uvs:number[]|null;colors:number[]|null;indices:number[];bounds:number[][];vertex_count:number;triangle_count:number;vertex_stride:number}
export interface FaceTemplate {source_sha256:string;positions:number[];normals:number[];uvs:number[];indices:number[];vertex_count:number;topology_edits:{source_field:number;remove_start:number;remove_end:number;replacement_indices:number[]}[];deformation_table_offsets:number[]}
export interface NativeFaceTemplate {geometry:FaceTemplate;position_scale:number;deformations:unknown[]}
export type FaceTopologyOptions=Pick<PreviewFace,'mouth_mode'|'eyes_mode'|'draw_halo'>;
export interface FaceTopology {settings:number[];selected_fields:number[];indices:number[]}
export interface CameraRequest {frame:[number,number];orientation:number;viewport:[number,number];span:number;focal:number;offset:[number,number];near:number;far:number;orthographic_scale:number}
export interface CameraProjection {perspective:number[];orthographic:number[];cropped:number[];video_texture_scale:number[]}
export type TextureAffine=[number,number,number,number,number,number];
export interface TextureTransform {affine:TextureAffine;matrix:number[]}
export interface MaterialLodRequest {camera_basis:[number,number,number,number];camera_position:[number,number,number,number];object_position:[number,number,number,number];available_variants:number}
export interface MaterialLodSelection {requested:number;selected:number;specialization:{vertex_lighting:boolean;multiscattering:boolean;baked_ibl_brdf:boolean;simple_analytic:boolean;vertex_normals:boolean}}
export interface MaterialLodMatrixRequest {camera_matrix:number[];model_matrix:number[];available_variants:number}
export interface MaterialLodMatrixSelection {camera_position:[number,number,number,number];selection:MaterialLodSelection}
export interface MaterialUniformRequest {
  linearize_colors:boolean;base_color_argb:number;emissive_argb:number;specular_color_argb:number;sheen_color_argb:number;
  emissive_strength:number;occlusion_strength:number;roughness:number;metallic:number;specular_weight:number;
  sheen_roughness:number;clearcoat_strength:number;clearcoat_roughness:number;clearcoat_normal_scale:number;normal_scale:number;
}
export interface MaterialUniforms {material_lighting:number[];extended_material_lighting:number[];normal_scale:number;clearcoat_normal_scale:number}
// Resolved native inputs; these contracts do not infer the live scene context.
export interface MaterialOutputRequest {alpha_test_byte:number;premultiply_byte:number;source_encoding:number;renderer_context:number}
export interface MaterialOutputOptions {descriptor:number[];alpha_test:boolean;premultiply:boolean;delinearize:boolean}
export type CompiledMaterialModel='defaultMaterial'|'metallicRoughnessPbrMaterial';
export interface CompiledMaterialDefaultField {kind:'string'|'integer'|'double'|'boolean'|'enum';value:string|number|boolean;enum_values?:{value:number;name:string}[]}
export interface CompiledMaterialDefaults {model_name:CompiledMaterialModel;fields:Record<string,CompiledMaterialDefaultField>}
export interface FramebufferSrgbFormatRequest {format:number;usage:number;format_capabilities:number;upload_srgb:boolean;sized_srgb:boolean}
export interface FramebufferGlFormat {internal:number;external:number;component_type:number}
export interface TextureFormatRequest {format:number;framebuffer_srgb_capability:boolean}
export interface TextureFormatProperties {source_format:number;native_format:number;name:string;bytes:number[];srgb:boolean;framebuffer_action:'Unchanged'|'Disable'|'Enable'}
export interface ProjectColorSpaceRequest {studio_version:181;graphics_config:Record<string,unknown>}
export interface ProjectColorSpace {ordinal_decimal:string;name:'srgb_deprecated'|'srgb'|null;source:'missing_field'|'explicit_field';engine_color_mode:0|1|null;initial_desktop_viewport_format:16|19|null;initial_desktop_shader_context:0|1|null;shader_context_verified:false}
// Encoding only: metadata is opaque and entry_id includes the channel's base.
export interface ColorSpaceMessageRequest {studio_version:181;entry_id:number;metadata:readonly number[];mode:number}
export interface CameraI420Request {studio_version:181;width:number;height:number;source_stride:number;source_offset:number;bgra:Uint8Array}
export interface CameraI420Planes {width:number;height:number;chroma_width:number;chroma_height:number;y:Uint8Array;u:Uint8Array;v:Uint8Array}
export interface CameraBgraRequest {studio_version:181;width:number;height:number;y:Uint8Array;u:Uint8Array;v:Uint8Array}
export interface CameraBgraImage {width:number;height:number;bgra:Uint8Array}
export interface CameraTextureRequest {studio_version:181;native_format:17|20;width:number;height:number;source_stride:number;bgra:Uint8Array}
export interface CameraTextureImage {width:number;height:number;native_format:17|20;srgb:boolean;rgba:Uint8Array}
export interface ManifestFeatureRequest {studio_version:181;name:string;enabled_features:string[];optional_features:Record<string,boolean>}
export interface ManifestFeature {value:boolean;enabled_membership:boolean;optional_value:boolean|null}
export interface GatekeeperEntry {default_value:boolean;stored_value?:boolean|null;override_value?:boolean|null}
export interface GatekeeperRequest {studio_version:181;name:string;entries:Record<string,GatekeeperEntry>;fallback:boolean}
export interface GatekeeperResolution {value:boolean;present:boolean;source:'override'|'stored'|'default'|'fallback';default_value:boolean|null;stored_value:boolean|null;override_value:boolean|null}
// Legacy positional kernel API: patch stores native dev; dev stores native mode.
// Never pass a saved project's version directly. Use inspectSourceLoad first.
export interface ProjectVersion {prod:number;patch:number;dev:number}
export interface RuntimeProjectVersion {prod:number;dev:number;mode:number}
export interface FaceSourceRequest {studio_version:181;document_json:string}
export type CompiledFaceModel='facehigh'|'facetracker'|'faceIndices'|'blendShape';
export interface CompiledFaceDefaults {model_name:CompiledFaceModel;fields:Record<string,{kind:'string'|'integer'|'double'|'boolean'|'enum';value:string|number|boolean;enum_values?:{value:number;name:string}[]}>;excluded_fields:string[]}
export interface CompiledFaceEnumRequest {model:CompiledFaceModel;field:string;previous:number;value_decimal:string}
export interface FaceSourceCheck {fields:Record<string,{source:"default"|"authored";code_decimal:string|null;name:string|null;error:string|null}>}
export interface SourceLoadRequest {studio_version:181;document_json:string}
/** Scalar conversion only; missing-field defaults and gates are separate. */
export interface SourceBooleanRequest {studio_version:181;value_json:string}
export interface CompiledManifestRequest {studio_version:181;document_json:string}
export interface CompiledManifestFields {
 required_sdk_version:{major:number;mode:0|1|2|3};enabled_features:string[];unsupported_features:string[];
 face_tracker:{max_faces:number;min_version:number;min_nmlml_version:string}|null;
 hand_tracker:{max_hands:number;min_version:number}|null;
 world_tracker:{real_world_scale_estimation_with_fallback_enabled:boolean;real_world_scale_estimation_enabled:boolean;front_camera_enabled:boolean;back_camera_enabled:boolean;use_face_tracker:boolean;world_tracker_mode_raw:unknown|null;world_tracker_mode_text:string|null;moving_object_enabled:boolean|null}|null;
 face_warp_enabled:boolean|null;
 instruction:({[K in 'findFace'|'findHand'|'findPerson'|'findBody'|'findImage']:{front:boolean;back:boolean}}&{tokens:string[]})|null;
 additional_enabled_changes:string[];runtime_configuration_resolved:boolean;runtime_configuration_key_count:number;optional_capabilities:{name:string;allowed:boolean}[];
}
export interface SourceBoolean {value:boolean;native_json_tag:2|3|4|6}
export interface SourceLoadCheck {version:RuntimeProjectVersion|null;version_error:string|null;mode_warning:string|null;resolved_changes:string[]|null;override_error:{code:string;index:number|null}|null;enabled_changes:string[]|null;world_tracker_source:{raw_fields:Record<string,unknown>;mode:{raw_value:unknown;scalar_text:string|null;moving_object_enabled:boolean|null;source_enum_parse_valid:boolean;source_enum_value_bits:string|null;source_enum_string_encoding:string|null}|null}|null}
export interface ProjectChangeRequest {studio_version:181;name:string;project_version?:ProjectVersion|null;enabled_changes:string[]}
export interface ProjectChangeResolution {value:boolean;source:'no_project'|'enabled_change'|'missing_change'|'version';crc32:number;registered_name:string|null;threshold:ProjectVersion|null}
export interface ProjectChangeVersionRequest extends ProjectChangeRequest {project_version:ProjectVersion}
export interface ProjectChangeVersionResolution {version:ProjectVersion|null;source:'enabled_change'|'missing_change'|'registered_version'|'not_enabled';crc32:number;registered_name:string|null}
export interface PropertyLoadRequest {studio_version:181;start:string;end?:string|null;model_version?:ProjectVersion|null;enabled_changes:string[]}
export interface PropertyLoadResolution {value:boolean;source:'legacy_shortcut'|'model_version_missing'|'version_range';legacy_eligible:boolean;range:ProjectChangeRangeResolution|null}
export interface ProjectChangeRangeRequest {studio_version:181;start:string;end?:string|null;project_version:ProjectVersion;enabled_changes:string[]}
export interface ProjectChangesNormalizeRequest {studio_version:181;project_version:ProjectVersion;enabled_changes:string[]}
export interface ProjectChangesNormalized {project_version:ProjectVersion;enabled_changes:string[];changes:{name:string;crc32:number;registered_name:string|null;threshold:ProjectVersion|null;disposition:'retained'|'unregistered'|'version_implied'|'duplicate'}[]}
export interface ProjectChangeRangeResolution {value:boolean;start:ProjectChangeVersionResolution;end:ProjectChangeVersionResolution|null}
export interface ProjectFeatureRequest extends ProjectChangeRequest {overrides:Record<string,boolean>;entries:Record<string,GatekeeperEntry>;fallback:boolean}
export interface ProjectFeatureResolution {value:boolean;source:'project_override'|'version_rule'|'underlying';registered_change:string|null;rule:ProjectChangeResolution|null;underlying:GatekeeperResolution|null}
// Version-only analysis; actual context overrides and changes remain separate.
export interface ProjectVersionCheck {version:ProjectVersion;loaded_version?:RuntimeProjectVersion|null;version_eligible_settings:string[];version_ineligible_settings:string[]}
export type ManifestFeatureTransferRequest=Omit<ManifestFeatureRequest,'name'>;
export type ManifestFeatureLoadRequest=ManifestFeatureTransferRequest;
/** Feature collections only; does not load typed capability configuration. */
export interface ManifestFeaturesLoaded {enabled_features:string[];optional_features:Record<string,boolean>}
/** Explicit loaded booleans only. Required values must be supplied; optional
 * children may be omitted or null. This does not infer historical defaults. */
export interface ManifestPropertiesRequest {studio_version:181;properties:Record<string,boolean|null>;enabled_features:string[]}
export interface ManifestProperties {emitted_features:string[];enabled_features:string[];absent_optional_properties:string[]}
export interface ManifestFeatureDescriptor {name:string;crc32:number}
// Canonical feature projection; this does not encode the complete native wire manifest.
export interface ManifestFeatureTransfer {enabled_features:string[];optional_features:Record<string,boolean>;enabled_descriptors:ManifestFeatureDescriptor[];optional_descriptors:ManifestFeatureDescriptor[]}
export interface CameraUploadAffineRequest {studio_version:181;rotation:number;flag0:number;flag1:number}
export interface TextureColorRequest {studio_version:181;encoding:number;premultiplied:number}
export interface TextureColorSelection {mode:0|1|2|3|4;function_name:string}
// Raw storage preserves inactive slots, arbitrary float bits and UBO padding.
export interface LightUniformState {ubo:number[];separate_lights:number[][];separate_shadows:number[][];separate_count:number;separate_ambient:number[]}
export interface LightUniformRecord {ambient:number[];intensity:number[];position:number[];direction:number[];attenuation:number[];inner_cos:number;outer_cos:number;shadow_matrix:number[];excluded_names:string[]|null}
export interface LightUniformRequest {use_uniform_block:boolean;block_available:boolean;draw_name:string;records:LightUniformRecord[];previous:LightUniformState}
export interface LightUniformResult {state:LightUniformState;qualifying_count:number;selected_source_indices:number[]}
// Collector 142646c10 passes A=camera view, B=light node global transform.
export type LightSource={kind:'ambient';ambient:number[]}
  |{kind:'point';ambient:number[];intensity:number[];attenuation:number[];matrix_a:number[];matrix_b:number[]}
  |{kind:'directional';ambient:number[];intensity:number[];matrix_a:number[];matrix_b:number[]}
  |{kind:'spot';ambient:number[];intensity:number[];attenuation:number[];inner_cos:number;outer_cos:number;matrix_a:number[];matrix_b:number[]};
// Resolved runtime fields. Saved spotlight degree fields need a separate adapter.
export type LightModel={kind:'ambient';color_argb:number;intensity:number}
  |{kind:'directional';color_argb:number;intensity:number;global_matrix:number[]}
  |{kind:'point';color_argb:number;intensity:number;global_matrix:number[];attenuation:number[]}
  |{kind:'spot';color_argb:number;intensity:number;global_matrix:number[];attenuation:number[];inner_angle_radians:number;outer_angle_radians:number};
export interface LightModelRequest {linearize_colors:boolean;camera_view:number[];models:LightModel[]}
export type NativeSparkExtension='arproj'|'arprojpkg'|'arexport';
export interface NativeSparkExport {extension:NativeSparkExtension;sha256:string;bytes:Uint8Array}
export interface ProjectEdit {document:string;pointer:string;properties_json:string;append_children?:unknown[];append_children_json?:string}
export interface Project { patch_playback?:PatchPlayback; schema:string; name:string; source_format:string; source_extension?:string; source_sha256:string; playback_sha256?:string; source_documents:Record<string,SourceDocument>; edits:ProjectEdit[]; nodes:SceneNode[]; versions:number[]; project_version_checks?:Record<string,ProjectVersionCheck>; source_load_checks?:Record<string,SourceLoadCheck>; diagnostics:{code:string;message:string;count:number}[]; rendering_supported:boolean; asset_candidates:string[];preview:PreviewScene;package?:PreservedPackage;compiled_scenes?:Record<string,CompiledSceneGraph>;compiled_block_links?:CompiledBlockLink[];compiled_instance_layout?:CompiledInstanceLayout|null;compiled_instance_preview?:PreviewScene|null }
export function playbackIdentity(project:Project):string {return project.playback_sha256??project.source_sha256;}
export type AssetAction=
  |{action:'insert_builtin';template:string;document:string;graph:string;position:[number,number]}
  |{action:'create_producer';object:string;document:string;graph:string;position:[number,number]}
  |{action:'import';filename:string;data_hex:string}
  |{action:'place';asset:string;graph:string;position:[number,number]}
  |{action:'bind_texture';graph:string;port:string;texture:string}
  |{action:'connect_modern';graph:string;document?:string;from_patch:string;from_port:string;to_patch:string;to_port:string}
  |{action:'disconnect_modern';graph:string;document?:string;to_patch:string;to_port:string}
  |{action:'set_modern_value';graph:string;document?:string;patch:string;port:string;value:{t:string;v:unknown}};
interface CoreExports extends WebAssembly.Exports {compat_compile_effect:(pointer:number,length:number)=>bigint;compat_export_reference:(pointer:number,length:number,reference:number,referenceLength:number)=>bigint;compat_asset_author:(pointer:number,length:number)=>bigint;memory:WebAssembly.Memory; compat_alloc:(length:number)=>number;compat_free:(pointer:number,length:number)=>void;compat_import:(pointer:number,length:number)=>bigint;compat_package_assets:(pointer:number,length:number)=>bigint;compat_export_native:(pointer:number,length:number)=>bigint;compat_edit:(pointer:number,length:number)=>bigint;compat_add:(pointer:number,length:number)=>bigint;compat_new:()=>bigint;compat_mesh:(pointer:number,length:number)=>bigint;compat_png:(pointer:number,length:number)=>bigint;compat_ktx:(pointer:number,length:number)=>bigint;compat_face:(pointer:number,length:number)=>bigint;compat_face_native:(pointer:number,length:number)=>bigint;compat_face_topology:(model:number,modelLength:number,request:number,requestLength:number)=>bigint}
export interface FaceBlendTarget {positions:number[];uvs:number[];weight:number;scale:number}
export interface FaceBlendRequest {base:number[];uvs:number[];initial:number[];targets:FaceBlendTarget[]}
export interface EyeballCenterRequest {
  face_usable:boolean;
  tracked_center:[number,number,number]|null;
  cached_center:[number,number,number]|null;
  fallback_points:[[number,number,number],[number,number,number]];
  scene_scale:number;
}
export interface EyeballCenterResult {center:[number,number,number];source:'tracked'|'cached'|'fallback'}
export class CompatibilityCore {
  private constructor(private wasm:CoreExports){}
  static async load(bytes?:Uint8Array):Promise<CompatibilityCore> {
    const response=bytes?new Response(bytes as BodyInit,{headers:{'Content-Type':'application/wasm'}}):await fetch(publicAsset('/core.wasm'));
    if(!response.ok) throw new Error('Build the Rust WebAssembly core with tools/build-editor.ps1 first.');
    const result=typeof WebAssembly.instantiateStreaming==='function'&&response.headers.get('Content-Type')?.split(';')[0]==='application/wasm'
      ?await WebAssembly.instantiateStreaming(response,{})
      :await WebAssembly.instantiate(await response.arrayBuffer(),{});
    return new CompatibilityCore(result.instance.exports as CoreExports);
  }
  private call<T=Project>(operation:'compat_asset_author'|'compat_import'|'compat_package_assets'|'compat_export_native'|'compat_compile_effect'|'compat_edit'|'compat_add'|'compat_new'|'compat_mesh'|'compat_png'|'compat_face'|'compat_face_native',input?:Uint8Array):T {
    let pointer=0; let outputPointer=0; let outputLength=0;
    try {
      if(input){pointer=this.wasm.compat_alloc(input.length);if(!pointer)throw new Error('Input exceeds the 64 MiB limit.');new Uint8Array(this.wasm.memory.buffer,pointer,input.length).set(input);}
      const packed=operation==='compat_new'?this.wasm.compat_new():this.wasm[operation](pointer,input!.length);
      outputPointer=Number(packed & 0xffffffffn);outputLength=Number(packed>>32n);
      const json=new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,outputPointer,outputLength));
      const result=JSON.parse(json) as {ok:boolean;project:T;mesh:T;face:T;result:T;error:string};
      if(!result.ok)throw new Error(result.error);
      if(operation==='compat_import'||operation==='compat_edit'||operation==='compat_add'||operation==='compat_new'){
        projectAuthoredPbrFaceImages(result.project as Project);
        resolveCompiledSkins(result.project as Project);
      }else if(operation==='compat_asset_author'){
        projectAuthoredPbrFaceImages((result.result as {project:Project}).project);
      }
      return operation==='compat_asset_author'||operation==='compat_package_assets'||operation==='compat_export_native'||operation==='compat_compile_effect'||operation==='compat_png'?result.result:operation==='compat_mesh'?result.mesh:operation==='compat_face'||operation==='compat_face_native'?result.face:result.project;
    } finally {
      if(pointer)this.wasm.compat_free(pointer,input!.length);
      if(outputPointer)this.wasm.compat_free(outputPointer,outputLength);
    }
  }
  import(bytes:Uint8Array,sourceFilename?:string):Project{
    const project=this.call<Project>('compat_import',bytes);
    recoverCompiledMultiplyMaterials(project,this);
    recoverCompiledPbrSurfaces(project,this);
    const extension=sourceFilename?.match(/\.([^.\\/]+)$/)?.[1]?.toLowerCase();
    if(extension==='arproj'||extension==='arprojpkg'||extension==='arexport')project.source_extension=extension;
    return project;
  }
  authorAsset(project:Project,action:AssetAction):{project:Project;select:string}{
    if(action.action==='import'&&/\.png$/i.test(action.filename))project=withImageCollections(this,project);
    const request={project,namespace:crypto.randomUUID(),...action};
    return this.call('compat_asset_author',new TextEncoder().encode(JSON.stringify(request)));
  }
  exportNative(project:Project,reference?:Uint8Array):NativeSparkExport{
    type Encoded={extension:NativeSparkExtension;sha256:string;data_hex:string};
    const body=bodyManifestUpdate(project);
    if(body)project=this.edit(project,body.manifest.id,JSON.stringify(body.fields));
    const source=new TextEncoder().encode(JSON.stringify(project));
    const result=reference?this.callReference<Encoded>(source,reference):this.call<Encoded>('compat_export_native',source);
    return this.decodeNativeExport(result);
  }
  async compileEffect(project:Project):Promise<NativeSparkExport>{
    const result=await this.compileSourceProfiles(project);
    if(!project.preview.compiled_document&&project.source_extension!=='arexport'&&project.versions.length===1&&
       [171,178,181].includes(project.versions[0])&&project.nodes.some(n=>n.model==='point_light_source_model')){
      const {restorePointLightProfiles}=await import('./point-light-range');
      return restorePointLightProfiles(project,result);
    }
    return result;
  }
  private async compileSourceProfiles(project:Project):Promise<NativeSparkExport>{
    if(!project.preview.compiled_document&&project.source_extension==='arprojpkg'&&project.versions.length===1&&
       [171,178,181].includes(project.versions[0])&&project.preview.nodes.some(n=>n.model==='skeleton')&&
       !project.nodes.some(n=>n.model==='script')){
      const {compileSkinEffect}=await import('./skin-export');
      const result=await compileSkinEffect(this,project);
      if(result)return result;
    }
    // Active linked blocks must compile against the original, lossless port
    // values. Avoid importing and re-saving a temporary shader-free archive.
    if(!project.preview.compiled_document&&project.source_extension==='arprojpkg'&&project.versions.length===1&&
       [171,178].includes(project.versions[0])&&project.nodes.some(n=>n.model==='block_scene_model')&&
       project.nodes.some(n=>n.model==='consumer_patch_model')){
      const {compileMakeupBlocks}=await import('./makeup-export');
      const output=await compileMakeupBlocks(this,project);
      if(output)return output;
    }
    try{return await this.compileOriginal(project);}
    catch(error){
      if(error instanceof Error&&(/^Source compilation does not support executable script .+; its bridge behavior must be lowered first\.$/.test(error.message)||
        error.message==='Unverified v181 script record script_bridging_variables_model.')){
        const {compileNativeScriptEffect}=await import('./native-script-export');
        const result=await compileNativeScriptEffect(this,project);
        if(result)return result;
      }
      if(error instanceof Error&&error.message==='Non-default diffuseTextureTransform requires a verified texture transform conversion.'){
        const {compileTiledRectangles}=await import('./rectangle-texture-export');
        const result=await compileTiledRectangles(this,project);
        if(result)return result;
      }
      if(error instanceof Error&&/^Custom patch asset .+\.arp failed its saved hash check\./i.test(error.message)){
        const {compileJsonPatchExport}=await import('./detached-shader-export');
        const output=await compileJsonPatchExport(this,project);
        if(output)return output;
      }
      if(error instanceof Error && /^Source compilation of the populated components_model section is not implemented\./.test(error.message)){
        const {compileDetachedShaderExport}=await import('./detached-shader-export');
        const output=await compileDetachedShaderExport(this,project);
        if(output)return output;
      }
      if(!project.preview.compiled_document&&project.source_extension!=='arexport'&&project.versions.length===1&&
         project.versions[0]===171&&project.nodes.some(n=>n.model==='block_scene_model'||n.model==='block_model')){
        const {compilePassiveBlocks}=await import('./passive-block-export');
        const output=await compilePassiveBlocks(this,project);
        if(output)return output;
      }
      if(!project.preview.compiled_document&&project.source_extension!=='arexport'&&project.versions.length===1&&
         project.versions[0]===171&&project.nodes.some(n=>n.model==='sequenceTexture')){
        const {compileSequenceExport}=await import('./sequence-export');
        const output=await compileSequenceExport(this,project);
        if(output)return output;
      }
      if(!project.preview.compiled_document&&project.source_extension!=='arexport'&&project.nodes.some(n=>n.model==='handtracker')){
        const {compileHandScene}=await import('./hand-export');
        const hand=await compileHandScene(this,project);
        if(hand)return hand;
      }
      if(!project.preview.compiled_document&&project.source_extension!=='arexport'&&
          project.nodes.some(n=>n.model==='consumer_patch_model'||n.model==='producer_patch_model')&&project.versions.some(v=>v===171||v===181)){
        const {compileConstantTransforms}=await import('./static-transform-export');
        const result=await compileConstantTransforms(this,project);
        if(result)return result;
        if(project.nodes.some(n=>n.model==='patch_group_model')){
          const {compileQuickAnimation}=await import('./quick-animation-export');
          const animated=await compileQuickAnimation(this,project);
          if(animated)return animated;
        }
      }
      if(!project.preview.compiled_document&&project.source_extension!=='arexport'&&
          project.nodes.some(n=>n.model==='consumer_patch_model')&&project.versions.some(v=>[171,178,181].includes(v))){
        const {compileLandmarks}=await import('./landmark-export');
        const moving=await compileLandmarks(this,project);
        if(moving)return moving;
      }
      throw error;
    }
  }
  private async compileOriginal(project:Project):Promise<NativeSparkExport>{
    if(!project.preview.compiled_document&&project.source_extension!=='arexport'&&project.versions.length===1&&
      [66,67,68,73,74,96,98,135].includes(project.versions[0])){
      const {compileLegacyScreenExport}=await import('./legacy-screen-export');
      return compileLegacyScreenExport(this,this.exportNative(project),project.name);
    }
    if(!project.preview.compiled_document&&project.source_extension!=='arexport'&&project.versions.length===1&&project.versions[0]===133){
      const {compileV133}=await import('./legacy-v133-export');
      return compileV133(this,this.exportNative(project),project.name);
    }
    if(!project.preview.compiled_document&&project.source_extension!=='arexport'&&project.versions.length===1&&project.versions[0]===160){
      const {compileV160}=await import('./legacy-v160-export');
      return compileV160(this.exportNative(project),project.name);
    }
    if(!project.preview.compiled_document && project.source_extension!=='arexport' && project.versions.includes(161)){
      const {compileLegacyEffect}=await import('./legacy-effect.mjs');
      return compileLegacyEffect(this.exportNative(project),project.name);
    }
    if(!project.preview.compiled_document&&project.source_extension!=='arexport'&&
      project.versions.some(v=>[171,178,181].includes(v))&&
      project.nodes.some(n=>n.model==='text_extrusion_model'||n.model==='2_d_text_model'||n.model==='two_d_stack_model')){
      const {compileTextAndCanvas}=await import('./text-export');
      return compileTextAndCanvas(this,project);
    }
    try{return await this.compileEditable(project);}
    catch(error){
      if(error instanceof Error&&!project.preview.compiled_document&&project.source_extension!=='arexport'&&
        project.versions.includes(181)&&project.nodes.some(n=>n.model==='composition_model')&&
        /(?:composition_model|rectangle_model)/.test(error.message)){
        const {compileTextAndCanvas}=await import('./text-export');
        return compileTextAndCanvas(this,project);
      }
      // Existing compilers take priority, including intentionally invisible
      // extraction meshes. Only retry the known missing-surface failures.
      if(!(error instanceof Error)||project.preview.compiled_document||project.source_extension==='arexport'||
        !project.versions.some(v=>v===171||v===181)||
        !/^(Unbound face mesh |Unsupported native rectangle layout\.|The native writer requires a rigid 0\.1 m Plane |The verified v181 plane requires an enabled material,)/.test(error.message))throw error;
      const {bindPreviewSurfaces}=await import('./spark-authoring');
      const preview=bindPreviewSurfaces(this,project);
      if(!preview)throw error;
      const saved=this.exportNative(project);
      const compiled=await this.compileEditable(preview.copy);
      const {writePreviewSurfaces}=await import('./preview-surface-export');
      return writePreviewSurfaces(compiled,saved,preview.identifier,preview.surfaces);
    }
  }
  private async compileEditable(project:Project):Promise<NativeSparkExport>{
    try {
      return await this.compileWithStudioCore(project);
    } catch (primaryError) {
      const editable = !project.preview.compiled_document && project.source_extension !== 'arexport';
      if (!editable || !project.versions.some(version => [171,178,181].includes(version))) throw primaryError;
      const saved = this.exportNative(project);
      const {compileSavedProject} = await import('./compile-saved-project');
      try{return await compileSavedProject(saved,project.name);}
      catch(error){
        if(!(error instanceof Error)||(!/^Native per-profile JPEG texture transcoding is not available for /.test(error.message)&&
          error.message!=='Source compilation of dependent_texture_model textures is not implemented.'))throw error;
        const {compileJpegProfiles}=await import('./jpeg-export');
        return compileJpegProfiles(saved,project.name,compileSavedProject,error);
      }
    }
  }
  private async compileWithStudioCore(project:Project):Promise<NativeSparkExport>{
    try{return await this.compileEffectSource(project);}
    catch(error){
      const note=error instanceof Error&&/^The v181 source writer needs a verified asset compiler for (.+\.(?:txt|md))\.$/i.exec(error.message);
      if(!note)throw error;
      const {omitUnreferencedNotes}=await import('./project-notes');
      const bytes=omitUnreferencedNotes(project,this.exportNative(project),note[1]);
      if(!bytes)throw error;
      const runtimeProject=this.import(bytes,project.name+'.arprojpkg');
      runtimeProject.name=project.name;
      return this.compileEffectSource(runtimeProject);
    }
  }
  private async compileEffectSource(project:Project):Promise<NativeSparkExport>{
    const start=new Date();
    const localDate=(d:Date)=>[d.getFullYear(),d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds()];
    const clock={unix_seconds:Math.floor(start.getTime()/1000),export_date:start.toISOString().slice(0,19)+'+0000',local_date:localDate(start)};
    const compile=(editable:Project)=>this.call<{extension:NativeSparkExtension;sha256:string;data_hex:string;asset_sources:Record<string,string>}>(
      'compat_compile_effect',new TextEncoder().encode(JSON.stringify({project:editable,...clock})));
    const open=(bytes:Uint8Array,extension:NativeSparkExtension)=>{
      const input=this.import(bytes,project.name+'.'+extension);input.name=project.name;return input;
    };
    const adaptScene=!project.preview.compiled_document&&project.versions.some(v=>v===171||v===178||v===181)
      &&project.nodes.some(n=>n.model==='facehigh'||n.model==='facetracker'
        ||(project.versions.includes(181)&&(n.model==='sceneObject'||(n.model==='layer'&&Object.hasOwn(JSON.parse(n.properties_json),'generationIndex')))));
    const savedScene=adaptScene?this.exportNative(project):undefined;
    const scene=savedScene?(await import('./source-face-export')).prepareSceneExport(savedScene):undefined;
    const input=scene&&savedScene&&scene.input!==savedScene.bytes?open(scene.input,savedScene.extension):project;
    let source:ReturnType<typeof compile>,planeWriter:import('./source-plane-export').PlaneArchiveWriter|undefined;
    try{source=compile(input);}
    catch(error){
      const {nativePlaneCompilerError,preparePlaneExport}=await import('./source-plane-export');
      if(!(error instanceof Error))throw error;
      const imageError=/^(Texture transcoding is not implemented for |Unverified texture profile configuration for |The v181 source writer has no verified playback mapping for the textures section|Unverified v181 flat-material property diffuseTextureName|The v181 source writer needs a verified asset compiler for )/.test(error.message);
      if(!imageError&&!nativePlaneCompilerError(error.message))throw error;
      const saved=this.exportNative(input);
      const compilePlane=(document:NativeSparkExport,reason:unknown)=>{
        if(!(reason instanceof Error)||!nativePlaneCompilerError(reason.message))throw reason;
        const prepared=preparePlaneExport(document);
        if(!prepared)throw reason;
        const result=compile(open(prepared.input,document.extension));
        planeWriter=prepared.writer;
        return result;
      };
      const {preparePngExport}=await import('./source-png-export');
      const png=preparePngExport(saved);
      if(png){
        const reduced=open(png.input,'arprojpkg');
        try{source=compile(reduced);}
        catch(reason){source=compilePlane(this.exportNative(reduced),reason);}
        const plane=planeWriter;
        planeWriter={source:saved,assets:png.assets,playback:bytes=>png.playback(plane?plane.playback(bytes):bytes)};
      }else source=compilePlane(saved,error);
    }
    if(scene&&savedScene){
      const earlier=planeWriter;
      planeWriter={...earlier,source:savedScene,playback:bytes=>scene.playback(earlier?earlier.playback(bytes):bytes),
        manifest:scene.manifest,capabilities:scene.capabilities};
    }
    const {writeSparkExport}=await import('./spark-export-zip.mjs');
    const finish=new Date();
    const bytes=writeSparkExport(this.decodeNativeExport(source).bytes,source.asset_sources,clock.local_date,localDate(finish),{
      unixSeconds:Math.floor(finish.getTime()/1000),exportDate:finish.toISOString().slice(0,19)+'+0000'
    },project.source_extension==='arproj'||project.edits.length>0||Object.keys(project.package?.added_files??{}).length>0,planeWriter);
    if(planeWriter&&bytes.length>64*1024*1024)throw Error('Generated effect exceeds the 64 MiB Studio export limit.');
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    return {extension:'arexport',bytes,sha256:Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('')};
  }
  private decodeNativeExport(result:{extension:NativeSparkExtension;sha256:string;data_hex:string}):NativeSparkExport{
    if(!result.data_hex||result.data_hex.length%2!==0||!/^[0-9a-f]+$/i.test(result.data_hex))throw new Error('Rust core returned invalid native export bytes.');
    const bytes=new Uint8Array(result.data_hex.length/2);
    for(let i=0;i<bytes.length;i++)bytes[i]=Number.parseInt(result.data_hex.slice(i*2,i*2+2),16);
    return {extension:result.extension,sha256:result.sha256,bytes};
  }
  packageAssets(packageData:PreservedPackage,locators:string[]):Record<string,PackageAsset>{
    return this.call('compat_package_assets',new TextEncoder().encode(JSON.stringify({package:packageData,locators})));
  }
  private callReference<T>(source:Uint8Array,reference:Uint8Array):T {
    let left=0,right=0,out=0,length=0;
    try {
      left=this.wasm.compat_alloc(source.length);right=this.wasm.compat_alloc(reference.length);
      if(!left||!right)throw new Error('The project exceeds the local export size limit.');
      new Uint8Array(this.wasm.memory.buffer,left,source.length).set(source);
      new Uint8Array(this.wasm.memory.buffer,right,reference.length).set(reference);
      const packed=this.wasm.compat_export_reference(left,source.length,right,reference.length);
      out=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,out,length)));
      if(!result.ok)throw new Error(result.error);
      return result.result;
    } finally {
      if(left)this.wasm.compat_free(left,source.length);
      if(right)this.wasm.compat_free(right,reference.length);
      if(out)this.wasm.compat_free(out,length);
    }
  }
  create():Project{return this.call('compat_new');}
  mesh(bytes:Uint8Array):MeshData{return this.call<MeshData>('compat_mesh',bytes);}
  ktx(bytes:Uint8Array):{width:number;height:number;format:number;rgba:Uint8Array}{
    if(bytes.length<68||bytes.length>24*1024*1024)throw Error('Invalid KTX input length');
    const pointer=this.wasm.compat_alloc(bytes.length);
    if(!pointer)throw Error('Unable to allocate KTX input');
    let out=0,length=0;
    try{
      new Uint8Array(this.wasm.memory.buffer,pointer,bytes.length).set(bytes);
      const packed=this.wasm.compat_ktx(pointer,bytes.length);
      out=Number(packed&0xffffffffn);length=Number(packed>>32n);
      if(!out||length<4)throw Error('Invalid KTX decoder reply');
      const data=new Uint8Array(this.wasm.memory.buffer,out,length);
      const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
      const width=view.getUint32(0,true);
      if(!width)throw Error(new TextDecoder().decode(data.subarray(4)));
      if(length<12)throw Error('Truncated KTX decoder reply');
      const height=view.getUint32(4,true),format=view.getUint32(8,true);
      if(length!==12+width*height*4)throw Error('Incorrect KTX pixel count');
      return {width,height,format,rgba:data.slice(12)};
    }finally{
      this.wasm.compat_free(pointer,bytes.length);
      if(out)this.wasm.compat_free(out,length);
    }
  }
  png(bytes:Uint8Array):PngImage{return this.call<PngImage>('compat_png',bytes);}
  face(bytes:Uint8Array):FaceTemplate{return this.call<FaceTemplate>('compat_face',bytes);}
  nativeFace(bytes:Uint8Array):NativeFaceTemplate{return this.call<NativeFaceTemplate>('compat_face_native',bytes);}
  faceScene(pose:number[],local:number[]):number[]{
    const bytes=new TextEncoder().encode(JSON.stringify({pose,local,tracked:true}));let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate face transform.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_face_scene as (pointer:number,length:number)=>bigint;
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok||!Array.isArray(result.matrix))throw new Error(result.error??'Missing face transform.');
      // JSON's shortest f32 decimal must be rounded back before Three uses f64.
      return result.matrix.map(Math.fround);
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  textureTransform(source:TextureAffine|null,wrapper:TextureAffine):TextureTransform{
    const bytes=new TextEncoder().encode(JSON.stringify({source,wrapper}));let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate texture transform.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_texture_affine as (pointer:number,length:number)=>bigint;
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok)throw new Error(result.error??'Missing texture transform.');
      return {affine:result.transform.affine.map(Math.fround),matrix:result.transform.matrix.map(Math.fround)};
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  private colorContract<T>(operation:'compat_eye_rotation'|'compat_iris_fallback'|'compat_iris_position'|'compat_tracked_eye_center'|'compat_eyeball_center'|'compat_face_paint_uniforms'|'compat_material_output'|'compat_framebuffer_srgb_format'|'compat_texture_format'|'compat_compiled_material_defaults'|'compat_compiled_texture_defaults'|'compat_compiled_face_defaults'|'compat_compiled_face_enum'|'compat_compiled_scene_defaults'|'compat_compiled_scene_inspect'|'compat_project_color_space'|'compat_color_space_message'|'compat_color_space_message_inspect'|'compat_camera_i420'|'compat_camera_bgra'|'compat_camera_texture'|'compat_manifest_feature_query'|'compat_manifest_feature_transfer'|'compat_manifest_feature_load'|'compat_compiled_manifest_fields'|'compat_manifest_properties'|'compat_gatekeeper_query'|'compat_project_change_query'|'compat_project_change_version'|'compat_project_change_range'|'compat_property_load_gate'|'compat_project_changes_normalize'|'compat_project_feature_query'|'compat_boolean_decode'|'compat_source_load_inspect'|'compat_face_source_inspect'|'compat_camera_upload_affine'|'compat_texture_color',request:unknown):T{
    const bytes=new TextEncoder().encode(JSON.stringify(request));
    const limit=operation==='compat_boolean_decode'?256*1024:operation==='compat_compiled_scene_inspect'?32*1024*1024:operation==='compat_camera_i420'||operation==='compat_camera_bgra'||operation==='compat_camera_texture'?64*1024*1024:operation==='compat_manifest_feature_query'||operation==='compat_manifest_feature_transfer'||operation==='compat_manifest_feature_load'||operation==='compat_compiled_manifest_fields'||operation==='compat_manifest_properties'||operation==='compat_gatekeeper_query'||operation==='compat_project_change_query'||operation==='compat_project_change_version'||operation==='compat_project_change_range'||operation==='compat_property_load_gate'||operation==='compat_project_changes_normalize'||operation==='compat_project_feature_query'||operation==='compat_source_load_inspect'||operation==='compat_face_source_inspect'?1024*1024:4096;
    if(bytes.length>limit)throw new Error('Color contract input exceeds its buffer limit.');
    const invoke=this.wasm[operation] as ((pointer:number,length:number)=>bigint)|undefined;
    if(!invoke)throw new Error('This core does not include the recovered color contracts.');
    let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate color contract input.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const packed=invoke(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const response=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!response.ok||!Object.hasOwn(response,'result'))throw new Error(response.error??'Missing color contract result.');
      return response.result as T;
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  /** Numeric action only. Callers must resolve native template points and tracked 3D eye data. */
  eyeballCenter(request:EyeballCenterRequest):EyeballCenterResult{
    return this.colorContract('compat_eyeball_center',request);
  }
  /** Original native-unit primitive; callers must resolve mapped live vertices and units. */
  trackedEyeCenter(pointsNative:[[number,number,number],[number,number,number]]):{center_native:[number,number,number]}{
    return this.colorContract('compat_tracked_eye_center',{points_native:pointsNative});
  }
  /** Numeric iris fallback only; absence/availability is resolved by the tracker. */
  irisFallback(pointsNative:[[number,number,number],[number,number,number]]):{iris_native:[number,number,number]}{
    return this.colorContract('compat_iris_fallback',{points_native:pointsNative});
  }
  /** Native eye direction rotation; this does not infer an iris observation. */
  eyeRotation(irisNative:[number,number,number],centerNative:[number,number,number]):{quaternion:[number,number,number,number];branch:number}{
    return this.colorContract('compat_eye_rotation',{iris_native:irisNative,center_native:centerNative});
  }
  irisPosition(request:{landmarks:[number,number][];vertices:[number,number,number][];logical_ids:number[];vertex_ids:number[];triangles:[number,number,number][];iris:[number,number]}):{iris_native:[number,number,number];triangle:number|null}{
    return this.colorContract('compat_iris_position',request);
  }
  materialOutput(request:MaterialOutputRequest):MaterialOutputOptions{
    return this.colorContract('compat_material_output',request);
  }
  compiledMaterialDefaults(model:CompiledMaterialModel):CompiledMaterialDefaults{
    return this.colorContract('compat_compiled_material_defaults',{model});
  }
  compiledTextureDefaults():{model_name:'texture';fields:Record<string,CompiledMaterialDefaultField>}{
    return this.colorContract('compat_compiled_texture_defaults',{});
  }
  framebufferSrgbFormat(request:FramebufferSrgbFormatRequest):FramebufferGlFormat|null{
    return this.colorContract('compat_framebuffer_srgb_format',request);
  }
  textureFormat(request:TextureFormatRequest):TextureFormatProperties{
    return this.colorContract('compat_texture_format',request);
  }
  projectColorSpace(request:ProjectColorSpaceRequest):ProjectColorSpace{
    const value=request.graphics_config.globalColorSpace;
    if(typeof value==='number'&&!Number.isSafeInteger(value))throw new Error('Use an exact safe integer for the JavaScript color-space input.');
    if(Object.hasOwn(request.graphics_config,'globalColorSpace')&&value===undefined)throw new Error('Explicit undefined is not a missing color-space field.');
    return this.colorContract('compat_project_color_space',request);
  }
  colorSpaceMessage(request:ColorSpaceMessageRequest):Uint8Array{
    if(!Number.isInteger(request.entry_id)||request.entry_id<0||request.entry_id>0xffffffff)throw new Error('entry_id must be an exact u32.');
    if(!Number.isInteger(request.mode)||request.mode< -0x80000000||request.mode>0x7fffffff)throw new Error('mode must be an exact i32.');
    if(!Array.isArray(request.metadata)||request.metadata.length!==17)throw new Error('metadata must contain 17 bytes.');
    for(const byte of request.metadata)if(!Number.isInteger(byte)||byte<0||byte>255)throw new Error('metadata must contain exact bytes.');
    return Uint8Array.from(this.colorContract<number[]>('compat_color_space_message',request));
  }
  inspectColorSpaceMessage(bytes:Uint8Array,studioVersion:181=181):ColorSpaceMessageRequest{
    if(!(bytes instanceof Uint8Array)||bytes.length!==34)throw new Error('Expected a 34-byte color-mode frame.');
    return this.colorContract('compat_color_space_message_inspect',{studio_version:studioVersion,bytes:Array.from(bytes)});
  }
  cameraI420(request:CameraI420Request):CameraI420Planes{
    if(!(request.bgra instanceof Uint8Array)||request.bgra.length>16*1024*1024)throw new Error('Expected bounded BGRA byte storage.');
    for(const key of ['width','height','source_stride','source_offset'] as const){
      if(!Number.isSafeInteger(request[key]))throw new Error('Image layout must use exact integers.');
    }
    const raw=this.colorContract<Omit<CameraI420Planes,'y'|'u'|'v'>&{y:number[];u:number[];v:number[]}>('compat_camera_i420',
      {...request,bgra:Array.from(request.bgra)});
    return {...raw,y:Uint8Array.from(raw.y),u:Uint8Array.from(raw.u),v:Uint8Array.from(raw.v)};
  }
  cameraUploadAffine(request:CameraUploadAffineRequest):{affine:number[];matrix:number[]}{
    if(!Number.isInteger(request.rotation)||request.rotation< -0x80000000||request.rotation>0x7fffffff)throw new Error('Camera rotation must be an exact i32.');
    for(const key of ['flag0','flag1'] as const){
      if(!Number.isInteger(request[key])||request[key]<0||request[key]>255)throw new Error('Camera metadata flags must be exact bytes.');
    }
    const out=this.colorContract<{affine:number[];matrix:number[]}>('compat_camera_upload_affine',request);
    return {affine:out.affine.map(Math.fround),matrix:out.matrix.map(Math.fround)};
  }
  textureColor(request:TextureColorRequest):TextureColorSelection{
    if(!Number.isInteger(request.encoding)||request.encoding< -0x80000000||request.encoding>0x7fffffff)throw new Error('Texture encoding must be an exact i32.');
    if(!Number.isInteger(request.premultiplied)||request.premultiplied<0||request.premultiplied>255)throw new Error('Texture premultiplication flag must be an exact byte.');
    return this.colorContract('compat_texture_color',request);
  }
  cameraBgra(request:CameraBgraRequest):CameraBgraImage{
    for(const field of ['y','u','v'] as const){
      if(!(request[field] instanceof Uint8Array)||request[field].length>16*1024*1024)throw new Error('Expected bounded I420 byte planes.');
    }
    if(!Number.isSafeInteger(request.width)||!Number.isSafeInteger(request.height))throw new Error('Image dimensions must be exact integers.');
    const raw=this.colorContract<{width:number;height:number;bgra:number[]}>('compat_camera_bgra',
      {...request,y:Array.from(request.y),u:Array.from(request.u),v:Array.from(request.v)});
    return {...raw,bgra:Uint8Array.from(raw.bgra)};
  }
  cameraTexture(request:CameraTextureRequest):CameraTextureImage{
    if(!(request.bgra instanceof Uint8Array)||request.bgra.length>16*1024*1024)throw new Error('Expected bounded BGRA texture storage.');
    for(const key of ['width','height','source_stride','native_format'] as const){
      if(!Number.isSafeInteger(request[key]))throw new Error('Camera texture layout must use exact integers.');
    }
    const raw=this.colorContract<Omit<CameraTextureImage,'rgba'>&{rgba:number[]}>('compat_camera_texture',{...request,bgra:Array.from(request.bgra)});
    return {...raw,rgba:Uint8Array.from(raw.rgba)};
  }
  // Registered runtime settings; the caller supplies captured defaults/overrides.
  private validateGatekeeper(request:GatekeeperRequest):void{
    if(!request||typeof request!=='object'||Array.isArray(request)||request.studio_version!==181||typeof request.fallback!=='boolean'||
      Object.keys(request).some(key=>!['studio_version','name','entries','fallback'].includes(key))||
      !request.entries||typeof request.entries!=='object'||Array.isArray(request.entries)){
      throw new Error('Expected bounded Studio 181 gatekeeper entries and an explicit fallback.');
    }
    const entries=Object.entries(request.entries),encoder=new TextEncoder();
    if(entries.length>1024||[request.name,...entries.map(([name])=>name)].some(name=>typeof name!=='string'||name.includes('\0')||encoder.encode(name).length>64)||
      entries.some(([,entry])=>!entry||typeof entry!=='object'||Array.isArray(entry)||typeof entry.default_value!=='boolean'||
        Object.keys(entry).some(key=>!['default_value','stored_value','override_value'].includes(key))||
        [entry.stored_value,entry.override_value].some(value=>value!==undefined&&value!==null&&typeof value!=='boolean'))){
      throw new Error('Expected NUL-free names up to 64 UTF-8 bytes, boolean defaults and optional boolean overrides.');
    }
  }
  gatekeeper(request:GatekeeperRequest):GatekeeperResolution{
    this.validateGatekeeper(request);
    return this.colorContract<GatekeeperResolution>('compat_gatekeeper_query',request);
  }
  private validateProjectChanges(request:ProjectChangeRequest,nameLimit:number):void{
    const validName=(name:unknown)=>typeof name==='string'&&!name.includes('\0')&&new TextEncoder().encode(name).length<=nameLimit;
    if(!request||typeof request!=='object'||Array.isArray(request)||request.studio_version!==181||!validName(request.name)||
      !Array.isArray(request.enabled_changes)||request.enabled_changes.length>1024||
      request.enabled_changes.some(name=>typeof name!=='string'||name.includes('\0')||new TextEncoder().encode(name).length>256)){
      throw new Error('Expected bounded Studio 181 project change names.');
    }
    const v=request.project_version;
    if(v!==null&&v!==undefined&&(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!['prod','patch','dev'].includes(k))||
      !Number.isInteger(v.prod)||v.prod<0||v.prod>0xffffffff||!Number.isInteger(v.patch)||v.patch<0||v.patch>0xffffffff||
      !Number.isInteger(v.dev)||v.dev< -0x80000000||v.dev>0x7fffffff))throw new Error('Expected an exact native project version triple.');
  }
  projectChange(request:ProjectChangeRequest):ProjectChangeResolution{
    this.validateProjectChanges(request,256);
    if(Object.keys(request).some(k=>!['studio_version','name','project_version','enabled_changes'].includes(k)))throw new Error('Unknown project change field.');
    return this.colorContract('compat_project_change_query',request);
  }
  projectChangeVersion(request:ProjectChangeVersionRequest):ProjectChangeVersionResolution{
    this.validateProjectChanges(request,256);
    if(request.project_version==null||Object.keys(request).some(k=>!['studio_version','name','project_version','enabled_changes'].includes(k)))throw new Error('Expected a loaded project version and known change fields.');
    return this.colorContract('compat_project_change_version',request);
  }
  projectChangeRange(request:ProjectChangeRangeRequest):ProjectChangeRangeResolution{
    if(!request||typeof request!=='object'||Array.isArray(request)||request.project_version==null||
      Object.keys(request).some(k=>!['studio_version','start','end','project_version','enabled_changes'].includes(k)))throw new Error('Expected a loaded project change range.');
    this.validateProjectChanges({studio_version:request.studio_version,name:request.start,project_version:request.project_version,enabled_changes:request.enabled_changes},256);
    if(request.end!=null)this.validateProjectChanges({studio_version:request.studio_version,name:request.end,project_version:request.project_version,enabled_changes:request.enabled_changes},256);
    return this.colorContract('compat_project_change_range',request);
  }
  propertyLoadGate(request:PropertyLoadRequest):PropertyLoadResolution{
    if(!request||typeof request!=='object'||Array.isArray(request)||
      Object.keys(request).some(k=>!['studio_version','start','end','model_version','enabled_changes'].includes(k)))throw new Error('Expected a property load gate request.');
    this.validateProjectChanges({studio_version:request.studio_version,name:request.start,project_version:request.model_version,enabled_changes:request.enabled_changes},256);
    if(request.end!=null)this.validateProjectChanges({studio_version:request.studio_version,name:request.end,project_version:request.model_version,enabled_changes:request.enabled_changes},256);
    const names=[request.start,...(request.end==null?[]:[request.end]),...request.enabled_changes];
    if(names.some(n=>/[\uD800-\uDFFF]/u.test(n)))throw new Error('Expected valid Unicode change names.');
    return this.colorContract('compat_property_load_gate',request);
  }
  projectFeature(request:ProjectFeatureRequest):ProjectFeatureResolution{
    this.validateProjectChanges(request,64);
    if(Object.keys(request).some(k=>!['studio_version','name','project_version','enabled_changes','overrides','entries','fallback'].includes(k))||
      !request.overrides||typeof request.overrides!=='object'||Array.isArray(request.overrides)||Object.entries(request.overrides).length>1024||
      Object.entries(request.overrides).some(([name,value])=>name.includes('\0')||new TextEncoder().encode(name).length>64||typeof value!=='boolean')){
      throw new Error('Expected bounded boolean project overrides.');
    }
    this.validateGatekeeper({studio_version:request.studio_version,name:request.name,entries:request.entries,fallback:request.fallback});
    return this.colorContract('compat_project_feature_query',request);
  }
  inspectFaceSource(request:FaceSourceRequest):FaceSourceCheck{
    if(!request||typeof request!=='object'||Array.isArray(request)||request.studio_version!==181||
      typeof request.document_json!=='string'||Object.keys(request).some(k=>!['studio_version','document_json'].includes(k))){
      throw new Error('Expected Studio 181 face property JSON text.');
    }
    return this.colorContract('compat_face_source_inspect',request);
  }
  compiledFaceDefaults(model:CompiledFaceModel):CompiledFaceDefaults{
    return this.colorContract('compat_compiled_face_defaults',{model});
  }
  compiledSceneDefaults():{model_name:string;fields:Record<string,CompiledMaterialDefaultField>;excluded_fields:string[]}{
    return this.colorContract('compat_compiled_scene_defaults',{});
  }
  inspectCompiledScene(documentJson:string):CompiledSceneGraph{
    if(typeof documentJson!=='string')throw new Error('Expected compiled document JSON text.');
    return this.colorContract('compat_compiled_scene_inspect',{document_json:documentJson});
  }
  applyCompiledFaceEnum(request:CompiledFaceEnumRequest):{value:number;changed:boolean}{
    if(!request||typeof request!=='object'||Array.isArray(request)||
      Object.keys(request).some(k=>!['model','field','previous','value_decimal'].includes(k))||
      !Number.isInteger(request.previous)||request.previous< -2147483648||request.previous>2147483647||
      typeof request.value_decimal!=='string'||!/^\-?[0-9]{1,19}$/.test(request.value_decimal)){
      throw new Error('Expected a compiled face enum, previous i32 and exact signed i64 decimal text.');
    }
    return this.colorContract('compat_compiled_face_enum',request);
  }
  decodeSourceBoolean(request:SourceBooleanRequest):SourceBoolean{
    if(!request||typeof request!=='object'||Array.isArray(request)||request.studio_version!==181||
      typeof request.value_json!=='string'||new TextEncoder().encode(request.value_json).length>32*1024||
      Object.keys(request).some(key=>!['studio_version','value_json'].includes(key))){
      throw new Error('Expected Studio 181 scalar JSON text, at most 32 KiB.');
    }
    return this.colorContract('compat_boolean_decode',request);
  }
  inspectCompiledManifest(request:CompiledManifestRequest):CompiledManifestFields{
    if(!request||typeof request!=='object'||Array.isArray(request)||request.studio_version!==181||
      typeof request.document_json!=='string'||new TextEncoder().encode(request.document_json).length>128*1024||
      Object.keys(request).some(key=>!['studio_version','document_json'].includes(key))){
      throw new Error('Expected Studio 181 compiled manifest JSON text, at most 128 KiB.');
    }
    return this.colorContract('compat_compiled_manifest_fields',request);
  }
  inspectSourceLoad(request:SourceLoadRequest):SourceLoadCheck{
    if(!request||typeof request!=='object'||Array.isArray(request)||request.studio_version!==181||
      typeof request.document_json!=='string'||Object.keys(request).some(k=>!['studio_version','document_json'].includes(k))){
      throw new Error('Expected Studio 181 source JSON text.');
    }
    return this.colorContract('compat_source_load_inspect',request);
  }
  normalizeProjectChanges(request:ProjectChangesNormalizeRequest):ProjectChangesNormalized{
    if(!request||typeof request!=='object'||Array.isArray(request)||request.project_version==null||
      Object.keys(request).some(k=>!['studio_version','project_version','enabled_changes'].includes(k)))throw new Error('Expected a loaded project version and explicit change names.');
    this.validateProjectChanges({...request,name:''},256);
    return this.colorContract('compat_project_changes_normalize',request);
  }
  // Saved effect properties alone do not establish resolved runtime features.
  manifestFeature(request:ManifestFeatureRequest):ManifestFeature{
    if(!request||typeof request!=='object'||Array.isArray(request)||request.studio_version!==181||
      Object.keys(request).some(key=>!['studio_version','name','enabled_features','optional_features'].includes(key))||
      !Array.isArray(request.enabled_features)||request.enabled_features.length>1024||
      !request.optional_features||typeof request.optional_features!=='object'||Array.isArray(request.optional_features)){
      throw new Error('Expected bounded Studio 181 manifest feature collections.');
    }
    const entries=Object.entries(request.optional_features),encoder=new TextEncoder();
    if(entries.length>1024||entries.some(([,value])=>typeof value!=='boolean')||
      [request.name,...request.enabled_features,...entries.map(([name])=>name)].some(name=>typeof name!=='string'||encoder.encode(name).length>64)){
      throw new Error('Expected feature names of at most 64 UTF-8 bytes and boolean optional values.');
    }
    return this.colorContract<ManifestFeature>('compat_manifest_feature_query',request);
  }
  private validateManifestFeatureCollections(request:ManifestFeatureTransferRequest):void{
    if(!request||typeof request!=='object'||Array.isArray(request)||request.studio_version!==181||
      Object.keys(request).some(key=>!['studio_version','enabled_features','optional_features'].includes(key))||
      !Array.isArray(request.enabled_features)||request.enabled_features.length>1024||
      !request.optional_features||typeof request.optional_features!=='object'||Array.isArray(request.optional_features)){
      throw new Error('Expected bounded Studio 181 feature transfer collections.');
    }
    const entries=Object.entries(request.optional_features),encoder=new TextEncoder();
    if(entries.length>1024||entries.some(([,value])=>typeof value!=='boolean')||
      [...request.enabled_features,...entries.map(([name])=>name)].some(name=>typeof name!=='string'||name.includes('\0')||encoder.encode(name).length>64)){
      throw new Error('Expected NUL-free names of at most 64 UTF-8 bytes and boolean optional values.');
    }
  }
  manifestFeatureTransfer(request:ManifestFeatureTransferRequest):ManifestFeatureTransfer{
    this.validateManifestFeatureCollections(request);
    return this.colorContract<ManifestFeatureTransfer>('compat_manifest_feature_transfer',request);
  }
  loadManifestFeatures(request:ManifestFeatureLoadRequest):ManifestFeaturesLoaded{
    this.validateManifestFeatureCollections(request);
    return this.colorContract<ManifestFeaturesLoaded>('compat_manifest_feature_load',request);
  }
  manifestProperties(request:ManifestPropertiesRequest):ManifestProperties{
    if(!request||typeof request!=='object'||Array.isArray(request)||request.studio_version!==181||
      Object.keys(request).some(key=>!['studio_version','properties','enabled_features'].includes(key))||
      !request.properties||typeof request.properties!=='object'||Array.isArray(request.properties)||
      !Array.isArray(request.enabled_features)||request.enabled_features.length>1024){
      throw new Error('Expected resolved Studio 181 manifest booleans and an enabled feature set.');
    }
    const entries=Object.entries(request.properties),encoder=new TextEncoder();
    if(entries.length>310||entries.some(([name,value])=>name.includes('\0')||encoder.encode(name).length>128||
      (value!==null&&typeof value!=='boolean'))||request.enabled_features.some(name=>typeof name!=='string'||
      name.includes('\0')||encoder.encode(name).length>64)){
      throw new Error('Manifest properties or feature names exceed the verified input contract.');
    }
    return this.colorContract<ManifestProperties>('compat_manifest_properties',request);
  }
  facePaintUniforms(request:{paint_brightness:number;background_influence:number}):{controls:number[]}{
    if(!Number.isFinite(request.paint_brightness)||!Number.isFinite(request.background_influence))throw new Error('Face paint controls must be finite.');
    const result=this.colorContract<{controls:number[]}>('compat_face_paint_uniforms',request);
    return {controls:result.controls.map(Math.fround)};
  }
  materialUniforms(request:MaterialUniformRequest):MaterialUniforms{
    if(Object.values(request).some(value=>typeof value==='number'&&!Number.isFinite(value)))throw new Error('Material factors must be finite.');
    const bytes=new TextEncoder().encode(JSON.stringify(request));let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate material uniforms.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_material_uniforms as (pointer:number,length:number)=>bigint;
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok)throw new Error(result.error??'Missing material uniforms.');
      const u=result.uniforms as MaterialUniforms;
      return {material_lighting:u.material_lighting.map(Math.fround),extended_material_lighting:u.extended_material_lighting.map(Math.fround),
        normal_scale:Math.fround(u.normal_scale),clearcoat_normal_scale:Math.fround(u.clearcoat_normal_scale)};
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  lightModels(request:LightModelRequest):LightUniformRecord[]{
    const bytes=new TextEncoder().encode(stringifyFloatInputs(request));let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate light models.');
      const operation=this.wasm.compat_light_models as ((pointer:number,length:number)=>bigint)|undefined;
      if(!operation)throw new Error('This core does not include runtime light model conversion.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok||!Array.isArray(result.records))throw new Error(result.error??'Missing light model records.');
      return result.records;
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  lightRecords(sources:LightSource[]):LightUniformRecord[]{
    const bytes=new TextEncoder().encode(stringifyFloatInputs({sources}));let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate light sources.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_light_records as (pointer:number,length:number)=>bigint;
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok||!Array.isArray(result.records))throw new Error(result.error??'Missing light records.');
      return result.records;
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  lightUniforms(request:LightUniformRequest):LightUniformResult{
    const bytes=new TextEncoder().encode(stringifyFloatInputs(request));let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate light uniforms.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_light_uniforms as (pointer:number,length:number)=>bigint;
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok)throw new Error(result.error??'Missing light uniforms.');
      return result.uniforms as LightUniformResult;
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  materialLod(request:MaterialLodRequest):MaterialLodSelection{
    for(const values of [request.camera_basis,request.camera_position,request.object_position])
      if(!Array.isArray(values)||values.length!==4||values.some(value=>!Number.isFinite(value)))throw new Error('Expected finite four-component material LOD inputs.');
    const bytes=new TextEncoder().encode(JSON.stringify(request));let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate material LOD inputs.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_material_lod as (pointer:number,length:number)=>bigint;
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok)throw new Error(result.error??'Missing material LOD selection.');
      return result.selection;
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  materialLodFromMatrices(request:MaterialLodMatrixRequest):MaterialLodMatrixSelection{
    for(const values of [request.camera_matrix,request.model_matrix])
      if(!Array.isArray(values)||values.length!==16||values.some(value=>!Number.isFinite(value)))throw new Error('Expected finite 4x4 material LOD matrices.');
    const bytes=new TextEncoder().encode(JSON.stringify(request));let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate material LOD matrices.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_material_lod_matrices as (pointer:number,length:number)=>bigint;
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok)throw new Error(result.error??'Missing material LOD matrix result.');
      return {camera_position:result.result.camera_position.map(Math.fround),selection:result.result.selection};
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  private particleOperation<T>(operation:string,request:unknown,limit:number):T{
    const fn=this.wasm[operation] as ((pointer:number,length:number)=>bigint)|undefined;
    if(typeof fn!=='function')throw new Error(`This core does not include ${operation}.`);
    const bytes=new TextEncoder().encode(stringifyFloatInputs(request));
    if(bytes.length>limit)throw new Error('Particle input exceeds the operation size limit.');
    let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate particle input.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const packed=fn(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const response=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!response.ok)throw new Error(response.error??'Missing particle result.');
      return response.result as T;
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  private particleClockOutput(state:ParticleEmitterState):void{
    for(const value of [state.start_ns,state.last_birth_ns,state.last_tick_ns])
      if(!Number.isSafeInteger(value))throw new Error('Particle clock output exceeds JavaScript integer precision.');
  }
  /** Effective low32 seed bits. OS entropy and effect-wide call ordering are external. */
  particleRandomSeed(seed:number):ParticleRandomState{
    if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw new Error('Random seed must be an unsigned 32-bit integer.');
    return this.particleOperation('compat_random_seed',{seed},128);
  }
  particleRandomGenerate(request:ParticleRandomRequest):ParticleRandomResult{
    return this.particleOperation('compat_random_generate',request,32*1024);
  }
  /** Original model defaults/conversion/finalization; full deserialization is separate. */
  particleConfig(source:ParticleConfigFields):ParticleResolvedConfig{
    if(source&&typeof source==='object'&&'warmupDurationInMillis' in source&&!Number.isSafeInteger(source.warmupDurationInMillis))
      throw new Error('Particle warmup must be an exact safe integer.');
    const result=this.particleOperation<ParticleResolvedConfig>('compat_particle_config',source,32*1024);
    if(!Number.isSafeInteger(result.warmup_ms))throw new Error('Particle warmup output exceeds JavaScript integer precision.');
    return result;
  }
  /** Original packed draw records. Does not submit geometry or emulate shaders. */
  particleRender(records:ParticleRenderRequest[]):number[][]{
    if(!Array.isArray(records)||records.length>65536)throw new Error('Expected at most 65536 particle render records.');
    return this.particleOperation<number[][]>('compat_particle_render',records,32*1024*1024)
      .map(record=>record.map(Math.fround));
  }
  particleSort(request:ParticleSortRequest):number[]{
    return this.particleOperation('compat_particle_sort',request,8*1024*1024);
  }
  particleDefaultPrefab():ParticleDefaultPrefab{
    return this.particleOperation('compat_particle_default_prefab',{},128);
  }
  /** Original clear preserves clocks/rate/next ID; death records retain input order. */
  particleClear(request:ParticleClearRequest):ParticleCleared{
    this.particleClockOutput(request.state);
    const result=this.particleOperation<ParticleCleared>('compat_particle_clear',request,32*1024*1024);
    this.particleClockOutput(result.state);return result;
  }
  particleConfigApply(request:ParticleConfigApplyRequest):ParticleConfigApplied{
    if(!Number.isSafeInteger(request.now_ns))throw new Error('Particle clocks must be exact safe integers.');
    this.particleClockOutput(request.state);
    if(request.source&&typeof request.source==='object'&&'warmupDurationInMillis' in request.source&&!Number.isSafeInteger(request.source.warmupDurationInMillis))
      throw new Error('Particle warmup must be an exact safe integer.');
    const result=this.particleOperation<ParticleConfigApplied>('compat_particle_config_apply',request,32*1024*1024);
    this.particleClockOutput(result.state);
    if(!Number.isSafeInteger(result.settings.warmup_ms))throw new Error('Particle warmup output exceeds JavaScript integer precision.');
    return result;
  }
  particleInitialize(request:ParticleInitializeRequest):ParticleInitialized{
    for(const value of [request.now_ns,request.warmup_ms])
      if(!Number.isSafeInteger(value))throw new Error('Particle clocks must be exact safe integers.');
    const result=this.particleOperation<ParticleInitialized>('compat_particle_initialize',request,32*1024);
    this.particleClockOutput(result.state);return result;
  }
  /** Consumes the recovered generator transactionally in exact numerical tick order. */
  particleSeededTick(request:ParticleSeededTickRequest):ParticleSeededTickResult{
    for(const value of [request.now_ns,request.warmup_ms,request.state.start_ns,request.state.last_birth_ns,request.state.last_tick_ns])
      if(!Number.isSafeInteger(value))throw new Error('Particle clocks must be exact safe integers.');
    const result=this.particleOperation<ParticleSeededTickResult>('compat_particle_seeded_tick',request,32*1024*1024);
    this.particleClockOutput(result.tick.state);return result;
  }
  /** Recovered spawn modifier transform. */
  particleTransform(request:ParticleTransformRequest):ParticleTransformResult{
    const bytes=new TextEncoder().encode(stringifyFloatInputs(request));let input=0,output=0,length=0;
    if(bytes.length>8192)throw new Error('Particle transform input exceeds 8 KiB.');
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate particle transform input.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_particle_transform as (pointer:number,length:number)=>bigint;
      if(typeof operation!=='function')throw new Error('This core does not include the particle transform.');
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const response=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!response.ok)throw new Error(response.error??'Missing particle transform result.');
      const result=response.result as ParticleTransformResult;
      return {position:result.position.map(Math.fround),velocity:result.velocity.map(Math.fround),basis:result.basis.map(Math.fround)};
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  /** Recovered particle numerics with explicit RNG samples and transactional state. */
  particleTick(request:ParticleTickRequest):ParticleTickResult{
    for(const clock of [request.now_ns,request.warmup_ms,request.state.start_ns,request.state.last_birth_ns,request.state.last_tick_ns])
      if(!Number.isSafeInteger(clock))throw new Error('Particle clocks must be exact safe integer nanoseconds/milliseconds.');
    const bytes=new TextEncoder().encode(stringifyFloatInputs(request));
    if(bytes.length>32*1024*1024)throw new Error('Particle lifecycle input exceeds 32 MiB.');
    let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate particle input.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_particle_tick as (pointer:number,length:number)=>bigint;
      if(typeof operation!=='function')throw new Error('This core does not include the particle lifecycle.');
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const response=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!response.ok)throw new Error(response.error??'Missing particle lifecycle result.');
      const result=response.result as ParticleTickResult;
      for(const clock of [result.state.start_ns,result.state.last_birth_ns,result.state.last_tick_ns])
        if(!Number.isSafeInteger(clock))throw new Error('Particle clock output exceeds JavaScript integer precision.');
      return result;
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  /** Recovered CPU UV-based blend arithmetic; source/runtime routing is separate. */
  prepareFaceBlend(request:Omit<FaceBlendRequest,'initial'>):PreparedFaceBlend{
    return prepareFaceBlendOperation(this.wasm,request,r=>this.faceBlend(r));
  }
  faceBlend(request:FaceBlendRequest):number[]{
    const number=(value:number)=>{
      if(typeof value!=='number'||!Number.isFinite(value))throw new Error('Face blend inputs must be finite numbers.');
      return Object.is(value,-0)?'-0.0':String(value);
    };
    const vector=(values:number[])=>{
      if(!Array.isArray(values))throw new Error('Face blend requires numeric arrays.');
      return '['+values.map(number).join(',')+']';
    };
    if(!Array.isArray(request.targets))throw new Error('Face blend requires a target array.');
    const targets=request.targets.map(t=>`{"positions":${vector(t.positions)},"uvs":${vector(t.uvs)},"weight":${number(t.weight)},"scale":${number(t.scale)}}`);
    const bytes=new TextEncoder().encode(`{"base":${vector(request.base)},"uvs":${vector(request.uvs)},"initial":${vector(request.initial)},"targets":[${targets.join(',')}]}`);
    let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate face blend input.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_face_blend as (pointer:number,length:number)=>bigint;
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok||!Array.isArray(result.positions))throw new Error(result.error??'Missing face blend positions.');
      return result.positions.map(Math.fround);
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  environmentTransform(rotation:[number,number,number]):number[]{
    if(rotation.length!==3||rotation.some(value=>!Number.isFinite(value)))throw new Error('Expected three finite environment rotation angles.');
    // Preserve negative zero through JSON before the native-compatible f32 path.
    const bytes=new TextEncoder().encode('['+rotation.map(value=>Object.is(value,-0)?'-0.0':JSON.stringify(value)).join(',')+']');
    let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate environment rotation.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_environment_transform as (pointer:number,length:number)=>bigint;
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok)throw new Error(result.error??'Missing environment rotation.');
      return result.matrix.map(Math.fround);
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  /** Existing WASM T*Rz*Ry*Rx*S path; used by host patch staging without a core rebuild. */
  sceneTransform(transform:{position:number[];rotation:number[];scale:number[]}):number[]{
    if(!transform||typeof transform!=='object'||
      !['position','rotation','scale'].every(key=>Array.isArray((transform as Record<string,unknown>)[key])&&((transform as Record<string,number[]>)[key]).length===3&&
        (transform as Record<string,number[]>)[key].every(value=>Number.isFinite(value)))){
      throw new Error('Expected finite position, rotation and scale triples.');
    }
    const encode=(values:number[])=>values.map(value=>Object.is(value,-0)?'-0.0':JSON.stringify(value)).join(',');
    const bytes=new TextEncoder().encode(`{"position":[${encode(transform.position)}],"rotation":[${encode(transform.rotation)}],"scale":[${encode(transform.scale)}]}`);
    let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate scene transform.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_scene_transform as ((pointer:number,length:number)=>bigint)|undefined;
      if(!operation)throw new Error('This core does not include scene transform conversion.');
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok||!Array.isArray(result.matrix))throw new Error(result.error??'Missing scene transform.');
      return result.matrix.map(Math.fround);
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  cameraProjection(request:CameraRequest):CameraProjection{
    const bytes=new TextEncoder().encode(JSON.stringify(request));let input=0,output=0,length=0;
    try{
      input=this.wasm.compat_alloc(bytes.length);if(!input)throw new Error('Cannot allocate camera projection.');
      new Uint8Array(this.wasm.memory.buffer,input,bytes.length).set(bytes);
      const operation=this.wasm.compat_camera_projection as (pointer:number,length:number)=>bigint;
      const packed=operation(input,bytes.length);output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length)));
      if(!result.ok)throw new Error(result.error??'Missing camera projection.');
      return Object.fromEntries(Object.entries(result.projection as CameraProjection).map(([k,v])=>[k,v.map(Math.fround)])) as unknown as CameraProjection;
    }finally{if(input)this.wasm.compat_free(input,bytes.length);if(output)this.wasm.compat_free(output,length);}
  }
  faceTopology(bytes:Uint8Array,options:FaceTopologyOptions):FaceTopology {
    const request=new TextEncoder().encode(JSON.stringify(options));
    let model=0,input=0,output=0,length=0;
    try {
      model=this.wasm.compat_alloc(bytes.length);input=this.wasm.compat_alloc(request.length);
      if(!model||!input)throw new Error('Face topology input exceeds the memory limit.');
      new Uint8Array(this.wasm.memory.buffer,model,bytes.length).set(bytes);
      new Uint8Array(this.wasm.memory.buffer,input,request.length).set(request);
      const packed=this.wasm.compat_face_topology(model,bytes.length,input,request.length);
      output=Number(packed&0xffffffffn);length=Number(packed>>32n);
      const result=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,output,length))) as {ok:boolean;topology:FaceTopology;error:string};
      if(!result.ok)throw new Error(result.error);
      return result.topology;
    }finally{
      if(model)this.wasm.compat_free(model,bytes.length);
      if(input)this.wasm.compat_free(input,request.length);
      if(output)this.wasm.compat_free(output,length);
    }
  }
  edit(project:Project,nodeId:string,propertiesJson:string):Project{return this.call('compat_edit',new TextEncoder().encode(JSON.stringify({project,node_id:nodeId,properties_json:propertiesJson})));}
  add(project:Project):Project{return this.call('compat_add',new TextEncoder().encode(JSON.stringify(project)));}
}
