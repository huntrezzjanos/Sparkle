/** Recovered numerical runtime state. Source defaults and render modifiers are separate. */
export interface ParticleSpawnConfig {
 lifetime:number;lifetime_delta:number;inner_radius:number;outer_radius:number;
 scale:number;scale_delta:number;speed:number;speed_delta:number;
 linear_damping:number;linear_damping_delta:number;rotational_damping:number;rotational_damping_delta:number;
 position:number[];position_delta:number[];color_hsva:number[];color_delta:number[];
 velocity_angle:number[];velocity_angle_delta:number[];rotation:number[];rotation_delta:number[];
 angular_velocity:number[];angular_velocity_delta:number[];
 types:{weight:number;indices:[number,number]}[];
}
export interface ParticleRecord {
 particle:{id:number;position:number[];velocity:number[];rotation:number[];angular_velocity:number[];
  linear_damping:number;rotational_damping:number;expires_ms:number};
 scale:number;color_hsva:number[];birth_ms:number;type_indices:[number,number];basis:number[];
}
export interface ParticleEmitterState {
 first_tick:boolean;current_rate:number;start_ns:number;last_birth_ns:number;last_tick_ns:number;
 next_identifier:number;particles:ParticleRecord[];
}
export interface ParticleTickRequest {
 config:ParticleSpawnConfig;gravity:number[];warmup_ms:number;rate:number;delta:number;
 state:ParticleEmitterState;now_ns:number;samples:number[];
}
export interface ParticleTickResult {
 state:ParticleEmitterState;random_calls:number;births:number;removals:number;
}
/** Exact original generator state. Share it in the original effect call order. */
export interface ParticleRandomState {index:number;words:number[]}
export interface ParticleRandomRequest {state:ParticleRandomState;count:number;low:number;high:number}
export interface ParticleRandomResult {state:ParticleRandomState;values:number[]}
export interface ParticleSpawnTransform {matrix:number[];keep_basis:boolean}
export interface ParticleSeededTickRequest extends Omit<ParticleTickRequest,'samples'> {random:ParticleRandomState;spawn_transforms?:ParticleSpawnTransform[]}
export interface ParticleSeededTickResult {tick:ParticleTickResult;random:ParticleRandomState}
/** Resolved numerical fields, not saved-project defaults or entity creation. */
export interface ParticleInitializeRequest {lifetime:number;warmup_ms:number;rate:number;now_ns:number;random:ParticleRandomState}
export interface ParticleInitialized {state:ParticleEmitterState;random:ParticleRandomState;phase_ms:number;phase_value:number}
export interface ParticleTransformRequest {
 matrix:number[];keep_basis:boolean;position:number[];velocity:number[];basis:number[];
}
export interface ParticleTransformResult {position:number[];velocity:number[];basis:number[]}
/** Recovered v181 named model fields. Nonempty type descriptions remain unsupported. */
export interface ParticleConfigFields {
 modelName?:'sceneParticleEmitterConfig';warmupDurationInMillis?:number;
 birthratePerSec?:number;birthratePerSecDelta?:number;lifetimeInSeconds?:number;lifetimeInSecondsPercentageDelta?:number;
 position?:ParticleVector3;positionDelta?:ParticleVector3;innerRadius?:number;outerRadius?:number;worldSpace?:boolean;
 scale?:number;scaleDelta?:number;colorModulationHSVA?:ParticleVector4;colorModulationHSVADelta?:ParticleVector4;
 gravity?:ParticleVector3;initialVelocityMagnitude?:number;initialVelocityMagnitudePercentageDelta?:number;
 initialVelocityAngle?:ParticleVector3;initialVelocityAngleDelta?:ParticleVector3;
 linearDamping?:number;linearDampingPercentageDelta?:number;initialRotation?:ParticleVector3;initialRotationDelta?:ParticleVector3;
 rotationalVelocity?:ParticleVector3;rotationalVelocityDelta?:ParticleVector3;rotationalDamping?:number;rotationalDampingPercentageDelta?:number;
 particleTypeDescriptions?:[];
}
export interface ParticleVector3 {modelName?:'Vector3';x?:number;y?:number;z?:number}
export type ParticleSpawnOverrides=Pick<ParticleConfigFields,'scale'|'scaleDelta'|'initialVelocityMagnitude'|'initialVelocityMagnitudePercentageDelta'|'birthratePerSec'|'birthratePerSecDelta'>;
export interface ParticleVector4 {modelName?:'Vector4';x?:number;y?:number;z?:number;w?:number}
export interface ParticleResolvedConfig {
 config:ParticleSpawnConfig;gravity:number[];warmup_ms:number;rate:number;delta:number;world_space:boolean;
}
export interface ParticleConfigApplyRequest {
 source:ParticleConfigFields;previous_rate:number;state:ParticleEmitterState;now_ns:number;
}
export interface ParticleConfigApplied {settings:ParticleResolvedConfig;state:ParticleEmitterState}
/** Inputs to the original six-vec4 draw record. Atlas providers are not yet supported. */
export interface ParticleRenderRequest {
 position:number[];scale:number;color_hsva:number[];rotation:number[];basis:number[];billboarding:boolean;
}
export interface ParticleSortRequest {mode:0|1|2;records:{id:number;z:number;projected_depth:number}[]}
export interface ParticleDefaultPrefab {positions:number[];normals:number[];uvs:number[];indices:number[]}
export interface ParticleClearRequest {state:ParticleEmitterState;emit_deaths:boolean}
export interface ParticleCleared {state:ParticleEmitterState;removed:number;deaths:ParticleRecord[]}
