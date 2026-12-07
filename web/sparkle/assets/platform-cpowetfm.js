const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/project-notes--qp1mkzg.js","assets/browser-b7mvxerb.js","assets/spark-export-zip-cwuqfp58.js","assets/source-face-export-cik-w6dw.js","assets/main-c_cqpo_y.js","assets/source-plane-export-b0grmm1y.js","assets/source-png-export-c_l50ghw.js","assets/legacy-bgchnxme.js","assets/spark-export-zip-bw0htklm.js","assets/large-glb-co8lybr6.js","assets/three.core-dfob8tdm.js","assets/script-vector-patches-d1q2ooox.js","assets/acorn-ceuvrvbg.js","assets/compiled-values-jx51y-wt.js"])))=>i.map(i=>d[i]);
import{t as e}from"./preload-helper-p_e8umsr.js";import{n as t,r as n,t as r}from"./browser-b7mvxerb.js";import{$ as i,$n as a,A as o,An as s,B as c,Bn as l,C as u,Cn as d,D as f,Dn as p,E as m,Fn as h,G as g,Gn as _,H as v,Hn as y,I as b,In as x,J as S,Jn as C,Kn as w,L as T,M as E,N as D,Nn as O,O as k,On as A,Ot as j,P as ee,Pn as te,Q as M,Qn as ne,R as N,Rn as P,S as re,St as ie,T as ae,Tn as oe,Un as se,V as ce,Vn as le,W as F,Wn as I,X as ue,Xn as de,Y as L,Yn as fe,Z as pe,Zn as me,_ as he,_t as ge,a as _e,an as ve,ar as ye,at as R,bn as be,bt as xe,c as Se,cn as Ce,ct as we,d as Te,dn as Ee,dt as De,er as z,et as Oe,f as ke,fn as Ae,ft as je,g as Me,h as Ne,ht as Pe,i as Fe,ir as B,it as V,j as Ie,jn as Le,kn as H,kt as Re,l as ze,ln as U,lt as W,m as G,mt as Be,n as Ve,nr as He,nt as K,o as Ue,on as We,or as q,ot as Ge,p as Ke,pn as qe,pt as Je,q as Ye,qn as Xe,r as Ze,rr as Qe,rt as J,s as $e,sn as et,sr as tt,st as nt,tr as rt,tt as it,ut as Y,v as at,vn as ot,vt as st,w as ct,wn as lt,wt as ut,x as dt,xn as X,xt as ft,y as pt,yn as mt,yt as ht,z as gt}from"./three.core-dfob8tdm.js";import{i as _t,n as vt,r as yt,t as bt}from"./compiled-values-jx51y-wt.js";import{a as xt}from"./scene-layer-8pfk_snp.js";import{i as St,n as Ct}from"./source-scene-cy8uuny3.js";import{a as wt,i as Tt,n as Et,o as Dt,r as Ot,t as kt}from"./compiled-image-textures-dkkpxq7m.js";function At(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function jt(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var Z={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,cube_uv_reflection_fragment:`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureCubeUV( envMap, envMapRotation * retroVec, roughness );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_CUBE_UV
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#ifdef USE_LIGHT_PROBES_GRID
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		irradiance += getLightProbeGridIrradiance( probeWorldPos, probeWorldNormal );
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#ifdef USE_LIGHT_PROBES_GRID
uniform highp sampler3D probesSH;
uniform vec3 probesMin;
uniform vec3 probesMax;
uniform vec3 probesResolution;
vec3 getLightProbeGridIrradiance( vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 resMinusOne = res - 1.0;
	vec3 probeSpacing = gridRange / resMinusOne;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.0, 1.0 );
	uvw = uvw * resMinusOne / res + 0.5 / res;
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				float radius = shadowRadius * texelSize.x;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float dp = ( shadowCameraNear * ( shadowCameraFar - viewSpaceZ ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp -= shadowBias;
			#else
				float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp += shadowBias;
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			vec2 sample0 = vogelDiskSample( 0, 5, phi );
			vec2 sample1 = vogelDiskSample( 1, 5, phi );
			vec2 sample2 = vogelDiskSample( 2, 5, phi );
			vec2 sample3 = vogelDiskSample( 3, 5, phi );
			vec2 sample4 = vogelDiskSample( 4, 5, phi );
			shadow = (
				texture( shadowMap, vec4( bd3D + ( tangent * sample0.x + bitangent * sample0.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample1.x + bitangent * sample1.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample2.x + bitangent * sample2.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample3.x + bitangent * sample3.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample4.x + bitangent * sample4.y ) * texelSize, dp ) )
			) * 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},Q={common:{diffuse:{value:new G(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new K},alphaMap:{value:null},alphaMapTransform:{value:new K},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new K}},envmap:{envMap:{value:null},envMapRotation:{value:new K},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new K}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new K}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new K},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new K},normalScale:{value:new I(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new K},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new K}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new K}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new K}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new G(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:null},probesMin:{value:new _},probesMax:{value:new _},probesResolution:{value:new _}},points:{diffuse:{value:new G(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new K},alphaTest:{value:0},uvTransform:{value:new K}},sprite:{diffuse:{value:new G(16777215)},opacity:{value:1},center:{value:new I(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new K},alphaMap:{value:null},alphaMapTransform:{value:new K},alphaTest:{value:0}}},Mt={basic:{uniforms:B([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.fog]),vertexShader:Z.meshbasic_vert,fragmentShader:Z.meshbasic_frag},lambert:{uniforms:B([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,Q.lights,{emissive:{value:new G(0)},envMapIntensity:{value:1}}]),vertexShader:Z.meshlambert_vert,fragmentShader:Z.meshlambert_frag},phong:{uniforms:B([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,Q.lights,{emissive:{value:new G(0)},specular:{value:new G(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Z.meshphong_vert,fragmentShader:Z.meshphong_frag},standard:{uniforms:B([Q.common,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.roughnessmap,Q.metalnessmap,Q.fog,Q.lights,{emissive:{value:new G(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Z.meshphysical_vert,fragmentShader:Z.meshphysical_frag},toon:{uniforms:B([Q.common,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.gradientmap,Q.fog,Q.lights,{emissive:{value:new G(0)}}]),vertexShader:Z.meshtoon_vert,fragmentShader:Z.meshtoon_frag},matcap:{uniforms:B([Q.common,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,{matcap:{value:null}}]),vertexShader:Z.meshmatcap_vert,fragmentShader:Z.meshmatcap_frag},points:{uniforms:B([Q.points,Q.fog]),vertexShader:Z.points_vert,fragmentShader:Z.points_frag},dashed:{uniforms:B([Q.common,Q.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Z.linedashed_vert,fragmentShader:Z.linedashed_frag},depth:{uniforms:B([Q.common,Q.displacementmap]),vertexShader:Z.depth_vert,fragmentShader:Z.depth_frag},normal:{uniforms:B([Q.common,Q.bumpmap,Q.normalmap,Q.displacementmap,{opacity:{value:1}}]),vertexShader:Z.meshnormal_vert,fragmentShader:Z.meshnormal_frag},sprite:{uniforms:B([Q.sprite,Q.fog]),vertexShader:Z.sprite_vert,fragmentShader:Z.sprite_frag},background:{uniforms:{uvTransform:{value:new K},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Z.background_vert,fragmentShader:Z.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new K}},vertexShader:Z.backgroundCube_vert,fragmentShader:Z.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Z.cube_vert,fragmentShader:Z.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Z.equirect_vert,fragmentShader:Z.equirect_frag},distance:{uniforms:B([Q.common,Q.displacementmap,{referencePosition:{value:new _},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Z.distance_vert,fragmentShader:Z.distance_frag},shadow:{uniforms:B([Q.lights,Q.fog,{color:{value:new G(0)},opacity:{value:1}}]),vertexShader:Z.shadow_vert,fragmentShader:Z.shadow_frag}};Mt.physical={uniforms:B([Mt.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new K},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new K},clearcoatNormalScale:{value:new I(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new K},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new K},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new K},sheen:{value:0},sheenColor:{value:new G(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new K},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new K},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new K},transmissionSamplerSize:{value:new I},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new K},attenuationDistance:{value:0},attenuationColor:{value:new G(0)},specularColor:{value:new G(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new K},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new K},anisotropyVector:{value:new I},anisotropyMap:{value:null},anisotropyMapTransform:{value:new K}}]),vertexShader:Z.meshphysical_vert,fragmentShader:Z.meshphysical_frag};var Nt={r:0,b:0,g:0},Pt=new J,Ft=new K;Ft.set(-1,0,0,0,1,0,0,0,1);function It(e,t,n,r,i,a){let o=new G(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&(i.isCubeTexture||i.mapping===306)?(l===void 0&&(l=new V(new Ue(1,1,1),new X({name:`BackgroundCubeMaterial`,uniforms:me(Mt.backgroundCube.uniforms),vertexShader:Mt.backgroundCube.vertexShader,fragmentShader:Mt.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(Pt.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isCubeTexture&&i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(Ft),l.material.toneMapped=Ne.getTransfer(i.colorSpace)!==mt,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new V(new xe(2,2),new X({name:`BackgroundMaterial`,uniforms:me(Mt.background.uniforms),vertexShader:Mt.background.vertexShader,fragmentShader:Mt.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=Ne.getTransfer(i.colorSpace)!==mt,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(Nt,He(e)),n.buffers.color.setClear(Nt.r,Nt.g,Nt.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function Lt(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.stride,p=s.offset;if(t.isInstancedInterleavedBuffer){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function Rt(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function zt(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(q(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.logarithmicDepthBuffer===!0,f=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`);n.reversedDepthBuffer===!0&&f===!1&&q(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function Bt(e){let t=this,n=null,r=0,i=!1,a=!1,o=new ht,s=new K,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var Vt=4,Ht=6,Ut=20,Wt=256,Gt=new ge,Kt=new G,qt=null,Jt=0,Yt=0,Xt=!1,Zt=new _,Qt=new _,$t=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=Zt}=i;qt=this._renderer.getRenderTarget(),Jt=this._renderer.getActiveCubeFace(),Yt=this._renderer.getActiveMipmapLevel(),Xt=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(a);let s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(e,n,r,s,o),t>0&&this._blur(s,0,0,t),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=sn(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=on(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=2**this._lodMax}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(qt,Jt,Yt),this._renderer.xr.enabled=Xt,e.scissorTest=!1,nn(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),qt=this._renderer.getRenderTarget(),Jt=this._renderer.getActiveCubeFace(),Yt=this._renderer.getActiveMipmapLevel(),Xt=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:L,minFilter:L,generateMipmaps:!1,type:N,format:j,colorSpace:M,depthBuffer:!1},r=tn(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=tn(e,t,n);let{_lodMax:r}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods}=en(r)),this._blurMaterial=an(r,e,t),this._ggxMaterial=rn(r,e,t)}return r}_compileMaterial(e){let t=new V(new ze,e);this._renderer.compile(t,Gt)}_sceneToCubeUV(e,t,n,r,i){let a=new st(90,1,t,n),o=[1,-1,1,1,1,1],s=[1,1,1,-1,-1,-1],c=this._renderer,l=c.autoClear,u=c.toneMapping;c.getClearColor(Kt),c.toneMapping=0,c.autoClear=!1,c.state.buffers.depth.getReversed()&&(c.setRenderTarget(r),c.clearDepth(),c.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new V(new Ue,new R({name:`PMREM.Background`,side:1,depthWrite:!1,depthTest:!1})));let d=this._backgroundBox,f=d.material,p=!1,m=e.background;m?m.isColor&&(f.color.copy(m),e.background=null,p=!0):(f.color.copy(Kt),p=!0);for(let t=0;t<6;t++){let n=t%3;n===0?(a.up.set(0,o[t],0),a.position.set(i.x,i.y,i.z),a.lookAt(i.x+s[t],i.y,i.z)):n===1?(a.up.set(0,0,o[t]),a.position.set(i.x,i.y,i.z),a.lookAt(i.x,i.y+s[t],i.z)):(a.up.set(0,o[t],0),a.position.set(i.x,i.y,i.z),a.lookAt(i.x,i.y,i.z+s[t]));let l=this._cubeSize;nn(r,n*l,t>2?l:0,l,l),c.setRenderTarget(r),p&&c.render(d,a),c.render(e,a)}c.toneMapping=u,c.autoClear=l,e.background=m}_textureToCubeUV(e,t){let n=this._renderer,r=e.mapping===301||e.mapping===302;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=sn()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=on());let i=r?this._cubemapMaterial:this._equirectMaterial,a=this._lodMeshes[0];a.material=i;let o=i.uniforms;o.envMap.value=e;let s=this._cubeSize;nn(t,0,0,3*s,2*s),n.setRenderTarget(t),n.render(a,Gt)}_applyPMREM(e){let t=this._renderer,n=t.autoClear;t.autoClear=!1;let r=this._lodMeshes.length;for(let t=1;t<r;t++)this._applyGGXFilter(e,t-1,t);t.autoClear=n}_applyGGXFilter(e,t,n){let r=this._renderer,i=this._pingPongRenderTarget,a=this._ggxMaterial,o=this._lodMeshes[n];o.material=a;let s=a.uniforms,c=n/(this._lodMeshes.length-1),l=t/(this._lodMeshes.length-1),u=Math.sqrt(c*c-l*l)*(c*1.25),{_lodMax:d}=this,f=this._sizeLods[n],p=3*f*(n>d-Vt?n-d+Vt:0),m=4*(this._cubeSize-f);s.envMap.value=e.texture,s.roughness.value=u,s.mipInt.value=d-t,nn(i,p,m,3*f,2*f),r.setRenderTarget(i),r.render(o,Gt),s.envMap.value=i.texture,s.roughness.value=0,s.mipInt.value=d-n,nn(e,p,m,3*f,2*f),r.setRenderTarget(e),r.render(o,Gt)}_blur(e,t,n,r){let i=this._pingPongRenderTarget,a=Math.min(r,Math.PI)/Math.SQRT2;this._blurPass(e,i,t,n,a),this._blurPass(i,e,n,n,a)}_blurPass(e,t,n,r,i){let a=this._renderer,o=this._blurMaterial,s=this._lodMeshes[r];s.material=o;let c=o.uniforms;c.envMap.value=e.texture,c.sigma.value=i,c.mipInt.value=this._lodMax-n;let l=this._sizeLods[r];nn(t,3*l*(r>this._lodMax-Vt?r-this._lodMax+Vt:0),4*(this._cubeSize-l),3*l,2*l),a.setRenderTarget(t),a.render(s,Gt)}};function en(e){let t=[],n=[],r=e,i=e-Vt+1+Ht;for(let e=0;e<i;e++){let e=2**r;t.push(e);let i=1/(e-2),a=-i,o=1+i,s=[a,a,o,a,o,o,a,a,o,o,a,o],c=new Float32Array(108),l=new Float32Array(108);for(let e=0;e<6;e++){let t=e%3*2/3-1,n=e>2?0:-1,r=[t,n,0,t+2/3,n,0,t+2/3,n+1,0,t,n,0,t+2/3,n+1,0,t,n+1,0];c.set(r,18*e);for(let t=0;t<6;t++){let n=s[t*2]*2-1,r=s[t*2+1]*2-1;e===0?Qt.set(1,r,n):e===1?Qt.set(-n,1,-r):e===2?Qt.set(-n,r,1):e===3?Qt.set(-1,r,-n):e===4?Qt.set(-n,-1,r):Qt.set(n,r,-1),Qt.toArray(l,(e*6+t)*3)}}let u=new ze;u.setAttribute(`position`,new Se(c,3)),u.setAttribute(`outputDirection`,new Se(l,3)),n.push(new V(u,null)),r>Vt&&r--}return{lodMeshes:n,sizeLods:t}}function tn(e,t,n){let r=new fe(e,t,n);return r.texture.mapping=306,r.texture.name=`PMREM.cubeUv`,r.scissorTest=!0,r}function nn(e,t,n,r,i){e.viewport.set(t,n,r,i),e.scissor.set(t,n,r,i)}function rn(e,t,n){return new X({name:`PMREMGGXConvolution`,defines:{GGX_SAMPLES:Wt,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:cn(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float roughness;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359

			// Van der Corput radical inverse
			float radicalInverse_VdC(uint bits) {
				bits = (bits << 16u) | (bits >> 16u);
				bits = ((bits & 0x55555555u) << 1u) | ((bits & 0xAAAAAAAAu) >> 1u);
				bits = ((bits & 0x33333333u) << 2u) | ((bits & 0xCCCCCCCCu) >> 2u);
				bits = ((bits & 0x0F0F0F0Fu) << 4u) | ((bits & 0xF0F0F0F0u) >> 4u);
				bits = ((bits & 0x00FF00FFu) << 8u) | ((bits & 0xFF00FF00u) >> 8u);
				return float(bits) * 2.3283064365386963e-10; // / 0x100000000
			}

			// Hammersley sequence
			vec2 hammersley(uint i, uint N) {
				return vec2(float(i) / float(N), radicalInverse_VdC(i));
			}

			// GGX VNDF importance sampling (Eric Heitz 2018)
			// "Sampling the GGX Distribution of Visible Normals"
			// https://jcgt.org/published/0007/04/01/
			vec3 importanceSampleGGX_VNDF(vec2 Xi, vec3 V, float roughness) {
				float alpha = roughness * roughness;

				// Section 4.1: Orthonormal basis
				vec3 T1 = vec3(1.0, 0.0, 0.0);
				vec3 T2 = cross(V, T1);

				// Section 4.2: Parameterization of projected area
				float r = sqrt(Xi.x);
				float phi = 2.0 * PI * Xi.y;
				float t1 = r * cos(phi);
				float t2 = r * sin(phi);
				float s = 0.5 * (1.0 + V.z);
				t2 = (1.0 - s) * sqrt(1.0 - t1 * t1) + s * t2;

				// Section 4.3: Reprojection onto hemisphere
				vec3 Nh = t1 * T1 + t2 * T2 + sqrt(max(0.0, 1.0 - t1 * t1 - t2 * t2)) * V;

				// Section 3.4: Transform back to ellipsoid configuration
				return normalize(vec3(alpha * Nh.x, alpha * Nh.y, max(0.0, Nh.z)));
			}

			void main() {
				vec3 N = normalize(vOutputDirection);
				vec3 V = N; // Assume view direction equals normal for pre-filtering

				vec3 prefilteredColor = vec3(0.0);
				float totalWeight = 0.0;

				// For very low roughness, just sample the environment directly
				if (roughness < 0.001) {
					gl_FragColor = vec4(bilinearCubeUV(envMap, N, mipInt), 1.0);
					return;
				}

				// Tangent space basis for VNDF sampling
				vec3 up = abs(N.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
				vec3 tangent = normalize(cross(up, N));
				vec3 bitangent = cross(N, tangent);

				for(uint i = 0u; i < uint(GGX_SAMPLES); i++) {
					vec2 Xi = hammersley(i, uint(GGX_SAMPLES));

					// For PMREM, V = N, so in tangent space V is always (0, 0, 1)
					vec3 H_tangent = importanceSampleGGX_VNDF(Xi, vec3(0.0, 0.0, 1.0), roughness);

					// Transform H back to world space
					vec3 H = normalize(tangent * H_tangent.x + bitangent * H_tangent.y + N * H_tangent.z);
					vec3 L = normalize(2.0 * dot(V, H) * H - V);

					float NdotL = max(dot(N, L), 0.0);

					if(NdotL > 0.0) {
						// Sample environment at fixed mip level
						// VNDF importance sampling handles the distribution filtering
						vec3 sampleColor = bilinearCubeUV(envMap, L, mipInt);

						// Weight by NdotL for the split-sum approximation
						// VNDF PDF naturally accounts for the visible microfacet distribution
						prefilteredColor += sampleColor * NdotL;
						totalWeight += NdotL;
					}
				}

				if (totalWeight > 0.0) {
					prefilteredColor = prefilteredColor / totalWeight;
				}

				gl_FragColor = vec4(prefilteredColor, 1.0);
			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function an(e,t,n){return new X({name:`SphericalGaussianBlur`,defines:{SAMPLES:Ut,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},sigma:{value:0},mipInt:{value:0}},vertexShader:cn(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float sigma;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359
			#define GOLDEN_ANGLE 2.39996322973

			void main() {

				if ( sigma == 0.0 ) {

					gl_FragColor = vec4( bilinearCubeUV( envMap, vOutputDirection, mipInt ), 1.0 );
					return;

				}

				vec3 outputDirection = normalize( vOutputDirection );

				vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, outputDirection ) );
				vec3 bitangent = cross( outputDirection, tangent );

				// Truncate the kernel at three standard deviations or at the antipode.
				float thetaMax = min( 3.0 * sigma, PI );
				float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

				vec3 accumColor = vec3( 0.0 );
				float accumWeight = 0.0;

				for ( int i = 0; i < SAMPLES; i ++ ) {

					// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
					float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
					float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
					float phi = float( i ) * GOLDEN_ANGLE;

					vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
					vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

					// Correct the planar sample density to solid angle.
					float weight = sin( theta ) / theta;

					accumColor += weight * bilinearCubeUV( envMap, sampleDirection, mipInt );
					accumWeight += weight;

				}

				gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function on(){return new X({name:`EquirectangularToCubeUV`,uniforms:{envMap:{value:null}},vertexShader:cn(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function sn(){return new X({name:`CubemapToCubeUV`,uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:cn(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function cn(){return`

		precision mediump float;
		precision mediump int;

		attribute vec3 outputDirection;

		varying vec3 vOutputDirection;

		void main() {

			vOutputDirection = outputDirection;
			gl_Position = vec4( position, 1.0 );

		}
	`}var ln=class extends fe{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new pt(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new Ue(5,5,5),i=new X({name:`CubemapFromEquirect`,uniforms:me(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new V(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=L),new he(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}};function un(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}{let r=n.image;if(r&&r.height>0){let i=new ln(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new $t(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new $t(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function dn(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&tt(`WebGLRenderer: `+e+` extension not supported.`),t}}}function fn(e,t,n,r){let i={},a=new WeakMap;function o(e){let s=e.target;s.index!==null&&t.remove(s.index);for(let e in s.attributes)t.remove(s.attributes[e]);s.removeEventListener(`dispose`,o),delete i[s.id];let c=a.get(s);c&&(t.remove(c),a.delete(s)),r.releaseStatesOfGeometry(s),s.isInstancedBufferGeometry===!0&&delete s._maxInstanceCount,n.memory.geometries--}function s(e,t){return i[t.id]===!0||(t.addEventListener(`dispose`,o),i[t.id]=!0,n.memory.geometries++),t}function c(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function l(e){let n=[],r=e.index,i=e.attributes.position,o=0;if(i===void 0)return;if(r!==null){let e=r.array;o=r.version;for(let t=0,r=e.length;t<r;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];n.push(r,i,i,a,a,r)}}else{let e=i.array;o=i.version;for(let t=0,r=e.length/3-1;t<r;t+=3){let e=t+0,r=t+1,i=t+2;n.push(e,r,r,i,i,e)}}let s=new(i.count>=65535?te:O)(n,1);s.version=o;let c=a.get(e);c&&t.remove(c),a.set(e,s)}function u(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)}return{get:s,update:c,getWireframeAttribute:u}}function pn(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function mn(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:z(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function hn(e,t,n){let r=new WeakMap,i=new w;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new re(h,p,m,u);g.type=D,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new I(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function gn(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var _n={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function vn(e,t,n,r,i,a){let o=new fe(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=new ze;l.setAttribute(`position`,new E([-1,3,0,-1,-1,0,3,-1,0],3)),l.setAttribute(`uv`,new E([0,2,0,0,2,0],2));let u=new et({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),d=new V(l,u),f=new ge(-1,1,1,-1,0,1),p=null,m=null,h=!1,g,_=null,v=[],y=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<v.length;n++){let r=v[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){v=e,y=v.length>0&&v[0].isRenderPass===!0;let t=o.width,n=o.height;v.length>0&&s===null&&(s=new fe(t,n,{type:N,depthBuffer:!1,stencilBuffer:!1}),c=new fe(t,n,{type:N,depthBuffer:!1,stencilBuffer:!1}));for(let e=0;e<v.length;e++){let r=v[e];r.setSize&&r.setSize(t,n)}},this.begin=function(e,t){if(h||e.toneMapping===0&&v.length===0)return!1;if(_=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return y===!1&&e.setRenderTarget(o),g=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return y},this.end=function(e,t){e.toneMapping=g,h=!0;let n=o,r=s;for(let i=0;i<v.length;i++){let a=v[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(p!==e.outputColorSpace||m!==e.toneMapping){p=e.outputColorSpace,m=e.toneMapping,u.defines={},Ne.getTransfer(p)===`srgb`&&(u.defines.SRGB_TRANSFER=``);let t=_n[m];t&&(u.defines[t]=``),u.needsUpdate=!0}u.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(_),e.render(d,f),_=null,h=!1},this.isCompositing=function(){return h},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l.dispose(),u.dispose()}}var yn=new H,bn=new m(1,1),xn=new re,Sn=new dt,Cn=new pt,wn=[],Tn=[],En=new Float32Array(16),Dn=new Float32Array(9),On=new Float32Array(4);function kn(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=wn[i];if(a===void 0&&(a=new Float32Array(i),wn[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function An(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function jn(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function Mn(e,t){let n=Tn[t];n===void 0&&(n=new Int32Array(t),Tn[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function Nn(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function Pn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(An(n,t))return;e.uniform2fv(this.addr,t),jn(n,t)}}function Fn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(An(n,t))return;e.uniform3fv(this.addr,t),jn(n,t)}}function In(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(An(n,t))return;e.uniform4fv(this.addr,t),jn(n,t)}}function Ln(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(An(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),jn(n,t)}else{if(An(n,r))return;On.set(r),e.uniformMatrix2fv(this.addr,!1,On),jn(n,r)}}function Rn(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(An(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),jn(n,t)}else{if(An(n,r))return;Dn.set(r),e.uniformMatrix3fv(this.addr,!1,Dn),jn(n,r)}}function zn(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(An(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),jn(n,t)}else{if(An(n,r))return;En.set(r),e.uniformMatrix4fv(this.addr,!1,En),jn(n,r)}}function Bn(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function Vn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(An(n,t))return;e.uniform2iv(this.addr,t),jn(n,t)}}function Hn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(An(n,t))return;e.uniform3iv(this.addr,t),jn(n,t)}}function Un(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(An(n,t))return;e.uniform4iv(this.addr,t),jn(n,t)}}function Wn(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function Gn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(An(n,t))return;e.uniform2uiv(this.addr,t),jn(n,t)}}function Kn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(An(n,t))return;e.uniform3uiv(this.addr,t),jn(n,t)}}function qn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(An(n,t))return;e.uniform4uiv(this.addr,t),jn(n,t)}}function Jn(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;this.type===e.SAMPLER_2D_SHADOW?(bn.compareFunction=n.isReversedDepthBuffer()?518:515,a=bn):a=yn,n.setTexture2D(t||a,i)}function Yn(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||Sn,i)}function Xn(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTextureCube(t||Cn,i)}function Zn(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||xn,i)}function Qn(e){switch(e){case 5126:return Nn;case 35664:return Pn;case 35665:return Fn;case 35666:return In;case 35674:return Ln;case 35675:return Rn;case 35676:return zn;case 5124:case 35670:return Bn;case 35667:case 35671:return Vn;case 35668:case 35672:return Hn;case 35669:case 35673:return Un;case 5125:return Wn;case 36294:return Gn;case 36295:return Kn;case 36296:return qn;case 35678:case 36198:case 36298:case 36306:case 35682:return Jn;case 35679:case 36299:case 36307:return Yn;case 35680:case 36300:case 36308:case 36293:return Xn;case 36289:case 36303:case 36311:case 36292:return Zn}}function $n(e,t){e.uniform1fv(this.addr,t)}function er(e,t){let n=kn(t,this.size,2);e.uniform2fv(this.addr,n)}function tr(e,t){let n=kn(t,this.size,3);e.uniform3fv(this.addr,n)}function nr(e,t){let n=kn(t,this.size,4);e.uniform4fv(this.addr,n)}function rr(e,t){let n=kn(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function ir(e,t){let n=kn(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function ar(e,t){let n=kn(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function or(e,t){e.uniform1iv(this.addr,t)}function sr(e,t){e.uniform2iv(this.addr,t)}function cr(e,t){e.uniform3iv(this.addr,t)}function lr(e,t){e.uniform4iv(this.addr,t)}function ur(e,t){e.uniform1uiv(this.addr,t)}function dr(e,t){e.uniform2uiv(this.addr,t)}function fr(e,t){e.uniform3uiv(this.addr,t)}function pr(e,t){e.uniform4uiv(this.addr,t)}function mr(e,t,n){let r=this.cache,i=t.length,a=Mn(n,i);An(r,a)||(e.uniform1iv(this.addr,a),jn(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?bn:yn;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function hr(e,t,n){let r=this.cache,i=t.length,a=Mn(n,i);An(r,a)||(e.uniform1iv(this.addr,a),jn(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||Sn,a[e])}function gr(e,t,n){let r=this.cache,i=t.length,a=Mn(n,i);An(r,a)||(e.uniform1iv(this.addr,a),jn(r,a));for(let e=0;e!==i;++e)n.setTextureCube(t[e]||Cn,a[e])}function _r(e,t,n){let r=this.cache,i=t.length,a=Mn(n,i);An(r,a)||(e.uniform1iv(this.addr,a),jn(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||xn,a[e])}function vr(e){switch(e){case 5126:return $n;case 35664:return er;case 35665:return tr;case 35666:return nr;case 35674:return rr;case 35675:return ir;case 35676:return ar;case 5124:case 35670:return or;case 35667:case 35671:return sr;case 35668:case 35672:return cr;case 35669:case 35673:return lr;case 5125:return ur;case 36294:return dr;case 36295:return fr;case 36296:return pr;case 35678:case 36198:case 36298:case 36306:case 35682:return mr;case 35679:case 36299:case 36307:return hr;case 35680:case 36300:case 36308:case 36293:return gr;case 36289:case 36303:case 36311:case 36292:return _r}}var yr=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Qn(t.type)}},br=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=vr(t.type)}},xr=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},Sr=/(\w+)(\])?(\[|\.)?/g;function Cr(e,t){e.seq.push(t),e.map[t.id]=t}function wr(e,t,n){let r=e.name,i=r.length;for(Sr.lastIndex=0;;){let a=Sr.exec(r),o=Sr.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Cr(n,l===void 0?new yr(s,e,t):new br(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new xr(s),Cr(n,e)),n=e}}}var Tr=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);wr(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function Er(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var Dr=37297,Or=0;function kr(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var Ar=new K;function jr(e){Ne._getMatrix(Ar,Ne.workingColorSpace,e);let t=`mat3( ${Ar.elements.map(e=>e.toFixed(4))} )`;switch(Ne.getTransfer(e)){case i:return[t,`LinearTransferOETF`];case mt:return[t,`sRGBTransferOETF`];default:return q(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function Mr(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+kr(e.getShaderSource(t),r)}return i}function Nr(e,t){let n=jr(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,`}`].join(`
`)}var Pr={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function Fr(e,t){let n=Pr[t];return n===void 0?(q(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var Ir=new _;function Lr(){return Ne.getLuminanceCoefficients(Ir),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${Ir.x.toFixed(4)}, ${Ir.y.toFixed(4)}, ${Ir.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function Rr(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(Vr).join(`
`)}function zr(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function Br(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function Vr(e){return e!==``}function Hr(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Ur(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Wr=/^[ \t]*#include +<([\w\d./]+)>/gm;function Gr(e){return e.replace(Wr,qr)}var Kr=new Map;function qr(e,t){let n=Z[t];if(n===void 0){let e=Kr.get(t);if(e!==void 0)n=Z[e],q(`WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.`,t,e);else throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`)}return Gr(n)}var Jr=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Yr(e){return e.replace(Jr,Xr)}function Xr(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function Zr(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var Qr={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function $r(e){return Qr[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var ei={301:`ENVMAP_TYPE_CUBE`,302:`ENVMAP_TYPE_CUBE`,306:`ENVMAP_TYPE_CUBE_UV`};function ti(e){return e.envMap===!1?`ENVMAP_TYPE_CUBE`:ei[e.envMapMode]||`ENVMAP_TYPE_CUBE`}var ni={302:`ENVMAP_MODE_REFRACTION`};function ri(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:ni[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var ii={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function ai(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:ii[e.combine]||`ENVMAP_BLENDING_NONE`}function oi(e){let t=e.envMapCubeUVHeight;if(t===null)return null;let n=Math.log2(t)-2,r=1/t;return{texelWidth:1/(3*Math.max(2**n,112)),texelHeight:r,maxMip:n}}function si(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=$r(n),l=ti(n),u=ri(n),d=ai(n),f=oi(n),p=Rr(n),m=zr(a),h=i.createProgram(),g,_,v=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(Vr).join(`
`),g.length>0&&(g+=`
`),_=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(Vr).join(`
`),_.length>0&&(_+=`
`)):(g=[Zr(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(Vr).join(`
`),_=[Zr(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,f?`#define CUBEUV_TEXEL_WIDTH `+f.texelWidth:``,f?`#define CUBEUV_TEXEL_HEIGHT `+f.texelHeight:``,f?`#define CUBEUV_MAX_MIP `+f.maxMip+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.numLightProbeGrids>0?`#define USE_LIGHT_PROBES_GRID`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:Z.tonemapping_pars_fragment,n.toneMapping===0?``:Fr(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,Z.colorspace_pars_fragment,Nr(`linearToOutputTexel`,n.outputColorSpace),Lr(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(Vr).join(`
`)),o=Gr(o),o=Hr(o,n),o=Ur(o,n),s=Gr(s),s=Hr(s,n),s=Ur(s,n),o=Yr(o),s=Yr(s),n.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,g=[p,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+g,_=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+_);let y=v+g+o,b=v+_+s,x=Er(i,i.VERTEX_SHADER,y),S=Er(i,i.FRAGMENT_SHADER,b);i.attachShader(h,x),i.attachShader(h,S),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(h,0,`position`):i.bindAttribLocation(h,0,n.index0AttributeName),i.linkProgram(h);function C(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(h)||``,r=i.getShaderInfoLog(x)||``,a=i.getShaderInfoLog(S)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(h,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,h,x,S);else{let e=Mr(i,x,`vertex`),n=Mr(i,S,`fragment`);z(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(h,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):q(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:g},fragmentShader:{log:c,prefix:_}})}i.deleteShader(x),i.deleteShader(S),w=new Tr(i,h),T=Br(i,h)}let w;this.getUniforms=function(){return w===void 0&&C(this),w};let T;this.getAttributes=function(){return T===void 0&&C(this),T};let E=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return E===!1&&(E=i.getProgramParameter(h,Dr)),E},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(h),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Or++,this.cacheKey=t,this.usedTimes=1,this.program=h,this.vertexShader=x,this.fragmentShader=S,this}var ci=0,li=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new ui(e),t.set(e,n)),n}},ui=class{constructor(e){this.id=ci++,this.code=e,this.usedTimes=0}};function di(e){return e===1030||e===37490||e===36285}function fi(e,t,n,r,i,a){let o=new g,s=new li,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f=r.precision,p={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function m(e){return c.add(e),e===0?`uv`:`uv${e}`}function _(i,o,l,u,h,g){let _=u.fog,v=h.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=x&&x.mapping===306?x.image.height:null,C=p[i.type];i.precision!==null&&(f=r.getMaxPrecision(i.precision),f!==i.precision&&q(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,f,`instead.`));let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0;v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3);let D,O,k,A;if(C){let e=Mt[C];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let j=e.getRenderTarget(),ee=e.state.buffers.depth.getReversed(),te=h.isInstancedMesh===!0,M=h.isBatchedMesh===!0,ne=!!i.map,N=!!i.matcap,P=!!x,re=!!i.aoMap,ie=!!i.lightMap,ae=!!i.bumpMap&&i.wireframe===!1,oe=!!i.normalMap,se=!!i.displacementMap,ce=!!i.emissiveMap,le=!!i.metalnessMap,F=!!i.roughnessMap,I=i.anisotropy>0,ue=i.clearcoat>0,de=i.dispersion>0,L=i.retroreflectivity>0,fe=i.iridescence>0,pe=i.sheen>0,me=i.transmission>0,he=I&&!!i.anisotropyMap,ge=ue&&!!i.clearcoatMap,_e=ue&&!!i.clearcoatNormalMap,ve=ue&&!!i.clearcoatRoughnessMap,ye=fe&&!!i.iridescenceMap,R=fe&&!!i.iridescenceThicknessMap,be=pe&&!!i.sheenColorMap,xe=pe&&!!i.sheenRoughnessMap,Se=!!i.specularMap,Ce=!!i.specularColorMap,we=!!i.specularIntensityMap,Te=me&&!!i.transmissionMap,Ee=me&&!!i.thicknessMap,De=!!i.gradientMap,z=!!i.alphaMap,Oe=i.alphaTest>0,ke=!!i.alphaHash,Ae=!!i.extensions,je=0;i.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(je=e.toneMapping);let Me={shaderID:C,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:f,batching:M,batchingColor:M&&h._colorsTexture!==null,instancing:te,instancingColor:te&&h.instanceColor!==null,instancingMorph:te&&h.morphTexture!==null,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:Ne.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ne,matcap:N,envMap:P,envMapMode:P&&x.mapping,envMapCubeUVHeight:S,aoMap:re,lightMap:ie,bumpMap:ae,normalMap:oe,displacementMap:se,emissiveMap:ce,normalMapObjectSpace:oe&&i.normalMapType===1,normalMapTangentSpace:oe&&i.normalMapType===0,packedNormalMap:oe&&i.normalMapType===0&&di(i.normalMap.format),metalnessMap:le,roughnessMap:F,anisotropy:I,anisotropyMap:he,clearcoat:ue,clearcoatMap:ge,clearcoatNormalMap:_e,clearcoatRoughnessMap:ve,dispersion:de,retroreflection:L,iridescence:fe,iridescenceMap:ye,iridescenceThicknessMap:R,sheen:pe,sheenColorMap:be,sheenRoughnessMap:xe,specularMap:Se,specularColorMap:Ce,specularIntensityMap:we,transmission:me,transmissionMap:Te,thicknessMap:Ee,gradientMap:De,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:z,alphaTest:Oe,alphaHash:ke,combine:i.combine,mapUv:ne&&m(i.map.channel),aoMapUv:re&&m(i.aoMap.channel),lightMapUv:ie&&m(i.lightMap.channel),bumpMapUv:ae&&m(i.bumpMap.channel),normalMapUv:oe&&m(i.normalMap.channel),displacementMapUv:se&&m(i.displacementMap.channel),emissiveMapUv:ce&&m(i.emissiveMap.channel),metalnessMapUv:le&&m(i.metalnessMap.channel),roughnessMapUv:F&&m(i.roughnessMap.channel),anisotropyMapUv:he&&m(i.anisotropyMap.channel),clearcoatMapUv:ge&&m(i.clearcoatMap.channel),clearcoatNormalMapUv:_e&&m(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ve&&m(i.clearcoatRoughnessMap.channel),iridescenceMapUv:ye&&m(i.iridescenceMap.channel),iridescenceThicknessMapUv:R&&m(i.iridescenceThicknessMap.channel),sheenColorMapUv:be&&m(i.sheenColorMap.channel),sheenRoughnessMapUv:xe&&m(i.sheenRoughnessMap.channel),specularMapUv:Se&&m(i.specularMap.channel),specularColorMapUv:Ce&&m(i.specularColorMap.channel),specularIntensityMapUv:we&&m(i.specularIntensityMap.channel),transmissionMapUv:Te&&m(i.transmissionMap.channel),thicknessMapUv:Ee&&m(i.thicknessMap.channel),alphaMapUv:z&&m(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(oe||I),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:h.isPoints===!0&&!!v.attributes.uv&&(ne||z),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&oe===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:ee,skinning:h.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:g.length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:je,decodeVideoTexture:ne&&i.map.isVideoTexture===!0&&Ne.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:ce&&i.emissiveMap.isVideoTexture===!0&&Ne.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Ae&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Ae&&i.extensions.multiDraw===!0||M)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Me.vertexUv1s=c.has(1),Me.vertexUv2s=c.has(2),Me.vertexUv3s=c.has(3),c.clear(),Me}function v(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(y(n,t),b(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function y(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapCubeUVHeight),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.morphAttributeCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function b(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function x(e){let t=p[e.type],n;if(t){let e=Mt[t];n=h.clone(e.uniforms)}else n=e.uniforms;return n}function S(t,n){let r=u.get(n);return r===void 0?(r=new si(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function C(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function w(e){s.remove(e)}function T(){s.dispose()}return{getParameters:_,getProgramCacheKey:v,getUniforms:x,acquireProgram:S,releaseProgram:C,releaseShaderCache:w,programs:l,dispose:T}}function pi(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function mi(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function hi(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function gi(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||mi),r.length>1&&r.sort(t||hi),i.length>1&&i.sort(t||hi)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function _i(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new gi,e.set(t,[i])):n>=r.length?(i=new gi,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function vi(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new _,color:new G};break;case`SpotLight`:n={position:new _,direction:new _,color:new G,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new _,color:new G,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new _,skyColor:new G,groundColor:new G};break;case`RectAreaLight`:n={color:new G,position:new _,halfWidth:new _,halfHeight:new _}}return e[t.id]=n,n}}}function yi(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new I};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new I};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new I,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var bi=0;function xi(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function Si(e){let t=new vi,n=yi(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new _);let i=new _,a=new J,o=new J;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(xi);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Q.LTC_FLOAT_1,r.rectAreaLTC2=Q.LTC_FLOAT_2):(r.rectAreaLTC1=Q.LTC_HALF_1,r.rectAreaLTC2=Q.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=bi++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function Ci(e){let t=new Si(e),n=[],r=[],i=[];function a(e){d.camera=e,n.length=0,r.length=0,i.length=0}function o(e){n.push(e)}function s(e){r.push(e)}function c(e){i.push(e)}function l(){t.setup(n)}function u(e){t.setupView(n,e)}let d={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:d,setupLights:l,setupLightsView:u,pushLight:o,pushShadow:s,pushLightProbeGrid:c}}function wi(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new Ci(e),t.set(n,[a])):r>=i.length?(a=new Ci(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var Ti=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Ei=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Di=[new _(1,0,0),new _(-1,0,0),new _(0,1,0),new _(0,-1,0),new _(0,0,1),new _(0,0,-1)],Oi=[new _(0,-1,0),new _(0,-1,0),new _(0,0,1),new _(0,0,-1),new _(0,-1,0),new _(0,-1,0)],ki=new J,Ai=new _,ji=new _;function Mi(e,t,n){let r=new ee,i=new I,a=new I,o=new w,s=new Ge,c=new nt,u={},d=n.maxTextureSize,f={0:1,1:0,2:2},p=new X({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new I},radius:{value:4}},vertexShader:Ti,fragmentShader:Ei}),h=p.clone();h.defines.HORIZONTAL_PASS=1;let g=new ze;g.setAttribute(`position`,new Se(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new V(g,p),v=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let y=this.type;this.render=function(t,n,s){if(v.enabled===!1||v.autoUpdate===!1&&v.needsUpdate===!1||t.length===0)return;this.type===2&&(q(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),u=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.state;p.setBlending(0),p.buffers.depth.getReversed()===!0?p.buffers.color.setClear(0,0,0,0):p.buffers.color.setClear(1,1,1,1),p.buffers.depth.setTest(!0),p.setScissorTest(!1);let h=y!==this.type;h&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,u=t.length;c<u;c++){let u=t[c],f=u.shadow;if(f===void 0){q(`WebGLShadowMap:`,u,`has no shadow.`);continue}if(f.autoUpdate===!1&&f.needsUpdate===!1)continue;i.copy(f.mapSize);let g=f.getFrameExtents();i.multiply(g),a.copy(f.mapSize),(i.x>d||i.y>d)&&(i.x>d&&(a.x=Math.floor(d/g.x),i.x=a.x*g.x,f.mapSize.x=a.x),i.y>d&&(a.y=Math.floor(d/g.y),i.y=a.y*g.y,f.mapSize.y=a.y));let _=e.state.buffers.depth.getReversed();if(f.camera._reversedDepth=_,f.map===null||h===!0){if(f.map!==null&&(f.map.depthTexture!==null&&(f.map.depthTexture.dispose(),f.map.depthTexture=null),f.map.dispose()),this.type===3){if(u.isPointLight){q(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}f.map=new fe(i.x,i.y,{format:ve,type:N,minFilter:L,magFilter:L,generateMipmaps:!1}),f.map.texture.name=u.name+`.shadowMap`,f.map.depthTexture=new m(i.x,i.y,D),f.map.depthTexture.name=u.name+`.shadowMapDepth`,f.map.depthTexture.format=ct,f.map.depthTexture.compareFunction=null,f.map.depthTexture.minFilter=je,f.map.depthTexture.magFilter=je}else u.isPointLight?(f.map=new ln(i.x),f.map.depthTexture=new at(i.x,l)):(f.map=new fe(i.x,i.y),f.map.depthTexture=new m(i.x,i.y,l)),f.map.depthTexture.name=u.name+`.shadowMap`,f.map.depthTexture.format=ct,this.type===1?(f.map.depthTexture.compareFunction=_?518:515,f.map.depthTexture.minFilter=L,f.map.depthTexture.magFilter=L):(f.map.depthTexture.compareFunction=null,f.map.depthTexture.minFilter=je,f.map.depthTexture.magFilter=je);f.camera.updateProjectionMatrix()}f.map.isWebGLCubeRenderTarget!==!0&&(f.map.width!==i.x||f.map.height!==i.y)&&f.map.setSize(i.x,i.y);let v=f.map.isWebGLCubeRenderTarget?6:f.getViewportCount();u.isPointLight!==!0&&f.updateMatrices(u,s);for(let t=0;t<v;t++){let i=f.getCamera(t);if(u.isPointLight){let e=f.camera,n=f.matrix,r=u.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),Ai.setFromMatrixPosition(u.matrixWorld),e.position.copy(Ai),ji.copy(e.position),ji.add(Di[t]),e.up.copy(Oi[t]),e.lookAt(ji),e.updateMatrixWorld(),n.makeTranslation(-Ai.x,-Ai.y,-Ai.z),ki.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),f._frustum.setFromProjectionMatrix(ki,e.coordinateSystem,e.reversedDepth)}if(f.map.isWebGLCubeRenderTarget)e.setRenderTarget(f.map,t),e.clear();else{t===0&&(e.setRenderTarget(f.map),e.clear());let n=f.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),p.viewport(o)}r=f.getFrustum(t),S(n,s,i,u,this.type)}f.isPointLightShadow!==!0&&this.type===3&&b(f,s),f.needsUpdate=!1}y=this.type,v.needsUpdate=!1,e.setRenderTarget(c,u,f)};function b(n,r){let a=t.update(_);p.defines.VSM_SAMPLES!==n.blurSamples&&(p.defines.VSM_SAMPLES=n.blurSamples,h.defines.VSM_SAMPLES=n.blurSamples,p.needsUpdate=!0,h.needsUpdate=!0),n.mapPass===null?n.mapPass=new fe(i.x,i.y,{format:ve,type:N}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),p.uniforms.shadow_pass.value=n.map.depthTexture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,p,_,null),h.uniforms.shadow_pass.value=n.mapPass.texture,h.uniforms.resolution.value.set(n.map.width,n.map.height),h.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,h,_,null)}function x(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=u[e];r===void 0&&(r={},u[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,C)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?f[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function S(n,i,a,o,s){if(n.visible===!1)return;if(n.layers.test(i.layers)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&s===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),c=n.material;if(Array.isArray(c)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=c[u.materialIndex];if(d&&d.visible){let t=x(n,d,o,s);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(c.visible){let t=x(n,c,o,s);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let c=n.children;for(let e=0,t=c.length;e<t;e++)S(c[e],i,a,o,s)}function C(e){e.target.removeEventListener(`dispose`,C);for(let t in u){let n=u[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function Ni(e,t){function n(){let t=!1,n=new w,r=null,i=new w(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?F(e.DEPTH_TEST):I(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=qe[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?F(e.STENCIL_TEST):I(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c=new WeakMap,l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,T=new G(0,0,0),E=0,D=!1,O=null,k=null,A=null,j=null,ee=null,te=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),M=!1,ne=0,N=e.getParameter(e.VERSION);N.indexOf(`WebGL`)===-1?N.indexOf(`OpenGL ES`)!==-1&&(ne=parseFloat(/^OpenGL ES (\d)/.exec(N)[1]),M=ne>=2):(ne=parseFloat(/^WebGL (\d)/.exec(N)[1]),M=ne>=1);let P=null,re={},ie=e.getParameter(e.SCISSOR_BOX),ae=e.getParameter(e.VIEWPORT),oe=new w().fromArray(ie),se=new w().fromArray(ae);function ce(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let le={};le[e.TEXTURE_2D]=ce(e.TEXTURE_2D,e.TEXTURE_2D,1),le[e.TEXTURE_CUBE_MAP]=ce(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),le[e.TEXTURE_2D_ARRAY]=ce(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),le[e.TEXTURE_3D]=ce(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),F(e.DEPTH_TEST),o.setFunc(3),ge(!1),_e(1),F(e.CULL_FACE),me(0);function F(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function I(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function ue(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function de(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function L(t){return h!==t&&(e.useProgram(t),h=t,!0)}let fe={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};fe[103]=e.MIN,fe[104]=e.MAX;let pe={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function me(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(I(e.BLEND),g=!1);else if(g===!1&&(F(e.BLEND),g=!0),t!==5){if(t!==_||u!==D){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:z(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:z(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:z(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:z(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,T.set(0,0,0),E=0,_=t,D=u}}else a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(fe[n],fe[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(pe[r],pe[i],pe[o],pe[s]),y=r,b=i,S=o,C=s),(c.equals(T)===!1||l!==E)&&(e.blendColor(c.r,c.g,c.b,l),T.copy(c),E=l),_=t,D=!1}function he(t,n){t.side===2?I(e.CULL_FACE):F(e.CULL_FACE);let r=t.side===1;n&&(r=!r),ge(r),t.blending===1&&t.transparent===!1?me(0):me(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),ye(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?F(e.SAMPLE_ALPHA_TO_COVERAGE):I(e.SAMPLE_ALPHA_TO_COVERAGE)}function ge(t){O!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),O=t)}function _e(t){t===0?I(e.CULL_FACE):(F(e.CULL_FACE),t!==k&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),k=t}function ve(t){t!==A&&(M&&e.lineWidth(t),A=t)}function ye(t,n,r){t?(F(e.POLYGON_OFFSET_FILL),(j!==n||ee!==r)&&(j=n,ee=r,o.getReversed()&&(n=-n),e.polygonOffset(n,r))):I(e.POLYGON_OFFSET_FILL)}function R(t){t?F(e.SCISSOR_TEST):I(e.SCISSOR_TEST)}function be(t){t===void 0&&(t=e.TEXTURE0+te-1),P!==t&&(e.activeTexture(t),P=t)}function xe(t,n,r){r===void 0&&(r=P===null?e.TEXTURE0+te-1:P);let i=re[r];i===void 0&&(i={type:void 0,texture:void 0},re[r]=i),(i.type!==t||i.texture!==n)&&(P!==r&&(e.activeTexture(r),P=r),e.bindTexture(t,n||le[t]),i.type=t,i.texture=n)}function Se(){let t=re[P];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function Ce(){try{e.compressedTexImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}}function we(){try{e.compressedTexImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}}function Te(){try{e.texSubImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}}function Ee(){try{e.texSubImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}}function De(){try{e.compressedTexSubImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}}function Oe(){try{e.compressedTexSubImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}}function ke(){try{e.texStorage2D(...arguments)}catch(e){z(`WebGLState:`,e)}}function Ae(){try{e.texStorage3D(...arguments)}catch(e){z(`WebGLState:`,e)}}function je(){try{e.texImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}}function Me(){try{e.texImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}}function Ne(t){return d[t]===void 0?e.getParameter(t):d[t]}function Pe(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function Fe(t){oe.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),oe.copy(t))}function B(t){se.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),se.copy(t))}function V(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),r.set(t,i))}function Ie(t,n){let r=l.get(n).get(t);c.get(n)!==r&&(e.uniformBlockBinding(n,r,t.__bindingPointIndex),c.set(n,r))}function Le(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},P=null,re={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,T=new G(0,0,0),E=0,D=!1,O=null,k=null,A=null,j=null,ee=null,oe.set(0,0,e.canvas.width,e.canvas.height),se.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:F,disable:I,bindFramebuffer:ue,drawBuffers:de,useProgram:L,setBlending:me,setMaterial:he,setFlipSided:ge,setCullFace:_e,setLineWidth:ve,setPolygonOffset:ye,setScissorTest:R,activeTexture:be,bindTexture:xe,unbindTexture:Se,compressedTexImage2D:Ce,compressedTexImage3D:we,texImage2D:je,texImage3D:Me,pixelStorei:Pe,getParameter:Ne,updateUBOMapping:V,uniformBlockBinding:Ie,texStorage2D:ke,texStorage3D:Ae,texSubImage2D:Te,texSubImage3D:Ee,compressedTexSubImage2D:De,compressedTexSubImage3D:Oe,scissor:Fe,viewport:B,reset:Le}}function Pi(e,t,n,r,o,s,c){let l=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,u=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),d=new I,f=new WeakMap,p=new Set,m,h=new WeakMap,g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):a(`canvas`)}function v(e,t,n){let r=1,i=Me(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);m===void 0&&(m=_(n,a));let o=t?_(n,a):m;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),q(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&q(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function S(n,r,a,o,s,c=!1){if(n!==null){if(e[n]!==void 0)return e[n];q(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let l;o&&(l=t.get(`EXT_texture_norm16`),l||q(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let u=r;if(r===e.RED&&(a===e.FLOAT&&(u=e.R32F),a===e.HALF_FLOAT&&(u=e.R16F),a===e.UNSIGNED_BYTE&&(u=e.R8),a===e.UNSIGNED_SHORT&&l&&(u=l.R16_EXT),a===e.SHORT&&l&&(u=l.R16_SNORM_EXT)),r===e.RED_INTEGER&&(a===e.UNSIGNED_BYTE&&(u=e.R8UI),a===e.UNSIGNED_SHORT&&(u=e.R16UI),a===e.UNSIGNED_INT&&(u=e.R32UI),a===e.BYTE&&(u=e.R8I),a===e.SHORT&&(u=e.R16I),a===e.INT&&(u=e.R32I)),r===e.RG&&(a===e.FLOAT&&(u=e.RG32F),a===e.HALF_FLOAT&&(u=e.RG16F),a===e.UNSIGNED_BYTE&&(u=e.RG8),a===e.UNSIGNED_SHORT&&l&&(u=l.RG16_EXT),a===e.SHORT&&l&&(u=l.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(a===e.UNSIGNED_BYTE&&(u=e.RG8UI),a===e.UNSIGNED_SHORT&&(u=e.RG16UI),a===e.UNSIGNED_INT&&(u=e.RG32UI),a===e.BYTE&&(u=e.RG8I),a===e.SHORT&&(u=e.RG16I),a===e.INT&&(u=e.RG32I)),r===e.RGB_INTEGER&&(a===e.UNSIGNED_BYTE&&(u=e.RGB8UI),a===e.UNSIGNED_SHORT&&(u=e.RGB16UI),a===e.UNSIGNED_INT&&(u=e.RGB32UI),a===e.BYTE&&(u=e.RGB8I),a===e.SHORT&&(u=e.RGB16I),a===e.INT&&(u=e.RGB32I)),r===e.RGBA_INTEGER&&(a===e.UNSIGNED_BYTE&&(u=e.RGBA8UI),a===e.UNSIGNED_SHORT&&(u=e.RGBA16UI),a===e.UNSIGNED_INT&&(u=e.RGBA32UI),a===e.BYTE&&(u=e.RGBA8I),a===e.SHORT&&(u=e.RGBA16I),a===e.INT&&(u=e.RGBA32I)),r===e.RGB&&(a===e.UNSIGNED_SHORT&&l&&(u=l.RGB16_EXT),a===e.SHORT&&l&&(u=l.RGB16_SNORM_EXT),a===e.UNSIGNED_INT_5_9_9_9_REV&&(u=e.RGB9_E5),a===e.UNSIGNED_INT_10F_11F_11F_REV&&(u=e.R11F_G11F_B10F)),r===e.RGBA){let t=c?i:Ne.getTransfer(s);a===e.FLOAT&&(u=e.RGBA32F),a===e.HALF_FLOAT&&(u=e.RGBA16F),a===e.UNSIGNED_BYTE&&(u=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),a===e.UNSIGNED_SHORT&&l&&(u=l.RGBA16_EXT),a===e.SHORT&&l&&(u=l.RGBA16_SNORM_EXT),a===e.UNSIGNED_SHORT_4_4_4_4&&(u=e.RGBA4),a===e.UNSIGNED_SHORT_5_5_5_1&&(u=e.RGB5_A1)}return(u===e.R16F||u===e.R32F||u===e.RG16F||u===e.RG32F||u===e.RGBA16F||u===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),u}function C(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,q(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function w(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps!==void 0&&e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function T(e){let t=e.target;t.removeEventListener(`dispose`,T),D(t),t.isVideoTexture&&f.delete(t),t.isHTMLTexture&&p.delete(t)}function E(e){let t=e.target;t.removeEventListener(`dispose`,E),k(t)}function D(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=h.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&O(e),Object.keys(i).length===0&&h.delete(n)}r.remove(e)}function O(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=h.get(i);delete a[n.__cacheKey],c.memory.textures--}function k(t){let n=r.get(t);if(t.depthTexture&&(t.depthTexture.dispose(),r.remove(t.depthTexture)),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let i=t.textures;for(let t=0,n=i.length;t<n;t++){let n=r.get(i[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),c.memory.textures--),r.remove(i[t])}r.remove(t)}let A=0;function j(){A=0}function ee(){return A}function te(e){A=e}function M(){let e=A;return e>=o.maxTextures&&q(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+o.maxTextures),A+=1,e}function ne(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function N(t,i){let a=r.get(t);if(t.isVideoTexture&&Oe(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)q(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)q(`WebGLRenderer: Texture marked for update but image is incomplete`);else{me(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function P(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?me(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))}function re(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?me(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)}function ie(t,i){let a=r.get(t);t.isCubeDepthTexture!==!0&&t.version>0&&a.__version!==t.version?he(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let oe={[Ae]:e.REPEAT,[Ke]:e.CLAMP_TO_EDGE,[De]:e.MIRRORED_REPEAT},se={[je]:e.NEAREST,[Be]:e.NEAREST_MIPMAP_NEAREST,[Je]:e.NEAREST_MIPMAP_LINEAR,[L]:e.LINEAR,[pe]:e.LINEAR_MIPMAP_NEAREST,[ue]:e.LINEAR_MIPMAP_LINEAR},ce={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function le(n,i){if(i.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(i.magFilter===1006||i.magFilter===1007||i.magFilter===1005||i.magFilter===1008||i.minFilter===1006||i.minFilter===1007||i.minFilter===1005||i.minFilter===1008)&&q(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,oe[i.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,oe[i.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,oe[i.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,se[i.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,se[i.minFilter]),i.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,ce[i.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(i.magFilter===1003||i.minFilter!==1005&&i.minFilter!==1008||i.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(i.anisotropy>1||r.get(i).__currentAnisotropy){let a=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,a.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(i.anisotropy,o.getMaxAnisotropy())),r.get(i).__currentAnisotropy=i.anisotropy}}}function F(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,T));let i=n.source,a=h.get(i);a===void 0&&(a={},h.set(i,a));let o=ne(n);if(o!==t.__cacheKey){a[o]===void 0&&(a[o]={texture:e.createTexture(),usedTimes:0},c.memory.textures++,r=!0),a[o].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&O(n)),t.__cacheKey=o,t.__webglTexture=a[o].texture}return r}function de(e,t,n){return Math.floor(Math.floor(e/n)/t)}function fe(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=de(n.start,r.width,4),c=de(t.start,r.width,4);n.start<=i+1&&a===c&&de(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function me(t,i,a){let c=e.TEXTURE_2D;(i.isDataArrayTexture||i.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),i.isData3DTexture&&(c=e.TEXTURE_3D);let l=F(t,i),u=i.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+a);let d=r.get(u);if(u.version!==d.__version||l===!0){if(n.activeTexture(e.TEXTURE0+a),!(typeof ImageBitmap<`u`&&i.image instanceof ImageBitmap)){let t=Ne.getPrimaries(Ne.workingColorSpace),r=i.colorSpace===``?null:Ne.getPrimaries(i.colorSpace),a=i.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,i.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,i.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,a)}n.pixelStorei(e.UNPACK_ALIGNMENT,i.unpackAlignment);let t=v(i.image,!1,o.maxTextureSize);t=ke(i,t);let r=s.convert(i.format,i.colorSpace),f=s.convert(i.type),m=S(i.internalFormat,r,f,i.normalized,i.colorSpace,i.isVideoTexture);le(c,i);let h,g=i.mipmaps,_=i.isVideoTexture!==!0,x=d.__version===void 0||l===!0,T=u.dataReady,E=w(i,t);if(i.isDepthTexture)m=C(i.format===ae,i.type),x&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,f,null));else if(i.isDataTexture){if(g.length>0){_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,f,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,f,h.data);i.generateMipmaps=!1}else _?(x&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&fe(i,t,r,f)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,f,t.data)}else if(i.isCompressedTexture){if(i.isCompressedArrayTexture){_&&x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,g[0].width,g[0].height,t.depth);for(let a=0,o=g.length;a<o;a++)if(h=g[a],i.format!==1023){if(r!==null){if(_){if(T){if(i.layerUpdates.size>0){let t=rt(h.width,h.height,i.format,i.type);for(let o of i.layerUpdates){let i=h.data.subarray(o*t/h.data.BYTES_PER_ELEMENT,(o+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,a,0,0,o,h.width,h.height,1,r,i)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,a,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,a,m,h.width,h.height,t.depth,0,h.data,0,0)}else q(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,a,0,0,0,h.width,h.height,t.depth,r,f,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,a,m,h.width,h.height,t.depth,0,r,f,h.data);i.layerUpdates.size>0&&i.clearLayerUpdates()}else{_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,a=g.length;t<a;t++)h=g[t],i.format===1023?_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,f,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,f,h.data):r===null?q(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(i.isDataArrayTexture){if(_){if(x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T){if(i.layerUpdates.size>0){let a=rt(t.width,t.height,i.format,i.type);for(let o of i.layerUpdates){let i=t.data.subarray(o*a/t.data.BYTES_PER_ELEMENT,(o+1)*a/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,o,t.width,t.height,1,r,f,i)}i.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,f,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,f,t.data)}else if(i.isData3DTexture)_?(x&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,f,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,f,t.data);else if(i.isFramebufferTexture){if(x){if(_)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,f,null),i>>=1,a>>=1}}}else if(i.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),p.add(i),n.onpaint=e=>{let t=e.changedElements;for(let e of p)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&x){let t=Me(g[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,f,h):n.texImage2D(e.TEXTURE_2D,t,m,r,f,h);i.generateMipmaps=!1}else if(_){if(x){let r=Me(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,f,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,f,t);y(i)&&b(c),d.__version=u.version,i.onUpdate&&i.onUpdate(i)}t.__version=i.version}function he(t,i,a){if(i.image.length!==6)return;let c=F(t,i),l=i.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+a);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+a);let t=Ne.getPrimaries(Ne.workingColorSpace),r=i.colorSpace===``?null:Ne.getPrimaries(i.colorSpace),d=i.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,i.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,i.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,i.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=i.isCompressedTexture||i.image[0].isCompressedTexture,p=i.image[0]&&i.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(i.image[e],!0,o.maxCubemapSize):m[e]=p?i.image[e].image:i.image[e],m[e]=ke(i,m[e]);let h=m[0],g=s.convert(i.format,i.colorSpace),_=s.convert(i.type),x=S(i.internalFormat,g,_,i.normalized,i.colorSpace),C=i.isVideoTexture!==!0,T=u.__version===void 0||c===!0,E=l.dataReady,D=w(i,h);le(e.TEXTURE_CUBE_MAP,i);let O;if(f){C&&T&&n.texStorage2D(e.TEXTURE_CUBE_MAP,D,x,h.width,h.height);for(let t=0;t<6;t++){O=m[t].mipmaps;for(let r=0;r<O.length;r++){let a=O[r];i.format===1023?C?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,a.width,a.height,g,_,a.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,a.width,a.height,0,g,_,a.data):g===null?q(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):C?E&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,a.width,a.height,g,a.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,a.width,a.height,0,a.data)}}}else{if(O=i.mipmaps,C&&T){O.length>0&&D++;let t=Me(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,D,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){C?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<O.length;r++){let i=O[r].image[t].image;C?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{C?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<O.length;r++){let i=O[r];C?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(i)&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,i.onUpdate&&i.onUpdate(i)}t.__version=i.version}function ge(t,i,a,o,c,u){let d=s.convert(a.format,a.colorSpace),f=s.convert(a.type),p=S(a.internalFormat,d,f,a.normalized,a.colorSpace),m=r.get(i),h=r.get(a);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);c===e.TEXTURE_3D||c===e.TEXTURE_2D_ARRAY?n.texImage3D(c,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(c,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),Ee(i)?l.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,o,c,h.__webglTexture,0,Te(i)):(c===e.TEXTURE_2D||c>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&c<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,o,c,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function _e(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=C(n.stencilBuffer,a),s=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;Ee(n)?l.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Te(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Te(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,s,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let a=t[i],o=s.convert(a.format,a.colorSpace),c=s.convert(a.type),u=S(a.internalFormat,o,c,a.normalized,a.colorSpace);Ee(n)?l.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Te(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Te(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ve(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);if(c.__renderTarget=i,c.__webglTexture&&i.depthTexture.image.width===i.width&&i.depthTexture.image.height===i.height||(i.depthTexture.image.width=i.width,i.depthTexture.image.height=i.height,i.depthTexture.needsUpdate=!0),o){if(c.__webglInit===void 0&&(c.__webglInit=!0,i.depthTexture.addEventListener(`dispose`,T)),c.__webglTexture===void 0){c.__webglTexture=e.createTexture(),n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),le(e.TEXTURE_CUBE_MAP,i.depthTexture);let t=s.convert(i.depthTexture.format),r=s.convert(i.depthTexture.type),a;i.depthTexture.format===1026?a=e.DEPTH_COMPONENT24:i.depthTexture.format===1027&&(a=e.DEPTH24_STENCIL8);for(let n=0;n<6;n++)e.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0,a,i.width,i.height,0,t,r,null)}}else N(i.depthTexture,0);let u=c.__webglTexture,d=Te(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)Ee(i)?l.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)Ee(i)?l.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function ye(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)ve(i.__webglFramebuffer[e],t,e);else{let e=t.texture.mipmaps;e&&e.length>0?ve(i.__webglFramebuffer[0],t,0):ve(i.__webglFramebuffer,t,0)}}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),_e(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else{let r=t.texture.mipmaps;if(r&&r.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),_e(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}}n.bindFramebuffer(e.FRAMEBUFFER,null)}function R(t,n,i){let a=r.get(t);n!==void 0&&ge(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&ye(t)}function be(t){let i=t.texture,a=r.get(t),o=r.get(i);t.addEventListener(`dispose`,E);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(o.__webglTexture===void 0&&(o.__webglTexture=e.createTexture()),o.__version=i.version,c.memory.textures++),u){a.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps&&i.mipmaps.length>0){a.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)a.__webglFramebuffer[t][n]=e.createFramebuffer()}else a.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps&&i.mipmaps.length>0){a.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)a.__webglFramebuffer[t]=e.createFramebuffer()}else a.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),c.memory.textures++)}if(t.samples>0&&Ee(t)===!1){a.__webglMultisampledFramebuffer=e.createFramebuffer(),a.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,a.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];a.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,a.__webglColorRenderbuffer[n]);let i=s.convert(r.format,r.colorSpace),o=s.convert(r.type),c=S(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=Te(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,a.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(a.__webglDepthRenderbuffer=e.createRenderbuffer(),_e(a.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,o.__webglTexture),le(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps&&i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)ge(a.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else ge(a.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)&&b(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(d){for(let i=0,o=l.length;i<o;i++){let o=l[i],s=r.get(o),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,s.__webglTexture),le(c,o),ge(a.__webglFramebuffer,t,o,e.COLOR_ATTACHMENT0+i,c,0),y(o)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,o.__webglTexture),le(r,i),i.mipmaps&&i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)ge(a.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else ge(a.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)&&b(r),n.unbindTexture()}t.depthBuffer&&ye(t)}function xe(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}}let Se=[],Ce=[];function we(t){if(t.samples>0){if(Ee(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,c=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,l=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,l.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,l.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,l.__webglMultisampledFramebuffer);let f=t.texture.mipmaps;f&&f.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,l.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),u===!0&&(Se.length=0,Ce.length=0,Se.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&(Se.push(c),Ce.push(c),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,Ce)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Se))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,l.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,l.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,l.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&u){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function Te(e){return Math.min(o.maxSamples,e.samples)}function Ee(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function Oe(e){let t=c.render.frame;f.get(e)!==t&&(f.set(e,t),e.update())}function ke(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(Ne.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&q(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):z(`WebGLTextures: Unsupported texture color space:`,n)),t}function Me(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(d.width=e.naturalWidth||e.width,d.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(d.width=e.displayWidth,d.height=e.displayHeight):(d.width=e.width,d.height=e.height),d}this.allocateTextureUnit=M,this.resetTextureUnits=j,this.getTextureUnits=ee,this.setTextureUnits=te,this.setTexture2D=N,this.setTexture2DArray=P,this.setTexture3D=re,this.setTextureCube=ie,this.rebindTextures=R,this.setupRenderTarget=be,this.updateRenderTargetMipmap=xe,this.updateMultisampleRenderTarget=we,this.setupDepthRenderbuffer=ye,this.setupFrameBufferTexture=ge,this.useMultisampledRTT=Ee,this.isReversedDepthBuffer=function(){return n.buffers.depth.getReversed()}}function Fi(e,t){function n(n,r=``){let i,a=Ne.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var Ii=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Li=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Ri=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new Ie(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new X({vertexShader:Ii,fragmentShader:Li,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new V(new xe(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},zi=class extends o{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,u=null,d=null,f=null,p=null,h=null,g=typeof XRWebGLBinding<`u`,v=new Ri,y={},b=t.getContextAttributes(),S=null,C=null,T=[],E=[],D=new I,O=null,k=null,A=new st;A.viewport=new w;let ee=new st;ee.viewport=new w;let te=[A,ee],M=new Ze,ne=null,N=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=T[e];return t===void 0&&(t=new de,T[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=T[e];return t===void 0&&(t=new de,T[e]=t),t.getGripSpace()},this.getHand=function(e){let t=T[e];return t===void 0&&(t=new de,T[e]=t),t.getHandSpace()};function re(e){let t=E.indexOf(e.inputSource);if(t===-1)return;let n=T[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ie(){r.removeEventListener(`select`,re),r.removeEventListener(`selectstart`,re),r.removeEventListener(`selectend`,re),r.removeEventListener(`squeeze`,re),r.removeEventListener(`squeezestart`,re),r.removeEventListener(`squeezeend`,re),r.removeEventListener(`end`,ie),r.removeEventListener(`inputsourceschange`,oe);for(let e=0;e<T.length;e++){let t=E[e];t!==null&&(E[e]=null,T[e].disconnect(t))}ne=null,N=null,v.reset();for(let e in y)delete y[e];if(e.setRenderTarget(S),p=null,f=null,d=null,r=null,C=null,me.stop(),n.isPresenting=!1,e.setPixelRatio(O),e.setSize(D.width,D.height,!1),k!==null){let e=k.camera;e.fov=k.fov,e.zoom=k.zoom,e.updateProjectionMatrix(),k=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&q(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&q(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return f===null?p:f},this.getBinding=function(){return d===null&&g&&(d=new XRWebGLBinding(r,t)),d},this.getFrame=function(){return h},this.getSession=function(){return r},this.setSession=async function(u){if(r=u,r!==null){if(S=e.getRenderTarget(),r.addEventListener(`select`,re),r.addEventListener(`selectstart`,re),r.addEventListener(`selectend`,re),r.addEventListener(`squeeze`,re),r.addEventListener(`squeezestart`,re),r.addEventListener(`squeezeend`,re),r.addEventListener(`end`,ie),r.addEventListener(`inputsourceschange`,oe),b.xrCompatible!==!0&&await t.makeXRCompatible(),O=e.getPixelRatio(),e.getSize(D),g&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;b.depth&&(o=b.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=b.stencil?ae:ct,a=b.stencil?P:l);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};d=this.getBinding(),f=d.createProjectionLayer(s),r.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),C=new fe(f.textureWidth,f.textureHeight,{format:j,type:x,depthTexture:new m(f.textureWidth,f.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:b.stencil,colorSpace:e.outputColorSpace,samples:b.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let n={antialias:b.antialias,alpha:!0,depth:b.depth,stencil:b.stencil,framebufferScaleFactor:i};p=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),C=new fe(p.framebufferWidth,p.framebufferHeight,{format:j,type:x,colorSpace:e.outputColorSpace,stencilBuffer:b.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}C.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),me.setContext(r),me.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return v.getDepthTexture()};function oe(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=E.indexOf(n);r>=0&&(E[r]=null,T[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=E.indexOf(n);if(r===-1){for(let e=0;e<T.length;e++)if(e>=E.length){E.push(n),r=e;break}else if(E[e]===null){E[e]=n,r=e;break}if(r===-1)break}let i=T[r];i&&i.connect(n)}}let se=new _,ce=new _;function le(e,t,n){se.setFromMatrixPosition(t.matrixWorld),ce.setFromMatrixPosition(n.matrixWorld);let r=se.distanceTo(ce),i=t.projectionMatrix.elements,a=n.projectionMatrix.elements,o=i[14]/(i[10]-1),s=i[14]/(i[10]+1),c=(i[9]+1)/i[5],l=(i[9]-1)/i[5],u=(i[8]-1)/i[0],d=(a[8]+1)/a[0],f=o*u,p=o*d,m=r/(-u+d),h=m*-u;if(t.matrixWorld.decompose(e.position,e.quaternion,e.scale),e.translateX(h),e.translateZ(m),e.matrixWorld.compose(e.position,e.quaternion,e.scale),e.matrixWorldInverse.copy(e.matrixWorld).invert(),i[10]===-1)e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse);else{let t=o+m,n=s+m,i=f-h,a=p+(r-h),u=c*s/n*t,d=l*s/n*t;e.projectionMatrix.makePerspective(i,a,u,d,t,n),e.projectionMatrixInverse.copy(e.projectionMatrix).invert()}}function F(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;v.texture!==null&&(v.depthNear>0&&(t=v.depthNear),v.depthFar>0&&(n=v.depthFar)),M.near=ee.near=A.near=t,M.far=ee.far=A.far=n,(ne!==M.near||N!==M.far)&&(r.updateRenderState({depthNear:M.near,depthFar:M.far}),ne=M.near,N=M.far),M.layers.mask=e.layers.mask|6,A.layers.mask=M.layers.mask&-5,ee.layers.mask=M.layers.mask&-3;let i=e.parent,a=M.cameras;F(M,i);for(let e=0;e<a.length;e++)F(a[e],i);a.length===2?le(M,A,ee):M.projectionMatrix.copy(A.projectionMatrix),k===null&&e.isPerspectiveCamera&&(k={camera:e,fov:e.fov,zoom:e.zoom}),ue(e,M,i)};function ue(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=ut*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return M},this.getFoveation=function(){if(f!==null||p!==null)return s},this.setFoveation=function(e){s=e,f!==null&&(f.fixedFoveation=e),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=e)},this.hasDepthSensing=function(){return v.texture!==null},this.getDepthSensingMesh=function(){return v.getMesh(M)},this.getCameraTexture=function(e){return y[e]};let L=null;function pe(t,i){if(u=i.getViewerPose(c||a),h=i,u!==null){let t=u.views;p!==null&&(e.setRenderTargetFramebuffer(C,p.framebuffer),e.setRenderTarget(C));let i=!1;t.length!==M.cameras.length&&(M.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(p!==null)a=p.getViewport(r);else{let t=d.getViewSubImage(f,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(C,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(C))}let o=te[n];o===void 0&&(o=new st,o.layers.enable(n),o.viewport=new w,te[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(M.matrix.copy(o.matrix),M.matrix.decompose(M.position,M.quaternion,M.scale)),i===!0&&M.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&g){d=n.getBinding();let e=d.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&v.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&g){e.state.unbindTexture(),d=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=y[n];e||(e=new Ie,y[n]=e);let t=d.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<T.length;e++){let t=E[e],n=T[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}L&&L(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),h=null}let me=new At;me.setAnimationLoop(pe),this.setAnimationLoop=function(e){L=e},this.dispose=function(){}}},Bi=new J,Vi=new K;Vi.set(-1,0,0,0,1,0,0,0,1);function Hi(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,He(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(Bi.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(Vi),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessRange[0],e.iridescenceThicknessMaximum.value=t.iridescenceThicknessRange[1],t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function Ui(e,t,n,r){let i={},a={},o=[],s=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function c(e,t){let n=t.program;r.uniformBlockBinding(e,n)}function l(e,n){let o=i[e.id];o===void 0&&(g(e),o=u(e),i[e.id]=o,e.addEventListener(`dispose`,v));let s=n.program;r.updateUBOMapping(e,s);let c=t.render.frame;a[e.id]!==c&&(f(e),a[e.id]=c)}function u(t){let n=d();t.__bindingPointIndex=n;let r=e.createBuffer(),i=t.__size,a=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,r),e.bufferData(e.UNIFORM_BUFFER,i,a),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,n,r),r}function d(){for(let e=0;e<s;e++)if(o.indexOf(e)===-1)return o.push(e),e;return z(`WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached.`),0}function f(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)p(t[n],e,n,a);else p(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function p(t,n,r,i){if(h(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=_(i);m(i,t.__data,e),typeof i!=`number`&&typeof i!=`boolean`&&!i.isMatrix3&&!ArrayBuffer.isView(i)&&(e+=a.storage/Float32Array.BYTES_PER_ELEMENT)}}else m(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function m(e,t,n){typeof e==`number`||typeof e==`boolean`?t[0]=e:e.isMatrix3?(t[0]=e.elements[0],t[1]=e.elements[1],t[2]=e.elements[2],t[3]=0,t[4]=e.elements[3],t[5]=e.elements[4],t[6]=e.elements[5],t[7]=0,t[8]=e.elements[6],t[9]=e.elements[7],t[10]=e.elements[8],t[11]=0):ArrayBuffer.isView(e)?t.set(new e.constructor(e.buffer,e.byteOffset,t.length)):e.toArray(t,n)}function h(e,t,n,r){let i=e.value,a=t+`_`+n;if(r[a]===void 0)return r[a]=typeof i==`number`||typeof i==`boolean`?i:ArrayBuffer.isView(i)?i.slice():i.clone(),!0;{let e=r[a];if(typeof i==`number`||typeof i==`boolean`){if(e!==i)return r[a]=i,!0}else if(ArrayBuffer.isView(i))return!0;else if(e.equals(i)===!1)return e.copy(i),!0}return!1}function g(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let e=0,t=r.length;e<t;e++){let t=r[e],i=Array.isArray(t.value)?t.value:[t.value];for(let e=0,r=i.length;e<r;e++){let r=i[e],a=_(r),o=n%16,s=o%a.boundary,c=o+s;n+=s,c!==0&&16-c<a.storage&&(n+=16-c),t.__data=new Float32Array(a.storage/Float32Array.BYTES_PER_ELEMENT),t.__offset=n,n+=a.storage}}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function _(e){let t={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(t.boundary=4,t.storage=4):e.isVector2?(t.boundary=8,t.storage=8):e.isVector3||e.isColor?(t.boundary=16,t.storage=12):e.isVector4?(t.boundary=16,t.storage=16):e.isMatrix3?(t.boundary=48,t.storage=48):e.isMatrix4?(t.boundary=64,t.storage=64):e.isTexture?q(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(t.boundary=16,t.storage=e.byteLength):q(`WebGLRenderer: Unsupported uniform value type.`,e),t}function v(t){let n=t.target;n.removeEventListener(`dispose`,v);let r=o.indexOf(n.__bindingPointIndex);o.splice(r,1),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function y(){for(let t in i)e.deleteBuffer(i[t]);o=[],i={},a={}}return{bind:c,update:l,dispose:y}}var Wi=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Gi=null;function Ki(){return Gi===null&&(Gi=new u(Wi,16,16,ve,N),Gi.name=`DFG_LUT`,Gi.minFilter=L,Gi.magFilter=L,Gi.wrapS=Ke,Gi.wrapT=Ke,Gi.generateMipmaps=!1,Gi.needsUpdate=!0),Gi}var qi=class{constructor(e={}){let{canvas:t=ne(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:u=`default`,failIfMajorPerformanceCaveat:d=!1,reversedDepthBuffer:f=!1,outputBufferType:p=x}=e;this.isWebGLRenderer=!0;let m;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);m=n.getContextAttributes().alpha}else m=a;let h=p,g=new Set([Re,We,Ee]),v=new Set([x,l,se,P,le,y]),b=new Uint32Array(4),S=new Int32Array(4),T=new _,E=null,D=null,O=[],k=[],A=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let j=this,te=!1,M=null,re=null,ie=null,ae=null;this._outputColorSpace=ot;let oe=0,ce=0,F=null,I=-1,de=null,L=new w,pe=new w,me=null,he=new G(0),ge=0,_e=t.width,ve=t.height,R=1,be=null,xe=null,Se=new w(0,0,_e,ve),Ce=new w(0,0,_e,ve),we=!1,Te=new ee,De=!1,Oe=!1,ke=new J,Ae=new _,je=new w,Me={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Pe=!1;function Fe(){return F===null?R:1}let B=n;function V(e,n){return t.getContext(e,n)}let Ie,Le,H,ze,U,W,Be,Ve,He,K,Ue,Ge,Ke,qe,Je,Ye,Xe,Ze,$e,et,tt,nt,rt;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:u,failIfMajorPerformanceCaveat:d};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r186`),t.addEventListener(`webglcontextlost`,at,!1),t.addEventListener(`webglcontextrestored`,st,!1),t.addEventListener(`webglcontextcreationerror`,ct,!1),B===null){let t=`webgl2`;if(B=V(t,e),B===null)throw V(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}it()}catch(e){throw t.removeEventListener(`webglcontextlost`,at,!1),t.removeEventListener(`webglcontextrestored`,st,!1),t.removeEventListener(`webglcontextcreationerror`,ct,!1),z(`WebGLRenderer: `+e.message),e}function it(){Ie=new dn(B),Ie.init(),tt=new Fi(B,Ie),Le=new zt(B,Ie,e,tt),H=new Ni(B,Ie),Le.reversedDepthBuffer&&f&&H.buffers.depth.setReversed(!0),re=B.createFramebuffer(),ie=B.createFramebuffer(),ae=B.createFramebuffer(),ze=new mn(B),U=new pi,W=new Pi(B,Ie,H,U,Le,tt,ze),Be=new un(j),Ve=new jt(B),nt=new Lt(B,Ve),He=new fn(B,Ve,ze,nt),K=new gn(B,He,Ve,nt,ze),Ze=new hn(B,Le,W),Je=new Bt(U),Ue=new fi(j,Be,Ie,Le,nt,Je),Ge=new Hi(j,U),Ke=new _i,qe=new wi(Ie),Xe=new It(j,Be,H,K,m,s),Ye=new Mi(j,K,Le),rt=new Ui(B,ze,Le,H),$e=new Rt(B,Ie,ze),et=new pn(B,Ie,ze),ze.programs=Ue.programs,j.capabilities=Le,j.extensions=Ie,j.properties=U,j.renderLists=Ke,j.shadowMap=Ye,j.state=H,j.info=ze}h!==1009&&(A=new vn(h,t.width,t.height,o,r,i));let Y=new zi(j,B);this.xr=Y,this.getContext=function(){return B},this.getContextAttributes=function(){return B.getContextAttributes()},this.forceContextLoss=function(){let e=Ie.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Ie.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return R},this.setPixelRatio=function(e){e!==void 0&&(R=e,this.setSize(_e,ve,!1))},this.getSize=function(e){return e.set(_e,ve)},this.setSize=function(e,n,r=!0){Y.isPresenting?q(`WebGLRenderer: Can't change size while VR device is presenting.`):(_e=e,ve=n,t.width=Math.floor(e*R),t.height=Math.floor(n*R),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),A!==null&&A.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(_e*R,ve*R).floor()},this.setDrawingBufferSize=function(e,n,r){_e=e,ve=n,R=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(h===1009)z(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){q(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}A.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(L)},this.getViewport=function(e){return e.copy(Se)},this.setViewport=function(e,t,n,r){e.isVector4?Se.set(e.x,e.y,e.z,e.w):Se.set(e,t,n,r),H.viewport(L.copy(Se).multiplyScalar(R).round())},this.getScissor=function(e){return e.copy(Ce)},this.setScissor=function(e,t,n,r){e.isVector4?Ce.set(e.x,e.y,e.z,e.w):Ce.set(e,t,n,r),H.scissor(pe.copy(Ce).multiplyScalar(R).round())},this.getScissorTest=function(){return we},this.setScissorTest=function(e){H.setScissorTest(we=e)},this.setOpaqueSort=function(e){be=e},this.setTransparentSort=function(e){xe=e},this.getClearColor=function(e){return e.copy(Xe.getClearColor())},this.setClearColor=function(){Xe.setClearColor(...arguments)},this.getClearAlpha=function(){return Xe.getClearAlpha()},this.setClearAlpha=function(){Xe.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(F!==null){let t=F.texture.format;e=g.has(t)}if(e){let e=F.texture.type,t=v.has(e),n=Xe.getClearColor(),r=Xe.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(b[0]=i,b[1]=a,b[2]=o,b[3]=r,B.clearBufferuiv(B.COLOR,0,b)):(S[0]=i,S[1]=a,S[2]=o,S[3]=r,B.clearBufferiv(B.COLOR,0,S))}else r|=B.COLOR_BUFFER_BIT}t&&(r|=B.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=B.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&B.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),M=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,at,!1),t.removeEventListener(`webglcontextrestored`,st,!1),t.removeEventListener(`webglcontextcreationerror`,ct,!1),Xe.dispose(),Ke.dispose(),qe.dispose(),U.dispose(),Be.dispose(),K.dispose(),nt.dispose(),rt.dispose(),Ue.dispose(),Y.dispose(),Y.removeEventListener(`sessionstart`,mt),Y.removeEventListener(`sessionend`,ht),gt.stop()};function at(e){e.preventDefault(),Qe(`WebGLRenderer: Context Lost.`),te=!0}function st(){Qe(`WebGLRenderer: Context Restored.`),te=!1;let e=ze.autoReset,t=Ye.enabled,n=Ye.autoUpdate,r=Ye.needsUpdate,i=Ye.type;it(),ze.autoReset=e,Ye.enabled=t,Ye.autoUpdate=n,Ye.needsUpdate=r,Ye.type=i}function ct(e){z(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function lt(e){let t=e.target;t.removeEventListener(`dispose`,lt),ut(t)}function ut(e){dt(e),U.remove(e)}function dt(e){let t=U.get(e).programs;t!==void 0&&(t.forEach(function(e){Ue.releaseProgram(e)}),e.isShaderMaterial&&Ue.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=Me);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=Et(e,t,n,r,i);H.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=He.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;nt.setup(i,r,s,n,c);let h,g=$e;if(c!==null&&(h=Ve.get(c),g=et,g.setIndex(h)),i.isMesh)r.wireframe===!0?(H.setLineWidth(r.wireframeLinewidth*Fe()),g.setMode(B.LINES)):g.setMode(B.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),H.setLineWidth(e*Fe()),i.isLineSegments?g.setMode(B.LINES):i.isLineLoop?g.setMode(B.LINE_LOOP):g.setMode(B.LINE_STRIP)}else i.isPoints?g.setMode(B.POINTS):i.isSprite&&g.setMode(B.TRIANGLES);if(i.isBatchedMesh){if(Ie.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Ve.get(c).bytesPerElement:1,o=U.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(B,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function X(e,t,n,r){M!==null&&e.isNodeMaterial&&M.setObject(r,e),De===!0&&Je.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,St(e,t,r),e.side=0,e.needsUpdate=!0,St(e,t,r),e.side=2):St(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),M!==null&&M.renderStart(e,t,n),D=qe.get(n),D.init(t),k.push(D),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(D.pushLight(e),e.castShadow&&D.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(D.pushLight(e),e.castShadow&&D.pushShadow(e))}),D.setupLights(),M!==null&&M.updateLights(D.state.lightsArray),Oe=this.localClippingEnabled,De=Je.init(this.clippingPlanes,Oe),De===!0&&Je.setGlobalState(this.clippingPlanes,t),M!==null&&Ye.render(D.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];X(o,n,t,e),r.add(o)}else X(i,n,t,e),r.add(i)}}),D=k.pop(),M!==null&&M.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=U.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Ie.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let ft=null;function pt(e){ft&&ft(e)}function mt(){gt.stop()}function ht(){gt.start()}let gt=new At;gt.setAnimationLoop(pt),typeof self<`u`&&gt.setContext(self),this.setAnimationLoop=function(e){ft=e,Y.setAnimationLoop(e),e===null?gt.stop():gt.start()},Y.addEventListener(`sessionstart`,mt),Y.addEventListener(`sessionend`,ht),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){z(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(te===!0)return;M!==null&&M.renderStart(e,t);let n=Y.enabled===!0&&Y.isPresenting===!0,r=A!==null&&(F===null||n)&&A.begin(j,F);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),Y.enabled===!0&&Y.isPresenting===!0&&(A===null||A.isCompositing()===!1)&&(Y.cameraAutoUpdate===!0&&Y.updateCamera(t),t=Y.getCamera()),e.isScene===!0&&e.onBeforeRender(j,e,t,F),D=qe.get(e,k.length),D.init(t),D.state.textureUnits=W.getTextureUnits(),k.push(D),ke.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),Te.setFromProjectionMatrix(ke,C,t.reversedDepth),Oe=this.localClippingEnabled,De=Je.init(this.clippingPlanes,Oe),E=Ke.get(e,O.length),E.init(),O.push(E),Y.enabled===!0&&Y.isPresenting===!0){let e=j.xr.getDepthSensingMesh();e!==null&&_t(e,t,-1/0,j.sortObjects)}_t(e,t,0,j.sortObjects),E.finish(),M!==null&&M.updateLights(D.state.lightsArray),j.sortObjects===!0&&E.sort(be,xe),Pe=Y.enabled===!1||Y.isPresenting===!1||Y.hasDepthSensing()===!1,Pe&&Xe.addToRenderList(E,e),this.info.render.frame++,this.info.autoReset===!0&&this.info.reset(),De===!0&&Je.beginShadows();let i=D.state.shadowsArray;if(Ye.render(i,e,t),De===!0&&Je.endShadows(),(r&&A.hasRenderPass())===!1){let n=E.opaque,r=E.transmissive;if(D.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];yt(n,r,e,a)}Pe&&Xe.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];vt(E,e,n,n.viewport)}}else r.length>0&&yt(n,r,e,t),Pe&&Xe.render(e),vt(E,e,t)}F!==null&&ce===0&&(W.updateMultisampleRenderTarget(F),W.updateRenderTargetMipmap(F)),r&&A.end(j),e.isScene===!0&&e.onAfterRender(j,e,t),nt.resetDefaultState(),I=-1,de=null,k.pop(),k.length>0?(D=k[k.length-1],W.setTextureUnits(D.state.textureUnits),De===!0&&Je.setGlobalState(j.clippingPlanes,D.state.camera)):D=null,O.pop(),E=O.length>0?O[O.length-1]:null,M!==null&&M.renderEnd()};function _t(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLightProbeGrid)D.pushLightProbeGrid(e);else if(e.isLight)D.pushLight(e),e.castShadow&&D.pushShadow(e);else if(e.isSprite){if(!e.frustumCulled||e.intersectsFrustum(Te)){r&&je.setFromMatrixPosition(e.matrixWorld).applyMatrix4(ke);let i=K.update(e),a=e.material;a.visible&&E.push(e,i,a,n,je.z,null,t)}}else if((e.isMesh||e.isLine||e.isPoints)&&(!e.frustumCulled||e.intersectsFrustum(Te))){let i=K.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),je.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),je.copy(e.boundingSphere.center)),je.applyMatrix4(e.matrixWorld).applyMatrix4(ke)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&E.push(e,i,c,n,je.z,s,t)}}else a.visible&&E.push(e,i,a,n,je.z,null,t)}}let i=e.children;for(let e=0,a=i.length;e<a;e++)_t(i[e],t,n,r)}function vt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;D.setupLightsView(n),De===!0&&Je.setGlobalState(j.clippingPlanes,n),r&&H.viewport(L.copy(r)),i.length>0&&bt(i,t,n),a.length>0&&bt(a,t,n),o.length>0&&bt(o,t,n),H.buffers.depth.setTest(!0),H.buffers.depth.setMask(!0),H.buffers.color.setMask(!0),H.setPolygonOffset(!1)}function yt(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(D.state.transmissionRenderTarget[r.id]===void 0){let e=Ie.has(`EXT_color_buffer_half_float`)||Ie.has(`EXT_color_buffer_float`);D.state.transmissionRenderTarget[r.id]=new fe(1,1,{generateMipmaps:!0,type:e?N:x,minFilter:ue,samples:Math.max(4,Le.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Ne.workingColorSpace})}let a=D.state.transmissionRenderTarget[r.id],o=r.viewport||L;a.setSize(o.z*j.transmissionResolutionScale,o.w*j.transmissionResolutionScale);let s=j.getRenderTarget(),c=j.getActiveCubeFace(),l=j.getActiveMipmapLevel();j.setRenderTarget(a),j.getClearColor(he),ge=j.getClearAlpha(),ge<1&&j.setClearColor(16777215,.5),j.clear(),Pe&&Xe.render(n);let u=j.toneMapping;j.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),D.setupLightsView(r),De===!0&&Je.setGlobalState(j.clippingPlanes,r),bt(e,n,r),W.updateMultisampleRenderTarget(a),W.updateRenderTargetMipmap(a),Ie.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,xt(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(W.updateMultisampleRenderTarget(a),W.updateRenderTargetMipmap(a))}j.setRenderTarget(s,c,l),j.setClearColor(he,ge),d!==void 0&&(r.viewport=d),j.toneMapping=u}function bt(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&xt(o,t,n,s,l,c)}}function xt(e,t,n,r,i,a){M!==null&&i.isNodeMaterial&&M.setObject(e,i),e.onBeforeRender(j,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(j,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,j.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,j.renderBufferDirect(n,t,r,i,e,a),i.side=2):j.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(j,t,n,r,i,a)}function St(e,t,n){t.isScene!==!0&&(t=Me);let r=U.get(e),i=D.state.lights,a=D.state.shadowsArray,o=i.state.version,s=Ue.getParameters(e,i.state,a,t,n,D.state.lightProbeGridArray),c=Ue.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Be.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,lt),l=new Map,r.programs=l);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return wt(e,s),d}else s.uniforms=Ue.getUniforms(e),M!==null&&e.isNodeMaterial&&M.build(e,n,s),e.onBeforeCompile(s,j),d=Ue.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Je.uniform),wt(e,s),r.needsLights=Ot(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.lightProbeGrid=D.state.lightProbeGridArray.length>0,r.currentProgram=d,r.uniformsList=null,d}function Ct(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=Tr.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function wt(e,t){let n=U.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function Tt(e,t){if(e.length===0)return null;if(e.length===1)return e[0].texture===null?null:e[0];T.setFromMatrixPosition(t.matrixWorld);for(let t=0,n=e.length;t<n;t++){let n=e[t];if(n.texture!==null&&n.boundingBox.containsPoint(T))return n}return null}function Et(e,t,n,r,i){t.isScene!==!0&&(t=Me),W.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=F===null?j.outputColorSpace:F.isXRRenderTarget===!0?F.texture.colorSpace:Ne.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Be.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(F===null||F.isXRRenderTarget===!0)&&(h=j.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=U.get(r),y=D.state.lights;if(De===!0&&(Oe===!0||e!==de)){let t=e===de&&r.id===I;Je.setState(r,e,t)}let b=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version?b=!0:v.outputColorSpace===s?i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Je.numPlanes||v.numIntersection!==Je.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.toneMapping===h&&v.morphTargetsCount===_?!!v.lightProbeGrid!=D.state.lightProbeGridArray.length>0&&(b=!0):b=!0:b=!0:b=!0:(b=!0,v.__version=r.version);let x=v.currentProgram;b===!0&&(x=St(r,t,i),M&&r.isNodeMaterial&&M.onUpdateProgram(r,x,v));let S=!1,C=!1,w=!1,T=x.getUniforms(),E=v.uniforms;if(H.useProgram(x.program)&&(S=!0,C=!0,w=!0),r.id!==I&&(I=r.id,C=!0),v.needsLights){let e=Tt(D.state.lightProbeGridArray,i);v.lightProbeGrid!==e&&(v.lightProbeGrid=e,C=!0)}if(S||de!==e){H.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),T.setValue(B,`projectionMatrix`,e.projectionMatrix),T.setValue(B,`viewMatrix`,e.matrixWorldInverse);let t=T.map.cameraPosition;t!==void 0&&t.setValue(B,Ae.setFromMatrixPosition(e.matrixWorld)),Le.logarithmicDepthBuffer&&T.setValue(B,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&T.setValue(B,`isOrthographic`,e.isOrthographicCamera===!0),de!==e&&(de=e,C=!0,w=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&T.setValue(B,`sunShadowMap`,y.state.sunShadowMap,W),y.state.directionalShadowMap.length>0&&T.setValue(B,`directionalShadowMap`,y.state.directionalShadowMap,W),y.state.spotShadowMap.length>0&&T.setValue(B,`spotShadowMap`,y.state.spotShadowMap,W),y.state.pointShadowMap.length>0&&T.setValue(B,`pointShadowMap`,y.state.pointShadowMap,W)),i.isSkinnedMesh){T.setOptional(B,i,`bindMatrix`),T.setOptional(B,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),T.setValue(B,`boneTexture`,e.boneTexture,W))}i.isBatchedMesh&&(T.setOptional(B,i,`batchingTexture`),T.setValue(B,`batchingTexture`,i._matricesTexture,W),T.setOptional(B,i,`batchingIdTexture`),T.setValue(B,`batchingIdTexture`,i._indirectTexture,W),T.setOptional(B,i,`batchingColorTexture`),i._colorsTexture!==null&&T.setValue(B,`batchingColorTexture`,i._colorsTexture,W));let O=n.morphAttributes;if((O.position!==void 0||O.normal!==void 0||O.color!==void 0)&&Ze.update(i,n,x),(C||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,T.setValue(B,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(E.envMapIntensity.value=t.environmentIntensity),E.dfgLUT!==void 0&&(E.dfgLUT.value=Ki()),C){if(T.setValue(B,`toneMappingExposure`,j.toneMappingExposure),v.needsLights&&Dt(E,w),a&&r.fog===!0&&Ge.refreshFogUniforms(E,a),Ge.refreshMaterialUniforms(E,r,R,ve,D.state.transmissionRenderTarget[e.id]),v.needsLights&&v.lightProbeGrid){let e=v.lightProbeGrid;E.probesSH.value=e.texture,E.probesMin.value.copy(e.boundingBox.min),E.probesMax.value.copy(e.boundingBox.max),E.probesResolution.value.copy(e.resolution)}Tr.upload(B,Ct(v),E,W)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(Tr.upload(B,Ct(v),E,W),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&T.setValue(B,`center`,i.center),T.setValue(B,`modelViewMatrix`,i.modelViewMatrix),T.setValue(B,`normalMatrix`,i.normalMatrix),T.setValue(B,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];rt.update(n,x),rt.bind(n,x)}}return x}function Dt(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function Ot(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return oe},this.getActiveMipmapLevel=function(){return ce},this.getRenderTarget=function(){return F},this.setRenderTargetTextures=function(e,t,n){let r=U.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),U.get(e.texture).__webglTexture=t,U.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=U.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){F=e,oe=t,ce=n;let r=null,i=!1,a=!1;if(e){let o=U.get(e);if(o.__useDefaultFramebuffer!==void 0){H.bindFramebuffer(B.FRAMEBUFFER,o.__webglFramebuffer),L.copy(e.viewport),pe.copy(e.scissor),me=e.scissorTest,H.viewport(L),H.scissor(pe),H.setScissorTest(me),I=-1;return}if(o.__webglFramebuffer===void 0)W.setupRenderTarget(e);else if(o.__hasExternalTextures)W.rebindTextures(e,U.get(e.texture).__webglTexture,U.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&U.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);W.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=U.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&W.useMultisampledRTT(e)===!1?U.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,L.copy(e.viewport),pe.copy(e.scissor),me=e.scissorTest}else L.copy(Se).multiplyScalar(R).floor(),pe.copy(Ce).multiplyScalar(R).floor(),me=we;if(n!==0&&(r=re),H.bindFramebuffer(B.FRAMEBUFFER,r)&&H.drawBuffers(e,r),H.viewport(L),H.scissor(pe),H.setScissorTest(me),i){let r=U.get(e.texture);B.framebufferTexture2D(B.FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=U.get(e.textures[t]);B.framebufferTextureLayer(B.FRAMEBUFFER,B.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=U.get(e.texture);B.framebufferTexture2D(B.FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_2D,t.__webglTexture,n)}I=-1};function kt(e){let t=U.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=Le.textureFormatReadable(e.format),t.__typeReadable=Le.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){z(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=U.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),c){H.bindFramebuffer(B.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&B.readBuffer(B.COLOR_ATTACHMENT0+s);let u=kt(o);if(u.__formatReadable===!1){z(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){z(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&B.readPixels(t,n,r,i,tt.convert(c),tt.convert(l),a)}finally{let e=F===null?null:U.get(F).__webglFramebuffer;H.bindFramebuffer(B.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=U.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){H.bindFramebuffer(B.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&B.readBuffer(B.COLOR_ATTACHMENT0+s);let d=kt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=B.createBuffer();B.bindBuffer(B.PIXEL_PACK_BUFFER,f),B.bufferData(B.PIXEL_PACK_BUFFER,a.byteLength,B.STREAM_READ),B.readPixels(t,n,r,i,tt.convert(l),tt.convert(u),0),B.bindBuffer(B.PIXEL_PACK_BUFFER,null);let p=F===null?null:U.get(F).__webglFramebuffer;H.bindFramebuffer(B.FRAMEBUFFER,p);let m=B.fenceSync(B.SYNC_GPU_COMMANDS_COMPLETE,0);return B.flush(),await ye(B,m,4),B.bindBuffer(B.PIXEL_PACK_BUFFER,f),B.getBufferSubData(B.PIXEL_PACK_BUFFER,0,a),B.bindBuffer(B.PIXEL_PACK_BUFFER,null),B.deleteBuffer(f),B.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;W.setTexture2D(e,0),B.copyTexSubImage2D(B.TEXTURE_2D,n,0,0,o,s,i,a),H.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=tt.convert(t.format),_=tt.convert(t.type),v;t.isData3DTexture?(W.setTexture3D(t,0),v=B.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(W.setTexture2DArray(t,0),v=B.TEXTURE_2D_ARRAY):(W.setTexture2D(t,0),v=B.TEXTURE_2D),H.activeTexture(B.TEXTURE0),H.pixelStorei(B.UNPACK_FLIP_Y_WEBGL,t.flipY),H.pixelStorei(B.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),H.pixelStorei(B.UNPACK_ALIGNMENT,t.unpackAlignment);let y=H.getParameter(B.UNPACK_ROW_LENGTH),b=H.getParameter(B.UNPACK_IMAGE_HEIGHT),x=H.getParameter(B.UNPACK_SKIP_PIXELS),S=H.getParameter(B.UNPACK_SKIP_ROWS),C=H.getParameter(B.UNPACK_SKIP_IMAGES);H.pixelStorei(B.UNPACK_ROW_LENGTH,h.width),H.pixelStorei(B.UNPACK_IMAGE_HEIGHT,h.height),H.pixelStorei(B.UNPACK_SKIP_PIXELS,l),H.pixelStorei(B.UNPACK_SKIP_ROWS,u),H.pixelStorei(B.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=U.get(e),r=U.get(t),h=U.get(n.__renderTarget),g=U.get(r.__renderTarget);H.bindFramebuffer(B.READ_FRAMEBUFFER,h.__webglFramebuffer),H.bindFramebuffer(B.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(B.framebufferTextureLayer(B.READ_FRAMEBUFFER,B.COLOR_ATTACHMENT0,U.get(e).__webglTexture,i,d+n),B.framebufferTextureLayer(B.DRAW_FRAMEBUFFER,B.COLOR_ATTACHMENT0,U.get(t).__webglTexture,a,m+n)),B.blitFramebuffer(l,u,o,s,f,p,o,s,B.DEPTH_BUFFER_BIT,B.NEAREST);H.bindFramebuffer(B.READ_FRAMEBUFFER,null),H.bindFramebuffer(B.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||U.has(e)){let n=U.get(e),r=U.get(t);H.bindFramebuffer(B.READ_FRAMEBUFFER,ie),H.bindFramebuffer(B.DRAW_FRAMEBUFFER,ae);for(let e=0;e<c;e++)w?B.framebufferTextureLayer(B.READ_FRAMEBUFFER,B.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):B.framebufferTexture2D(B.READ_FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_2D,n.__webglTexture,i),T?B.framebufferTextureLayer(B.DRAW_FRAMEBUFFER,B.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):B.framebufferTexture2D(B.DRAW_FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_2D,r.__webglTexture,a),i===0?T?B.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):B.copyTexSubImage2D(v,a,f,p,l,u,o,s):B.blitFramebuffer(l,u,o,s,f,p,o,s,B.COLOR_BUFFER_BIT,B.NEAREST);H.bindFramebuffer(B.READ_FRAMEBUFFER,null),H.bindFramebuffer(B.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?B.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?B.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):B.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?B.texSubImage2D(B.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?B.compressedTexSubImage2D(B.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):B.texSubImage2D(B.TEXTURE_2D,a,f,p,o,s,g,_,h);H.pixelStorei(B.UNPACK_ROW_LENGTH,y),H.pixelStorei(B.UNPACK_IMAGE_HEIGHT,b),H.pixelStorei(B.UNPACK_SKIP_PIXELS,x),H.pixelStorei(B.UNPACK_SKIP_ROWS,S),H.pixelStorei(B.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps&&B.generateMipmap(v),H.unbindTexture()},this.initRenderTarget=function(e){U.get(e).__webglFramebuffer===void 0&&W.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?W.setTextureCube(e,0):e.isData3DTexture?W.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?W.setTexture2DArray(e,0):W.setTexture2D(e,0),H.unbindTexture()},this.resetState=function(){oe=0,ce=0,F=null,H.reset(),nt.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return C}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Ne._getDrawingBufferColorSpace(e),t.unpackColorSpace=Ne._getUnpackColorSpace()}};function Ji(e){if(!e.startsWith(`/`)||e.startsWith(`//`)||e.includes(`..`))throw Error(`Invalid application asset path`);return(e===`/core.wasm`||e===`/studio-core.wasm`||e.startsWith(`/assets/studio/dolapo/`)||e.startsWith(`/assets/studio/builtin-env/`)?`/sparkle/`:`/infilteriterations-mirror/`).replace(/\/$/,``)+e}var Yi=`/assets/studio/dolapo/`,Xi=3909;async function Zi(e){let t=await fetch(Ji((Yi+e).toLowerCase()));if(!t.ok)throw Error(`Could not open simulator asset `+e);return t}async function Qi(e,t){let n=await(await Zi(e)).arrayBuffer(),r=new Uint8Array(await crypto.subtle.digest(`SHA-256`,n));if(Array.from(r,e=>e.toString(16).padStart(2,`0`)).join(``)!==t)throw Error(`Simulator asset changed: `+e);return n}async function $i(){let e=await(await Zi(`recording.json`)).json();if(e.version!==1||e.poseFloats!==Xi||e.video!==`dolapo-640.webm`||e.tracking!==`tracking.f32.gz`||!Array.isArray(e.ptsUs)||e.ptsUs.length<2||e.ptsUs[0]!==0||!e.ptsUs.every((t,n)=>Number.isSafeInteger(t)&&(!n||t>e.ptsUs[n-1])))throw Error(`Invalid simulator timeline`);let[t,n]=await Promise.all([Qi(e.video,e.videoSha256),(await Zi(e.tracking)).arrayBuffer()]),r=new Uint8Array(n,0,Math.min(2,n.byteLength)),i=r[0]===31&&r[1]===139?await new Response(new Blob([n]).stream().pipeThrough(new DecompressionStream(`gzip`))).arrayBuffer():n,a=new Uint8Array(await crypto.subtle.digest(`SHA-256`,i));if(Array.from(a,e=>e.toString(16).padStart(2,`0`)).join(``)!==e.trackingSha256)throw Error(`Simulator tracking fingerprint differs`);if(i.byteLength!==e.ptsUs.length*Xi*4)throw Error(`Simulator pose count differs from its video timeline`);return{info:e,movie:new Blob([t],{type:`video/webm`}),poses:new Float32Array(i)}}var ea,ta;async function na(){window.clearTimeout(ta);let e=ea??=$i();try{return await e}catch(t){throw ea===e&&(ea=void 0),t}finally{ea===e&&(window.clearTimeout(ta),ta=window.setTimeout(()=>{ea=void 0},6e4))}}function ra(e,t){let n=Math.round(t*1e6),r=0,i=e.length;for(;r<i;){let t=r+i>>>1;e[t]<=n?r=t+1:i=t}return Math.max(0,r-1)}var ia=class{present;changed;failed;video=document.createElement(`video`);image=document.createElement(`canvas`);pixels=this.image.getContext(`2d`,{alpha:!1});info;poses;url;loading;cancelDecoderLoad;attached=!1;disposed=!1;wantsPlay=!0;callback;last=-1;seekTarget;decodingFrame;constructor(e,t,n){this.present=e,this.changed=t,this.failed=n,this.video.loop=!0,this.video.muted=!0,this.video.playsInline=!0,this.video.preload=`auto`,this.video.addEventListener(`seeked`,()=>{if(this.video.seeking)return;let e=this.decodingFrame;this.decodingFrame=void 0,this.attached&&(this.seekTarget!==void 0&&this.seekTarget!==e?this.decodeRequestedFrame():this.video.paused&&this.draw(this.video.currentTime))})}report(){this.changed({ready:!!this.info&&this.attached,playing:this.attached&&!this.video.paused,frame:Math.max(0,this.last),requestedFrame:this.seekTarget,count:this.info?.ptsUs.length??0})}async load(){let{info:e,movie:t,poses:n}=await na();if(this.disposed)return;let r=URL.createObjectURL(t);if(this.url=r,await new Promise((e,t)=>{let n=()=>{this.video.removeEventListener(`loadeddata`,i),this.video.removeEventListener(`error`,a),this.cancelDecoderLoad=void 0},i=()=>{n(),e()},a=()=>{n(),t(Error(`Could not decode the Studio simulator video`))};this.cancelDecoderLoad=i,this.video.addEventListener(`loadeddata`,i),this.video.addEventListener(`error`,a),this.video.src=r}),this.disposed)return;let i=e.ptsUs.at(-1)/1e6;if(this.video.videoWidth!==e.width||this.video.videoHeight!==e.height||!Number.isFinite(this.video.duration)||this.video.duration<i||this.video.duration-i>.1)throw Error(`Simulator recording and tracking durations differ`);this.image.width=e.width,this.image.height=e.height,this.poses=n,this.info=e}draw(e){if(!this.attached||!this.info||!this.poses||this.video.seeking||this.video.readyState<2)return;let t=ra(this.info.ptsUs,e);if(this.seekTarget!==void 0&&this.video.paused&&t!==this.seekTarget)return;this.seekTarget=void 0;let n=this.poses.subarray(t*Xi,(t+1)*Xi),r=null;if(n[15]===1){let e=3895,t=e=>[n[e],n[e+1],n[e+2]],i=e=>[n[e],n[e+1],n[e+2],n[e+3]],a={schema:`spark-revival.tracked-eyes.v1`,left:t(e),right:t(3898)},o=i(3901),s=i(3905);Math.hypot(...o)>0&&Math.hypot(...s)>0&&(a.rotation={left:o,right:s}),r={matrix:Array.from(n.subarray(0,16)),positions:Array.from(n.subarray(16,e)),eyes:a}}this.pixels.drawImage(this.video,0,0),this.present(r,this.image,this.info.camera,t,e),this.last=t,this.report()}schedule(){this.attached&&this.callback===void 0&&!this.video.paused&&(this.callback=this.video.requestVideoFrameCallback((e,t)=>{this.callback=void 0;try{this.draw(t.mediaTime),this.schedule()}catch(e){this.suspend(),this.failed(e)}}))}stopClock(){this.video.pause(),this.callback!==void 0&&(this.video.cancelVideoFrameCallback(this.callback),this.callback=void 0)}suspend(){this.attached=!1,this.seekTarget=void 0,this.decodingFrame=void 0,this.stopClock(),this.report()}async attach(){this.disposed||(this.attached=!0,this.loading??=this.load().catch(e=>{throw this.loading=void 0,this.url&&URL.revokeObjectURL(this.url),this.url=void 0,e}),await this.loading,this.attached&&!this.disposed&&(this.draw(this.video.currentTime),this.wantsPlay?await this.play():this.report()))}async play(){try{await this.video.play()}catch(e){if(!this.attached||!this.wantsPlay)return;throw this.report(),e}this.attached&&this.wantsPlay&&(this.schedule(),this.report())}step(){this.info&&this.seek(((this.seekTarget??this.last)+1)%this.info.ptsUs.length)}async restart(){this.attached&&this.info&&(this.seekTarget=void 0,this.decodingFrame=void 0,this.video.currentTime=0,this.last=-1,this.wantsPlay=!0,await this.play())}async toggle(){this.attached&&this.info&&(this.wantsPlay=this.video.paused,this.wantsPlay?await this.play():(this.stopClock(),this.report()))}seek(e){!this.attached||!this.info||!Number.isInteger(e)||e<0||e>=this.info.ptsUs.length||(this.wantsPlay=!1,this.stopClock(),this.seekTarget=e,this.decodeRequestedFrame(),this.report())}decodeRequestedFrame(){let e=this.seekTarget;if(e===void 0||!this.info||this.video.seeking)return;this.decodingFrame=e;let t=this.info.ptsUs,n=t[e+1]??this.video.duration*1e6;this.video.currentTime=(t[e]+n)/2e6,this.video.seeking||(this.decodingFrame=void 0,this.draw(this.video.currentTime))}dispose(){this.disposed||(this.disposed=!0,this.suspend(),this.cancelDecoderLoad?.(),this.video.removeAttribute(`src`),this.video.load(),this.url&&URL.revokeObjectURL(this.url))}};function aa(e){let t=new Set,n=e=>{if(typeof e==`number`){if(!Number.isFinite(e))throw Error(`Float inputs must be finite.`);return Object.is(e,-0)?`-0.0`:JSON.stringify(e)}if(e===null||typeof e==`string`||typeof e==`boolean`)return JSON.stringify(e);if(typeof e!=`object`)throw Error(`Expected JSON input values.`);if(t.has(e))throw Error(`Cyclic input is not supported.`);t.add(e);try{if(Array.isArray(e))return`[`+e.map(n).join(`,`)+`]`;if(Object.getPrototypeOf(e)!==Object.prototype&&Object.getPrototypeOf(e)!==null)throw Error(`Expected plain JSON input.`);return`{`+Object.entries(e).filter(([,e])=>e!==void 0).map(([e,t])=>JSON.stringify(e)+`:`+n(t)).join(`,`)+`}`}finally{t.delete(e)}};return n(e)}function oa(e,t,n){let r=structuredClone(t),i=r.base.length,a=e=>{if(typeof e!=`number`||!Number.isFinite(e))throw Error(`Face blend inputs must be finite numbers.`);return Object.is(e,-0)?`-0.0`:String(e)},o=e=>{if(!Array.isArray(e))throw Error(`Face blend requires numeric arrays.`);return`[`+e.map(a).join(`,`)+`]`};if(!Array.isArray(r.targets))throw Error(`Face blend requires a target array.`);let s=e.compat_face_blend_prepare,c=e.compat_face_blend_apply,l=!1,u=e=>{if(l)throw Error(`Prepared face blend is disposed.`);if(!Array.isArray(e)||e.length!==i||e.some(e=>typeof e!=`number`||!Number.isFinite(Math.fround(e))))throw Error(`Face blend requires matching finite initial positions.`)};if(typeof s!=`function`||typeof c!=`function`)return n({...r,initial:r.base}),{native:!1,apply(e){return u(e),n({...r,initial:e})},dispose(){l=!0}};let d=r.targets.map(e=>`{"positions":${o(e.positions)},"uvs":${o(e.uvs)},"weight":${a(e.weight)},"scale":${a(e.scale)}}`),f=new TextEncoder().encode(`{"base":${o(r.base)},"uvs":${o(r.uvs)},"initial":${o(r.base)},"targets":[${d.join(`,`)}]}`);if(f.length>33554432)throw Error(`Face blend input exceeds 32 MiB.`);let p=0,m=0,h=0,g=0,_=(t,n,r)=>{let i=new Uint8Array(e.memory.buffer,t,n);if(n<4||String.fromCharCode(...i.subarray(0,4))!==r){let e=JSON.parse(new TextDecoder().decode(i));throw Error(e.error??`Invalid prepared face blend response.`)}};try{if(p=e.compat_alloc(f.length),!p)throw Error(`Cannot allocate face blend preparation.`);new Uint8Array(e.memory.buffer,p,f.length).set(f);let t=s(p,f.length);if(m=Number(t&4294967295n),h=Number(t>>32n),_(m,h,`FBP1`),h<12||new DataView(e.memory.buffer,m,h).getUint32(4,!0)!==i)throw Error(`Invalid prepared face blend count.`);if(g=e.compat_alloc(i*4),!g)throw Error(`Cannot allocate face blend frame.`)}catch(t){throw m&&e.compat_free(m,h),g&&e.compat_free(g,i*4),t}finally{p&&e.compat_free(p,f.length)}return{native:!0,apply(t){u(t);let n=new DataView(e.memory.buffer,g,i*4);t.forEach((e,t)=>n.setFloat32(t*4,e,!0));let r=0,a=0;try{let t=c(m,h,g,i*4);if(r=Number(t&4294967295n),a=Number(t>>32n),_(r,a,`FBO1`),a!==4+i*4)throw Error(`Invalid prepared face blend output count.`);let n=new DataView(e.memory.buffer,r+4,i*4);return Array.from({length:i},(e,t)=>n.getFloat32(t*4,!0))}finally{r&&e.compat_free(r,a)}},dispose(){l||(l=!0,e.compat_free(m,h),e.compat_free(g,i*4),m=g=0)}}}function sa(e){return e.playback_sha256??e.source_sha256}var ca=class t{wasm;constructor(e){this.wasm=e}static async load(e){let n=e?new Response(e,{headers:{"Content-Type":`application/wasm`}}):await fetch(Ji(`/core.wasm`));if(!n.ok)throw Error(`Build the Rust WebAssembly core with tools/build-editor.ps1 first.`);let r=typeof WebAssembly.instantiateStreaming==`function`&&n.headers.get(`Content-Type`)?.split(`;`)[0]===`application/wasm`?await WebAssembly.instantiateStreaming(n,{}):await WebAssembly.instantiate(await n.arrayBuffer(),{});return new t(r.instance.exports)}call(e,t){let n=0,r=0,i=0;try{if(t){if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Input exceeds the 64 MiB limit.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t)}let a=e===`compat_new`?this.wasm.compat_new():this.wasm[e](n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)),s=JSON.parse(o);if(!s.ok)throw Error(s.error);return e===`compat_asset_author`||e===`compat_package_assets`||e===`compat_export_native`||e===`compat_compile_effect`||e===`compat_png`?s.result:e===`compat_mesh`?s.mesh:e===`compat_face`||e===`compat_face_native`?s.face:s.project}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}import(e,t){let n=this.call(`compat_import`,e),r=t?.match(/\.([^.\\/]+)$/)?.[1]?.toLowerCase();return(r===`arproj`||r===`arprojpkg`||r===`arexport`)&&(n.source_extension=r),n}authorAsset(e,t){t.action===`import`&&/\.png$/i.test(t.filename)&&(e=Ct(this,e));let n={project:e,namespace:crypto.randomUUID(),...t};return this.call(`compat_asset_author`,new TextEncoder().encode(JSON.stringify(n)))}exportNative(e,t){let n=new TextEncoder().encode(JSON.stringify(e)),r=t?this.callReference(n,t):this.call(`compat_export_native`,n);return this.decodeNativeExport(r)}async compileEffect(t){try{return await this.compileEffectSource(t)}catch(n){let r=n instanceof Error&&/^The v181 source writer needs a verified asset compiler for (.+\.(?:txt|md))\.$/i.exec(n.message);if(!r)throw n;let{omitUnreferencedNotes:i}=await e(async()=>{let{omitUnreferencedNotes:e}=await import(`./project-notes--qp1mkzg.js`);return{omitUnreferencedNotes:e}},__vite__mapDeps([0,1,2])),a=i(t,this.exportNative(t),r[1]);if(!a)throw n;let o=this.import(a,t.name+`.arprojpkg`);return o.name=t.name,this.compileEffectSource(o)}}async compileEffectSource(t){let n=new Date,r=e=>[e.getFullYear(),e.getMonth()+1,e.getDate(),e.getHours(),e.getMinutes(),e.getSeconds()],i={unix_seconds:Math.floor(n.getTime()/1e3),export_date:n.toISOString().slice(0,19)+`+0000`,local_date:r(n)},a=e=>this.call(`compat_compile_effect`,new TextEncoder().encode(JSON.stringify({project:e,...i}))),o=(e,n)=>{let r=this.import(e,t.name+`.`+n);return r.name=t.name,r},s=!t.preview.compiled_document&&t.versions.some(e=>e===171||e===178||e===181)&&t.nodes.some(e=>e.model===`facehigh`||e.model===`facetracker`||t.versions.includes(181)&&(e.model===`sceneObject`||e.model===`layer`&&Object.hasOwn(JSON.parse(e.properties_json),`generationIndex`)))?this.exportNative(t):void 0,c=s?(await e(async()=>{let{prepareSceneExport:e}=await import(`./source-face-export-cik-w6dw.js`);return{prepareSceneExport:e}},__vite__mapDeps([3,1,4]))).prepareSceneExport(s):void 0,l=c&&s&&c.input!==s.bytes?o(c.input,s.extension):t,u,d;try{u=a(l)}catch(t){let{nativePlaneCompilerError:n,preparePlaneExport:r}=await e(async()=>{let{nativePlaneCompilerError:e,preparePlaneExport:t}=await import(`./source-plane-export-b0grmm1y.js`);return{nativePlaneCompilerError:e,preparePlaneExport:t}},__vite__mapDeps([5,1,4]));if(!(t instanceof Error)||!/^(Texture transcoding is not implemented for |Unverified texture profile configuration for |The v181 source writer has no verified playback mapping for the textures section|Unverified v181 flat-material property diffuseTextureName|The v181 source writer needs a verified asset compiler for )/.test(t.message)&&!n(t.message))throw t;let i=this.exportNative(l),s=(e,t)=>{if(!(t instanceof Error)||!n(t.message))throw t;let i=r(e);if(!i)throw t;let s=a(o(i.input,e.extension));return d=i.writer,s},{preparePngExport:c}=await e(async()=>{let{preparePngExport:e}=await import(`./source-png-export-c_l50ghw.js`);return{preparePngExport:e}},__vite__mapDeps([6,1,4,7])),f=c(i);if(f){let e=o(f.input,`arprojpkg`);try{u=a(e)}catch(t){u=s(this.exportNative(e),t)}let t=d;d={source:i,assets:f.assets,playback:e=>f.playback(t?t.playback(e):e)}}else u=s(i,t)}if(c&&s){let e=d;d={...e,source:s,playback:t=>c.playback(e?e.playback(t):t),manifest:c.manifest,capabilities:c.capabilities}}let{writeSparkExport:f}=await e(async()=>{let{writeSparkExport:e}=await import(`./spark-export-zip-bw0htklm.js`);return{writeSparkExport:e}},__vite__mapDeps([8,2,1])),p=new Date,m=f(this.decodeNativeExport(u).bytes,u.asset_sources,i.local_date,r(p),{unixSeconds:Math.floor(p.getTime()/1e3),exportDate:p.toISOString().slice(0,19)+`+0000`},t.source_extension===`arproj`||t.edits.length>0||Object.keys(t.package?.added_files??{}).length>0,d);if(d&&m.length>25165824)throw Error(`Generated effect exceeds the Studio’s current export size limit.`);let h=new Uint8Array(await crypto.subtle.digest(`SHA-256`,m));return{extension:`arexport`,bytes:m,sha256:Array.from(h,e=>e.toString(16).padStart(2,`0`)).join(``)}}decodeNativeExport(e){if(!e.data_hex||e.data_hex.length%2!=0||!/^[0-9a-f]+$/i.test(e.data_hex))throw Error(`Rust core returned invalid native export bytes.`);let t=new Uint8Array(e.data_hex.length/2);for(let n=0;n<t.length;n++)t[n]=Number.parseInt(e.data_hex.slice(n*2,n*2+2),16);return{extension:e.extension,sha256:e.sha256,bytes:t}}packageAssets(e,t){return this.call(`compat_package_assets`,new TextEncoder().encode(JSON.stringify({package:e,locators:t})))}callReference(e,t){let n=0,r=0,i=0,a=0;try{if(n=this.wasm.compat_alloc(e.length),r=this.wasm.compat_alloc(t.length),!n||!r)throw Error(`The project exceeds the local export size limit.`);new Uint8Array(this.wasm.memory.buffer,n,e.length).set(e),new Uint8Array(this.wasm.memory.buffer,r,t.length).set(t);let o=this.wasm.compat_export_reference(n,e.length,r,t.length);i=Number(o&4294967295n),a=Number(o>>32n);let s=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,i,a)));if(!s.ok)throw Error(s.error);return s.result}finally{n&&this.wasm.compat_free(n,e.length),r&&this.wasm.compat_free(r,t.length),i&&this.wasm.compat_free(i,a)}}create(){return this.call(`compat_new`)}mesh(e){return this.call(`compat_mesh`,e)}ktx(e){if(e.length<68||e.length>25165824)throw Error(`Invalid KTX input length`);let t=this.wasm.compat_alloc(e.length);if(!t)throw Error(`Unable to allocate KTX input`);let n=0,r=0;try{new Uint8Array(this.wasm.memory.buffer,t,e.length).set(e);let i=this.wasm.compat_ktx(t,e.length);if(n=Number(i&4294967295n),r=Number(i>>32n),!n||r<4)throw Error(`Invalid KTX decoder reply`);let a=new Uint8Array(this.wasm.memory.buffer,n,r),o=new DataView(a.buffer,a.byteOffset,a.byteLength),s=o.getUint32(0,!0);if(!s)throw Error(new TextDecoder().decode(a.subarray(4)));if(r<12)throw Error(`Truncated KTX decoder reply`);let c=o.getUint32(4,!0),l=o.getUint32(8,!0);if(r!==12+s*c*4)throw Error(`Incorrect KTX pixel count`);return{width:s,height:c,format:l,rgba:a.slice(12)}}finally{this.wasm.compat_free(t,e.length),n&&this.wasm.compat_free(n,r)}}png(e){return this.call(`compat_png`,e)}face(e){return this.call(`compat_face`,e)}nativeFace(e){return this.call(`compat_face_native`,e)}faceScene(e,t){let n=new TextEncoder().encode(JSON.stringify({pose:e,local:t,tracked:!0})),r=0,i=0,a=0;try{if(r=this.wasm.compat_alloc(n.length),!r)throw Error(`Cannot allocate face transform.`);new Uint8Array(this.wasm.memory.buffer,r,n.length).set(n);let e=this.wasm.compat_face_scene,t=e(r,n.length);i=Number(t&4294967295n),a=Number(t>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,i,a)));if(!o.ok||!Array.isArray(o.matrix))throw Error(o.error??`Missing face transform.`);return o.matrix.map(Math.fround)}finally{r&&this.wasm.compat_free(r,n.length),i&&this.wasm.compat_free(i,a)}}textureTransform(e,t){let n=new TextEncoder().encode(JSON.stringify({source:e,wrapper:t})),r=0,i=0,a=0;try{if(r=this.wasm.compat_alloc(n.length),!r)throw Error(`Cannot allocate texture transform.`);new Uint8Array(this.wasm.memory.buffer,r,n.length).set(n);let e=this.wasm.compat_texture_affine,t=e(r,n.length);i=Number(t&4294967295n),a=Number(t>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,i,a)));if(!o.ok)throw Error(o.error??`Missing texture transform.`);return{affine:o.transform.affine.map(Math.fround),matrix:o.transform.matrix.map(Math.fround)}}finally{r&&this.wasm.compat_free(r,n.length),i&&this.wasm.compat_free(i,a)}}colorContract(e,t){let n=new TextEncoder().encode(JSON.stringify(t)),r=e===`compat_boolean_decode`?262144:e===`compat_compiled_scene_inspect`?33554432:e===`compat_camera_i420`||e===`compat_camera_bgra`||e===`compat_camera_texture`?67108864:e===`compat_manifest_feature_query`||e===`compat_manifest_feature_transfer`||e===`compat_manifest_feature_load`||e===`compat_compiled_manifest_fields`||e===`compat_manifest_properties`||e===`compat_gatekeeper_query`||e===`compat_project_change_query`||e===`compat_project_change_version`||e===`compat_project_change_range`||e===`compat_property_load_gate`||e===`compat_project_changes_normalize`||e===`compat_project_feature_query`||e===`compat_source_load_inspect`||e===`compat_face_source_inspect`?1048576:4096;if(n.length>r)throw Error(`Color contract input exceeds its buffer limit.`);let i=this.wasm[e];if(!i)throw Error(`This core does not include the recovered color contracts.`);let a=0,o=0,s=0;try{if(a=this.wasm.compat_alloc(n.length),!a)throw Error(`Cannot allocate color contract input.`);new Uint8Array(this.wasm.memory.buffer,a,n.length).set(n);let e=i(a,n.length);o=Number(e&4294967295n),s=Number(e>>32n);let t=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,o,s)));if(!t.ok||!Object.hasOwn(t,`result`))throw Error(t.error??`Missing color contract result.`);return t.result}finally{a&&this.wasm.compat_free(a,n.length),o&&this.wasm.compat_free(o,s)}}eyeballCenter(e){return this.colorContract(`compat_eyeball_center`,e)}trackedEyeCenter(e){return this.colorContract(`compat_tracked_eye_center`,{points_native:e})}irisFallback(e){return this.colorContract(`compat_iris_fallback`,{points_native:e})}eyeRotation(e,t){return this.colorContract(`compat_eye_rotation`,{iris_native:e,center_native:t})}irisPosition(e){return this.colorContract(`compat_iris_position`,e)}materialOutput(e){return this.colorContract(`compat_material_output`,e)}compiledMaterialDefaults(e){return this.colorContract(`compat_compiled_material_defaults`,{model:e})}compiledTextureDefaults(){return this.colorContract(`compat_compiled_texture_defaults`,{})}framebufferSrgbFormat(e){return this.colorContract(`compat_framebuffer_srgb_format`,e)}textureFormat(e){return this.colorContract(`compat_texture_format`,e)}projectColorSpace(e){let t=e.graphics_config.globalColorSpace;if(typeof t==`number`&&!Number.isSafeInteger(t))throw Error(`Use an exact safe integer for the JavaScript color-space input.`);if(Object.hasOwn(e.graphics_config,`globalColorSpace`)&&t===void 0)throw Error(`Explicit undefined is not a missing color-space field.`);return this.colorContract(`compat_project_color_space`,e)}colorSpaceMessage(e){if(!Number.isInteger(e.entry_id)||e.entry_id<0||e.entry_id>4294967295)throw Error(`entry_id must be an exact u32.`);if(!Number.isInteger(e.mode)||e.mode<-2147483648||e.mode>2147483647)throw Error(`mode must be an exact i32.`);if(!Array.isArray(e.metadata)||e.metadata.length!==17)throw Error(`metadata must contain 17 bytes.`);for(let t of e.metadata)if(!Number.isInteger(t)||t<0||t>255)throw Error(`metadata must contain exact bytes.`);return Uint8Array.from(this.colorContract(`compat_color_space_message`,e))}inspectColorSpaceMessage(e,t=181){if(!(e instanceof Uint8Array)||e.length!==34)throw Error(`Expected a 34-byte color-mode frame.`);return this.colorContract(`compat_color_space_message_inspect`,{studio_version:t,bytes:Array.from(e)})}cameraI420(e){if(!(e.bgra instanceof Uint8Array)||e.bgra.length>16777216)throw Error(`Expected bounded BGRA byte storage.`);for(let t of[`width`,`height`,`source_stride`,`source_offset`])if(!Number.isSafeInteger(e[t]))throw Error(`Image layout must use exact integers.`);let t=this.colorContract(`compat_camera_i420`,{...e,bgra:Array.from(e.bgra)});return{...t,y:Uint8Array.from(t.y),u:Uint8Array.from(t.u),v:Uint8Array.from(t.v)}}cameraUploadAffine(e){if(!Number.isInteger(e.rotation)||e.rotation<-2147483648||e.rotation>2147483647)throw Error(`Camera rotation must be an exact i32.`);for(let t of[`flag0`,`flag1`])if(!Number.isInteger(e[t])||e[t]<0||e[t]>255)throw Error(`Camera metadata flags must be exact bytes.`);let t=this.colorContract(`compat_camera_upload_affine`,e);return{affine:t.affine.map(Math.fround),matrix:t.matrix.map(Math.fround)}}textureColor(e){if(!Number.isInteger(e.encoding)||e.encoding<-2147483648||e.encoding>2147483647)throw Error(`Texture encoding must be an exact i32.`);if(!Number.isInteger(e.premultiplied)||e.premultiplied<0||e.premultiplied>255)throw Error(`Texture premultiplication flag must be an exact byte.`);return this.colorContract(`compat_texture_color`,e)}cameraBgra(e){for(let t of[`y`,`u`,`v`])if(!(e[t]instanceof Uint8Array)||e[t].length>16777216)throw Error(`Expected bounded I420 byte planes.`);if(!Number.isSafeInteger(e.width)||!Number.isSafeInteger(e.height))throw Error(`Image dimensions must be exact integers.`);let t=this.colorContract(`compat_camera_bgra`,{...e,y:Array.from(e.y),u:Array.from(e.u),v:Array.from(e.v)});return{...t,bgra:Uint8Array.from(t.bgra)}}cameraTexture(e){if(!(e.bgra instanceof Uint8Array)||e.bgra.length>16777216)throw Error(`Expected bounded BGRA texture storage.`);for(let t of[`width`,`height`,`source_stride`,`native_format`])if(!Number.isSafeInteger(e[t]))throw Error(`Camera texture layout must use exact integers.`);let t=this.colorContract(`compat_camera_texture`,{...e,bgra:Array.from(e.bgra)});return{...t,rgba:Uint8Array.from(t.rgba)}}validateGatekeeper(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.studio_version!==181||typeof e.fallback!=`boolean`||Object.keys(e).some(e=>![`studio_version`,`name`,`entries`,`fallback`].includes(e))||!e.entries||typeof e.entries!=`object`||Array.isArray(e.entries))throw Error(`Expected bounded Studio 181 gatekeeper entries and an explicit fallback.`);let t=Object.entries(e.entries),n=new TextEncoder;if(t.length>1024||[e.name,...t.map(([e])=>e)].some(e=>typeof e!=`string`||e.includes(`\0`)||n.encode(e).length>64)||t.some(([,e])=>!e||typeof e!=`object`||Array.isArray(e)||typeof e.default_value!=`boolean`||Object.keys(e).some(e=>![`default_value`,`stored_value`,`override_value`].includes(e))||[e.stored_value,e.override_value].some(e=>e!=null&&typeof e!=`boolean`)))throw Error(`Expected NUL-free names up to 64 UTF-8 bytes, boolean defaults and optional boolean overrides.`)}gatekeeper(e){return this.validateGatekeeper(e),this.colorContract(`compat_gatekeeper_query`,e)}validateProjectChanges(e,t){if(!e||typeof e!=`object`||Array.isArray(e)||e.studio_version!==181||!(e=>typeof e==`string`&&!e.includes(`\0`)&&new TextEncoder().encode(e).length<=t)(e.name)||!Array.isArray(e.enabled_changes)||e.enabled_changes.length>1024||e.enabled_changes.some(e=>typeof e!=`string`||e.includes(`\0`)||new TextEncoder().encode(e).length>256))throw Error(`Expected bounded Studio 181 project change names.`);let n=e.project_version;if(n!=null&&(!n||typeof n!=`object`||Array.isArray(n)||Object.keys(n).some(e=>![`prod`,`patch`,`dev`].includes(e))||!Number.isInteger(n.prod)||n.prod<0||n.prod>4294967295||!Number.isInteger(n.patch)||n.patch<0||n.patch>4294967295||!Number.isInteger(n.dev)||n.dev<-2147483648||n.dev>2147483647))throw Error(`Expected an exact native project version triple.`)}projectChange(e){if(this.validateProjectChanges(e,256),Object.keys(e).some(e=>![`studio_version`,`name`,`project_version`,`enabled_changes`].includes(e)))throw Error(`Unknown project change field.`);return this.colorContract(`compat_project_change_query`,e)}projectChangeVersion(e){if(this.validateProjectChanges(e,256),e.project_version==null||Object.keys(e).some(e=>![`studio_version`,`name`,`project_version`,`enabled_changes`].includes(e)))throw Error(`Expected a loaded project version and known change fields.`);return this.colorContract(`compat_project_change_version`,e)}projectChangeRange(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.project_version==null||Object.keys(e).some(e=>![`studio_version`,`start`,`end`,`project_version`,`enabled_changes`].includes(e)))throw Error(`Expected a loaded project change range.`);return this.validateProjectChanges({studio_version:e.studio_version,name:e.start,project_version:e.project_version,enabled_changes:e.enabled_changes},256),e.end!=null&&this.validateProjectChanges({studio_version:e.studio_version,name:e.end,project_version:e.project_version,enabled_changes:e.enabled_changes},256),this.colorContract(`compat_project_change_range`,e)}propertyLoadGate(e){if(!e||typeof e!=`object`||Array.isArray(e)||Object.keys(e).some(e=>![`studio_version`,`start`,`end`,`model_version`,`enabled_changes`].includes(e)))throw Error(`Expected a property load gate request.`);if(this.validateProjectChanges({studio_version:e.studio_version,name:e.start,project_version:e.model_version,enabled_changes:e.enabled_changes},256),e.end!=null&&this.validateProjectChanges({studio_version:e.studio_version,name:e.end,project_version:e.model_version,enabled_changes:e.enabled_changes},256),[e.start,...e.end==null?[]:[e.end],...e.enabled_changes].some(e=>/[\uD800-\uDFFF]/u.test(e)))throw Error(`Expected valid Unicode change names.`);return this.colorContract(`compat_property_load_gate`,e)}projectFeature(e){if(this.validateProjectChanges(e,64),Object.keys(e).some(e=>![`studio_version`,`name`,`project_version`,`enabled_changes`,`overrides`,`entries`,`fallback`].includes(e))||!e.overrides||typeof e.overrides!=`object`||Array.isArray(e.overrides)||Object.entries(e.overrides).length>1024||Object.entries(e.overrides).some(([e,t])=>e.includes(`\0`)||new TextEncoder().encode(e).length>64||typeof t!=`boolean`))throw Error(`Expected bounded boolean project overrides.`);return this.validateGatekeeper({studio_version:e.studio_version,name:e.name,entries:e.entries,fallback:e.fallback}),this.colorContract(`compat_project_feature_query`,e)}inspectFaceSource(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.studio_version!==181||typeof e.document_json!=`string`||Object.keys(e).some(e=>![`studio_version`,`document_json`].includes(e)))throw Error(`Expected Studio 181 face property JSON text.`);return this.colorContract(`compat_face_source_inspect`,e)}compiledFaceDefaults(e){return this.colorContract(`compat_compiled_face_defaults`,{model:e})}compiledSceneDefaults(){return this.colorContract(`compat_compiled_scene_defaults`,{})}inspectCompiledScene(e){if(typeof e!=`string`)throw Error(`Expected compiled document JSON text.`);return this.colorContract(`compat_compiled_scene_inspect`,{document_json:e})}applyCompiledFaceEnum(e){if(!e||typeof e!=`object`||Array.isArray(e)||Object.keys(e).some(e=>![`model`,`field`,`previous`,`value_decimal`].includes(e))||!Number.isInteger(e.previous)||e.previous<-2147483648||e.previous>2147483647||typeof e.value_decimal!=`string`||!/^\-?[0-9]{1,19}$/.test(e.value_decimal))throw Error(`Expected a compiled face enum, previous i32 and exact signed i64 decimal text.`);return this.colorContract(`compat_compiled_face_enum`,e)}decodeSourceBoolean(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.studio_version!==181||typeof e.value_json!=`string`||new TextEncoder().encode(e.value_json).length>32768||Object.keys(e).some(e=>![`studio_version`,`value_json`].includes(e)))throw Error(`Expected Studio 181 scalar JSON text, at most 32 KiB.`);return this.colorContract(`compat_boolean_decode`,e)}inspectCompiledManifest(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.studio_version!==181||typeof e.document_json!=`string`||new TextEncoder().encode(e.document_json).length>131072||Object.keys(e).some(e=>![`studio_version`,`document_json`].includes(e)))throw Error(`Expected Studio 181 compiled manifest JSON text, at most 128 KiB.`);return this.colorContract(`compat_compiled_manifest_fields`,e)}inspectSourceLoad(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.studio_version!==181||typeof e.document_json!=`string`||Object.keys(e).some(e=>![`studio_version`,`document_json`].includes(e)))throw Error(`Expected Studio 181 source JSON text.`);return this.colorContract(`compat_source_load_inspect`,e)}normalizeProjectChanges(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.project_version==null||Object.keys(e).some(e=>![`studio_version`,`project_version`,`enabled_changes`].includes(e)))throw Error(`Expected a loaded project version and explicit change names.`);return this.validateProjectChanges({...e,name:``},256),this.colorContract(`compat_project_changes_normalize`,e)}manifestFeature(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.studio_version!==181||Object.keys(e).some(e=>![`studio_version`,`name`,`enabled_features`,`optional_features`].includes(e))||!Array.isArray(e.enabled_features)||e.enabled_features.length>1024||!e.optional_features||typeof e.optional_features!=`object`||Array.isArray(e.optional_features))throw Error(`Expected bounded Studio 181 manifest feature collections.`);let t=Object.entries(e.optional_features),n=new TextEncoder;if(t.length>1024||t.some(([,e])=>typeof e!=`boolean`)||[e.name,...e.enabled_features,...t.map(([e])=>e)].some(e=>typeof e!=`string`||n.encode(e).length>64))throw Error(`Expected feature names of at most 64 UTF-8 bytes and boolean optional values.`);return this.colorContract(`compat_manifest_feature_query`,e)}validateManifestFeatureCollections(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.studio_version!==181||Object.keys(e).some(e=>![`studio_version`,`enabled_features`,`optional_features`].includes(e))||!Array.isArray(e.enabled_features)||e.enabled_features.length>1024||!e.optional_features||typeof e.optional_features!=`object`||Array.isArray(e.optional_features))throw Error(`Expected bounded Studio 181 feature transfer collections.`);let t=Object.entries(e.optional_features),n=new TextEncoder;if(t.length>1024||t.some(([,e])=>typeof e!=`boolean`)||[...e.enabled_features,...t.map(([e])=>e)].some(e=>typeof e!=`string`||e.includes(`\0`)||n.encode(e).length>64))throw Error(`Expected NUL-free names of at most 64 UTF-8 bytes and boolean optional values.`)}manifestFeatureTransfer(e){return this.validateManifestFeatureCollections(e),this.colorContract(`compat_manifest_feature_transfer`,e)}loadManifestFeatures(e){return this.validateManifestFeatureCollections(e),this.colorContract(`compat_manifest_feature_load`,e)}manifestProperties(e){if(!e||typeof e!=`object`||Array.isArray(e)||e.studio_version!==181||Object.keys(e).some(e=>![`studio_version`,`properties`,`enabled_features`].includes(e))||!e.properties||typeof e.properties!=`object`||Array.isArray(e.properties)||!Array.isArray(e.enabled_features)||e.enabled_features.length>1024)throw Error(`Expected resolved Studio 181 manifest booleans and an enabled feature set.`);let t=Object.entries(e.properties),n=new TextEncoder;if(t.length>310||t.some(([e,t])=>e.includes(`\0`)||n.encode(e).length>128||t!==null&&typeof t!=`boolean`)||e.enabled_features.some(e=>typeof e!=`string`||e.includes(`\0`)||n.encode(e).length>64))throw Error(`Manifest properties or feature names exceed the verified input contract.`);return this.colorContract(`compat_manifest_properties`,e)}facePaintUniforms(e){if(!Number.isFinite(e.paint_brightness)||!Number.isFinite(e.background_influence))throw Error(`Face paint controls must be finite.`);return{controls:this.colorContract(`compat_face_paint_uniforms`,e).controls.map(Math.fround)}}materialUniforms(e){if(Object.values(e).some(e=>typeof e==`number`&&!Number.isFinite(e)))throw Error(`Material factors must be finite.`);let t=new TextEncoder().encode(JSON.stringify(e)),n=0,r=0,i=0;try{if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Cannot allocate material uniforms.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t);let e=this.wasm.compat_material_uniforms,a=e(n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)));if(!o.ok)throw Error(o.error??`Missing material uniforms.`);let s=o.uniforms;return{material_lighting:s.material_lighting.map(Math.fround),extended_material_lighting:s.extended_material_lighting.map(Math.fround),normal_scale:Math.fround(s.normal_scale),clearcoat_normal_scale:Math.fround(s.clearcoat_normal_scale)}}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}lightModels(e){let t=new TextEncoder().encode(aa(e)),n=0,r=0,i=0;try{if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Cannot allocate light models.`);let e=this.wasm.compat_light_models;if(!e)throw Error(`This core does not include runtime light model conversion.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t);let a=e(n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)));if(!o.ok||!Array.isArray(o.records))throw Error(o.error??`Missing light model records.`);return o.records}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}lightRecords(e){let t=new TextEncoder().encode(aa({sources:e})),n=0,r=0,i=0;try{if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Cannot allocate light sources.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t);let e=this.wasm.compat_light_records,a=e(n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)));if(!o.ok||!Array.isArray(o.records))throw Error(o.error??`Missing light records.`);return o.records}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}lightUniforms(e){let t=new TextEncoder().encode(aa(e)),n=0,r=0,i=0;try{if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Cannot allocate light uniforms.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t);let e=this.wasm.compat_light_uniforms,a=e(n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)));if(!o.ok)throw Error(o.error??`Missing light uniforms.`);return o.uniforms}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}materialLod(e){for(let t of[e.camera_basis,e.camera_position,e.object_position])if(!Array.isArray(t)||t.length!==4||t.some(e=>!Number.isFinite(e)))throw Error(`Expected finite four-component material LOD inputs.`);let t=new TextEncoder().encode(JSON.stringify(e)),n=0,r=0,i=0;try{if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Cannot allocate material LOD inputs.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t);let e=this.wasm.compat_material_lod,a=e(n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)));if(!o.ok)throw Error(o.error??`Missing material LOD selection.`);return o.selection}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}materialLodFromMatrices(e){for(let t of[e.camera_matrix,e.model_matrix])if(!Array.isArray(t)||t.length!==16||t.some(e=>!Number.isFinite(e)))throw Error(`Expected finite 4x4 material LOD matrices.`);let t=new TextEncoder().encode(JSON.stringify(e)),n=0,r=0,i=0;try{if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Cannot allocate material LOD matrices.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t);let e=this.wasm.compat_material_lod_matrices,a=e(n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)));if(!o.ok)throw Error(o.error??`Missing material LOD matrix result.`);return{camera_position:o.result.camera_position.map(Math.fround),selection:o.result.selection}}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}particleOperation(e,t,n){let r=this.wasm[e];if(typeof r!=`function`)throw Error(`This core does not include ${e}.`);let i=new TextEncoder().encode(aa(t));if(i.length>n)throw Error(`Particle input exceeds the operation size limit.`);let a=0,o=0,s=0;try{if(a=this.wasm.compat_alloc(i.length),!a)throw Error(`Cannot allocate particle input.`);new Uint8Array(this.wasm.memory.buffer,a,i.length).set(i);let e=r(a,i.length);o=Number(e&4294967295n),s=Number(e>>32n);let t=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,o,s)));if(!t.ok)throw Error(t.error??`Missing particle result.`);return t.result}finally{a&&this.wasm.compat_free(a,i.length),o&&this.wasm.compat_free(o,s)}}particleClockOutput(e){for(let t of[e.start_ns,e.last_birth_ns,e.last_tick_ns])if(!Number.isSafeInteger(t))throw Error(`Particle clock output exceeds JavaScript integer precision.`)}particleRandomSeed(e){if(!Number.isInteger(e)||e<0||e>4294967295)throw Error(`Random seed must be an unsigned 32-bit integer.`);return this.particleOperation(`compat_random_seed`,{seed:e},128)}particleRandomGenerate(e){return this.particleOperation(`compat_random_generate`,e,32768)}particleConfig(e){if(e&&typeof e==`object`&&`warmupDurationInMillis`in e&&!Number.isSafeInteger(e.warmupDurationInMillis))throw Error(`Particle warmup must be an exact safe integer.`);let t=this.particleOperation(`compat_particle_config`,e,32768);if(!Number.isSafeInteger(t.warmup_ms))throw Error(`Particle warmup output exceeds JavaScript integer precision.`);return t}particleRender(e){if(!Array.isArray(e)||e.length>65536)throw Error(`Expected at most 65536 particle render records.`);return this.particleOperation(`compat_particle_render`,e,33554432).map(e=>e.map(Math.fround))}particleSort(e){return this.particleOperation(`compat_particle_sort`,e,8388608)}particleDefaultPrefab(){return this.particleOperation(`compat_particle_default_prefab`,{},128)}particleClear(e){this.particleClockOutput(e.state);let t=this.particleOperation(`compat_particle_clear`,e,33554432);return this.particleClockOutput(t.state),t}particleConfigApply(e){if(!Number.isSafeInteger(e.now_ns))throw Error(`Particle clocks must be exact safe integers.`);if(this.particleClockOutput(e.state),e.source&&typeof e.source==`object`&&`warmupDurationInMillis`in e.source&&!Number.isSafeInteger(e.source.warmupDurationInMillis))throw Error(`Particle warmup must be an exact safe integer.`);let t=this.particleOperation(`compat_particle_config_apply`,e,33554432);if(this.particleClockOutput(t.state),!Number.isSafeInteger(t.settings.warmup_ms))throw Error(`Particle warmup output exceeds JavaScript integer precision.`);return t}particleInitialize(e){for(let t of[e.now_ns,e.warmup_ms])if(!Number.isSafeInteger(t))throw Error(`Particle clocks must be exact safe integers.`);let t=this.particleOperation(`compat_particle_initialize`,e,32768);return this.particleClockOutput(t.state),t}particleSeededTick(e){for(let t of[e.now_ns,e.warmup_ms,e.state.start_ns,e.state.last_birth_ns,e.state.last_tick_ns])if(!Number.isSafeInteger(t))throw Error(`Particle clocks must be exact safe integers.`);let t=this.particleOperation(`compat_particle_seeded_tick`,e,33554432);return this.particleClockOutput(t.tick.state),t}particleTransform(e){let t=new TextEncoder().encode(aa(e)),n=0,r=0,i=0;if(t.length>8192)throw Error(`Particle transform input exceeds 8 KiB.`);try{if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Cannot allocate particle transform input.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t);let e=this.wasm.compat_particle_transform;if(typeof e!=`function`)throw Error(`This core does not include the particle transform.`);let a=e(n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)));if(!o.ok)throw Error(o.error??`Missing particle transform result.`);let s=o.result;return{position:s.position.map(Math.fround),velocity:s.velocity.map(Math.fround),basis:s.basis.map(Math.fround)}}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}particleTick(e){for(let t of[e.now_ns,e.warmup_ms,e.state.start_ns,e.state.last_birth_ns,e.state.last_tick_ns])if(!Number.isSafeInteger(t))throw Error(`Particle clocks must be exact safe integer nanoseconds/milliseconds.`);let t=new TextEncoder().encode(aa(e));if(t.length>33554432)throw Error(`Particle lifecycle input exceeds 32 MiB.`);let n=0,r=0,i=0;try{if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Cannot allocate particle input.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t);let e=this.wasm.compat_particle_tick;if(typeof e!=`function`)throw Error(`This core does not include the particle lifecycle.`);let a=e(n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)));if(!o.ok)throw Error(o.error??`Missing particle lifecycle result.`);let s=o.result;for(let e of[s.state.start_ns,s.state.last_birth_ns,s.state.last_tick_ns])if(!Number.isSafeInteger(e))throw Error(`Particle clock output exceeds JavaScript integer precision.`);return s}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}prepareFaceBlend(e){return oa(this.wasm,e,e=>this.faceBlend(e))}faceBlend(e){let t=e=>{if(typeof e!=`number`||!Number.isFinite(e))throw Error(`Face blend inputs must be finite numbers.`);return Object.is(e,-0)?`-0.0`:String(e)},n=e=>{if(!Array.isArray(e))throw Error(`Face blend requires numeric arrays.`);return`[`+e.map(t).join(`,`)+`]`};if(!Array.isArray(e.targets))throw Error(`Face blend requires a target array.`);let r=e.targets.map(e=>`{"positions":${n(e.positions)},"uvs":${n(e.uvs)},"weight":${t(e.weight)},"scale":${t(e.scale)}}`),i=new TextEncoder().encode(`{"base":${n(e.base)},"uvs":${n(e.uvs)},"initial":${n(e.initial)},"targets":[${r.join(`,`)}]}`),a=0,o=0,s=0;try{if(a=this.wasm.compat_alloc(i.length),!a)throw Error(`Cannot allocate face blend input.`);new Uint8Array(this.wasm.memory.buffer,a,i.length).set(i);let e=this.wasm.compat_face_blend,t=e(a,i.length);o=Number(t&4294967295n),s=Number(t>>32n);let n=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,o,s)));if(!n.ok||!Array.isArray(n.positions))throw Error(n.error??`Missing face blend positions.`);return n.positions.map(Math.fround)}finally{a&&this.wasm.compat_free(a,i.length),o&&this.wasm.compat_free(o,s)}}environmentTransform(e){if(e.length!==3||e.some(e=>!Number.isFinite(e)))throw Error(`Expected three finite environment rotation angles.`);let t=new TextEncoder().encode(`[`+e.map(e=>Object.is(e,-0)?`-0.0`:JSON.stringify(e)).join(`,`)+`]`),n=0,r=0,i=0;try{if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Cannot allocate environment rotation.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t);let e=this.wasm.compat_environment_transform,a=e(n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)));if(!o.ok)throw Error(o.error??`Missing environment rotation.`);return o.matrix.map(Math.fround)}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}sceneTransform(e){if(!e||typeof e!=`object`||![`position`,`rotation`,`scale`].every(t=>Array.isArray(e[t])&&e[t].length===3&&e[t].every(e=>Number.isFinite(e))))throw Error(`Expected finite position, rotation and scale triples.`);let t=e=>e.map(e=>Object.is(e,-0)?`-0.0`:JSON.stringify(e)).join(`,`),n=new TextEncoder().encode(`{"position":[${t(e.position)}],"rotation":[${t(e.rotation)}],"scale":[${t(e.scale)}]}`),r=0,i=0,a=0;try{if(r=this.wasm.compat_alloc(n.length),!r)throw Error(`Cannot allocate scene transform.`);new Uint8Array(this.wasm.memory.buffer,r,n.length).set(n);let e=this.wasm.compat_scene_transform;if(!e)throw Error(`This core does not include scene transform conversion.`);let t=e(r,n.length);i=Number(t&4294967295n),a=Number(t>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,i,a)));if(!o.ok||!Array.isArray(o.matrix))throw Error(o.error??`Missing scene transform.`);return o.matrix.map(Math.fround)}finally{r&&this.wasm.compat_free(r,n.length),i&&this.wasm.compat_free(i,a)}}cameraProjection(e){let t=new TextEncoder().encode(JSON.stringify(e)),n=0,r=0,i=0;try{if(n=this.wasm.compat_alloc(t.length),!n)throw Error(`Cannot allocate camera projection.`);new Uint8Array(this.wasm.memory.buffer,n,t.length).set(t);let e=this.wasm.compat_camera_projection,a=e(n,t.length);r=Number(a&4294967295n),i=Number(a>>32n);let o=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,r,i)));if(!o.ok)throw Error(o.error??`Missing camera projection.`);return Object.fromEntries(Object.entries(o.projection).map(([e,t])=>[e,t.map(Math.fround)]))}finally{n&&this.wasm.compat_free(n,t.length),r&&this.wasm.compat_free(r,i)}}faceTopology(e,t){let n=new TextEncoder().encode(JSON.stringify(t)),r=0,i=0,a=0,o=0;try{if(r=this.wasm.compat_alloc(e.length),i=this.wasm.compat_alloc(n.length),!r||!i)throw Error(`Face topology input exceeds the memory limit.`);new Uint8Array(this.wasm.memory.buffer,r,e.length).set(e),new Uint8Array(this.wasm.memory.buffer,i,n.length).set(n);let t=this.wasm.compat_face_topology(r,e.length,i,n.length);a=Number(t&4294967295n),o=Number(t>>32n);let s=JSON.parse(new TextDecoder().decode(new Uint8Array(this.wasm.memory.buffer,a,o)));if(!s.ok)throw Error(s.error);return s.topology}finally{r&&this.wasm.compat_free(r,e.length),i&&this.wasm.compat_free(i,n.length),a&&this.wasm.compat_free(a,o)}}edit(e,t,n){return this.call(`compat_edit`,new TextEncoder().encode(JSON.stringify({project:e,node_id:t,properties_json:n})))}add(e){return this.call(`compat_add`,new TextEncoder().encode(JSON.stringify(e)))}},la=`
struct SparkFaceWarp { vec4 position; vec4 color; };
SparkFaceWarp sparkFaceWarp(mat4 mvp,vec4 base,vec4 distorted,
 float maskRed,bool maskPresent){
 vec4 basePosition2D=mvp*base;
 vec4 distortedPosition2D=mvp*distorted;
 vec3 displacement=basePosition2D.xyz/basePosition2D.w
                  -distortedPosition2D.xyz/distortedPosition2D.w;
 vec3 packedDisplacement=displacement*2.5+0.5;
 return SparkFaceWarp(distortedPosition2D,
  vec4(packedDisplacement,maskPresent?maskRed:0.0));
}
`,ua=`
vec2 sparkImageWarpUV(vec2 uv,vec4 packedDisplacement,bool mapPresent){
 vec4 packed=mapPresent?packedDisplacement:vec4(0.0);
 return uv+(packed.xy-0.5)*0.20000000298023224;
}
vec4 sparkImageWarpColor(vec4 imageColor,bool imagePresent,
 vec4 packedDisplacement,bool mapPresent){
 vec4 packed=mapPresent?packedDisplacement:vec4(0.0);
 vec4 color=imagePresent?imageColor:vec4(0.0);
 return vec4(color.rgb,step(0.009999999776482582,packed.a));
}
`,da=class{map=new fe(1,1,{type:N,depthBuffer:!0,stencilBuffer:!1,minFilter:L,magFilter:L,generateMipmaps:!1});output=new fe(1,1,{depthBuffer:!1,stencilBuffer:!1,minFilter:L,magFilter:L,generateMipmaps:!1});producerCount;mapScene=new be;imageScene=new be;camera=new Te;geometries=[];producers=[];triangle=new ze;disposed=!1;consumer=new X({uniforms:{image:{value:null},displacementMap:{value:this.map.texture},imageTransform:{value:new K}},vertexShader:`varying vec2 imageUV;void main(){imageUV=position.xy*.5+.5;gl_Position=vec4(position,1.);}`,fragmentShader:`uniform sampler2D image,displacementMap;uniform mat3 imageTransform;varying vec2 imageUV;
   ${ua}
   void main(){vec4 packed=texture2D(displacementMap,imageUV);
    vec2 warped=sparkImageWarpUV(imageUV,packed,true);
    vec4 sampleColor=texture2D(image,(imageTransform*vec3(warped,1.)).xy);
    vec4 warpColor=sparkImageWarpColor(sampleColor,true,packed,true);
    vec4 original=texture2D(image,(imageTransform*vec3(imageUV,1.)).xy);
    gl_FragColor=vec4(mix(original.rgb,warpColor.rgb,warpColor.a),1.);}`,depthTest:!1,depthWrite:!1,blending:0,toneMapped:!1});constructor(e,t){if(!e.length)throw Error(`Face warp preview requires at least one producer geometry.`);this.producerCount=e.length;for(let n of e){if(!n.getAttribute(`uv`))throw Error(`Warp producer geometry lacks UVs for FaceWarpAlphaMap.`);let e=n.clone();e.setAttribute(`basePosition`,new E(n.getAttribute(`position`).array,3));let r=new X({uniforms:{mvp:{value:new J},alphaMask:{value:t}},vertexShader:`attribute vec3 basePosition;uniform mat4 mvp;varying vec3 displacement;varying vec2 maskUV;
     ${la}
     void main(){SparkFaceWarp result=sparkFaceWarp(mvp,vec4(basePosition,1.),vec4(position,1.),0.,false);
      gl_Position=result.position;displacement=result.color.rgb;maskUV=uv;}`,fragmentShader:`uniform sampler2D alphaMask;varying vec3 displacement;varying vec2 maskUV;
     void main(){gl_FragColor=vec4(displacement,texture2D(alphaMask,maskUV).r);}`,depthTest:!0,depthWrite:!0,side:2,blending:0,toneMapped:!1}),i=new V(e,r);i.frustumCulled=!1,i.renderOrder=this.geometries.length,this.mapScene.add(i),this.geometries.push(e),this.producers.push(r)}this.triangle.setAttribute(`position`,new E([-1,-1,0,3,-1,0,-1,3,0],3));let n=new V(this.triangle,this.consumer);n.frustumCulled=!1,this.imageScene.add(n),this.map.texture.colorSpace=``,this.output.texture.colorSpace=ot}render(e,t,n,r,i){if(this.disposed)throw Error(`Face warp preview is disposed`);if(t.length!==this.producerCount)throw Error(`Face warp producer frame count mismatch`);if(!Number.isInteger(r)||!Number.isInteger(i)||r<1||i<1||r>4096||i>4096)throw Error(`Invalid face warp preview input`);for(let e=0;e<t.length;e++){let n=t[e],r=this.geometries[e],i=this.producers[e],a=this.mapScene.children[e];if(a.visible=n.visible!==!1,!a.visible)continue;let{base:o,distorted:s,mvp:c}=n;if(o.length!==s.length||o.length%3||!o.every(Number.isFinite)||!Array.from(s).every(Number.isFinite)||!c.elements.every(Number.isFinite))throw Error(`Invalid face warp preview input`);for(let[e,t]of[[`basePosition`,o],[`position`,s]]){let n=r.getAttribute(e);n.array.length===t.length?(n.array.set(t),n.needsUpdate=!0):(n=new E(Array.from(t),3).setUsage(k),r.setAttribute(e,n))}i.uniforms.mvp.value.copy(c)}this.consumer.uniforms.image.value=n,this.consumer.uniforms.imageTransform.value.copy(n.matrix),this.map.setSize(r,i),this.output.setSize(r,i);let a=e.getRenderTarget(),o=e.getClearColor(new G),s=e.getClearAlpha(),c={autoClear:e.autoClear,autoClearColor:e.autoClearColor,autoClearDepth:e.autoClearDepth,autoClearStencil:e.autoClearStencil},l=e.getViewport(new w),u=e.getScissor(new w),d=e.getScissorTest();try{e.autoClear=!0,e.autoClearColor=!0,e.autoClearDepth=!0,e.autoClearStencil=!1,e.setScissorTest(!1),e.setRenderTarget(this.map),e.setClearColor(new G(.5,.5,0),0),e.render(this.mapScene,this.camera),e.setRenderTarget(this.output),e.setClearColor(0,0),e.render(this.imageScene,this.camera)}finally{e.setRenderTarget(a),e.setClearColor(o,s),Object.assign(e,c),e.setViewport(l),e.setScissor(u),e.setScissorTest(d)}return this.output.texture}dispose(){if(!this.disposed){this.disposed=!0;for(let e of this.geometries)e.dispose();for(let e of this.producers)e.dispose();this.triangle.dispose(),this.consumer.dispose(),this.map.dispose(),this.output.dispose()}}};function fa(e,t,n,r,i){let a=e.nodes.find(e=>e.id===t);if(!a)throw Error(`Missing skinned mesh record.`);let o=new Map(e.nodes.filter(e=>e.document===a.document&&n.has(e.id)).map(e=>[e.identifier,e])),s=o.get(JSON.parse(a.properties_json).skeletonIdentifier);if(!s||s.model!==`skeleton`)throw Error(`Missing scene skeleton.`);let{jointIdentifiers:c,inverseBindMatrices:l}=JSON.parse(s.properties_json);if(!Array.isArray(c)||!c.length||!l||typeof l!=`object`||Object.keys(l).length!==c.length)throw Error(`Invalid scene joint palette.`);let u=c.map((e,t)=>{if(!Object.hasOwn(l,t))throw Error(`Missing inverse bind matrix for joint `+t);return l[t]}),f=c.map(e=>{let t=o.get(e),r=t&&n.get(t.id);if(!(r instanceof Fe))throw Error(`Missing joint in scene skeleton.`);return r}),p=u.map(e=>{let t=Array.from({length:16},(t,n)=>e?.[`m`+(1+Math.floor(n/4))+(1+n%4)]);if(!t.every(Number.isFinite))throw Error(`Invalid inverse bind matrix.`);return new J().fromArray(t)}),m=r.getAttribute(`skinIndex`),h=r.getAttribute(`skinWeight`);for(let e=0;e<m.count;e++){let t=0;for(let n=0;n<4;n++){if(m.getComponent(e,n)>=f.length)throw Error(`Vertex references an unknown joint.`);let r=h.getComponent(e,n);if(r<0||r>1)throw Error(`Invalid vertex skin weight.`);t+=r}if(Math.abs(t-1)>.02)throw Error(`Invalid total joint influence.`)}let g=n.get(t),_=n.get(s.id);g.updateWorldMatrix(!0,!1),_.updateWorldMatrix(!0,!0);let v=new J().copy(_.matrixWorld).invert().multiply(g.matrixWorld),y=new lt(r,i);return y.bind(new d(f,p),v),y.frustumCulled=!1,y}var pa=`ad2163ed2519b56a5e6699d99a50b726634684cd14d4a433d77b50ee9566a497`;function ma(e){return e.versions.length===1&&e.versions[0]===150&&e.source_documents[`main.json`]?.original_sha256===pa}function ha(e,t){let n=t.pointer+`/children/`,r=e.nodes.filter(e=>e.parent===t.id&&e.document===t.document&&e.pointer.startsWith(n)),i=e=>{let t=e.pointer.slice(n.length);if(!/^(0|[1-9][0-9]*)$/.test(t)||!Number.isSafeInteger(Number(t)))throw Error(`Ambiguous authored shape child order.`);return Number(t)};if(r.sort((e,t)=>i(e)-i(t)),new Set(r.map(i)).size!==r.length)throw Error(`Duplicate authored shape child.`);return r}function ga(e,t){if(!ma(e))throw Error(`Authored face targets have not been verified for this project generation.`);let n=e.nodes.filter(e=>e.id===t&&e.model===`facehigh`);if(n.length!==1)throw Error(`Expected one authored face.`);let r=ha(e,n[0]).filter(e=>e.model===`blend_shapes_model`);if(r.length!==1)throw Error(`Expected one authored face target group.`);let i=ha(e,r[0]);if(i.length>64)throw Error(`Too many authored face targets.`);return i.map(t=>{if(t.model!==`blendShape`||!t.identifier)throw Error(`Unsupported authored face target.`);let n=JSON.parse(t.properties_json);if(n.surfaceIndex!==0)throw Error(`Only the verified face surface index 0 is supported.`);if(typeof n.weight!=`number`||!Number.isFinite(n.weight)||!Number.isFinite(Math.fround(n.weight)))throw Error(`Authored face weight must be finite float32.`);let r=e.nodes.filter(e=>e.identifier===n.prefabIdentifier&&e.model===`gltf`);if(r.length!==1)throw Error(`Authored face prefab is missing or ambiguous.`);let i=JSON.parse(r[0].properties_json);if(typeof i.assetLocator!=`string`||!i.assetLocator)throw Error(`Authored face prefab has no preserved asset locator.`);return{id:t.id,identifier:t.identifier,prefabIdentifier:n.prefabIdentifier,locator:i.assetLocator,weight:Math.fround(n.weight),scale:1}})}function _a(e){if(sa(e)===`3473191ede038d33170f72b395a59aa191e55144ac66e8f05510fda03f58ee22`)return 73;if(sa(e)===`728df30fd2e017d1f049f25525fe4341f366197c13ce6820aab0976cd32f42ec`)return 171}function va(e,t){let n=e.compiled_scenes[e.preview.compiled_document],r=JSON.parse(t.properties_json).blendShapes,i=ha(e,t).filter(e=>e.model===`blendShapes`);if(r===void 0){if(i.length>1)throw Error(`Ambiguous face shape groups`);r=i.length?ha(e,i[0]).map(e=>JSON.parse(e.properties_json)):[]}else if(i.length)throw Error(`Ambiguous inline and grouped face targets`);if(!Array.isArray(r)||r.length>64)throw Error(`Invalid compiled face target list`);let a=new Set;return r.map(e=>{let t=e.weight===void 0?0:e.weight;if(e.modelName!==`blendShape`||typeof e.identifier!=`string`||!e.identifier||a.has(e.identifier)||(e.surfaceIndex??0)!==0||(e.nodeName??``)!==``||typeof t!=`number`||!Number.isFinite(Math.fround(t)))throw Error(`Invalid compiled face target`);a.add(e.identifier);let r=n.prefabs.filter(t=>t.identifier===e.prefabIdentifier&&t.model===`gltf`);if(r.length!==1||!r[0].file_name)throw Error(`Missing or ambiguous compiled face target `+e.prefabIdentifier);return{id:e.identifier,identifier:e.identifier,prefabIdentifier:e.prefabIdentifier,locator:r[0].file_name,weight:Math.fround(t),scale:1}})}function ya(e,t){let n=new Map,r=e.preview.compiled_document,i=r?e.compiled_scenes?.[r]:void 0;if(!r||!i)return n;let a=new Map(e.nodes.map(e=>[e.id,e])),o=new Map(e.preview.nodes.map(e=>[e.id,e]));for(let s of i.objects){let i=s.face;if(!i||s.base.render_pass!==`mainScene`||i.distortion!==`vertex`||i.halo!==`off`||i.face_id_decimal!==`0`)continue;let c=r+`#`+s.pointer,l=a.get(c),u=o.get(c);if(l&&u?.face)try{let t=va(e,l);t.some(e=>e.weight!==0)&&n.set(c,t)}catch(e){t.push(u.name+` · `+(e instanceof Error?e.message:String(e))),u.face=null}}return n}var ba=class e{core;base;uvs;targets;prepared=new Map;disposed=!1;constructor(e,t,n,r){this.core=e,this.base=t,this.uvs=n,this.targets=r}static async load(t,n,r,i,a,o=ga(n,r)){let s=i.getAttribute(`position`),c=i.getAttribute(`uv`);if(s?.itemSize!==3||s.count!==1351||c?.itemSize!==2||c.count!==1351||!i.userData.neutralFace)throw Error(`Expected the preserved neutral face template.`);let l=[];for(let e of o){let t=await a(e.locator),n=t.geometry.getAttribute(`position`),r=t.geometry.getAttribute(`uv`);if(!n||n.itemSize!==3||!r||r.itemSize!==2||n.count!==r.count)throw Error(`Authored face target requires XYZ and UV streams.`);l.push({positions:Array.from(n.array),uvs:Array.from(r.array),weight:e.weight,scale:e.scale})}let u=new e(t,Array.from(s.array),Array.from(c.array),l);try{u.apply(u.base)}catch(e){throw u.dispose(),e}return u}apply(e){if(this.disposed)throw Error(`Authored face deformation is disposed.`);if(e.length!==4053&&e.length!==3879)throw Error(`Unsupported authored face position count.`);let t=this.prepared.get(e.length);return t||(t=this.core.prepareFaceBlend({base:this.base.slice(0,e.length),uvs:this.uvs.slice(0,e.length/3*2),targets:this.targets}),this.prepared.set(e.length,t)),t.apply(e)}dispose(){if(!this.disposed){this.disposed=!0;for(let e of this.prepared.values())e.dispose();this.prepared.clear()}}};function xa(e,t){let n=_a(e);if(n)return n;let r=e.preview.compiled_document,i=r&&e.compiled_scenes?.[r];if(!r||!i||i.format_version!==30||!e.package||e.package.root_document!==r)return;let a=e.source_documents[r];if(!a||JSON.parse(a.original_json).useWarpPreProcessor!==!0)return;let o=t.packageAssets(e.package,[`manifest.json`])[`manifest.json`];if(!o)return;let s=JSON.parse(new TextDecoder(`utf-8`,{fatal:!0}).decode(vt(o.data_hex)));if(Array.isArray(s.capabilities)&&s.capabilities.some(e=>e?.name===`faceWarp`&&e.config?.usesFaceWarp===!0)){if(s.requiredSdkVersion===`171.0`)return 171;if(s.requiredSdkVersion===`73.0`&&o.sha256===`fc719f699927be88c5fe2b7d4649d9fa671b57e8bf2d71cfcb4360b68f7a7214`)return 73}}async function Sa(e,t,n,r){let i=e.preview.compiled_document;if(!i||!e.package)throw Error(`Compiled face warp package unavailable`);let a=e.nodes.find(e=>e.id===i+`#`+n);if(!a)throw Error(`Compiled face warp material missing`);let o=JSON.parse(a.properties_json);if(o.modelName!==`blendShapeToWarpMapMaterial`)throw Error(`Unsupported face warp material model`);let s=r===73?o.diffuseTextureName:o.diffuseTextureIdentifier,c=o.diffuseTextureTransform;if(c&&Object.entries(c).some(([e,t])=>e!==`modelName`&&t!=={scaleU:1,scaleV:1,offsetU:0,offsetV:0,rotation:0}[e]))throw Error(`Unsupported face warp mask transform`);let l=e.compiled_scenes[i].textures.find(e=>e.identifier===s)?.file_name;if(!l)throw Error(`Compiled face warp mask file missing`);let d=t.packageAssets(e.package,[l])[l],f=r===73?`1c398626246c614219fb51113e5e006312671de0c89eb3baed6f1ad3a7523bb9`:`6253db4227f1f324c2520cd930d10c2c9479879d565eccf3cf04f9b2566be06d`;if(!d||d.sha256!==f)throw Error(`Compiled face warp mask identity mismatch`);let p,m,h;if(r===73){let e=t.ktx(vt(d.data_hex));if(p=e.rgba,m=e.width,h=e.height,m!==64||h!==64)throw Error(`Unexpected face warp mask dimensions`)}else{let e=await createImageBitmap(new Blob([new Uint8Array(vt(d.data_hex))],{type:`image/jpeg`}),{imageOrientation:`none`,premultiplyAlpha:`none`,colorSpaceConversion:`none`});try{if(m=e.width,h=e.height,m!==32||h!==32)throw Error(`Unexpected current face warp mask dimensions`);let t=Dt(m,h).getContext(`2d`);if(!t)throw Error(`Face warp mask decoder unavailable`);t.drawImage(e,0,0),p=new Uint8Array(t.getImageData(0,0,m,h).data)}finally{e.close()}}let g=new u(p,m,h);return g.minFilter=g.magFilter=L,g.generateMipmaps=!1,g.flipY=!1,g.colorSpace=``,g.needsUpdate=!0,g.userData.sparkCompiledWarpMask={version:r,id:s,file:l,sha256:d.sha256,width:m,height:h},g}var Ca=e=>e===1?`float`:`vec`+e,wa=e=>Number.isInteger(e)&&Math.abs(e)<0x56bc75e2d63100000?e.toFixed(1):String(e),Ta={add:`+`,sub:`-`,mul:`*`,div:`/`},Ea=`
float sdfRectangle(vec2 p, vec2 halfSize) {
  vec2 d=abs(p)-halfSize;
  return min(max(d.x,d.y),0.0)+length(max(d,0.0));
}
float sdfEllipse(vec2 p, vec2 radius) {
  vec2 q=p/radius;
  float f=length(q);
  return (f-1.0)*f/max(length(q/radius),0.001);
}
float sdfPolygon(vec2 p,float radius,float sides) {
  float phi=3.14159265358979/sides;
  float angle=abs(mod(atan(p.y,p.x),2.0*phi)-phi);
  vec2 d=vec2(cos(angle),sin(angle))*length(p)-vec2(cos(phi),sin(phi))*radius;
  return d.y>0.0 ? length(d) : d.x;
}
vec4 compositePatch(vec4 src,vec4 dst,bool additive) {
  vec3 blend=additive ? min(src.rgb+dst.rgb,vec3(1.0)) : src.rgb;
  float alpha=src.a+dst.a*(1.0-src.a);
  vec3 sum=src.a*(1.0-dst.a)*src.rgb+src.a*dst.a*blend+(1.0-src.a)*dst.a*dst.rgb;
  return vec4(alpha>0.0 ? sum/alpha : vec3(0.0),alpha);
}`,Da=new WeakMap;function Oa(e,t,n){let r=Da.get(t);r||(r=new Map,Da.set(t,r));let i=r.get(n);if(i)return i;if(!t.package)throw Error(`Open the project with its texture folder or use a packed project.`);let a=e.packageAssets(t.package,[n])[n];if(!a)throw Error(`Missing patch image `+n);let o=new Blob([new Uint8Array(vt(a.data_hex))]);return r.set(n,o),o}var ka=class{images=[];material;needsCamera;handlesTap;handlesPinch;counters=[];pinchUniforms=[];ready;loaded=!1;disposed=!1;constructor(e,t,n,r){let i=[],a=new Map;for(let e of n.terms.filter(e=>e.op===`image`)){if(!e.sampler)throw Error(`Missing patch image sampling settings.`);let t=i.findIndex(t=>t.key===e.key&&t.sampler.every((t,n)=>t===e.sampler[n]));t<0&&(t=i.length,i.push(e)),a.set(e,t)}if(i.length>7)throw Error(`Too many image inputs for this patch material.`);let o={cameraMap:{value:null},cameraCrop:{value:new w(1,1,0,0)},cameraIsVideo:{value:!1},opacity:{value:r},screenSize:{value:new I(1,1)}},s=[];i.forEach((e,t)=>o[`im`+t]={value:null}),this.needsCamera=n.terms.some(e=>e.op===`camera`);let c=n.terms.map((e,t)=>{let r=e.args??[],i=e=>`n`+r[e],c=Ca(e.width),l=t=>n.terms[r[t]].width===e.width?i(t):c+`(`+i(t)+`)`,u;if(Object.hasOwn(Ta,e.op))u=l(0)+Ta[e.op]+l(1);else switch(e.op){case`uv`:u=`sourceUV`;break;case`screenSize`:u=`screenSize`;break;case`min`:case`max`:u=e.op+`(`+l(0)+`,`+l(1)+`)`;break;case`inverseScaleUV`:u=`(`+i(0)+`-`+i(3)+`-`+i(1)+`)/`+i(2)+`+`+i(3);break;case`sdfRectangle`:case`sdfEllipse`:case`sdfPolygon`:u=e.op+`(`+i(0)+`-`+i(1)+`,`+r.slice(2).map(e=>`n`+e).join(`,`)+`)`;break;case`option`:u=r.slice(1,-1).map((e,t)=>i(0)+`<`+wa(t+.5)+`?n`+e+`:`).join(``)+`n`+r[r.length-1];break;case`tapCounter`:case`pinch`:{let n=`gesture`+t,r={value:+(e.op===`pinch`)};o[n]=r,s.push(`uniform float `+n+`;`),e.op===`tapCounter`?this.counters.push({uniform:r,period:e.values[0]}):this.pinchUniforms.push({uniform:r,resetOnTap:e.values[0]===1}),u=n;break}case`blendNormal`:case`blendAdd`:{if(e.width===3){u=e.op===`blendNormal`?i(0):`min(`+i(0)+`+`+i(1)+`,vec3(1.0))`;break}let t=e=>n.terms[r[e]].width===3?`vec4(`+i(e)+`,1.0)`:i(e);u=`compositePatch(`+t(0)+`,`+t(1)+`,`+(e.op===`blendAdd`)+`)`;break}case`camera`:u=`readCamera(`+i(0)+`)`;break;case`image`:u=`texture2D(im`+a.get(e)+`,`+i(0)+`)`;break;case`constant`:u=c+`(`+(e.values??[]).map(wa).join(`,`)+`)`;break;case`pack`:u=c+`(`+r.map(e=>`n`+e).join(`,`)+`)`;break;case`floor`:u=`floor(`+i(0)+`)`;break;case`clamp`:u=`clamp(`+l(0)+`,`+l(1)+`,`+l(2)+`)`;break;case`swizzle`:{let t=e.key??``;if(!/^[xyzwrgba]{1,4}$/.test(t))throw Error(`Invalid channel selector`);u=n.terms[r[0]].width===1?c+`(`+i(0)+`)`:i(0)+`.`+t;break}default:throw Error(`Unsupported patch expression`)}return c+` n`+t+`=`+u+`;`});this.handlesTap=this.counters.length>0||this.pinchUniforms.some(e=>e.resetOnTap),this.handlesPinch=this.pinchUniforms.length>0,this.material=new X({name:`Spark diffuse patch`,uniforms:o,vertexShader:`varying vec2 sourceUV;void main(){sourceUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:[`varying vec2 sourceUV;uniform sampler2D cameraMap;uniform vec4 cameraCrop;uniform bool cameraIsVideo;uniform float opacity;`,`vec4 readCamera(vec2 uv){vec4 pixel=texture2D(cameraMap,uv*cameraCrop.xy+cameraCrop.zw);return cameraIsVideo?pixel:sRGBTransferOETF(pixel);}`,`uniform vec2 screenSize;`,...s,...n.terms.some(e=>e.op.startsWith(`sdf`)||e.op.startsWith(`blend`))?[Ea]:[],...i.map((e,t)=>`uniform sampler2D im`+t+`;`),`void main(){`,...c,`gl_FragColor=vec4(n`+n.output+`.rgb,n`+n.output+`.a*opacity);`,`}`].join(`
`),depthTest:!1,depthWrite:!1,transparent:!0,side:2,toneMapped:!1}),this.ready=Promise.all(i.map(async(n,r)=>{let i=await createImageBitmap(Oa(e,t,n.key),{imageOrientation:`none`,premultiplyAlpha:`none`,colorSpaceConversion:`none`});if(this.disposed){i.close();return}let a=new H(i);a.flipY=!1,a.colorSpace=``;let[s,c,l]=n.sampler,u=[Ke,Ae,De];a.wrapS=u[c],a.wrapT=u[l],a.magFilter=s===0?je:L,a.minFilter=[je,L,pe,ue][s],a.generateMipmaps=s>=2,a.needsUpdate=!0,this.images.push(a),o[`im`+r].value=a})).then(()=>{this.loaded=!this.disposed})}setCamera(e){this.material.uniforms.cameraMap.value=e,this.material.uniforms.cameraIsVideo.value=e instanceof Xe,e&&this.material.uniforms.cameraCrop.value.set(e.repeat.x,e.repeat.y,e.offset.x,e.offset.y)}setSize(e,t){this.material.uniforms.screenSize.value.set(e,t)}tap(){for(let{uniform:e,period:t}of this.counters)e.value=(e.value+1)%t;for(let{uniform:e,resetOnTap:t}of this.pinchUniforms)t&&(e.value=1)}pinch(e){if(Number.isFinite(e)&&e>0)for(let{uniform:t}of this.pinchUniforms){let n=t.value*e;n>0&&Number.isFinite(Math.fround(n))&&(t.value=n)}}restart(){for(let{uniform:e}of this.counters)e.value=0;for(let{uniform:e}of this.pinchUniforms)e.value=1}dispose(){this.disposed=!0,this.loaded=!1;for(let e of this.images)e.dispose(),e.image.close();this.images=[],this.material.dispose()}};function Aa(){let e=new Uint8Array(16384);for(let t=0;t<64;t++)for(let n=0;n<64;n++){let r=4*(64*t+n),i=(n>>>2)+(t>>>2)&1;e[r]=i?234:60,e[r+1]=i?234:62,e[r+2]=i?234:63,e[r+3]=255}return e}var ja=`
varying vec2 sparkFallbackUV;
void main(){
  sparkFallbackUV=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`,Ma=`
uniform sampler2D diffuseTexture;
uniform bool hasTextureCoordinate;
varying vec2 sparkFallbackUV;
void main(){
  gl_FragColor=hasTextureCoordinate?texture2D(diffuseTexture,sparkFallbackUV):vec4(1.0);
}`;function Na(){let e=new u(Aa(),64,64,j,x);return e.minFilter=je,e.magFilter=je,e.wrapS=e.wrapT=Ae,e.generateMipmaps=!1,e.colorSpace=``,e.flipY=!1,e.premultiplyAlpha=!1,e.name=`Spark preserved fallback checkerboard`,e.needsUpdate=!0,e}function Pa(e,t){let n=new X({name:`Recovered Spark fallback surface`,uniforms:{diffuseTexture:{value:e},hasTextureCoordinate:{value:t}},vertexShader:ja,fragmentShader:Ma,side:2,depthTest:!0,depthWrite:!0,depthFunc:3,transparent:!1,blending:0,toneMapped:!1});return n.userData.sparkFallback=!0,n}function Fa(e,t,n){if(e&&typeof e==`object`){let n=e;if(n.modelName!==`dimen`)return NaN;t=n.unit,e=n.value??0}return typeof e!=`number`||!Number.isFinite(e)?NaN:t===`percent`?e*n/100:t===`px`||e===0?e:NaN}function Ia(e,t){let n=e.width,r=e.height;if(e.renderMode!==`screenSpace`||typeof n!=`number`||typeof r!=`number`||![n,r].every(e=>Number.isFinite(e)&&e>0))throw Error(`Compiled canvas space or dimensions are unavailable.`);if(t.horizontalAlignment!==`center`||t.verticalAlignment!==`center`||t.scalingOption!==`ignore`||[e,t].some(e=>e.renderPass!==`mainScene`||Array.isArray(e.renderPassIdentifiers)&&e.renderPassIdentifiers.length))throw Error(`Compiled rectangle alignment or render pass is unavailable.`);let i=Fa(t.width,t.widthUnit,n),a=Fa(t.height,t.heightUnit,r),o=Fa(t.xOffset??0,`px`,n),s=-Fa(t.yOffset??0,`px`,r);if(![i,a,o,s].every(Number.isFinite)||i<0||a<0)throw Error(`Compiled rectangle dimensions are unavailable.`);for(let e of[`marginBottom`,`marginEnd`,`marginStart`,`marginTop`])if(Fa(t[e]??0,`px`,n)!==0)throw Error(`Compiled rectangle margins are unavailable.`);return{width:i,height:a,x:o,y:s,canvasWidth:n,canvasHeight:r}}function La(e,t){if(!e||typeof e!=`object`)return NaN;let n=e;return n.unit?.multiplier!==1||typeof n.value!=`number`||!Number.isFinite(n.value)?NaN:n.unit.unitBase===10?n.value:n.unit.unitBase===20?t*n.value/100:NaN}function Ra(e,t,n){return La(e[t],n)}function za(e,t){if(![0,`camera_space`].includes(e.spaceMode)||![0,`full_screen`].includes(e.sizingMode))throw Error(`Canvas space or sizing mode is unavailable.`);if(![1,`center`].includes(t.horizontalAlignment)||![1,`center`].includes(t.verticalAlignment))throw Error(`This rectangle uses a different alignment mode.`);let n=e.width,r=e.height;if(typeof n!=`number`||typeof r!=`number`||!Number.isFinite(n)||!Number.isFinite(r)||n<=0||r<=0)throw Error(`Canvas size is unavailable.`);let i=t.usesFlexibleWidth&&t.width?.unit?.unitBase!==20?n:La(t.width,n),a=t.usesFlexibleHeight&&t.height?.unit?.unitBase!==20?r:La(t.height,r),o=La(t.positionX,n),s=La(t.positionY,r);if(![i,a,o,s].every(Number.isFinite)||i<0||a<0)throw Error(`Rectangle uses an unsupported size unit.`);let c=t.pinnedLeft===!0,l=t.pinnedRight===!0,u=t.pinnedTop===!0,d=t.pinnedBottom===!0;if(c&&l||u&&d)throw Error(`Opposing rectangle pins are unavailable.`);let f=c?-n/2+i/2+Ra(t,`pinnedLeftValue`,n)+o:l?n/2-i/2-Ra(t,`pinnedRightValue`,n)+o:o,p=u?r/2-a/2-Ra(t,`pinnedTopValue`,r)-s:d?-r/2+a/2+Ra(t,`pinnedBottomValue`,r)-s:-s;if(!Number.isFinite(f)||!Number.isFinite(p))throw Error(`Rectangle pin offset is unavailable.`);return{canvasWidth:n,canvasHeight:r,width:i,height:a,x:f,y:p}}var Ba=e=>!!e&&typeof e==`object`&&!Array.isArray(e),Va=e=>Ba(e)&&typeof e.componentIdentifier==`string`&&typeof e.portName==`string`,Ha={binaryScalarAddOperator:`add`,binaryScalarSubOperator:`sub`,binaryScalarMulOperator:`mul`,binaryScalarDivOperator:`div`,mathMin:`min`,mathMax:`max`},Ua=class{components=new Map;sinks=new Map;cameras=new Set;constructor(e){let t=[e];for(;t.length;){let e=t.pop();if(!Ba(e))continue;if(Array.isArray(e.children))for(let n of e.children)t.push(n);if(typeof e.identifier!=`string`||(e.modelName===`cameraTexture`&&this.cameras.add(e.identifier),e.modelName!==`component`||typeof e.type!=`string`))continue;let n=e.identifier;if(this.components.has(n))throw Error(`Duplicate patch identifier.`);let r=JSON.parse(typeof e.parameters==`string`?e.parameters:`{}`);if(!Ba(r))throw Error(`Invalid patch parameters.`);let i=new Map;for(let t of Array.isArray(e.inputs)?e.inputs:[])if(Ba(t)&&typeof t.name==`string`&&Va(t.connection)){if(i.has(t.name))throw Error(`Ambiguous patch input.`);i.set(t.name,t.connection)}let a={id:n,type:e.type,params:r,inputs:i};if(this.components.set(n,a),a.type===`builtin.shaders.diffuseTextureSlot`&&r.textureSlotName===`diffuseTexture`&&typeof r.materialId==`string`){let e=this.sinks.get(r.materialId)??[];e.push(a),this.sinks.set(r.materialId,e)}}}material(e){let t=this.sinks.get(e);if(t?.length!==1)throw Error(`A single compiled diffuse patch connection is required.`);let n=[],r=new Map,i=new Map,a=new Set,o=(e,t,i=[],a,o)=>{let s={op:e,width:t,args:i,values:a,key:o},c=JSON.stringify(s),l=r.get(c);if(l!==void 0)return l;if(n.length>=1024)throw Error(`Screen patch exceeds the shader instruction budget.`);return n.push(s),r.set(c,n.length-1),n.length-1},s=(e,t)=>{let n=e.inputs.get(t);if(!n)throw Error(`Missing `+t+` on `+e.type+`.`);return n},c=e=>{let t=this.components.get(e.componentIdentifier);if(!t)throw Error(`Missing connected patch.`);return t},l=(e,t)=>{let n=Array.isArray(e)?e:[e];if(n.length!==t||!n.every(e=>typeof e==`number`&&Number.isFinite(Math.fround(e))))throw Error(`Invalid patch constant.`);return o(`constant`,t,[],n)},u=(e,t)=>{if(n[e].width!==t)throw Error(`Incompatible patch input dimensions.`);return e},d=(e,t,n)=>c(e).type===`builtin.`+t&&e.portName===n,f=e=>{if(!d(e,`tapGesture`,`event`))return!1;let t=s(c(e),`enabled`);return d(t,`constantBoolSignal`,`signal`)&&[!0,`true`].includes(c(t).params.value)},p=0,m=(e,t)=>{let r=c(e),h=e.portName,g=JSON.stringify([r.id,h,t]),_=i.get(g);if(_!==void 0)return _;if(a.has(r.id)||a.size>=192||++p>4096)throw Error(`Cyclic or oversized screen patch.`);a.add(r.id);let v=(e,n,i=t)=>{let a=m(s(r,e),i);return n===void 0?a:u(a,n)},y=e=>{if(h!==e)throw Error(`Unsupported `+r.type+` output `+h+`.`)},b=r.type.startsWith(`builtin.`)?r.type.slice(8):``,x;if(Object.hasOwn(Ha,b)){y(`result`);let e=v(`left`),t=v(`right`),r=n[e].width,i=n[t].width;if(r!==i&&r!==1&&i!==1)throw Error(`Incompatible vector operands.`);x=o(Ha[b],Math.max(r,i),[e,t])}else switch(b){case`constantScalarSignal`:case`constantVec2Signal`:case`constantVec3Signal`:case`constantVec4Signal`:y(`signal`),x=l(r.params.value,b===`constantScalarSignal`?1:Number(b[11]));break;case`shaderAttribute`:if(y(`out0`),r.params.variableId!==3)throw Error(`Screen patch uses another shader attribute.`);x=t;break;case`deviceInfo`:y(`screenSize`),x=o(`screenSize`,2);break;case`shaders.texture`:if(y(`out0`),typeof r.params.textureId!=`string`||!this.cameras.has(r.params.textureId))throw Error(`Compiled patch needs another texture source.`);x=o(`camera`,4,[t]);break;case`shaders.vectorSwizzler`:{y(`out0`);let e=v(`in0`),t=s(r,`in1`),i=c(t).params.value;if(!d(t,`constantStringSignal`,`signal`)||typeof i!=`string`||!/^([xyzw]{1,4}|[rgba]{1,4})$/.test(i)||[...i].some(t=>Math.max(`xyzw`.indexOf(t),`rgba`.indexOf(t))>=n[e].width))throw Error(`Unsupported channel selection.`);x=o(`swizzle`,i.length,[e],void 0,i);break}case`2DPointPack`:y(`point`),x=o(`pack`,2,[v(`x`,1),v(`y`,1)]);break;case`shaders.textureSampler`:y(`out0`),x=v(`in0`,void 0,v(`in1`,2));break;case`shaders.textureTransform`:{y(`out0`);let e=s(r,`in1`),i=c(e);if(!d(e,`2DTransformPack`,`transform`))throw Error(`Compiled texture transform is unavailable.`);let a=(e,n)=>u(m(s(i,e),t),n),l=a(`rotation`,1);if(n[l].op!==`constant`||n[l].values?.[0]!==0)throw Error(`Rotated texture transform is unavailable.`);x=v(`in0`,void 0,o(`inverseScaleUV`,2,[t,a(`translation`,2),a(`scale`,2),a(`pivot`,2)]));break}case`shaders.sdfRectangle`:case`shaders.sdfPolygon`:case`shaders.sdfEllipse`:{if(y(`out0`),b!==`shaders.sdfEllipse`&&r.params.sdfVariant!==0)throw Error(`Unsupported distance-field variant.`);let e=[t,v(`in0`,2)];b===`shaders.sdfPolygon`?e.push(v(`in1`,1),v(`in2`,1)):e.push(v(`in1`,2)),x=o(b.slice(8),1,e);break}case`counter`:{y(`count`);let e=r.params.maxCount;if(!f(s(r,`increase`))||!d(s(r,`decrease`),`triggerStub`,`signal`)||!d(s(r,`jump`),`triggerStub`,`signal`)||typeof e!=`number`||!Number.isSafeInteger(e)||e<1||e>65536)throw Error(`Compiled counter uses another trigger or range.`);x=o(`tapCounter`,1,[],[e]);break}case`pinchGesture`:{y(`scale`);let e=s(r,`enabled`),t=s(r,`reset`);if(!d(e,`constantBoolSignal`,`signal`)||![!0,`true`].includes(c(e).params.value)||!(f(t)||d(t,`triggerStub`,`signal`)))throw Error(`Pinch uses another trigger.`);x=o(`pinch`,1,[],[+!!f(t)]);break}case`optionPicker`:{y(`output`);let e=v(`option`,1),t=[];for(let e=1;r.inputs.has(`value`+e)&&e<=32;e++)t.push(v(`value`+e));if(!t.length||r.inputs.size!==t.length+1||t.some(e=>n[e].width!==n[t[0]].width)||n[e].op!==`tapCounter`||n[e].values[0]>t.length)throw Error(`Patch options or selection are unavailable.`);x=o(`option`,n[t[0]].width,[e,...t]);break}case`shaders.blend`:{y(`out0`);let e=v(`in0`),t=v(`in1`),i=r.params.mode;if(i!==0&&i!==1||[e,t].some(e=>![3,4].includes(n[e].width)))throw Error(`Compiled blend mode or color width is unavailable.`);x=o(i===0?`blendNormal`:`blendAdd`,Math.max(n[e].width,n[t].width),[e,t]);break}default:throw Error(`Unimplemented patch `+r.type+`.`)}return a.delete(r.id),i.set(g,x),x},h=m(s(t[0],`in0`),o(`uv`,2));return{terms:n,output:n[h].width===3?o(`pack`,4,[h,l(1,1)]):u(h,4)}}},Wa=class{passes=[];camera=new ge(-1,1,1,-1,0,2);checker;rows=[];byCamera=[];cameraReady=!1;visibility=[];toggled=!1;ready;issues=[];get count(){return this.rows.length}get handlesPinch(){return this.rows.some(e=>e.patch?.handlesPinch)}get handlesTap(){return this.visibility.length>0||this.rows.some(e=>e.patch?.handlesTap)}constructor(e,t,n,r){let i=[],a=new Map(e.nodes.map(e=>[e.id,e])),o=e.preview.compiled_document;if(o){let r;try{r=new Ua(JSON.parse(e.source_documents[o].original_json))}catch(e){this.issues.push(e instanceof Error?e.message:String(e))}for(let s of e.preview.nodes){if(!n||!r||s.model!==`image`||!s.parent)continue;let c=a.get(s.parent),l=a.get(s.id),u=t.get(s.id);if(c?.model!==`canvas`||l?.document!==o||!u)continue;let d=e=>{this.issues.push(s.name+` · `+(e instanceof Error?e.message:String(e)))};try{let t=JSON.parse(c.properties_json),a=JSON.parse(l.properties_json);if(s.transform.position.some(e=>e!==0)||s.transform.rotation.some(e=>e!==0)||s.transform.scale.some(e=>e!==1))throw Error(`Compiled image transform is unavailable.`);let o=e.preview.materials[a.materialIdentifier],f=o?.diffuse_texture_transform;if(!o||o.kind!==`unlit`||![`alpha`,`replace`].includes(o.blend_mode)||o.alpha_test||o.depth_test||o.depth_write||o.color.some(e=>e!==1)||o.emissive.slice(0,3).some(e=>e!==0)||o.diffuse_texture_id||Object.keys(o.image_textures??{}).length||o.omitted_features.some(e=>e!==`compiledHostShading`)||!f||f.offsetU!==0||f.offsetV!==0||f.rotation!==0||f.scaleU!==1||f.scaleV!==1)throw Error(`Compiled screen material needs another shading or depth mode.`);let p=Ia(t,a),m=new ka(n,e,r.material(a.materialIdentifier),o.opacity);m.material.transparent=o.blend_mode===`alpha`,this.addRectangle(u,p,1,1,0,m.material,m.needsCamera,m),i.push(m.ready.catch(d))}catch(e){d(e)}}this.ready=Promise.all(i).then(()=>void 0);return}let s=new Map(e.nodes.filter(e=>e.identifier).map(e=>[e.identifier,e])),c=e.patch_playback;this.issues.push(...c?.issues??[]);for(let[e,n]of Object.entries(c?.tap_visibility??{})){let r=s.get(e),i=r&&t.get(r.id);i&&(i.visible=n[0],this.visibility.push({group:i,states:n}))}for(let o of e.preview.nodes){if(o.model!==`rectangle_model`||!o.parent)continue;let l=a.get(o.parent),u=t.get(o.id);if(!u||l?.model!==`composition_model`)continue;let d=JSON.parse(l.properties_json),f=JSON.parse(a.get(o.id).properties_json),p=e=>this.issues.push(o.name+` · `+e),m;try{m=za(d,f)}catch(e){p(e instanceof Error?e.message:String(e));continue}let h=f.isMaterialIdentifierEnabled?((t,n)=>{if(typeof t!=`string`)return;let r=s.get(t);if(r||!t.toLowerCase().endsWith(n))return r;let i=t.replaceAll(`\\`,`/`),a=l.document.slice(0,l.document.lastIndexOf(`/`)+1);for(let t of[a+i,i]){let n=e.nodes.find(e=>e.document===t&&!e.pointer);if(n)return n}})(f.materialIdentifier,`.material`):void 0;if(f.isMaterialIdentifierEnabled&&h?.model!==`defaultMaterial`){p(`Referenced material requires a different shader.`);continue}let g=h?JSON.parse(h.properties_json):void 0,_=h?.identifier?c?.materials[h.identifier]:void 0;if(g&&(g.lightingEnabled!==!1||![4,5,`replace`,`alpha`].includes(g.blendMode)||g.isEmissiveTextureIdentifierEnabled||g.isMultiplyTextureIdentifierEnabled)){p(`Material requires additional shading.`);continue}let v=g?.isDiffuseTextureIdentifierEnabled&&h?s.get(g.diffuseTextureName)??St(e,h).find(e=>e.reference===g.diffuseTextureName)?.node:void 0,y=v?.model===`texture`?r?.get(v.identifier)??r?.get(g.diffuseTextureName):void 0,b=v?.model===`cameraTexture`&&s.get(JSON.parse(v.properties_json).sourceSceneObjectIdentifier)?.model===`camera`;if(y){let e=JSON.parse(v.properties_json);if(![1,`bilinear`].includes(e.filter)||e.hasOfflineMipmaps!==!1||![0,`clamp`].includes(e.uWrapMode)||![0,`clamp`].includes(e.vWrapMode)||![0,`none`].includes(e.coordMapping)||![0,1,`linear`,`srgb`].includes(e.colorEncoding)){p(`Diffuse file texture uses an unsupported sampler.`);continue}}if(!_&&g?.isDiffuseTextureIdentifierEnabled&&!y&&!b){p(g.diffuseTextureName?`Diffuse texture requires another input.`:`Diffuse texture has no connected source.`);continue}let x=typeof g?.diffuseFactor==`number`?g.diffuseFactor:typeof g?.diffuseFactor==`string`&&/^0x[0-9a-f]{8}$/i.test(g.diffuseFactor)?Number.parseInt(g.diffuseFactor.slice(2),16):void 0;if(g&&(x===void 0||![0,1,`linear`,`srgb`].includes(g.colorEncoding))){p(`Material uses a different color format.`);continue}let S=g?.diffuseTextureTransform;if((v||_)&&S&&(S.offsetU!==0||S.offsetV!==0||S.scaleU!==1||S.scaleV!==1||(S.rotation??0)!==0)){p(`Diffuse texture has a UV transform.`);continue}let C=x??4294967295,w=(C>>>24)/255*(g?.transparency??1),T=new G().setRGB((C>>>16&255)/255,(C>>>8&255)/255,(C&255)/255,g?.colorEncoding===1||g?.colorEncoding===`srgb`?ot:M),E,D;if(_){if(!n){p(`Patch runtime is unavailable.`);continue}try{D=new ka(n,e,_,g.transparency??1)}catch(e){p(e instanceof Error?e.message:String(e));continue}i.push(D.ready.catch(e=>{p(e instanceof Error?e.message:String(e))})),E=D.material}else{let e=new R({color:T,opacity:w,transparent:g?.blendMode===5||g?.blendMode===`alpha`||w<1,depthTest:!1,depthWrite:!1,side:2,toneMapped:!1});g||(this.checker??=Na(),e.map=this.checker),y&&(e.map=y),b&&this.byCamera.push(e),E=e}(xt(e,l.document,d.layerIdentifier)?.hidden||xt(e,a.get(o.id).document,f.layerIdentifier)?.hidden)&&(u.visible=!1),this.addRectangle(u,m,f.scaleX??1,f.scaleY??1,f.rotation??0,E,D?D.needsCamera:!!b,D)}this.ready=Promise.all(i).then(()=>void 0)}addRectangle(e,t,n,r,i,a,o,s){let{width:c,height:l,x:u,y:d,canvasWidth:f,canvasHeight:p}=t,m=new xe,h=new V(m,a);h.position.set(u,d,0),h.scale.set(c*n,l*r,1),h.rotation.z=i,h.renderOrder=20+this.rows.length,e.add(h);let g=new V(m,a);g.position.set(2*u/f,2*d/p,-1),g.scale.set(2*h.scale.x/f,2*h.scale.y/p,1),g.rotation.z=i,g.renderOrder=h.renderOrder;let _=this.passes.find(t=>t.order===e.renderOrder);_||(_={order:e.renderOrder,scene:new be},this.passes.push(_),this.passes.sort((e,t)=>e.order-t.order)),_.scene.add(g),this.rows.push({orbit:h,screen:g,material:a,camera:o,patch:s})}setSize(e,t){for(let n of this.rows)n.patch?.setSize(e,t)}pinch(e){for(let t of this.rows)t.patch?.pinch(e)}toggleTap(){let e=this.rows.filter(e=>e.patch?.handlesTap);if(!this.visibility.length&&!e.length)return!1;for(let t of e)t.patch.tap();this.toggled=!this.toggled;for(let{group:e,states:t}of this.visibility)e.visible=t[+!!this.toggled];return!0}restart(){this.toggled=!1;for(let e of this.rows)e.patch?.restart();for(let{group:e,states:t}of this.visibility)e.visible=t[0]}cameraImage(e){this.cameraReady=!!e;for(let t of this.rows)t.patch?.setCamera(e);for(let t of this.byCamera){if(t.map===e)continue;let n=!!t.map!=!!e;t.map=e,n&&(t.needsUpdate=!0)}}setView(e){for(let{orbit:t,screen:n,camera:r,patch:i}of this.rows){let a=(!r||this.cameraReady)&&(!i||i.loaded);t.visible=!e&&a,n.visible=a;for(let e=t.parent;e&&n.visible;e=e.parent)n.visible=e.visible}}draw(e){if(!this.rows.length)return;let t=e.autoClear;e.autoClear=!1;try{for(let t of this.passes)e.render(t.scene,this.camera)}finally{e.autoClear=t}}dispose(){for(let{orbit:e,screen:t,material:n,patch:r}of this.rows)e.removeFromParent(),t.removeFromParent(),e.geometry.dispose(),r?r.dispose():n.dispose();this.checker?.dispose(),this.rows=[],this.byCamera=[],this.passes=[]}},Ga=e=>!!e&&typeof e==`object`&&!Array.isArray(e),Ka=e=>Array.isArray(e)?e.filter(Ga):[],qa=e=>typeof e==`string`?e:``,Ja=new Map([[`tap_to_play`,`Tap to play`],[`tap_to_start`,`Tap to start`],[`tap_try_on`,`Tap to try on`]]);function Ya(e){let t=new Map;for(let n of e){let e=qa(n.identifier);if(!e||t.has(e))throw Error(`Ambiguous patch identifier`);t.set(e,n)}return t}function Xa(e){let t=Ka(e.children).filter(e=>e.modelName===`components`);if(t.length!==1)return;let n=Ya(Ka(t[0].children)),r=(e,t)=>{let n=Ka(e.inputs).filter(e=>e.name===t);if(n.length>1)throw Error(`Ambiguous input`);let r=n[0]?.connection;if(Ga(r))return{id:qa(r.componentIdentifier),port:qa(r.portName)}};return{nodes:n,input:r,compiled:!0,kind:e=>qa(e.type),value:(e,t,i)=>{let a=r(e,t);if(!a||a.port!==`signal`)return;let o=n.get(a.id);if(o?.type!==(i===`bool`?`builtin.constantBoolSignal`:`builtin.constantStringSignal`))return;let s=JSON.parse(qa(o.parameters)).value;if(i===`string`)return s;if(s===!0||s===`true`)return!0;if(s===!1||s===`false`)return!1}}}function Za(e){let t=Ka(e.graphs);if(t.length!==1||!Array.isArray(t[0].subpatches))return;let n=new Set(t[0].subpatches),r=Ya(Ka(e.patches).filter(e=>n.has(e.identifier))),i=new Map;for(let t of Ka(e.connections)){let e=JSON.stringify([t.toPatch,t.toPort]);if(i.has(e))return;i.set(e,{id:qa(t.fromPatch),port:qa(t.fromPort)})}let a=(e,t)=>i.get(JSON.stringify([e.identifier,t]));return{nodes:r,input:a,compiled:!1,kind:e=>qa(e.templateId),value:(e,t,n)=>{if(a(e,t))return;let r=Ka(e.values).filter(e=>e.port===t);if(r.length===0&&e.templateId===`builtin.tapGesture`&&t===`1`)return!0;let i=r[0]?.value;if(r.length===1&&Ga(i)&&i.t===n)return i.v}}}function Qa(e){let t=e.preview.compiled_document??e.package?.root_document??e.nodes.find(e=>e.model===`document`&&!e.pointer)?.document;if(!t)return;let n=`"builtin.conditionalInstructionComponent"`;if(e.preview.compiled_document){if(!e.source_documents[t]?.original_json.includes(n))return}else if(!e.nodes.some(e=>e.model===`template_patch_model`&&e.properties_json.includes(n)))return;let r=t=>{let n=e.source_documents[t];if(!n)return;let r=JSON.parse(n.original_json);for(let n of e.edits)n.document===t&&!n.pointer&&Object.assign(r,JSON.parse(n.properties_json));return r},i=r(t);if(!i)return;if(e.preview.compiled_document)return Xa(i);let a=i.visual_programming;if(Ga(a)&&typeof a.sectionFileLocation==`string`){let e=a.sectionFileLocation.replaceAll(`\\`,`/`);a=r(t.slice(0,t.lastIndexOf(`/`)+1)+e)?.visual_programming}if(Ga(a))return Za(a)}var $a=class e{label;invert;action;on=!1;constructor(e,t,n){this.label=e,this.invert=t,this.action=n}get visible(){return this.invert?!this.on:this.on}reset(){this.on=!1}tap(){this.action===`flip`&&(this.on=!this.on),this.action===`on`&&(this.on=!0),this.action===`off`&&(this.on=!1)}static from(t){try{let n=Qa(t);if(!n)return;let r=n.compiled,i=[...n.nodes.values()].filter(e=>n.kind(e)===`builtin.conditionalInstructionComponent`);if(i.length!==1)return;let a=i[0],o=Ja.get(qa(n.value(a,r?`option`:`2`,`string`)));if(!o)return;let s=n.input(a,r?`show`:`1`),c=!1,l=new Set;for(;s;){if(l.has(s.id))return;l.add(s.id);let t=n.nodes.get(s.id);if(!t)return;if(n.kind(t)===`builtin.negation`&&s.port===(r?`notSignal`:`100`)){c=!c,s=n.input(t,r?`signal`:`1`);continue}if(n.kind(t)!==`builtin.toggle`||s.port!==(r?`state`:`100`))return;let i=r?[`trigger`,`turnon`,`turnoff`]:[`1`,`2`,`3`],a=[`flip`,`on`,`off`],u=`none`;for(let[e,o]of i.entries()){let i=n.input(t,o);if(!i&&!r)continue;let s=i&&n.nodes.get(i.id);if(!i||!s)return;if(r&&n.kind(s)===`builtin.triggerStub`&&i.port===`signal`)continue;if(n.kind(s)!==`builtin.tapGesture`||i.port!==(r?`event`:`100`))return;let c=n.value(s,r?`enabled`:`1`,`bool`);if(typeof c!=`boolean`)return;if(c){if(u!==`none`)return;u=a[e]}}return new e(o,c,u)}}catch{}}},eo=class{element=document.createElement(`span`);project;instruction;presented=!1;constructor(){this.element.className=`spark-instruction`,this.element.setAttribute(`role`,`status`),this.element.hidden=!0}setPresentation(e){this.presented=e,this.render()}load(e){this.presented&&this.project!==e&&(this.project=e,this.instruction=$a.from(e),this.render())}tap(){return this.instruction?(this.instruction.tap(),this.render(),!0):!1}reset(){this.instruction?.reset(),this.render()}render(){this.element.hidden=!this.presented||!this.instruction?.visible,this.element.textContent=this.instruction?.label??``}},to=`/sparkle/assets/warhead-shell-base-d5qqvxh-.png`,no=`/sparkle/assets/warhead-shell-normal-drsxk-30.png`;async function ro(e){if(e.source_sha256!==`a212cc05a668a13946d41f26eb4229bbe4722e0b7767bcbcae6e018612227406`)return null;let t=e.preview.materials[`metallicRoughnessPbrMaterial:862245-5c728855-0bb0-492c-93c6-9a5562ab7ec0`],n=t&&e.nodes.find(e=>e.id===t.source_node_id);if(!n)return null;let r=JSON.parse(n.properties_json);if(!r.isBaseColorTextureIdentifierEnabled||r.baseColorTextureName!==`texture:862243-5c728855-0bb0-492c-93c6-9a5562ab7ec0`)return null;let i=await new s().loadAsync(to);i.flipY=!1,i.colorSpace=M,i.minFilter=i.magFilter=L,i.generateMipmaps=!1;let a,o=r.normalTextureScale;return r.isNormalTextureIdentifierEnabled&&r.normalTextureName===`texture:862300-5c728855-0bb0-492c-93c6-9a5562ab7ec0`&&Number.isFinite(o)&&(a=await new s().loadAsync(no),a.flipY=!1,a.colorSpace=``,a.premultiplyAlpha=!1,a.minFilter=a.magFilter=L,a.generateMipmaps=!1),{material:n.id,texture:i,normalMap:a,normalScale:o}}var io=`
vec2 sparkFacePaintCameraUv(mat4 modelVideo,vec4 basePosition,vec2 videoScale){
 vec4 p=modelVideo*basePosition;
 return (p.xy/p.w)*videoScale*0.5+0.5;
}
vec4 sparkFacePaintColor(vec4 cameraValue,vec4 diffuseValue,vec3 controls){
 float backgroundLuma=dot(cameraValue.rgb,vec3(0.299,0.587,0.114));
 float backgroundEffect=controls.x*mix(controls.z,backgroundLuma,controls.y);
 return vec4(diffuseValue.rgb*backgroundEffect,diffuseValue.a);
}
`;function ao(e,t){if(!Number.isInteger(e)||e<-2147483648||e>2147483647||typeof t!=`boolean`)throw Error(`Invalid native blend request`);switch(e){case 0:return[15,4,t?1:4,1,1,0,0,0,1];case 1:return[15,4,t?1:4,1,1,2,2,0,1];case 2:return[15,6,t?1:6,5,5,0,0,0,1];case 3:return[15,1,1,3,t?5:3,0,0,0,1];case 4:return[15,1,1,0,0,0,0,0,0];case 6:return[15,1,1,5,5,0,0,0,1];default:return[15,4,t?1:4,5,5,0,0,0,1]}}function oo(e,t){let n=ao(e,t),r=[200,201,202,203,204,205,208],i=[100,101,102];return{transparent:!!n[8],blending:n[8]?5:0,blendSrc:r[n[1]],blendSrcAlpha:r[n[2]],blendDst:r[n[3]],blendDstAlpha:r[n[4]],blendEquation:i[n[5]],blendEquationAlpha:i[n[6]],premultipliedAlpha:e===2||e===3||e===6}}function so(e){let t={add:0,subtract:1,multiply:2,screen:3,replace:4,alpha:5,associative_alpha:6,associativeAlpha:6};if(!Object.hasOwn(t,e))throw Error(`Unsupported source blend mode: ${e}`);return t[e]}function co(e,t){return oo(so(e),t)}var lo=`/sparkle/assets/warhead-makeup-color-mask-cjpxixdk.png`,uo=`/sparkle/assets/warhead-makeup-lighting-dwuzmk7f.png`,fo=`/sparkle/assets/warhead-makeup-ambient-occlusion-bltvw-hq.png`,po=`/sparkle/assets/warhead-makeup-environment-cuiexm-z.png`,mo=`
uniform mat4 paintVideoProjection;
uniform vec2 paintVideoScale;
varying vec2 paintCameraUv,paintDiffuseUv;
varying vec3 paintMakeupEnvironmentNormal;
${io}
void main(){
 vec4 base=vec4(position,1.0);
 paintCameraUv=sparkFacePaintCameraUv(paintVideoProjection*modelMatrix,base,paintVideoScale);
 paintDiffuseUv=uv;
 paintMakeupEnvironmentNormal=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*base;
}`,ho=`
uniform sampler2D paintCameraTexture,paintDiffuseTexture,paintAmbientOcclusionTexture;
uniform sampler2D paintMakeupLightingTexture,paintMakeupEnvironmentTexture;
uniform vec4 paintEyelinerColor,paintEyeshadowColor,paintLipsColor;
uniform float paintEyelinerOpacity,paintEyeshadowOpacity,paintLipsOpacity;
uniform float paintMakeupLightness,paintMakeupSaturation;
uniform float paintMakeupLightSensitivity,paintMakeupSpecularThreshold,paintMakeupSpecularIntensity;
uniform float paintMakeupReflectivity;
uniform vec3 paintControls;
uniform float paintOpacity,paintAlphaTest;
uniform bool paintActive;
varying vec2 paintCameraUv,paintDiffuseUv;
varying vec3 paintMakeupEnvironmentNormal;
${io}
vec4 sparkMakeupColor(vec3 mask){
 // Source graph: mask.rgb * [lips, eyeliner, shadow] opacity, Sum Normalize,
 // then a color-weighted sum. Alpha is the independently clamped raw weight sum.
 vec3 weights=mask*vec3(paintLipsOpacity,paintEyelinerOpacity,paintEyeshadowOpacity);
 float weightSum=weights.r+weights.g+weights.b;
 vec3 normalizedWeights=weights/max(weightSum,0.01);
 vec3 rgb=paintLipsColor.rgb*normalizedWeights.r
        +paintEyelinerColor.rgb*normalizedWeights.g
        +paintEyeshadowColor.rgb*normalizedWeights.b;
 // The authored Makeup Shader adds Lightness * 0.6 before its Saturation group.
 rgb+=vec3(paintMakeupLightness*0.6);
 float luma=dot(rgb,vec3(0.2989,0.587,0.114));
 rgb+=(rgb-vec3(luma))*paintMakeupSaturation;
 return vec4(rgb,min(weightSum,1.0));
}
float sparkMakeupSrgbToLinear(float value){
 // Authored RGB_To_XYZ graph: low branch x*0.0773993808; high branch
 // ((x+0.055)*0.9478672986)^2. The source graph uses an explicit square.
 if(value<0.04045)return value*0.0773993808;
 float shifted=(value+0.055)*0.9478672986;
 return shifted*shifted;
}
float sparkMakeupLinearToSrgb(float value){
 // XYZ_To_RGB node 134207 scales its XYZ input by .01 BEFORE matrix node
 // 134027. That matrix output feeds sqrt node 248770 directly. LabToRgb
 // already applies the XYZ scale below; applying it here again darkens lips.
 if(value<0.0031308)return value*12.92;
 return 1.055*sqrt(value)-0.055;
}
float sparkMakeupLabForward(float value){
 if(value>0.00886)return pow(value,0.3333333333);
 return value*7.787+0.13793103396892548;
}
float sparkMakeupLabInverse(float value){
 if(value>0.206897)return value*value*value;
 return value*0.1284191601-0.017712855711579323;
}
vec3 sparkMakeupRgbToLab(vec3 rgb){
 vec3 linearRgb=vec3(sparkMakeupSrgbToLinear(rgb.r),sparkMakeupSrgbToLinear(rgb.g),sparkMakeupSrgbToLinear(rgb.b));
 vec3 xyz=mat3(
  0.4124564,0.2126729,0.0193339,
  0.3575761,0.7151522,0.119192,
  0.1804375,0.072175,0.9503041
 )*linearRgb*100.0;
 vec3 relative=xyz*vec3(0.0105211106,0.01,0.0091841702);
 vec3 f=vec3(sparkMakeupLabForward(relative.r),sparkMakeupLabForward(relative.g),sparkMakeupLabForward(relative.b));
 return vec3(116.0*f.y-16.0,500.0*(f.x-f.y),200.0*(f.y-f.z));
}
vec3 sparkMakeupLabToRgb(vec3 lab){
 float fy=(lab.x+16.0)*0.008620689623057842;
 vec3 f=vec3(fy+lab.y*0.002,fy,fy-lab.z*0.005);
 vec3 xyz=vec3(
  sparkMakeupLabInverse(f.x)*95.047,
  sparkMakeupLabInverse(f.y)*100.0,
  sparkMakeupLabInverse(f.z)*108.883
 )*0.01;
 vec3 linearRgb=mat3(
  3.2404542,-0.969266,0.0556434,
  -1.5371585,1.8760108,-0.2040259,
  -0.4985314,0.041556,1.0572252
 )*xyz;
 return vec3(sparkMakeupLinearToSrgb(linearRgb.r),sparkMakeupLinearToSrgb(linearRgb.g),sparkMakeupLinearToSrgb(linearRgb.b));
}
float sparkMakeupFaceLuma(vec3 faceColor){
 float luma=dot(faceColor,vec3(0.2989,0.587,0.114));
 // Authored root nodes: luma * 0.7, then + 0.3, then smoothstep(0,1.3).
 return smoothstep(0.0,1.3,luma*0.7+0.3);
}
float sparkMakeupLevels(float value,float minimum,float maximum){
 // builtin.mathFromRange is the inverse of mathToRange, followed by Clamp.
 return clamp((value-minimum)/(maximum-minimum),0.0,1.0);
}
float sparkMakeupSpecularPower(float channel){
 // Root To Range 125869 maps the lighting map's green channel from 6 to 1
 // before passing it to Lighting / Smoother Highlight's Power node.
 return mix(6.0,1.0,channel);
}
vec2 sparkMakeupEquirectMap(vec3 direction){
 vec3 n=normalize(direction);
 // Source graph unpacks x/y/z, computes atan2(z,x), then (PI-angle)/(2PI)
 // and acos(y)/PI. This preserves its y-up equirectangular orientation.
 float longitude=atan(n.z,n.x);
 return vec2((3.1415926536-longitude)/6.2831853072,acos(clamp(n.y,-1.0,1.0))/3.1415926536);
}
void main(){
 vec3 mask=texture2D(paintDiffuseTexture,paintDiffuseUv).rgb;
 vec4 diffuse=sparkMakeupColor(mask);
 vec4 cameraValue=paintActive?texture2D(paintCameraTexture,paintCameraUv):vec4(0.5,0.5,0.5,1.0);
 float faceLuma=sparkMakeupFaceLuma(cameraValue.rgb);
 float screenLevel=sparkMakeupLevels(faceLuma,0.3137254902,0.8235294118);
 float multiplyLevel=sparkMakeupLevels(faceLuma,0.2196078431,0.5215686275);
 // Source graph: Levels -> H1 Screen (alpha .5) -> H2 Multiply (alpha .5).
 vec3 screenColor=1.0-(1.0-diffuse.rgb)*(1.0-vec3(screenLevel));
 diffuse.rgb=mix(diffuse.rgb,screenColor,0.5);
 diffuse.rgb=mix(diffuse.rgb,diffuse.rgb*vec3(multiplyLevel),0.5);
 // AO's red-channel multiply follows both face-luma blend groups.
 diffuse.rgb*=texture2D(paintAmbientOcclusionTexture,paintDiffuseUv).r;
 // The source Lighting group operates in Lab. The three linear map channels
 // drive area, specular power, and shine alpha respectively.
 vec3 light=texture2D(paintMakeupLightingTexture,paintDiffuseUv).rgb;
 vec3 lab=sparkMakeupRgbToLab(diffuse.rgb);
 float shinePower=pow(max(faceLuma,0.0),paintMakeupLightSensitivity)*light.b;
 float shineExponent=mix(1.0,6.0,shinePower);
 float halfLightness=lab.x*0.5;
 float shineLightness=halfLightness+pow(max(halfLightness,0.0),shineExponent);
 float glossLightness=smoothstep(0.0,100.0,shineLightness)*100.0;
 float specularGate=smoothstep(paintMakeupSpecularThreshold-0.01,paintMakeupSpecularThreshold+0.01,faceLuma);
 float specular= max(specularGate,0.1)*pow(max(faceLuma,0.0),sparkMakeupSpecularPower(light.g))*paintMakeupSpecularIntensity*light.r*500.0;
 lab.x=glossLightness+specular;
 diffuse.rgb=sparkMakeupLabToRgb(lab);
 // ShaderUniform enum 6 is NORMAL_MATRIX; ShaderAttribute enum 1 is NORMAL.
 vec3 environment=texture2D(paintMakeupEnvironmentTexture,sparkMakeupEquirectMap(paintMakeupEnvironmentNormal)).rgb;
 vec3 reflectedColor=diffuse.rgb*0.85+environment*(light.b*paintMakeupReflectivity);
 diffuse.rgb=mix(diffuse.rgb,reflectedColor,min(paintMakeupReflectivity,1.0));
 vec4 color=sparkFacePaintColor(cameraValue,diffuse,paintControls);
 gl_FragColor=vec4(color.rgb,color.a*paintOpacity);
 if(gl_FragColor.a<paintAlphaTest)discard;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;function go(e,t,n){let r=t=>{let n=e.nodes.find(e=>e.identifier===`block_port_model:`+t+`-c57763f4-bed7-4889-be29-7430fc89d04b`);if(n)try{return JSON.parse(n.properties_json).customValue?.value}catch{return}},i=r(t),a=r(n);if(Array.isArray(i)&&i.length===4&&i.every(Number.isFinite)&&typeof a==`number`&&Number.isFinite(a))return{color:i,opacity:a}}function _o(e,t){let n=e.nodes.find(e=>e.identifier===`block_port_model:`+t+`-c57763f4-bed7-4889-be29-7430fc89d04b`);if(n)try{let e=JSON.parse(n.properties_json).customValue?.value;return typeof e==`number`&&Number.isFinite(e)?e:void 0}catch{return}}async function vo(e,t){let n=await fetch(e);if(!n.ok)throw Error(`Warhead ${t} map could not be loaded.`);let r=await createImageBitmap(await n.blob(),{imageOrientation:`none`,premultiplyAlpha:`none`,colorSpaceConversion:`none`});if(!Number.isInteger(r.width)||!Number.isInteger(r.height)||r.width<1||r.height<1)throw r.close(),Error(`Warhead ${t} map has invalid dimensions.`);let i=new H(r);return i.name=t,i.addEventListener(`dispose`,()=>r.close()),i.colorSpace=M,i.flipY=!1,i.wrapS=Ke,i.wrapT=Ke,i.minFilter=L,i.magFilter=L,i.generateMipmaps=!1,i.needsUpdate=!0,i}async function yo(e,t,n){if(e.source_sha256!==`a212cc05a668a13946d41f26eb4229bbe4722e0b7767bcbcae6e018612227406`||t!==`facemeshMakeup`)return null;let r=go(e,`232485`,`232495`),i=go(e,`232505`,`232515`),a=go(e,`232525`,`232535`),o=_o(e,`299351`),s=_o(e,`299361`),c=_o(e,`232545`),l=_o(e,`232555`),u=_o(e,`299331`),d=_o(e,`299341`);if(!r||!i||!a||o===void 0||s===void 0||c===void 0||l===void 0||u===void 0||d===void 0||typeof document>`u`)return null;let f=await vo(lo,`makeup color mask`),p,m,h;try{p=await vo(uo,`makeup lighting`),m=await vo(fo,`ambient occlusion`),h=await vo(po,`makeup environment`);let e=n.facePaintUniforms({paint_brightness:1,background_influence:1}).controls;if(e.length!==3||e.some(e=>!Number.isFinite(e)))throw Error(`Warhead face-paint controls could not be resolved.`);let t=new X({name:`Warhead authored makeup (graph-derived lighting and reflection candidate)`,vertexShader:mo,fragmentShader:ho,uniforms:{paintVideoProjection:{value:new J},paintVideoScale:{value:new I(1,1)},paintCameraTexture:{value:null},paintDiffuseTexture:{value:f},paintAmbientOcclusionTexture:{value:m},paintMakeupLightingTexture:{value:p},paintMakeupEnvironmentTexture:{value:h},paintEyelinerColor:{value:new w(...r.color)},paintEyeshadowColor:{value:new w(...i.color)},paintLipsColor:{value:new w(...a.color)},paintEyelinerOpacity:{value:r.opacity},paintEyeshadowOpacity:{value:i.opacity},paintLipsOpacity:{value:a.opacity},paintMakeupLightness:{value:o},paintMakeupSaturation:{value:s},paintMakeupLightSensitivity:{value:c},paintMakeupSpecularThreshold:{value:l},paintMakeupSpecularIntensity:{value:u},paintMakeupReflectivity:{value:d},paintControls:{value:new _(e[0],e[1],e[2])},paintOpacity:{value:1},paintAlphaTest:{value:0},paintActive:{value:!1}},...oo(5,!0),side:0,depthTest:!0,depthWrite:!1,toneMapped:!1});return t.userData.sparkMaterialFamily=`warheadColorPaint`,t.userData.sparkMakeupDiffuseTexture=f,t.userData.sparkMakeupLightingTexture=p,t.userData.sparkMakeupAmbientOcclusionTexture=m,t.userData.sparkMakeupEnvironmentTexture=h,t.addEventListener(`dispose`,()=>{f.dispose(),p?.dispose(),m?.dispose(),h?.dispose()}),t}catch(e){throw f.dispose(),p?.dispose(),m?.dispose(),h?.dispose(),e}}var bo=new Set([`0f96f7bf46d5275e58eccc79d71cc55a7bb9d289f4cab39e1a314ffdc536b2e7`,`4afd96d2e2df36bb4b893a5f973179428172402620172d0140b92649ba5f2662`]);function xo(e){return e.versions.length===1&&e.versions[0]===150&&bo.has(e.source_documents[`main.json`]?.original_sha256??``)}var So=new Set([`2993cfcd33e442cdc2d662a47321879f78407f2d15e4140c3492b5ebbd3882fb`,`8c6292ab8c7cf631a1e320f2241aefa8e9bb90ffbcaff70abf6200663d46bf3d`,`f1a9d14140b44a4af62d22bfb44fc30e7084aa1a2fede65700abb251660dadd6`]);function Co(e){return e.versions.length===1&&e.versions[0]===135&&So.has(e.source_documents[`main.json`]?.original_sha256??``)}function wo(e){if(e.positions.length!==3879||!e.positions.every(Number.isFinite)||e.matrix.length!==16||!e.matrix.every(Number.isFinite))throw Error(`Invalid tracked face geometry`);if(e.eyes&&(e.eyes.schema!==`spark-revival.tracked-eyes.v1`||[e.eyes.left,e.eyes.right].some(e=>!Array.isArray(e)||e.length!==3||!e.every(Number.isFinite))))throw Error(`Invalid tracked eye centers`);let t=e.eyes?.rotation;if(t!==void 0&&(!t||[`left`,`right`].some(e=>{let n=t[e];return!Array.isArray(n)||n.length!==4||!n.every(Number.isFinite)||Math.abs(Math.hypot(...n)-1)>1e-4})))throw Error(`Invalid tracked eye rotation`);let n=e.eyes?.imageIris;if(n!==void 0&&(!n||typeof n.available!=`boolean`||!Array.isArray(n.eyes)||n.eyes.length!==2||n.eyes.some(e=>!Array.isArray(e)||e.length!==3||!e.every(Number.isFinite))))throw Error(`Invalid tracked iris observations`)}function To(e,t){wo(t);let n=e.map(e=>{let n=e.deform?e.deform(t.positions):t.positions;if(n.length!==3879||!n.every(Number.isFinite))throw Error(`Invalid authored face deformation`);return n}),r=new Map,i=new Set;for(let a=0;a<e.length;a++){let o=e[a],s=n[a];if(o.mesh.geometry===o.neutral){let e=o.neutral.getAttribute(`normal`);if(!e||e.itemSize!==3||e.count<1293)throw Error(`Preserved face normals missing`);let n=o.deform?`deformed:`+a:`neutral:`+o.neutral.uuid,i=r.get(n);if(!i){let a=o.neutral.clone();a.userData={...o.neutral.userData,preservedAsset:!1};let c=new Float32Array(s),l=new Se(c,3).setUsage(k);a.setAttribute(`position`,l),a.setAttribute(`normal`,new Se(new Float32Array(Array.from(e.array).slice(0,t.positions.length)),3)),a.computeBoundingBox(),a.computeBoundingSphere(),i={attribute:l,geometry:a},r.set(n,i)}o.mesh.geometry=i.geometry;let c=o;c.dynamicGeometry=i.geometry,c.dynamicPosition=i.attribute}let c=o;if(c.dynamicGeometry&&i.has(c.dynamicGeometry))continue;let l=c.dynamicPosition??o.mesh.geometry.getAttribute(`position`);l.array.set(s);let u=o.mesh.geometry.getAttribute(`paintBasePosition`);u&&(u.array.set(t.positions),u.needsUpdate=!0),c.dynamicPosition?(c.dynamicPosition.needsUpdate=!0,c.dynamicGeometry.computeBoundingBox(),c.dynamicGeometry.computeBoundingSphere(),i.add(c.dynamicGeometry)):l.needsUpdate=!0}}var Eo=`
vec4 sparkDefaultMultiply(vec4 base,vec4 sampleValue,int mode){
 if(mode==0)return vec4(base.rgb*sampleValue.rgb,base.a);
 if(mode==1)return base*sampleValue;
 if(mode==2)return vec4(base.rgb,base.a*sampleValue.a);
 return vec4(base.rgb,base.a*(1.0-sampleValue.a));
}`,Do=`28e9fab31cdc6466312ee42012a0de2527760e8fdcf0a79cf93f73c33d7c0b5b`,Oo=async e=>Array.from(new Uint8Array(await crypto.subtle.digest(`SHA-256`,e)),e=>e.toString(16).padStart(2,`0`)).join(``);function ko(e,t){let n=e.nodes.filter(e=>e.id===t||e.identifier===t);if(n.length!==1)throw Error(`Face texture or material identifier is missing or ambiguous.`);return JSON.parse(n[0].properties_json)}function Ao(e){let t=e;return t&&t.offsetU===0&&t.offsetV===0&&t.rotation===0&&t.scaleU===1&&t.scaleV===1}var jo=class e{entries=new Map;disposed=!1;static async load(t){if(!ma(t))throw Error(`Unsupported face material source generation.`);let n=new e;try{let e=await fetch(Ji(`/assets/tinsel-textures/catalog.json`));if(!e.ok)throw Error(`Preserved Tinsel texture catalog is unavailable.`);let r=await e.arrayBuffer();if(await Oo(r)!==Do)throw Error(`Tinsel texture catalog fingerprint mismatch.`);let i=JSON.parse(new TextDecoder().decode(r));if(i.schema!==`spark-revival.tinsel-textures.v1`||!Object.entries(i.source_document_hashes).every(([e,n])=>t.source_documents[e]?.original_sha256===n))throw Error(`Tinsel texture source identity mismatch.`);for(let[e,t]of Object.entries(i.textures)){if(t.file!==t.sha256+`.rgba8`||!/^[a-f0-9]{64}\.rgba8$/.test(t.file)||t.layout!==`rgba8-top-down-straight-encoded`||t.width<1||t.height<1||t.width>4096||t.height>4096||t.bytes!==t.width*t.height*4)throw Error(`Invalid Tinsel texture entry.`);let r=await fetch(Ji(`/assets/tinsel-textures/`+t.file));if(!r.ok)throw Error(`Preserved Tinsel texture pixels are unavailable.`);let i=await r.arrayBuffer();if(i.byteLength!==t.bytes||await Oo(i)!==t.sha256)throw Error(`Tinsel texture pixel fingerprint mismatch.`);let a=new u(new Uint8Array(i),t.width,t.height,j,x);a.colorSpace=``,a.premultiplyAlpha=!1,a.flipY=!1,a.unpackAlignment=1,a.wrapS=a.wrapT=Ke,a.minFilter=a.magFilter=L,a.generateMipmaps=!1,a.needsUpdate=!0,n.entries.set(e,{entry:t,texture:a})}return n}catch(e){throw n.dispose(),e}}prepare(e,t){if(this.disposed)throw Error(`Tinsel textures are disposed.`);let n=ko(e,t.source_node_id),r=Object.keys(n).filter(e=>/^is.+TextureIdentifierEnabled$/.test(e)&&n[e]===!0).map(e=>e.slice(2,-17)).filter(e=>n[e[0].toLowerCase()+e.slice(1)+`Name`]);if(!r.length)return null;if(r.length!==1||![`MultiplyTexture`,`BaseColorTexture`].includes(r[0]))throw Error(`Unsupported Tinsel face texture combination.`);let i=r[0],a=i[0].toLowerCase()+i.slice(1),o=n[a+`Name`];if(typeof o!=`string`||!Ao(n[a+`Transform`]))throw Error(`This face texture transform is not yet supported.`);let s=this.entries.get(o),c=ko(e,o);if(!s||c.assetLocator!==s.entry.source_asset_locator)throw Error(`No preserved pixels match this face texture.`);if(c.colorEncoding!==0||c.alphaPremultiplicationMode!==2||c.coordMapping!==0||c.filter!==1||c.uWrapMode!==0||c.vWrapMode!==0)throw Error(`This face texture sampling configuration is not yet supported.`);let l=0;if(i===`MultiplyTexture`){if(n.modelName!==`defaultMaterial`||n.multiplyMode!==2||typeof n.invertMultiply!=`boolean`)throw Error(`Only the preserved alpha-only source multiply mode is verified.`);l=n.multiplyMode,n.invertMultiply&&(l=3)}else if(n.modelName!==`metallicRoughnessPbrMaterial`)throw Error(`Unsupported base-color texture material.`);return{role:i,texture:s.texture,mode:l}}apply(e,t,n,r){let i=ko(e,t.source_node_id);if(n instanceof W&&n.specular.setHex(i.isSpecularTextureIdentifierEnabled===!0?16777215:0,M),r){if(r.role===`BaseColorTexture`){if(!(n instanceof Y))throw Error(`Base-color texture requires a PBR material.`);n.map=r.texture}else{if(!(n instanceof W||n instanceof R))throw Error(`Multiply texture requires a default material.`);n.map=r.texture,n.onBeforeCompile=e=>{if(!e.fragmentShader.includes(`#include <map_fragment>`))throw Error(`Unsupported host multiply shader.`);e.uniforms.sparkMultiplyMode={value:r.mode},e.fragmentShader=`uniform int sparkMultiplyMode;
`+Eo+`
`+e.fragmentShader.replace(`#include <map_fragment>`,`diffuseColor=sparkDefaultMultiply(diffuseColor,texture2D(map,vMapUv),sparkMultiplyMode);`)},n.customProgramCacheKey=()=>`spark-default-multiply-v1`}n.userData.sparkFaceTexture={role:r.role,mode:r.mode,orientation:`top-down rows at v=0; native upload not verified`},n.needsUpdate=!0}}dispose(){if(!this.disposed){for(let{texture:e}of this.entries.values())e.dispose();this.entries.clear(),this.disposed=!0}}},Mo=`be48594e991fa1dd9a22c29025133f2790b94b8ed93d3a5ccc1235d44167feb2`,No=`df8596243e8d1b8af6bbc36bf56ba4f32b4a551bfd989493972ef66a9881a40c`,Po=`blend_shape_to_warp_map_material_model: 156-b3ca4145-df28-4511-9077-31419e3fde63`,Fo=`texture: 157-b3ca4145-df28-4511-9077-31419e3fde63`,Io=async e=>Array.from(new Uint8Array(await crypto.subtle.digest(`SHA-256`,e)),e=>e.toString(16).padStart(2,`0`)).join(``);function Lo(e){let t=Object.values(e.source_documents);if(t.length!==1)throw Error(`Expected one Tinsel source document for warp flags.`);let n=JSON.parse(t[0].original_json),r=(Array.isArray(n.children)?n.children:[]).filter(e=>!!e&&typeof e==`object`&&e.modelName===`manifest`);if(r.length!==1)throw Error(`Expected one authored Tinsel manifest.`);return r[0]}function Ro(e){let t=e.nodes.filter(e=>e.identifier===Po||e.name===`faceWarpMaterial0`);if(t.length!==1)throw Error(`Authored faceWarpMaterial0 is missing or ambiguous.`);let n=JSON.parse(t[0].properties_json);if(n.modelName!==`blend_shape_to_warp_map_material_model`)throw Error(`Unexpected face warp material model.`);if(n.isDiffuseTextureIdentifierEnabled!==!0||n.diffuseTextureName!==Fo)throw Error(`faceWarpMaterial0 is not bound to the preserved FaceWarpAlphaMap.`);if(e.nodes.filter(e=>e.identifier===Fo||e.name===`FaceWarpAlphaMap`).length!==1)throw Error(`Authored FaceWarpAlphaMap texture node is missing or ambiguous.`)}function zo(e){let t=e.renderPass;return typeof t==`number`&&Number.isInteger(t)?t:t===`preProcessorWarpBackfill`?2:null}function Bo(e){return zo(e)===2}var Vo=class e{memberNames;producerCount;producerName;preview;mask;disposed=!1;constructor(e,t,n){this.preview=e,this.mask=t,this.memberNames=n,this.producerCount=n.length,this.producerName=n.includes(`faceMesh0`)?`faceMesh0`:n[0]}static async load(t,n){if(!ma(t))throw Error(`Tinsel face warp requires the verified authored Tinsel project.`);if(!n.length)throw Error(`Tinsel face warp requires at least one pass-2 producer.`);let r=n.map(e=>e.name);if(new Set(r).size!==r.length)throw Error(`Duplicate warp producer names.`);Ro(t);let i=Lo(t);if(i.effectUsesWarpPreProcessor!==!0)throw Error(`Tinsel manifest does not enable WarpPreProcessor.`);if(i.effectUsesWarpPostProcessor!==!1)throw Error(`Unexpected WarpPostProcessor enablement.`);let a=await fetch(Ji(`/assets/tinsel-warp-mask/catalog.json`));if(!a.ok)throw Error(`Preserved Tinsel warp-mask catalog is unavailable.`);let o=await a.arrayBuffer();if(await Io(o)!==Mo)throw Error(`Tinsel warp-mask catalog fingerprint mismatch.`);let s=JSON.parse(new TextDecoder().decode(o));if(s.schema!==`spark-revival.tinsel-warp-mask.v1`)throw Error(`Unexpected Tinsel warp-mask catalog schema.`);if(!Object.entries(s.source_document_hashes).every(([e,n])=>t.source_documents[e]?.original_sha256===n))throw Error(`Tinsel warp-mask source identity mismatch.`);let c=s.mask;if(c.file!==`mask.rgba8`||c.sha256!==No||c.width!==64||c.height!==64||c.bytes!==16384||c.layout!==`rgba8-top-down-straight-decoded-etc1`||c.authored_texture_name!==`FaceWarpAlphaMap`||s.face_warp_material.identifier!==Po||s.face_warp_material.diffuse_texture_identifier!==Fo)throw Error(`Invalid Tinsel warp-mask catalog entry.`);let l=await fetch(Ji(`/assets/tinsel-warp-mask/`+c.file));if(!l.ok)throw Error(`Preserved Tinsel FaceWarpAlphaMap pixels are unavailable.`);let d=await l.arrayBuffer();if(d.byteLength!==c.bytes||await Io(d)!==No)throw Error(`Tinsel FaceWarpAlphaMap pixel fingerprint mismatch.`);for(let e of n)if(!e.geometry.getAttribute(`uv`))throw Error(`Warp producer `+e.name+` lacks UVs for FaceWarpAlphaMap.`);let f=new u(new Uint8Array(d),c.width,c.height,j,x);f.colorSpace=``,f.premultiplyAlpha=!1,f.flipY=!1,f.unpackAlignment=1,f.wrapS=f.wrapT=Ke,f.minFilter=f.magFilter=L,f.generateMipmaps=!1,f.needsUpdate=!0;try{let t=new da(n.map(e=>e.geometry),f);return new e(t,f,Object.freeze([...r]))}catch(e){throw f.dispose(),e}}render(e,t,n,r,i){if(this.disposed)throw Error(`Tinsel face warp is disposed`);if(t.length!==this.producerCount)throw Error(`Tinsel face warp frame count mismatch.`);return this.preview.render(e,t,n,r,i)}dispose(){this.disposed||(this.disposed=!0,this.preview.dispose(),this.mask.dispose())}},Ho=[{source:`emitter.spawnRate`,runtime:`birthratePerSec`,label:`Birthrate · particles/s`,step:`1`},{source:`emitter.spawnRateDelta`,runtime:`birthratePerSecDelta`,label:`Birthrate variation · %`,step:`1`},{source:`emitter.lifetime`,runtime:`lifetimeInSeconds`,label:`Lifetime · seconds`,step:`0.1`},{source:`emitter.lifetimeDelta`,runtime:`lifetimeInSecondsPercentageDelta`,label:`Lifetime variation · %`,step:`1`},{source:`emitter.scale`,runtime:`scale`,label:`Particle scale`,step:`0.001`},{source:`emitter.scaleDelta`,runtime:`scaleDelta`,label:`Scale variation · %`,step:`1`}],Uo=[{source:`emitter.innerRadius`,runtime:`innerRadius`,label:`Inner radius`,step:`0.001`},{source:`emitter.outerRadius`,runtime:`outerRadius`,label:`Outer radius`,step:`0.001`},{source:`emitter.velocity`,runtime:`initialVelocityMagnitude`,label:`Initial speed`,step:`0.01`},{source:`emitter.velocityDelta`,runtime:`initialVelocityMagnitudePercentageDelta`,label:`Speed variation · %`,step:`1`}],Wo=[[`initialRotation`,`initialRotation`,`Initial rotation · degrees`],[`initialRotationDelta`,`initialRotationDelta`,`Rotation variation · degrees`],[`rotationalVelocity`,`rotationalVelocity`,`Angular velocity · degrees/s`],[`rotationalVelocityDelta`,`rotationalVelocityDelta`,`Angular velocity variation · degrees/s`],[`velocityAngle`,`initialVelocityAngle`,`Velocity direction · degrees`],[`velocityAngleDelta`,`initialVelocityAngleDelta`,`Direction variation · degrees`]].flatMap(([e,t,n])=>[`x`,`y`,`z`].map(r=>({source:`emitter.${e}${r.toUpperCase()}`,runtime:t,axis:r,group:n,label:`${n} ${r.toUpperCase()}`,step:`1`,conversion:`degrees`}))),Go=[...[...Ho,...Uo].map(e=>({...e,min:0,conversion:`float`})),...Wo],Ko=new Float32Array(new Uint32Array([1016003125]).buffer)[0];function qo(e,t){if(typeof t!=`number`||!Number.isFinite(t)||e.min!==void 0&&t<e.min||!Number.isFinite(Math.fround(t)))throw Error(`${e.label} must be a finite ${e.min===0?`nonnegative `:``}number within the supported float range.`);return e.conversion===`degrees`?Math.fround(Math.fround(t)*Ko):Math.fround(t)}function Jo(e,t){let n=JSON.parse(e.properties_json),r={...structuredClone(t.compiled.config)},i=new Map(Go.map(e=>[e.source,e]));for(let a of new Set([...Object.keys(n),...Object.keys(t.source)])){if(!a.startsWith(`emitter.`)&&![`isDragActive`,`isForceActive`,`isWarmupActive`,`particlePrefabIdentifier`,`particlePrefabHash`].includes(a)||(typeof n[a]==`number`&&typeof t.source[a]==`number`?Object.is(n[a],t.source[a]):JSON.stringify(n[a])===JSON.stringify(t.source[a])))continue;let o=i.get(a);if(!o)throw Error(`${e.name}: the edited ${a} is not yet supported by the preserved compiled adapter.`);let s=qo(o,n[a]);o.axis?r[o.runtime]={modelName:`Vector3`,...r[o.runtime],[o.axis]:s}:r[o.runtime]=s}if(t.compiled.billboarding!==!1)throw Error(`Particle billboard camera routing is not yet available.`);return{id:e.id,name:e.name,source:r,billboarding:!1}}var Yo=`1dffdd5541ca2f60722a0eeb58fbec4eb1fc294f0209121c6e6cc9fe8dcb4d90`,Xo=async e=>Array.from(new Uint8Array(await crypto.subtle.digest(`SHA-256`,e)),e=>e.toString(16).padStart(2,`0`)).join(``);function Zo(e){let t=new ze;return t.setAttribute(`position`,new E(e.positions,3)),t.setIndex(e.indices),e.normals?t.setAttribute(`normal`,new E(e.normals,3)):t.computeVertexNormals(),e.uvs&&t.setAttribute(`uv`,new E(e.uvs,2)),e.tangents&&t.setAttribute(`tangent`,new E(e.tangents,4)),e.colors&&t.setAttribute(`color`,new E(e.colors,4)),t.computeBoundingBox(),t.computeBoundingSphere(),t}async function Qo(e,t){if(!ma(t))throw Error(`No verified particle bundle for this project generation.`);let n=await fetch(Ji(`/assets/tinsel-particles/catalog.json`));if(!n.ok)throw Error(`Preserved particle catalog is unavailable.`);let r=await n.arrayBuffer();if(await Xo(r)!==Yo)throw Error(`Particle catalog fingerprint mismatch.`);let i=JSON.parse(new TextDecoder().decode(r));if(i.schema!==`spark-revival-particle-assets/0.1`||!Object.values(t.source_documents).some(e=>e.original_sha256===i.source_main_sha256))throw Error(`Particle source identity mismatch.`);let a=[];try{for(let n of t.preview.nodes.filter(e=>e.model===`emitter`)){let r=t.nodes.filter(e=>e.id===n.id);if(r.length!==1)throw Error(`Ambiguous emitter source.`);let o=JSON.parse(r[0].properties_json),s=String(o.identifier),c=i.emitters[s];if(!c)throw Error(`No preserved emitter configuration: `+n.name);let l=Jo(r[0],c),u=o.particlePrefabIdentifier,d,f;if(!u)d=Zo(e.particleDefaultPrefab()),f=2;else{let t=i.assets[String(u)];if(!t||t.file!==t.sha256+`.glb`||!/^[a-f0-9]{64}\.glb$/.test(t.file))throw Error(`No verified particle prefab.`);let n=await fetch(Ji(`/assets/tinsel-particles/`+t.file));if(!n.ok)throw Error(`Particle prefab is unavailable.`);let r=new Uint8Array(await n.arrayBuffer());if(r.length!==t.bytes)throw Error(`Particle prefab size mismatch.`);let a=e.mesh(r);if(a.source_sha256!==t.sha256||a.vertex_count!==t.vertex_count||a.triangle_count!==t.triangle_count)throw Error(`Particle prefab fingerprint mismatch.`);d=Zo(a),f=a.triangle_count}let p=o.isMaterialIdentifierEnabled===!1?null:typeof o.materialIdentifier==`string`?o.materialIdentifier:null;a.push({definition:l,binding:c,geometry:d,materialId:p,triangles:f})}if(!a.length)throw Error(`No preserved emitters in this scene.`);return a}catch(e){for(let e of a)e.geometry.dispose();throw e}}var $o=`emitter:64206-88977285-9ec0-4f13-8327-497e04df1875`,es=`torus_shape_model:64314-88977285-9ec0-4f13-8327-497e04df1875`,ts=`35b64e0ecc706504d2ae85dc07ccf9ac894dcb5b32fd5d1ec11b2022223f2cbf`,ns={modelName:`sceneParticleEmitterConfig`,birthratePerSec:600,birthratePerSecDelta:.30000001192092896,lifetimeInSeconds:1,lifetimeInSecondsPercentageDelta:.5,scale:.004000000189989805,initialVelocityMagnitude:.20000000298023224,initialVelocityMagnitudePercentageDelta:.4000000059604645,initialVelocityAngle:{modelName:`Vector3`,x:-1.5707963705062866},initialVelocityAngleDelta:{modelName:`Vector3`,x:.3490658402442932,y:.3490658402442932,z:.5061454772949219},initialRotation:{modelName:`Vector3`,x:1.5707963705062866,y:1.5707963705062866,z:1.5707963705062866},initialRotationDelta:{modelName:`Vector3`,x:1.5707963705062866,y:1.5707963705062866,z:1.5707963705062866},rotationalVelocity:{modelName:`Vector3`},rotationalVelocityDelta:{modelName:`Vector3`,x:.3490658402442932,y:.5235987901687622,z:.5235987901687622},position:{modelName:`Vector3`},positionDelta:{modelName:`Vector3`,x:.02500000037252903,z:.02500000037252903},colorModulationHSVA:{modelName:`Vector4`},colorModulationHSVADelta:{modelName:`Vector4`},gravity:{modelName:`Vector3`},particleTypeDescriptions:[]};function rs(e){let t=new ze;return t.setAttribute(`position`,new E(e.positions,3)),t.setIndex(e.indices),e.normals?t.setAttribute(`normal`,new E(e.normals,3)):t.computeVertexNormals(),e.uvs&&t.setAttribute(`uv`,new E(e.uvs,2)),t.computeBoundingBox(),t.computeBoundingSphere(),t}function is(e,t){let n=t.preview.nodes.filter(e=>e.model===`emitter`);if(!n.length||!t.package)throw Error(`No preserved particle export for this project.`);let r=[];try{for(let i of n){let n=t.nodes.filter(e=>e.id===i.id);if(n.length!==1)throw Error(`Ambiguous emitter source.`);let a=JSON.parse(n[0].properties_json);if(a.identifier!==$o||a.particlePrefabIdentifier!==es||a[`emitter.billboarding`]!==!1)throw Error(`No preserved particle export for this project.`);let o=t.nodes.filter(e=>e.identifier===es);if(o.length!==1)throw Error(`Chromaviruz particle torus is missing.`);let s=JSON.parse(o[0].properties_json).assetLocator;if(s!==`64313-88977285-9ec0-4f13-8327-497e04df1875.glb`)throw Error(`Chromaviruz particle torus locator changed.`);let c=e.packageAssets(t.package,[s])[s];if(!c||c.sha256!==ts||c.data_hex.length!==c.bytes*2)throw Error(`Chromaviruz particle torus fingerprint mismatch.`);let l=new Uint8Array(c.bytes);for(let e=0;e<l.length;e++)l[e]=parseInt(c.data_hex.slice(e*2,e*2+2),16);let u=e.mesh(l);if(u.source_sha256!==ts)throw Error(`Chromaviruz particle torus fingerprint mismatch.`);let d={name:i.name,source:structuredClone(a),compiled:{config:structuredClone(ns),billboarding:!1}},f=a.isMaterialIdentifierEnabled===!1?null:typeof a.materialIdentifier==`string`?a.materialIdentifier:null;r.push({definition:Jo(n[0],d),binding:d,geometry:rs(u),materialId:f,triangles:u.triangle_count})}return r}catch(e){for(let e of r)e.geometry.dispose();throw e}}function as(e){let t=new ze;return t.setAttribute(`position`,new E(e.positions,3)),t.setIndex(e.indices),e.normals?t.setAttribute(`normal`,new E(e.normals,3)):t.computeVertexNormals(),e.uvs&&t.setAttribute(`uv`,new E(e.uvs,2)),t.computeBoundingBox(),t.computeBoundingSphere(),t}function os(e,t){if(e.length!==t*2)throw Error(`Packaged particle mesh length mismatch.`);let n=new Uint8Array(t);for(let r=0;r<t;r++)n[r]=parseInt(e.slice(r*2,r*2+2),16);return n}function ss(e,t){let n=t.preview.compiled_document,r=n&&t.compiled_scenes?.[n];if(!n||!r||!t.package)return[];let i=r.objects.filter(e=>e.model===`particleSystem`);if(!i.length)return[];let a=[];try{for(let o of i){let i=JSON.parse(yt(t,o.pointer).properties_json),s=i.config;if(!s||typeof s!=`object`||Array.isArray(s))continue;let c=s;if(c.modelName!==`sceneParticleEmitterConfig`||c.particleTypeDescriptions&&c.particleTypeDescriptions.length||i.billboarding!==!1)continue;let l=i.particlePrefabIdentifier,u=i.materialIdentifier;if(typeof l!=`string`||typeof u!=`string`||!u||!t.preview.materials[u])continue;let d=r.prefabs.filter(e=>e.identifier===l&&e.model===`gltf`&&!!e.file_name&&e.file_name.endsWith(`.glb`));if(d.length!==1||!d[0].file_name)continue;let f=d[0].file_name,p=e.packageAssets(t.package,[f])[f];if(!p)throw Error(`Particle prefab is missing from the package.`);let m=e.mesh(os(p.data_hex,p.bytes));if(m.source_sha256!==p.sha256)throw Error(`Particle prefab fingerprint mismatch.`);let h=o.parent_identifier?r.objects.find(e=>e.base.identifier===o.parent_identifier):void 0;if(o.parent_identifier&&!h)throw Error(`Particle emitter parent is missing.`);if(o.base.local_matrix.length!==16)throw Error(`Particle emitter transform is incomplete.`);a.push({definition:{id:o.base.identifier,name:o.base.name,source:c,billboarding:!1},geometry:as(m),materialId:u,triangles:m.triangle_count,parentKey:h?`${n}#${h.pointer}`:null,localMatrix:o.base.local_matrix})}return a}catch(e){for(let e of a)e.geometry.dispose();throw e}}var cs=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],ls=class{core;seed;entries=[];random;clock=0;definitions;initialClock;constructor(e,t,n,r=0){if(this.core=e,this.seed=n,!Number.isSafeInteger(r)||r<0)throw Error(`Invalid particle session clock.`);if(new Set(t.map(e=>e.id)).size!==t.length)throw Error(`Duplicate emitter identifiers.`);this.definitions=structuredClone(t),this.initialClock=r,this.initialize(r)}initialize(e){this.clock=e,this.random=this.core.particleRandomSeed(this.seed),this.entries=[];for(let t of this.definitions){let n=structuredClone(t),r=this.core.particleConfig(n.source),i=this.core.particleInitialize({lifetime:r.config.lifetime,warmup_ms:r.warmup_ms,rate:r.rate,now_ns:e,random:this.random});this.entries.push({definition:n,settings:r,state:i.state}),this.random=i.random}}reset(){this.initialize(this.initialClock)}applyDefinitions(e,t=!1){if(e.length!==this.entries.length||new Set(e.map(e=>e.id)).size!==e.length)throw Error(`Live particle edits must retain every emitter identifier.`);let n=new Map(e.map(e=>[e.id,e])),r=[],i=this.entries.map(e=>{let i=n.get(e.definition.id);if(!i)throw Error(`Live particle edits cannot replace emitters.`);if(i.billboarding!==e.definition.billboarding)throw Error(`Live billboard changes are not yet supported.`);let a=structuredClone(i),o=this.core.particleConfigApply({source:a.source,previous_rate:e.settings.rate,state:e.state,now_ns:this.clock});if(o.state.current_rate<0)throw Error(`Live particle rate must be nonnegative.`);let s=o.settings.world_space===e.settings.world_space?{state:o.state,removed:0,deaths:[]}:this.core.particleClear({state:o.state,emit_deaths:t});return r.push({id:a.id,worldSpace:o.settings.world_space,removed:s.removed,deaths:s.deaths}),{definition:a,settings:o.settings,state:s.state}});return this.entries=i,this.definitions=i.map(e=>structuredClone(e.definition)),r}step(e,t){if(!Number.isSafeInteger(e)||e<this.clock)throw Error(`Particle clock must advance monotonically in exact nanoseconds.`);let n=this.random,r=[],i=[];for(let{definition:a,settings:o,state:s}of this.entries){let c=t.get(a.id);if(!c||c.length!==16||c.some(e=>!Number.isFinite(e)))throw Error(`Missing or invalid emitter world transform.`);let l=o.world_space?Array.from(c,Math.fround):cs,{config:u,gravity:d,warmup_ms:f,rate:p,delta:m}=o,h=this.core.particleSeededTick({config:u,gravity:d,warmup_ms:f,rate:p,delta:m,state:s,now_ns:e,random:n,spawn_transforms:[{matrix:l,keep_basis:a.billboarding}]}),g=h.tick.state.particles,_=this.core.particleRender(g.map(e=>({position:e.particle.position,scale:e.scale,color_hsva:e.color_hsva,rotation:e.particle.rotation,basis:e.basis,billboarding:a.billboarding})));i.push({id:a.id,worldSpace:o.world_space,particles:g,records:_,births:h.tick.births,removals:h.tick.removals}),r.push(h.tick.state),n=h.random}return this.entries.forEach((e,t)=>{e.state=r[t]}),this.random=n,this.clock=e,i}snapshot(){return structuredClone({clock:this.clock,random:this.random,emitters:this.entries.map(e=>({id:e.definition.id,state:e.state}))})}};function us(e,t,n){let r=Math.fround,i=(e,t)=>r(r(e)*r(t)),a=(e,t)=>r(e+t),o=r=>{let o=[0,1,2,3].map(e=>a(a(a(i(t[e*4],n[r]),i(t[e*4+1],n[r+4])),i(t[e*4+2],n[r+8])),i(t[e*4+3],n[r+12])));return a(a(i(e[2],o[2]),o[3]),a(i(e[1],o[1]),i(e[0],o[0])))};return r(o(2)/o(3))}var ds=`
attribute vec4 sparkRecord0,sparkRecord1,sparkRecord2,sparkRecord3,sparkRecord4,sparkRecord5;
varying vec4 sparkParticleTint;

struct SparkParticleVertex {
 vec4 position; vec3 normal; vec4 tangent; vec4 color;
 mat2 uvMatrix; vec2 uvOffset; vec4 uvTrim;
};
SparkParticleVertex sparkParticleVertex(vec4 records[6],mat4 billboard,
 vec4 localPosition,vec3 localNormal,vec4 localTangent) {
 vec4 o=records[0],p=records[1];
 float pCos=o.w,pSin=o.z;
 vec3 axis=records[5].xyz,axisCos=(1.0-pCos)*axis,axisSin=axis*pSin;
 mat3 R=mat3(
  vec3(pCos+axis.x*axisCos.x,axisSin.z+axis.x*axisCos.y,axis.x*axisCos.z-axisSin.y),
  vec3(axis.x*axisCos.y-axisSin.z,pCos+axis.y*axisCos.y,axisSin.x+axis.y*axisCos.z),
  vec3(axisSin.y+axis.x*axisCos.z,axis.y*axisCos.z-axisSin.x,pCos+axis.z*axisCos.z));
 mat3 BR=mat3(billboard)*R;
 mat4 posTr=mat4(vec4(BR[0],0.0),vec4(BR[1],0.0),vec4(BR[2],0.0),vec4(0,0,0,1));
 posTr[3]=billboard[3]+vec4(p.xyz,0.0);
 SparkParticleVertex v;
 v.position=posTr*vec4(localPosition.xyz*p.w,1.0);
 v.normal=normalize(BR*localNormal);
 v.tangent=vec4(normalize((posTr*vec4(localTangent.xyz,0.0)).xyz),localTangent.w);
 v.color=records[4];v.uvMatrix=mat2(records[2].xy,records[2].zw);
 v.uvOffset=o.xy;v.uvTrim=records[3];return v;
}
// ParticleColor's original exported function multiplies all four channels.
vec4 sparkParticleColor(vec4 color,vec4 particleColor){return color*particleColor;}

`,fs=`
vec4 sparkRecords[6];
sparkRecords[0]=sparkRecord0;sparkRecords[1]=sparkRecord1;sparkRecords[2]=sparkRecord2;
sparkRecords[3]=sparkRecord3;sparkRecords[4]=sparkRecord4;sparkRecords[5]=sparkRecord5;
#ifdef USE_TANGENT
vec4 sparkLocalTangent=tangent;
#else
vec4 sparkLocalTangent=vec4(1,0,0,1);
#endif
SparkParticleVertex sparkVertex=sparkParticleVertex(sparkRecords,mat4(1.0),vec4(position,1.0),normal,sparkLocalTangent);
sparkParticleTint=sparkVertex.color;
`;function ps(e){if(e.userData.sparkParticle)throw Error(`Particle material already bound.`);let t=e instanceof X&&e.userData.sparkFallback;if(!t&&!(e instanceof R||e instanceof W||e instanceof Y))throw Error(`Unsupported particle material implementation.`);if(e.alphaTest!==0)throw Error(`Particle alpha-test composition is not yet supported.`);let n=e.onBeforeCompile,r=e.customProgramCacheKey();e.onBeforeCompile=(r,i)=>{n.call(e,r,i);let a=/void\s+main\s*\(\s*\)\s*\{/;if(!a.test(r.vertexShader))throw Error(`Particle vertex entry is missing.`);if(r.vertexShader=ds+r.vertexShader.replace(a,`void main(){
`+fs),t){let e=`projectionMatrix*modelViewMatrix*vec4(position,1.0)`;if(!r.vertexShader.includes(e))throw Error(`Unsupported fallback vertex source.`);r.vertexShader=r.vertexShader.replace(e,`projectionMatrix*modelViewMatrix*sparkVertex.position`),r.fragmentShader=`varying vec4 sparkParticleTint;
`+r.fragmentShader.replace(/}\s*$/,`gl_FragColor*=sparkParticleTint;
}`)}else{if(!r.vertexShader.includes(`#include <begin_vertex>`)||!r.fragmentShader.includes(`#include <opaque_fragment>`))throw Error(`Unsupported host particle shader.`);r.vertexShader=r.vertexShader.replace(`#include <begin_vertex>`,`vec3 transformed=sparkVertex.position.xyz;`).replace(`#include <beginnormal_vertex>`,`vec3 objectNormal=sparkVertex.normal;
#ifdef USE_TANGENT
vec3 objectTangent=sparkVertex.tangent.xyz;
#endif`),r.fragmentShader=`varying vec4 sparkParticleTint;
`+r.fragmentShader.replace(`#include <premultiplied_alpha_fragment>`,``).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
gl_FragColor*=sparkParticleTint;
#include <premultiplied_alpha_fragment>`)}},e.customProgramCacheKey=()=>r+`|spark-particle-nonbillboard-v1`,e.forceSinglePass=!0,e.userData.sparkParticle=!0,e.needsUpdate=!0}var ms=class{core;mesh;data;capacity=0;radius;disposed=!1;constructor(e,t,n,r){this.core=e,ps(n);let i=new c;for(let[e,n]of Object.entries(t.attributes))i.setAttribute(e,n.clone());t.index&&i.setIndex(t.index.clone()),i.instanceCount=0,i.boundingBox=new _e,i.boundingSphere=new oe(new _,0),t.computeBoundingSphere(),this.radius=t.boundingSphere.radius+t.boundingSphere.center.length(),this.mesh=new V(i,n),this.mesh.name=`Recovered particles`,this.mesh.userData.sourceId=r,this.mesh.visible=!1,this.mesh.userData.particleEmitter=!0,this.mesh.raycast=()=>{}}update(e,t,n,r){if(this.disposed)throw Error(`Particle draw is disposed.`);let i=e.records.length;if(i!==e.particles.length||i>65536)throw Error(`Invalid particle draw frame.`);let a=this.core.particleSort({mode:2,records:e.particles.map(e=>({id:e.particle.id,z:e.particle.position[2],projected_depth:us(e.particle.position,t,n)}))}),o=this.mesh.geometry;if(i>this.capacity){this.data&&o.dispose(),this.capacity=Math.max(32,2**Math.ceil(Math.log2(i))),this.data=new ce(new Float32Array(this.capacity*24),24,1).setUsage(k);for(let e=0;e<6;e++)o.setAttribute(`sparkRecord`+e,new F(this.data,4,e*4))}let s=o.boundingBox;s.makeEmpty();let c=new _,l=new _;a.forEach((t,n)=>{let r=e.records[t];if(r.length!==24||r.some(e=>!Number.isFinite(e)))throw Error(`Invalid particle record.`);this.data.array.set(r,n*24);let i=Math.abs(r[7])*this.radius;s.expandByPoint(c.set(r[4]-i,r[5]-i,r[6]-i)),s.expandByPoint(l.set(r[4]+i,r[5]+i,r[6]+i))}),this.data&&(this.data.clearUpdateRanges(),i&&this.data.addUpdateRange(0,i*24),this.data.needsUpdate=!0),o.instanceCount=i,i?s.getBoundingSphere(o.boundingSphere):o.boundingSphere.radius=0,this.mesh.visible=r&&i>0}dispose(){this.disposed||=(this.mesh.removeFromParent(),this.mesh.geometry.dispose(),this.mesh.material.dispose(),!0)}},hs={type:`change`},gs={type:`start`},_s={type:`end`},vs=new Ce,ys=new ht,bs=Math.cos(70*it.DEG2RAD),xs=new _,Ss=2*Math.PI,$={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Cs=1e-6,ws=class extends Me{constructor(e,t=null){super(e,t),this.state=$.NONE,this.target=new _,this.cursor=new _,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:`ArrowLeft`,UP:`ArrowUp`,RIGHT:`ArrowRight`,BOTTOM:`ArrowDown`},this.mouseButtons={LEFT:Oe.ROTATE,MIDDLE:Oe.DOLLY,RIGHT:Oe.PAN},this.touches={ONE:A.ROTATE,TWO:A.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._cursorStyle=`auto`,this._domElementKeyEvents=null,this._lastPosition=new _,this._lastQuaternion=new ie,this._lastTargetPosition=new _,this._quat=new ie().setFromUnitVectors(e.up,new _(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new p,this._sphericalDelta=new p,this._scale=1,this._panOffset=new _,this._rotateStart=new I,this._rotateEnd=new I,this._rotateDelta=new I,this._panStart=new I,this._panEnd=new I,this._panDelta=new I,this._dollyStart=new I,this._dollyEnd=new I,this._dollyDelta=new I,this._dollyDirection=new _,this._mouse=new I,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=Es.bind(this),this._onPointerDown=Ts.bind(this),this._onPointerUp=Ds.bind(this),this._onContextMenu=Ps.bind(this),this._onMouseWheel=As.bind(this),this._onKeyDown=js.bind(this),this._onTouchStart=Ms.bind(this),this._onTouchMove=Ns.bind(this),this._onMouseDown=Os.bind(this),this._onMouseMove=ks.bind(this),this._interceptControlDown=Fs.bind(this),this._interceptControlUp=Is.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}set cursorStyle(e){this._cursorStyle=e,e===`grab`?this.domElement.style.cursor=`grab`:this.domElement.style.cursor=`auto`}get cursorStyle(){return this._cursorStyle}connect(e){super.connect(e),this.domElement.addEventListener(`pointerdown`,this._onPointerDown),this.domElement.addEventListener(`pointercancel`,this._onPointerUp),this.domElement.addEventListener(`contextmenu`,this._onContextMenu),this.domElement.addEventListener(`wheel`,this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener(`keydown`,this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction=`none`}disconnect(){this.state=$.NONE,this.domElement.removeEventListener(`pointerdown`,this._onPointerDown),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.domElement.removeEventListener(`pointercancel`,this._onPointerUp),this.domElement.removeEventListener(`wheel`,this._onMouseWheel),this.domElement.removeEventListener(`contextmenu`,this._onContextMenu),this.stopListenToKeyEvents();let e=this.domElement.getRootNode();e.removeEventListener(`keydown`,this._interceptControlDown,{capture:!0}),e.removeEventListener(`keyup`,this._interceptControlUp,{capture:!0}),this._controlActive=!1,this._pointers.length=0,this._pointerPositions={},this.domElement.style.touchAction=``,this.domElement.style.cursor=`auto`}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(e){e.addEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=e}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(hs),this.update(),this.state=$.NONE}pan(e,t){this._pan(e,t),this.update()}dollyIn(e){this._dollyIn(e),this.update()}dollyOut(e){this._dollyOut(e),this.update()}rotateLeft(e){this._rotateLeft(e),this.update()}rotateUp(e){this._rotateUp(e),this.update()}update(e=null){let t=this.object.position;xs.copy(t).sub(this.target),xs.applyQuaternion(this._quat),this._spherical.setFromVector3(xs),this.autoRotate&&this.state===$.NONE&&this._rotateLeft(this._getAutoRotationAngle(e)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let n=this.minAzimuthAngle,r=this.maxAzimuthAngle;isFinite(n)&&isFinite(r)&&(n<-Math.PI?n+=Ss:n>Math.PI&&(n-=Ss),r<-Math.PI?r+=Ss:r>Math.PI&&(r-=Ss),n<=r?this._spherical.theta=Math.max(n,Math.min(r,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(n+r)/2?Math.max(n,this._spherical.theta):Math.min(r,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let i=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let e=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),i=e!=this._spherical.radius}if(xs.setFromSpherical(this._spherical),xs.applyQuaternion(this._quatInverse),t.copy(this.target).add(xs),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let e=null;if(this.object.isPerspectiveCamera){let t=xs.length();e=this._clampDistance(t*this._scale);let n=t-e;this.object.position.addScaledVector(this._dollyDirection,n),this.object.updateMatrixWorld(),i=!!n}else if(this.object.isOrthographicCamera){let t=new _(this._mouse.x,this._mouse.y,0);t.unproject(this.object);let n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),i=n!==this.object.zoom;let r=new _(this._mouse.x,this._mouse.y,0);r.unproject(this.object),this.object.position.sub(r).add(t),this.object.updateMatrixWorld(),e=xs.length()}else console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled.`),this.zoomToCursor=!1;e!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(e).add(this.object.position):(vs.origin.copy(this.object.position),vs.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(vs.direction))<bs?this.object.lookAt(this.target):(ys.setFromNormalAndCoplanarPoint(this.object.up,this.target),vs.intersectPlane(ys,this.target))))}else if(this.object.isOrthographicCamera){let e=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),e!==this.object.zoom&&(this.object.updateProjectionMatrix(),i=!0)}return this._scale=1,this._performCursorZoom=!1,i||this._lastPosition.distanceToSquared(this.object.position)>Cs||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Cs||this._lastTargetPosition.distanceToSquared(this.target)>Cs?(this.dispatchEvent(hs),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(e){return e===null?Ss/60/60*this.autoRotateSpeed:Ss/60*this.autoRotateSpeed*e}_getZoomScale(e){let t=Math.abs(e*.01);return .95**(this.zoomSpeed*t)}_rotateLeft(e){this._sphericalDelta.theta-=e}_rotateUp(e){this._sphericalDelta.phi-=e}_panLeft(e,t){xs.setFromMatrixColumn(t,0),xs.multiplyScalar(-e),this._panOffset.add(xs)}_panUp(e,t){this.screenSpacePanning===!0?xs.setFromMatrixColumn(t,1):(xs.setFromMatrixColumn(t,0),xs.crossVectors(this.object.up,xs)),xs.multiplyScalar(e),this._panOffset.add(xs)}_pan(e,t){let n=this.domElement;if(this.object.isPerspectiveCamera){let r=this.object.position;xs.copy(r).sub(this.target);let i=xs.length();i*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*e*i/n.clientHeight,this.object.matrix),this._panUp(2*t*i/n.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(e*(this.object.right-this.object.left)/this.object.zoom/n.clientWidth,this.object.matrix),this._panUp(t*(this.object.top-this.object.bottom)/this.object.zoom/n.clientHeight,this.object.matrix)):(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.`),this.enablePan=!1)}_dollyOut(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_dollyIn(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_updateZoomParameters(e,t){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let n=this.domElement.getBoundingClientRect(),r=e-n.left,i=t-n.top,a=n.width,o=n.height;this._mouse.x=r/a*2-1,this._mouse.y=-(i/o)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(e){return Math.max(this.minDistance,Math.min(this.maxDistance,e))}_handleMouseDownRotate(e){this._rotateStart.set(e.clientX,e.clientY)}_handleMouseDownDolly(e){this._updateZoomParameters(e.clientX,e.clientX),this._dollyStart.set(e.clientX,e.clientY)}_handleMouseDownPan(e){this._panStart.set(e.clientX,e.clientY)}_handleMouseMoveRotate(e){this._rotateEnd.set(e.clientX,e.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(Ss*this._rotateDelta.x/t.clientHeight),this._rotateUp(Ss*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(e){this._dollyEnd.set(e.clientX,e.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(e){this._panEnd.set(e.clientX,e.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(e){this._updateZoomParameters(e.clientX,e.clientY),e.deltaY<0?this._dollyIn(this._getZoomScale(e.deltaY)):e.deltaY>0&&this._dollyOut(this._getZoomScale(e.deltaY)),this.update()}_handleKeyDown(e){let t=!1;switch(e.code){case this.keys.UP:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(Ss*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),t=!0;break;case this.keys.BOTTOM:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(-Ss*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),t=!0;break;case this.keys.LEFT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(Ss*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),t=!0;break;case this.keys.RIGHT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(-Ss*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),t=!0}t&&(e.preventDefault(),this.update())}_handleTouchStartRotate(e){if(this._pointers.length===1)this._rotateStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateStart.set(n,r)}}_handleTouchStartPan(e){if(this._pointers.length===1)this._panStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panStart.set(n,r)}}_handleTouchStartDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyStart.set(0,i)}_handleTouchStartDollyPan(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enablePan&&this._handleTouchStartPan(e)}_handleTouchStartDollyRotate(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enableRotate&&this._handleTouchStartRotate(e)}_handleTouchMoveRotate(e){if(this._pointers.length==1)this._rotateEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateEnd.set(n,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(Ss*this._rotateDelta.x/t.clientHeight),this._rotateUp(Ss*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(e){if(this._pointers.length===1)this._panEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panEnd.set(n,r)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyEnd.set(0,i),this._dollyDelta.set(0,(this._dollyEnd.y/this._dollyStart.y)**+this.zoomSpeed),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let a=(e.pageX+t.x)*.5,o=(e.pageY+t.y)*.5;this._updateZoomParameters(a,o)}_handleTouchMoveDollyPan(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enablePan&&this._handleTouchMovePan(e)}_handleTouchMoveDollyRotate(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enableRotate&&this._handleTouchMoveRotate(e)}_addPointer(e){this._pointers.push(e.pointerId)}_removePointer(e){delete this._pointerPositions[e.pointerId];for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId){this._pointers.splice(t,1);return}}_isTrackingPointer(e){for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId)return!0;return!1}_trackPointer(e){let t=this._pointerPositions[e.pointerId];t===void 0&&(t=new I,this._pointerPositions[e.pointerId]=t),t.set(e.pageX,e.pageY)}_getSecondPointerPosition(e){let t=e.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[t]}_customWheelEvent(e){let t=e.deltaMode,n={clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY};switch(t){case 1:n.deltaY*=16;break;case 2:n.deltaY*=100}return e.ctrlKey&&!this._controlActive&&(n.deltaY*=10),n}};function Ts(e){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(e.pointerId),this.domElement.ownerDocument.addEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.addEventListener(`pointerup`,this._onPointerUp)),this._isTrackingPointer(e)||(this._addPointer(e),e.pointerType===`touch`?this._onTouchStart(e):this._onMouseDown(e),this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grabbing`)))}function Es(e){this.enabled!==!1&&(e.pointerType===`touch`?this._onTouchMove(e):this._onMouseMove(e))}function Ds(e){switch(this._removePointer(e),this._pointers.length){case 0:this.domElement.releasePointerCapture(e.pointerId),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.dispatchEvent(_s),this.state=$.NONE,this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grab`);break;case 1:let t=this._pointers[0],n=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:n.x,pageY:n.y})}}function Os(e){let t;switch(e.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case Oe.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(e),this.state=$.DOLLY;break;case Oe.ROTATE:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=$.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=$.ROTATE}break;case Oe.PAN:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=$.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=$.PAN}break;default:this.state=$.NONE}this.state!==$.NONE&&this.dispatchEvent(gs)}function ks(e){switch(this.state){case $.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(e);break;case $.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(e);break;case $.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(e)}}function As(e){this.enabled!==!1&&this.enableZoom!==!1&&this.state===$.NONE&&(e.preventDefault(),this.dispatchEvent(gs),this._handleMouseWheel(this._customWheelEvent(e)),this.dispatchEvent(_s))}function js(e){this.enabled!==!1&&this._handleKeyDown(e)}function Ms(e){switch(this._trackPointer(e),this._pointers.length){case 1:switch(this.touches.ONE){case A.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(e),this.state=$.TOUCH_ROTATE;break;case A.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(e),this.state=$.TOUCH_PAN;break;default:this.state=$.NONE}break;case 2:switch(this.touches.TWO){case A.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(e),this.state=$.TOUCH_DOLLY_PAN;break;case A.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(e),this.state=$.TOUCH_DOLLY_ROTATE;break;default:this.state=$.NONE}break;default:this.state=$.NONE}this.state!==$.NONE&&this.dispatchEvent(gs)}function Ns(e){switch(this._trackPointer(e),this.state){case $.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(e),this.update();break;case $.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(e),this.update();break;case $.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(e),this.update();break;case $.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(e),this.update();break;default:this.state=$.NONE}}function Ps(e){this.enabled!==!1&&e.preventDefault()}function Fs(e){e.key===`Control`&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}function Is(e){e.key===`Control`&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}var Ls=class extends be{constructor(){super(),this.name=`RoomEnvironment`,this.position.y=-3.5;let e=new Ue;e.deleteAttribute(`uv`);let t=new Y({side:1}),n=new Y,r=new ft(16777215,900,28,2);r.position.set(.418,16.199,.3),this.add(r);let i=new V(e,t);i.position.set(-.757,13.219,.717),i.scale.set(31.713,28.305,28.591),this.add(i);let a=new v(e,n,6),o=new Pe;o.position.set(-10.906,2.009,1.846),o.rotation.set(0,-.195,0),o.scale.set(2.328,7.905,4.651),o.updateMatrix(),a.setMatrixAt(0,o.matrix),o.position.set(-5.607,-.754,-.758),o.rotation.set(0,.994,0),o.scale.set(1.97,1.534,3.955),o.updateMatrix(),a.setMatrixAt(1,o.matrix),o.position.set(6.167,.857,7.803),o.rotation.set(0,.561,0),o.scale.set(3.927,6.285,3.687),o.updateMatrix(),a.setMatrixAt(2,o.matrix),o.position.set(-2.017,.018,6.124),o.rotation.set(0,.333,0),o.scale.set(2.002,4.566,2.064),o.updateMatrix(),a.setMatrixAt(3,o.matrix),o.position.set(2.291,-.756,-2.621),o.rotation.set(0,-.286,0),o.scale.set(1.546,1.552,1.496),o.updateMatrix(),a.setMatrixAt(4,o.matrix),o.position.set(-2.193,-.369,-5.547),o.rotation.set(0,.516,0),o.scale.set(3.875,3.487,2.986),o.updateMatrix(),a.setMatrixAt(5,o.matrix),this.add(a);let s=new V(e,Rs(50));s.position.set(-16.116,14.37,8.208),s.scale.set(.1,2.428,2.739),this.add(s);let c=new V(e,Rs(50));c.position.set(-16.109,18.021,-8.207),c.scale.set(.1,2.425,2.751),this.add(c);let l=new V(e,Rs(17));l.position.set(14.904,12.198,-1.832),l.scale.set(.15,4.265,6.331),this.add(l);let u=new V(e,Rs(43));u.position.set(-.462,8.89,14.52),u.scale.set(4.38,5.441,.088),this.add(u);let d=new V(e,Rs(20));d.position.set(3.235,11.486,-12.541),d.scale.set(2.5,2,.1),this.add(d);let f=new V(e,Rs(100));f.position.set(0,20,0),f.scale.set(1,.1,1),this.add(f)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function Rs(e){return new we({color:0,emissive:16777215,emissiveIntensity:e})}var zs=64;function Bs(e){let t=new Set;Number.isInteger(e.indices)&&t.add(e.indices);let n=e.attributes;if(!n||typeof n!=`object`)throw Error(`Missing surface attributes`);for(let e of Object.values(n)){if(!Number.isInteger(e))throw Error(`Invalid surface attribute accessor`);t.add(e)}return[...t].sort((e,t)=>e-t)}function Vs(e,t,n){if((n.mode??4)!==4)throw Error(`Only triangle surfaces are supported`);let r=Bs(n),i=[],a=new Map;for(let t of r){let n=e.accessors?.[t];if(!n||typeof n!=`object`)throw Error(`Missing surface accessor`);if(n.sparse)throw Error(`Sparse accessors are not supported`);if(!Number.isInteger(n.bufferView))throw Error(`Accessor bufferView is required`);a.has(n.bufferView)||(a.set(n.bufferView,i.length),i.push(n.bufferView))}let o=[],s=0;for(let n of i){let r=e.bufferViews?.[n];if(!r||typeof r!=`object`||(r.buffer??0)!==0||!Number.isInteger(r.byteLength)||r.byteLength<=0)throw Error(`Invalid surface bufferView`);let i=r.byteOffset??0;if(!Number.isInteger(i)||i<0||i+r.byteLength>t.length)throw Error(`Surface bufferView is out of range`);let a=s,c=r.byteLength+3&-4;o.push({offset:i,byteLength:r.byteLength,start:a,padded:c}),s+=c}let c=r.map(t=>{let n=e.accessors[t],{bufferView:r,byteOffset:i=0,...o}=n;return{...o,bufferView:a.get(n.bufferView),...i?{byteOffset:i}:{}}}),l=o.map(({start:t,byteLength:n},r)=>{let a=e.bufferViews[i[r]],o={buffer:0,byteOffset:t,byteLength:n};return a.byteStride!==void 0&&(o.byteStride=a.byteStride),a.target!==void 0&&(o.target=a.target),o}),u={attributes:Object.fromEntries(Object.entries(n.attributes).map(([e,t])=>[e,r.indexOf(t)]))};Number.isInteger(n.indices)&&(u.indices=r.indexOf(n.indices)),n.mode!==void 0&&(u.mode=n.mode),n.material!==void 0&&(u.material=n.material);let d={...e,buffers:[{byteLength:s}],bufferViews:l,accessors:c,meshes:[{...e.meshes[0],primitives:[u]}]},f=new TextEncoder().encode(JSON.stringify(d)),p=f.length+3&-4,m=new Uint8Array(20+p+8+s),h=new DataView(m.buffer);h.setUint32(0,1179937895,!0),h.setUint32(4,2,!0),h.setUint32(8,m.length,!0),h.setUint32(12,p,!0),h.setUint32(16,1313821514,!0),m.fill(32,20,20+p),m.set(f,20);let g=20+p;h.setUint32(g,s,!0),h.setUint32(g+4,5130562,!0);for(let e of o)m.set(t.subarray(e.offset,e.offset+e.byteLength),g+8+e.start);return m}function Hs(e){if(!(e instanceof Uint8Array)||e.length<28||e.length>67108864)throw Error(`Invalid GLB buffer`);let t=new DataView(e.buffer,e.byteOffset,e.byteLength);if(t.getUint32(0,!0)!==1179937895||t.getUint32(4,!0)!==2||t.getUint32(8,!0)!==e.length||t.getUint32(16,!0)!==1313821514)throw Error(`Invalid GLB header`);let n=t.getUint32(12,!0),r=20+n;if(n%4||r+8>e.length||t.getUint32(r+4,!0)!==5130562)throw Error(`Invalid embedded GLB chunks`);let i=t.getUint32(r,!0);if(r+8+i!==e.length)throw Error(`Unexpected GLB chunks`);let a=JSON.parse(new TextDecoder(`utf-8`,{fatal:!0}).decode(e.subarray(20,r)));if(a.nodes?.length!==1||a.meshes?.length!==1||JSON.stringify(a.nodes[0])!==`{"mesh":0}`||a.buffers?.length!==1||a.buffers[0].uri!==void 0)throw Error(`Only one embedded Spark mesh is supported`);let o=a.meshes[0].primitives;if(!Array.isArray(o)||!o.length||o.length>zs)throw Error(`Invalid surface count`);if(o.length===1)return[e];let s=e.subarray(r+8,r+8+i);return o.map(e=>Vs(a,s,e))}function Us(e){if(!(e instanceof Uint8Array)||e.length<28||e.length>67108864)throw Error(`Invalid GLB buffer`);let t=new DataView(e.buffer,e.byteOffset,e.byteLength);if(t.getUint32(0,!0)!==1179937895||t.getUint32(4,!0)!==2||t.getUint32(8,!0)!==e.length||t.getUint32(16,!0)!==1313821514)throw Error(`Invalid GLB header`);let n=t.getUint32(12,!0),r=20+n;if(n%4||r+8>e.length||t.getUint32(r+4,!0)!==5130562)throw Error(`Invalid embedded GLB chunks`);let i=JSON.parse(new TextDecoder(`utf-8`,{fatal:!0}).decode(e.subarray(20,r)));if(i.nodes?.length!==1||i.meshes?.length!==1||JSON.stringify(i.nodes[0])!==`{"mesh":0}`||i.buffers?.length!==1||i.buffers[0].uri!==void 0)throw Error(`Only one embedded Spark mesh is supported`);let a=i.meshes[0].primitives,o=i.materials??[];if(!Array.isArray(a)||!a.length||a.length>zs||!Array.isArray(o))throw Error(`Invalid surface/material count`);let s=(e,t,n,r)=>{let i=e===void 0?t:e;if(!Array.isArray(i)||i.length!==n||i.some(e=>typeof e!=`number`||!Number.isFinite(e)||e<0||e>1))throw Error(`Unsupported embedded glTF `+r);return i},c=(e,t,n)=>{let r=e===void 0?t:e;if(typeof r!=`number`||!Number.isFinite(r)||r<0||r>1)throw Error(`Unsupported embedded glTF `+n);return r};return a.map(e=>{let t=e.material;if(t===void 0)return null;if(!Number.isInteger(t)||t<0||t>=o.length)throw Error(`Invalid embedded primitive material index`);let n=o[t],r=n?.pbrMetallicRoughness??{};if(!n||typeof n!=`object`||n.extensions||r.extensions||r.baseColorTexture||r.metallicRoughnessTexture||n.normalTexture||n.occlusionTexture||n.emissiveTexture)throw Error(`Unsupported embedded glTF material textures or extensions`);let i=n.alphaMode??`OPAQUE`;if(![`OPAQUE`,`MASK`,`BLEND`].includes(i))throw Error(`Unsupported embedded glTF alpha mode`);if(n.doubleSided!==void 0&&typeof n.doubleSided!=`boolean`)throw Error(`Invalid embedded glTF doubleSided flag`);if(n.name!==void 0&&typeof n.name!=`string`)throw Error(`Invalid embedded glTF material name`);return{index:t,name:n.name??``,baseColorFactor:s(r.baseColorFactor,[1,1,1,1],4,`baseColorFactor`),metallicFactor:c(r.metallicFactor,1,`metallicFactor`),roughnessFactor:c(r.roughnessFactor,1,`roughnessFactor`),emissiveFactor:s(n.emissiveFactor,[0,0,0],3,`emissiveFactor`),alphaMode:i,alphaCutoff:c(n.alphaCutoff,.5,`alphaCutoff`),doubleSided:n.doubleSided??!1}})}async function Ws(e,t,n,r=fetch){if(!Number.isSafeInteger(n)||n<1||n>268435456)throw Error(`Invalid asset length`);let i;if(e.gzip&&typeof DecompressionStream==`function`){if(e.gzip.file!==e.file+`.gz`||!Number.isSafeInteger(e.gzip.bytes)||e.gzip.bytes<1)throw Error(`Invalid compressed asset`);try{i=new DecompressionStream(`gzip`)}catch{}}let a=new AbortController,o,s=()=>{clearTimeout(o),o=setTimeout(()=>a.abort(),3e4)};s();try{let o=await r(new URL(i?e.gzip.file:e.file,t),{signal:a.signal});if(!o.ok)throw Error(`Asset download failed: `+o.status);if(!o.body)throw Error(`Asset response body is unavailable`);let c=(i?o.body.pipeThrough(i):o.body).getReader(),l=new Uint8Array(n),u=0;try{for(;;){let{done:e,value:t}=await c.read();if(e)break;if(u+t.length>n)throw await c.cancel(),Error(`Asset exceeds its preservation record`);l.set(t,u),u+=t.length,s()}}finally{c.releaseLock()}if(u!==n)throw Error(`Asset byte count differs from preservation record`);return l}catch(e){throw a.signal.aborted?Error(`Asset download stalled. Check your connection and retry.`):e}finally{clearTimeout(o)}}var Gs=class{core;catalogs=new Map;cache=new Map;packageCache;externalProject;externalMeshes=new Map;externalGeometry=new Map;setExternalMeshes(e,t){for(let e of this.externalGeometry.values())e.then(e=>{for(let t of e.surfaces??[e])t.geometry.dispose()},()=>{});this.externalGeometry=new Map,this.externalProject=e,this.externalMeshes=t??new Map}proceduralPlane;constructor(e){this.core=e}defaultPlane(){if(this.proceduralPlane)return this.proceduralPlane;let e=.05,t=new ze;return t.setAttribute(`position`,new E([-.05,e,0,-.05,-.05,0,e,-.05,0,e,e,0],3)),t.setAttribute(`normal`,new E([0,0,1,0,0,1,0,0,1,0,0,1],3)),t.setAttribute(`uv`,new E([0,0,0,1,1,1,1,0],2)),t.setIndex([0,1,3,2,3,1]),t.computeBoundingBox(),t.computeBoundingSphere(),t.userData.preservedAsset=!1,t.userData.sparkProceduralPlane=!0,this.proceduralPlane={geometry:t,vertices:4,triangles:2},this.proceduralPlane}async loadCatalog(e){let t=this.catalogs.get(e);return t||(t=fetch(e+`/catalog.json`).then(async e=>{if(!e.ok)throw Error(`Preserved asset catalog is missing; rebuild the editor.`);let t=await e.json();if(t.schema!==`spark-revival-assets/0.1`||!Object.keys(t.source_document_hashes).length)throw Error(`Unsupported asset catalog.`);return t}).catch(t=>{throw this.catalogs.delete(e),t}),this.catalogs.set(e,t)),t}async bind(e,t=[]){if(e.package)return this.bindPackage(e,t);if(e.preview.nodes.some(e=>e.asset_locator===`spark-procedural:plane-0.1x0.1`)){let t;return n=>n===`spark-procedural:plane-0.1x0.1`?Promise.resolve(this.defaultPlane()):(t??=this.bindCatalog(e),t.then(e=>e(n)))}return this.bindCatalog(e)}async bindCatalog(e){let t=[`/assets/gaze`,`/assets/tinsel`].map(Ji),n=(await Promise.allSettled(t.map(e=>this.loadCatalog(e)))).flatMap((n,r)=>n.status===`fulfilled`&&Object.entries(n.value.source_document_hashes).every(([t,n])=>e.source_documents[t]?.original_sha256===n)?[{base:t[r],catalog:n.value}]:[]);if(n.length!==1)throw Error(`No unambiguous verified local asset bundle matches this project generation.`);let{base:r,catalog:i}=n[0];return e=>{let t=i.assets[e];if(!t)throw Error(`No staged mesh for ${e}`);if(!/^[a-f0-9]{64}\.glb$/.test(t.file)||t.file!==t.sha256+`.glb`)throw Error(`Invalid catalog asset path.`);let n=this.cache.get(t.sha256);return n||(n=this.read(r,t).catch(e=>{throw this.cache.delete(t.sha256),e}),this.cache.set(t.sha256,n)),n}}readMeshAssets(e,t){try{return this.core.packageAssets(e,t)}catch(n){if(!(n instanceof Error))throw n;let r=n.message.startsWith(`Missing or ambiguous packaged asset:`);if(r&&t.length===1)return{};if(!r&&n.message!==`Requested asset bytes exceed 24 MiB`||t.length<2)throw n;let i=Math.floor(t.length/2);return{...this.readMeshAssets(e,t.slice(0,i)),...this.readMeshAssets(e,t.slice(i))}}}bindPackage(e,t){let n=e.package,r=e.preview.nodes.flatMap(e=>e.asset_locator?[e.asset_locator]:[]),i=e.preview.compiled_document?[]:e.nodes.filter(e=>e.model===`gltf`).map(e=>{let t=JSON.parse(e.properties_json).assetLocator;if(typeof t!=`string`||!t)throw Error(`Packaged prefab has no source asset locator.`);return t}),a=this.externalProject===e?this.externalMeshes:void 0,o=this.externalGeometry,s=[...new Set([...i,...r,...t])].filter(e=>!e.startsWith(`spark-procedural:`)&&!a?.has(e)).sort(),c=JSON.stringify(s),l=this.packageCache;l&&l.locators===c&&l.source.sha256===n.sha256&&l.source.archive_hex===n.archive_hex&&l.source.root_document===n.root_document&&l.source.source_member===n.source_member||(this.packageCache={source:n,locators:c,assets:this.readMeshAssets(n,s)});let u=this.packageCache.assets;return e=>{if(e===`spark-procedural:plane-0.1x0.1`)return Promise.resolve(this.defaultPlane());if(e.startsWith(`spark-procedural:`))return Promise.reject(Error(`Unsupported procedural mesh locator.`));let t=a?.get(e);if(t){let n=o.get(e);return n||(n=t().catch(t=>{throw o.delete(e),t}),o.set(e,n)),n}let n=u[e];if(!n)return Promise.reject(Error(`No packaged mesh for `+e));let r=this.cache.get(n.sha256);return r||(r=Promise.resolve().then(()=>{if(n.data_hex.length!==n.bytes*2||!/^[0-9a-f]*$/.test(n.data_hex))throw Error(`Invalid packaged asset bytes.`);let e=new Uint8Array(n.bytes);for(let t=0;t<e.length;t++)e[t]=parseInt(n.data_hex.slice(t*2,t*2+2),16);return this.decode(e,n)}).catch(e=>{throw this.cache.delete(n.sha256),e}),this.cache.set(n.sha256,r)),r}}async read(e,t){let n=await Ws(t,new URL(e+`/`,location.href),t.bytes);return this.decode(n,t)}async decode(t,n){if(t.length!==n.bytes)throw Error(`Mesh byte count differs from preservation record.`);let r=Hs(t),i=Us(t);if(r.length!==i.length)throw Error(`GLB material/primitive count mismatch.`);if(r.length>1){if([...new Uint8Array(await crypto.subtle.digest(`SHA-256`,new Uint8Array(t)))].map(e=>e.toString(16).padStart(2,`0`)).join(``)!==n.sha256)throw Error(`Multisurface mesh fingerprint differs from preservation record.`);let e=r.map(e=>this.core.mesh(e)),a=e.reduce((e,t)=>e+t.vertex_count,0),o=e.reduce((e,t)=>e+t.triangle_count,0);if(n.vertex_count!==void 0&&n.vertex_count!==a||n.triangle_count!==void 0&&n.triangle_count!==o)throw Error(`Multisurface geometry count differs from preservation record.`);let s=e.map((e,t)=>this.geometry(e,i[t]));return{geometry:s[0].geometry,vertices:a,triangles:o,surfaces:s}}let a;try{a=this.core.mesh(t)}catch(r){if(!/Unsupported mesh attribute: (JOINTS_0|WEIGHTS_0)/.test(String(r)))throw r;let i=new Uint8Array(t),a=new Uint8Array(await crypto.subtle.digest(`SHA-256`,i));if(Array.from(a,e=>e.toString(16).padStart(2,`0`)).join(``)!==n.sha256)throw Error(`Skinned mesh fingerprint differs from preservation record.`);let{openLargeGlb:o}=await e(async()=>{let{openLargeGlb:e}=await import(`./large-glb-co8lybr6.js`);return{openLargeGlb:e}},__vite__mapDeps([9,10])),s=await o(new Blob([i]),()=>{},!0);if(n.vertex_count!==void 0&&n.vertex_count!==s.vertices||n.triangle_count!==void 0&&n.triangle_count!==s.triangles)throw s.geometry.dispose(),Error(`Skinned mesh geometry count differs from preservation record.`);return s}if(a.source_sha256!==n.sha256||n.vertex_count!==void 0&&a.vertex_count!==n.vertex_count||n.triangle_count!==void 0&&a.triangle_count!==n.triangle_count)throw Error(`Mesh fingerprint or geometry count differs from preservation record.`);return this.geometry(a,i[0])}geometry(e,t){let n=new ze;return n.setAttribute(`position`,new E(e.positions,3)),n.setIndex(e.indices),e.normals?n.setAttribute(`normal`,new E(e.normals,3)):n.computeVertexNormals(),e.tangents&&n.setAttribute(`tangent`,new E(e.tangents,4)),e.uvs&&n.setAttribute(`uv`,new E(e.uvs,2)),e.colors&&n.setAttribute(`color`,new E(e.colors,4)),n.computeBoundingBox(),n.computeBoundingSphere(),n.userData.preservedAsset=!0,{geometry:n,vertices:e.vertex_count,triangles:e.triangle_count,...t===void 0?{}:{embeddedMaterialIndex:t?.index??null,embeddedMaterialInfo:t}}}};function Ks(e){if(!e||typeof e!=`object`||Array.isArray(e))throw Error(`Expected a compiled face object.`);return e}function qs(e,t){let n=Ks(t);if(n.modelName!==`facehigh`)throw Error(`Expected a compiled facehigh model.`);let r=Object.hasOwn(n,`indicesType`)?Ks(n.indicesType):{};if(Object.hasOwn(r,`modelName`)&&r.modelName!==`faceIndices`)throw Error(`Unexpected compiled face indices model.`);let i=e.compiledFaceDefaults(`facehigh`).fields,a=e=>{let t=i[`indicesType.`+e],n=Object.hasOwn(r,e)?r[e]:t.value,a=t.enum_values?.find(e=>typeof n==`string`?e.name===n:Number.isSafeInteger(n)&&e.value===n);if(!a)throw Error(`Unsupported compiled face indices `+e+`.`);return a.name};return{mouth_mode:a(`mouth`),eyes_mode:a(`eyes`),draw_halo:a(`halo`)===`on`}}var Js={schema:`spark-revival.native-eye-rest.v1`,template_sha256:`f14fa13a969c4e1c6cb342b83a1f8a52f9a3f3436d178c88cef91d555c242e7f`,unit:`m`,indices:{left:[119,66],right:[661,608]},points:{left:[[-.01843198947608471,.031422361731529236,-.03663531318306923],[-.046363696455955505,.03206135705113411,-.04234535992145538]],right:[[.0184293445199728,.031422361731529236,-.03663531318306923],[.0463610514998436,.03206135705113411,-.04234535992145538]]},centers:{left:[-.03239784389734268,.03174185752868652,-.04949033260345459],right:[.032395198941230774,.03174185752868652,-.04949033260345459]},wasm_sha256:`f23df4536573ca822739eb8e54b71e5d89c8d01c21808c0cc416d56b72a52515`,evidence_sha256:{"evidence/eyeball-template-binding-2026-11-03.json":`919d622e5568d25639baa7390660e1284ba18420a50f4dee72e484de2756c96d`,"evidence/eyeball-scene-scale-2026-11-03.json":`a6d7b1ac304ad6c370dc646fb94d39795c2c2ec3f445876442ff7d8cd4d2bccf`,"fixtures/face/native-eyeball-center-meters-2026-11-03.json":`e82c754fa5186f94c515906de81a81b96d1da7360a76e923df3e448c0cc3ed23`,"evidence/eyeball-center-template-native-wasm-2026-11-03.json":`e22814b01a1c750edc2f7b6dd66a6fc08286e6427a7d00b5dad7c6d057f93c28`}},Ys=`f14fa13a969c4e1c6cb342b83a1f8a52f9a3f3436d178c88cef91d555c242e7f`,Xs=class{core;pending=new Map;template;constructor(e){this.core=e}neutralCompiled(e){return this.neutral(qs(this.core,e))}neutral(e){let t=JSON.stringify([e.mouth_mode,e.draw_halo,e.eyes_mode]),n=this.pending.get(t);return n||(n=this.read(e).catch(e=>{throw this.pending.delete(t),e}),this.pending.set(t,n)),n}async loadTemplate(){let e=await fetch(Ji(`/assets/face/`+Ys+`.bin`));if(!e.ok)throw Error(`Preserved face template is missing; rebuild the editor.`);let t=new Uint8Array(await e.arrayBuffer());if(t.length!==77932)throw Error(`Face template byte count differs from the preservation record.`);let n=this.core.nativeFace(t),r=n.geometry;if(r.source_sha256!==Ys||r.vertex_count!==1351||r.indices.length!==7554)throw Error(`Face template fingerprint or geometry counts differ from the preservation record.`);if(Math.fround(n.position_scale)!==Math.fround(1/960))throw Error(`Native face scale differs from the preserved runtime.`);return{bytes:t,native:n}}async eyeCenters(){this.template||=this.loadTemplate().catch(e=>{throw this.template=void 0,e});let{native:e}=await this.template;if(Js.template_sha256!==Ys||Js.unit!==`m`)throw Error(`Native eye fallback template or units differ.`);for(let t of[`left`,`right`])for(let[n,r]of Js.indices[t].entries())for(let i=0;i<3;i++)if(Math.fround(e.geometry.positions[r*3+i])!==Math.fround(Js.points[t][n][i]))throw Error(`Native eye fallback vertices differ from the template.`);return{left:new _().fromArray(Js.centers.left),right:new _().fromArray(Js.centers.right)}}async read(e){this.template||=this.loadTemplate().catch(e=>{throw this.template=void 0,e});let{bytes:t,native:n}=await this.template,r=n.geometry,i=this.core.faceTopology(t,e),a=new ze;return a.setAttribute(`position`,new E(r.positions,3)),a.setAttribute(`normal`,new E(r.normals,3)),a.setAttribute(`uv`,new E(r.uvs,2)),a.setIndex(i.indices),a.computeBoundingBox(),a.computeBoundingSphere(),a.userData.preservedAsset=!0,a.userData.neutralFace=!0,a.userData.faceTopology={...e,settings:i.settings,selectedFields:i.selected_fields},{geometry:a,vertices:r.vertex_count,triangles:i.indices.length/3}}},Zs=`f14fa13a969c4e1c6cb342b83a1f8a52f9a3f3436d178c88cef91d555c242e7f`,Qs=new Map;function $s(e=`legacy`){let t=Qs.get(e);return t||(t=ec(e).catch(t=>{throw Qs.delete(e),t}),Qs.set(e,t)),t}async function ec(e){let t=await fetch(Ji(`/assets/face/motion/`+(e===`temporal`?`temporal.json`:`catalog.json`)));if(!t.ok)throw Error(`Recorded face motion is missing. Rebuild the editor.`);let n=await t.json();if(!/^[a-f0-9]{64}\.json$/.test(n.file)||n.file!==n.sha256+`.json`||!Number.isInteger(n.bytes)||n.bytes<1||n.bytes>16777216)throw Error(`Invalid recorded-motion catalog.`);let r=await fetch(Ji(`/assets/face/motion/`+n.file));if(!r.ok)throw Error(`Recorded face motion could not be loaded.`);let i=await r.arrayBuffer();if(i.byteLength!==n.bytes)throw Error(`Recorded motion byte count differs from its preservation record.`);let a=Array.from(new Uint8Array(await crypto.subtle.digest(`SHA-256`,i)),e=>e.toString(16).padStart(2,`0`)).join(``);if(a!==n.sha256)throw Error(`Recorded motion fingerprint differs from its preservation record.`);let o=JSON.parse(new TextDecoder().decode(i));if(o.schema!==`spark-revival.face-motion.v1`||o.template_sha256!==Zs||o.vertex_count!==1293||!Number.isFinite(o.fps)||o.fps<=0||o.fps>120||!Array.isArray(o.frames)||o.frames.length!==60)throw Error(`Unsupported recorded face motion.`);if(o.capture?.width!==640||o.capture.height!==480||o.capture.orientation!==0||o.capture.calibration!==`recovered-fallback`)throw Error(`Unsupported recorded camera calibration.`);for(let[e,t]of o.frames.entries()){if(t.index!==e+1||!Array.isArray(t.positions)||t.positions.length!==3879||!Array.isArray(t.matrix)||t.matrix.length!==16||[...t.positions,...t.matrix].some(e=>!Number.isFinite(e)||Math.abs(e)>1e3))throw Error(`Invalid recorded face frame.`);if(!t.camera||t.camera.fx!==560||t.camera.fy!==560||t.camera.cx!==320||t.camera.cy!==240)throw Error(`Recorded camera differs from the fitted sequence.`)}return o.verified_sha256=a,o.variant=e,o}function tc(e,t){e.matrixWorldAutoUpdate=!1,e.matrixWorld.copy(t),e.matrixWorldNeedsUpdate=!0}function nc(e){e.matrixWorldAutoUpdate=!0,e.matrixWorldNeedsUpdate=!0}function rc(e,t){e.matrix.fromArray(t.map(Math.fround)),e.matrixAutoUpdate=!1,e.matrixWorldNeedsUpdate=!0}function ic(e,t,n,r){if(!(t>0))throw Error(`timeDriver duration must be positive`);if(!n){let n=Math.min(1,Math.max(0,e/t));return r&&e>t?0:n}if(!r){let n=e/t;return n-Math.floor(n)}let i=t*2,a=(e%i+i)%i/t;return a<=1?a:2-a}var ac=e=>typeof e==`number`&&Number.isFinite(e)&&Number.isFinite(Math.fround(e));function oc(e,t){if(e.length!==1)throw Error(`Ambiguous or missing `+t);return e[0]}var sc=(e,t)=>(e.children??[]).filter(e=>e.modelName===t);function cc(e,t){return oc(sc(e,t),t).children??[]}function lc(e,t){if(e===0&&ac(t))return{type:`float`,animated:!1,sample:()=>t};if(e===4&&typeof t==`boolean`)return{type:`bool`,animated:!1,sample:()=>t};if(e===2&&Array.isArray(t)&&t.length===3&&t.every(ac))return{type:`vec3`,animated:!1,sample:()=>t};throw Error(`Unsupported legacy value type`)}function uc(e,t){if(e.animated||e.type!==t)throw Error(`A static `+t+` input is required`);return e.sample(0)}function dc(e,t,n){if(e.type===`bool`||t.type===`bool`)throw Error(`Invalid arithmetic input`);let r=e.type===`vec3`||t.type===`vec3`?`vec3`:`float`,i=r=>{let i=e.sample(r),a=t.sample(r);return typeof i==`number`&&typeof a==`number`?n(i,a):[0,1,2].map(e=>n(typeof i==`number`?i:i[e],typeof a==`number`?a:a[e]))};return!e.animated&&!t.animated?lc(r===`vec3`?2:0,i(0)):{type:r,animated:!0,sample:i}}function fc(e){if(typeof e!=`string`||!/^[-]?\d{1,20}$/.test(e))throw Error(`Invalid block tag`);let t=BigInt(e);if(t<-(1n<<63n)||t>=1n<<64n)throw Error(`Oversized block tag`);return BigInt.asUintN(64,t).toString()}function pc(e){let t=e.replace(/("portTag"\s*:\s*)(-?\d+)(?=\s*[,}])|"(?:\\[\s\S]|[^"\\])*"/g,(e,t,n)=>t?t+`"`+n+`"`:e);return JSON.parse(t)}function mc(e,t,n){if(e.isBlockDocument!==!0)throw Error(`Expected a legacy block document`);let r=oc(cc(e,`patch_graphs_model`).filter(e=>e.modelName===`patch_graph_model`),`legacy graph`),i=oc(sc(oc(sc(e,`scene`),`scene`),`block_root_object_model`),`block root`),a=cc(i,`block_inputs_model`),o=oc(cc(i,`block_outputs_model`).filter(e=>e.modelName===`block_port_model`&&fc(e.portTag)===fc(t)),`block output`),s=new Map,c=new Map,l=[],u=e=>{for(let t of sc(e,`connections_model`))l.push(...t.children??[]);let t=e===r?e.children??[]:sc(e,`patches_model`).flatMap(e=>e.children??[]);for(let e of t.filter(e=>e.modelName===`patch_model`)){if(!e.identifier||c.has(e.identifier)||c.size>4096)throw Error(`Invalid graph member`);c.set(e.identifier,e);for(let[t,n]of[[`patch_input_ports_model`,!0],[`patch_output_ports_model`,!1]])for(let r of cc(e,t)){if(r.modelName!==`port_model`||!r.identifier||s.has(r.identifier)||typeof r.portTag!=`string`)throw Error(`Invalid saved port`);s.set(r.identifier,{id:r.identifier,row:r,owner:e,input:n})}u(e)}};u(r);let d=new Map;for(let e of l){let t=s.get(e.fromPort??``),n=s.get(e.toPort??``);if(!t||!n||d.has(n.id)||t.owner.identifier!==e.fromPatch||n.owner.identifier!==e.toPatch)throw Error(`Ambiguous saved wire`);d.set(n.id,t.id)}let f=(e,t)=>oc(cc(e,`patch_input_ports_model`).filter(e=>e.portTag===t),`input `+t).identifier,p=e=>r.valuesMap?.[e.id]??e.row.defaultValue,m=new Set,h=new Map;function g(e){let t=new Set;for(;;){if(t.has(e)||t.size>192)throw Error(`Cyclic or overly deep block connection`);t.add(e);let n=s.get(e);if(!n)throw Error(`Missing saved port`);let r=d.get(e);if(r)e=r;else if(!n.input&&(n.owner.prototype===`builtin.group.input`||n.owner.prototype===`builtin.group.output`))e=oc(cc(n.owner,`patch_input_ports_model`),`forwarded port`).identifier;else return n}}function _(e){let t=g(e),r=t.id,i=h.get(r);if(i)return i;if(m.has(r)||m.size>48)throw Error(`Cyclic block computation`);m.add(r);try{let e=t.owner,i=t=>_(f(e,t)),o;if(t.input){let e=p(t);o=lc(e?.type,e?.value)}else{if(t.row.portTag!==`100`)throw Error(`Unsupported output socket`);switch(e.prototype){case`builtin.blockInputInside`:{let t=oc(a.filter(t=>t.modelName===`block_port_model`&&t.identifier===e.dataModelIdentifier),`block input`);if(!t.identifier?.startsWith(`block_port_model:`))throw Error(`Invalid block input identity`);let r=s.get(f(e,`1`)),i=s.get(f(e,`3`)),c=p(r);if(d.has(r.id)||d.has(i.id)||c?.type!==6||c.value!==t.identifier)throw Error(`Unresolved block input binding`);let l=p(i),u=t.defaultValue;if(l?.type!==u?.type||JSON.stringify(l?.value)!==JSON.stringify(u?.value))throw Error(`Inconsistent block input default`);let m=n[`block_input_port_model:`+t.identifier.slice(17)];if(m&&m.t!=={0:`double`,2:`vec3`,4:`bool`}[u.type])throw Error(`Block input override type differs`);o=lc(u?.type,m?m.v:u?.value);break}case`builtin.IfThenElseOperator`:o=i(uc(i(`1`),`bool`)?`2`:`3`);break;case`builtin.binaryScalarAddOperator`:o=dc(i(`1`),i(`2`),(e,t)=>e+t);break;case`builtin.binaryScalarMulOperator`:o=dc(i(`1`),i(`2`),(e,t)=>e*t);break;case`builtin.binaryScalarDivOperator`:{let e=uc(i(`2`),`float`);if(e===0)throw Error(`Zero divisor`);o=dc(i(`1`),lc(0,e),(e,t)=>e/t);break}case`builtin.timeDriverWithEnabled`:{if(!uc(i(`2`),`bool`)||!uc(i(`4`),`bool`)||uc(i(`5`),`bool`)||uc(i(`6`),`bool`))throw Error(`Unsupported driver timing or reset`);let e=uc(i(`1`),`float`),t=uc(i(`3`),`bool`);if(!(e>0))throw Error(`Invalid loop duration`);o={type:`float`,animated:!0,sample:n=>ic(n,e,!0,t)};break}case`builtin.animation`:{let t=i(`1`),n=g(f(e,`2`)),r=n.owner;if(t.type!==`float`||n.input||n.row.portTag!==`100`||r.prototype!==`builtin.sampler`)throw Error(`Unsupported animation sampler`);let a=uc(_(f(r,`1`)),`vec3`),c=uc(_(f(r,`2`)),`vec3`),l=g(f(r,`3`)),u=p(l),d=s.get(f(r,`3`)).row,m=oc(sc(d,`port_metadata_model`),`sampler metadata`).enumOptions,h=u?.value;if(!l.input||u?.type!==5||h!==0&&h!==6||m?.[h]!==[`Linear`,`Quadratic In-Out`][h===0?0:1])throw Error(`Unknown animation curve`);o={type:`vec3`,animated:t.animated,sample:e=>{let n=t.sample(e),r=h===0?n:n<.5?2*n*n:1-2*(1-n)*(1-n);return a.map((e,t)=>e+(c[t]-e)*r)}};break}default:throw Error(`Unsupported legacy operation`)}}return h.set(r,o),o}finally{m.delete(r)}}let v=_(f(oc([...c.values()].filter(e=>e.prototype===`builtin.blockOutputInside`&&e.dataModelIdentifier===o.identifier),`block output setter`),`100`));if(v.type!==`vec3`)throw Error(`The bound block output is not a vector`);return{animated:v.animated,sample:e=>v.sample(e)}}var hc=new WeakMap;function gc(e,n,i,a){if(!e.package)return;let o=e.nodes.filter(e=>e.document===i.document&&e.model===`block_model`).map(e=>JSON.parse(e.properties_json)).filter(e=>Array.isArray(e.instances)&&e.instances.filter(e=>e===i.identifier).length>0);if(o.length!==1||o[0].instances.filter(e=>e===i.identifier).length!==1)return;let s=o[0].assetLocator;if(typeof s==`string`&&s.endsWith(`.arblock`)&&o[0].excludeFromPackage!==!0)try{let o=hc.get(e);if(o||hc.set(e,o=new Map),!o.has(s)){o.set(s,void 0);let i=n.packageAssets(e.package,[s])[s];if(!i||i.bytes<=0||i.bytes>4194304)return;let a=vt(i.data_hex);if(i.bytes!==a.length)return;let c=0,l=t(a,{filter:e=>e.name===`main.json`&&(c++,e.originalSize>0&&e.originalSize<=8388608)});if(c!==1||!l[`main.json`])return;let u=pc(r(l[`main.json`]));o.set(s,u)}let c=o.get(s),l=JSON.parse(i.properties_json).customPortValues??{};return!c||!l||typeof l!=`object`||Array.isArray(l)?void 0:mc(c,a,l)}catch{return}}var _c=e=>typeof e==`number`&&Number.isFinite(e),vc=(e,t=!1)=>({factor:e,gesture:t}),yc=(e,t)=>{let n=e.values?.filter(e=>e.port===t),r=n?.[0]?.value;return n?.length===1&&r?.t===`double`&&_c(r.v)?r.v:void 0};function bc(e,t){if(e.preview.compiled_document)return[];let n=new Map(e.preview.nodes.map(e=>[e.id,e])),r=[];for(let i of e.nodes){if(i.pointer!==``||i.model!==`document`)continue;let a=JSON.parse(i.properties_json),o=a.visual_programming;if(!a.usingPatchesV2||!Array.isArray(o?.patches)||!Array.isArray(o?.connections)||!Array.isArray(o?.graphs)||o.graphs.length!==1||o.graphs[0]?.modelName!==`patch_graph`||!Array.isArray(o.graphs[0].subpatches))continue;let s=new Set(o.graphs[0].subpatches),c=new Map,l=new Set;for(let e of o.patches)e&&s.has(e.identifier)&&(c.has(e.identifier)&&l.add(e.identifier),c.set(e.identifier,e));let u=new Map;for(let e of o.connections){if(!e||!s.has(e.toPatch))continue;let t=u.get(e.toPatch);t||u.set(e.toPatch,t=new Map);let n=String(e.toPort),r=t.get(n);r||t.set(n,r=[]),r.push(e)}let d=new Map;for(let t of e.nodes){if(t.document!==i.document||!t.identifier||!n.has(t.id))continue;let e=d.get(t.identifier);e||d.set(t.identifier,e=[]),e.push(t)}let f=new Map;for(let e of c.values()){if(e.modelName!==`consumer_patch_model`||!e.object||!u.has(e.identifier))continue;let t=e.object+`|`+e.objectProperty,n=f.get(t);n||f.set(t,n=[]),n.push(e)}let p=new Map;function m(n){let r=c.get(n.fromPatch);if(!t||!r?.object||r.modelName!==`producer_patch_model`||l.has(r.identifier)||u.has(r.identifier))return;let i=d.get(r.object);if(i?.length!==1||i[0].model!==`block_scene_model`||[...c.values()].some(e=>e.object===r.object&&e.modelName===`consumer_patch_model`&&u.has(e.identifier)&&![0,1,2,3].includes(e.objectProperty)))return;let a=String(n.fromPort),o=r.object+`|`+a;return p.has(o)||p.set(o,gc(e,t,i[0],a)),p.get(o)}function h(e,t,n){let r=c.get(e.fromPatch),i=String(e.fromPort);if(!r||r.modelName!==`template_patch_model`||l.has(r.identifier)||n.has(r.identifier)||n.size>=24)return;let a=u.get(r.identifier),o=t===`scale`?`builtin.pinchGesture`:`builtin.group.rotateGesture`;if(r.templateId===o&&i===`101`&&!a){let e=r.values;return e?.length===1&&e[0].port===`2`&&e[0].value?.t===`bool`&&e[0].value.v===!0?vc(1,!0):void 0}if(r.templateId!==`builtin.variadicMathMul`||i!==`100`||r.variantInfo!==0)return;let s=r.variadicInfo?.input;if(!Number.isInteger(s)||s===void 0||s<2||s>32)return;let d=new Set(n);d.add(r.identifier);let f=new Set(Array.from({length:s},(e,t)=>String(t+1)));if([...a?.keys()??[]].some(e=>!f.has(e))||(r.values??[]).some(e=>!f.has(e.port)))return;let p=vc(1);for(let e of f){let n=a?.get(e),i=yc(r,e),o=n?.length===1?h(n[0],t,d):!n&&i!==void 0?vc(i):void 0;if(!o||p.gesture&&o.gesture||(p=vc(p.factor*o.factor,p.gesture||o.gesture),!_c(p.factor)))return}return p}for(let e of f.values()){if(e.length!==1)continue;let t=e[0],i=t.objectProperty===2?`scale`:t.objectProperty===3?`rotation`:void 0;if(!i||t.variantInfo!==10||l.has(t.identifier))continue;let a=d.get(t.object);if(a?.length!==1||![`sceneObject`,`block_scene_model`,`3_d_object_instance_model`,`plane`].includes(a[0].model))continue;let o=u.get(t.identifier),s=o.get(`101`);if(o.size!==1||s?.length!==1)continue;let f=n.get(a[0].id),p=s[0],g;if(i===`scale`){let e=m(p);if(e){r.push({node:f,field:i,components:[vc(1),vc(1),vc(1)],blockScale:e});continue}let t=c.get(p.fromPatch);if(t?.modelName===`template_patch_model`&&t.templateId===`builtin.variadicMathMul`&&t.variantInfo===5&&t.variadicInfo?.input===2&&!l.has(t.identifier)&&String(p.fromPort)===`100`){let e=u.get(t.identifier),n=e?.get(`1`),r=e?.get(`2`);if(e?.size!==2||n?.length!==1||r?.length!==1)continue;let i=m(n[0]),a=m(r[0]);if(!!i==!!a)continue;g=i??a,p=i?r[0]:n[0]}}if(String(p.fromPort)!==`100`)continue;let _=c.get(p.fromPatch);if(!_||l.has(_.identifier)||_.modelName!==`template_patch_model`||_.templateId!==`builtin.group.pack`||_.variantInfo!==14)continue;let v=u.get(_.identifier),y=[`1`,`2`,`3`];if(!v||[...v.keys()].some(e=>!y.includes(e))||(_.values??[]).some(e=>!y.includes(e.port)))continue;let b=[];for(let e of y){let t=v.get(e);if(t){let e=t.length===1?h(t[0],i,new Set):void 0;if(!e)break;b.push(e)}else{let t=(_.values??[]).some(t=>t.port===e)?yc(_,e):0;if(t===void 0||i===`rotation`&&t!==0)break;b.push(vc(t))}}b.length===3&&b.some(e=>e.gesture)&&r.push({node:f,field:i,components:[b[0],b[1],b[2]],...g?{blockScale:g}:{}})}}return r}function xc(e,t){let n=Math.hypot(...e),r=Math.hypot(...t);if(n>0&&r>0)return{ratio:r/n,angle:Math.atan2(e[0]*t[1]-e[1]*t[0],e[0]*t[0]+e[1]*t[1])}}var Sc=class{core;scale=1;angle=0;seconds=0;states=[];constructor(e,t,n){this.core=n;let r=new Map;for(let n of e){let e=t.get(n.node.id);if(!e||n.blockScale&&!n.blockScale.animated&&!n.components.some(e=>e.gesture)&&n.blockScale.sample(0).every((e,t)=>e*n.components[t].factor===n.node.transform.scale[t]))continue;let i=r.get(n.node.id);i||r.set(n.node.id,i={source:n.node,object:e}),i[n.field]=n}this.states=[...r.values()]}get active(){return this.states.length>0}get handlesGesture(){return this.states.some(e=>[e.scale,e.rotation].some(e=>e?.components.some(e=>e.gesture)))}get animated(){return this.states.some(e=>e.scale?.blockScale?.animated)}step(e){if(!(!Number.isFinite(e)||e<0||e===this.seconds)){this.seconds=e;for(let e of this.states)e.scale?.blockScale?.animated&&this.apply(e)}}update(e,t){let n=this.scale*e,r=this.angle+t;if(!(!_c(n)||n<=0||!_c(r)||!Number.isFinite(Math.fround(n))||!Number.isFinite(Math.fround(r)))){this.scale=n,this.angle=r;for(let e of this.states)[e.scale,e.rotation].some(e=>e?.components.some(e=>e.gesture))&&this.apply(e)}}restart(){this.scale=1,this.angle=0,this.seconds=0;for(let e of this.states)this.apply(e)}apply(e){let t={...e.source.transform};for(let n of[`scale`,`rotation`]){let r=e[n];if(r){let e=r.blockScale?.sample(this.seconds);t[n]=r.components.map((t,r)=>t.factor*(t.gesture?n===`scale`?this.scale:this.angle:1)*(e?.[r]??1))}}if(![...t.scale,...t.rotation].every(e=>Number.isFinite(Math.fround(e))))return;let n=this.core.sceneTransform(t);n.every(Number.isFinite)&&rc(e.object,n)}};function Cc(e){let{near:t,far:n}=e;if(typeof t!=`number`||typeof n!=`number`||!Number.isFinite(t)||!Number.isFinite(n)||Math.fround(t)<Math.fround(1e-6)||Math.fround(n)<=Math.fround(t)||Math.fround(n)>1e6)throw Error(`Camera clipping requires finite distances with 0.000001 <= near < far <= 1000000 (at float32 precision).`);return{near:t,far:n}}function wc(e){let t=e.preview?.compiled_document;if(t){let n=e.compiled_scenes?.[t];if(!n||n.format_version!==30||n.scripting_world_unit!==`m`)throw Error(`Compiled tracked camera requires an inspected fbfx30 scene measured in metres.`);return Cc({near:n.camera_near,far:n.camera_far})}let n=e.nodes.filter(e=>e.model===`document`&&e.pointer===``);if(n.length===0)return{near:.1,far:1e3};if(n.length!==1)throw Error(`Tracked camera requires one unambiguous source document.`);let r=JSON.parse(n[0].properties_json),i=r.measurementUnit===0;if(r.measurementUnit!==`meter`&&!i)throw Error(`Tracked camera currently requires a source document measured in metres.`);return Cc({near:r.cameraNear,far:r.cameraFar})}function Tc(e,t,n,r,i){return Ec(e.capture,t.camera,n,r,i)}function Ec(e,t,n,r,i){if([e.width,e.height,n,r,t.fx,t.fy,t.cx,t.cy].some(e=>!Number.isFinite(e))||e.width<=0||e.height<=0||n<=0||r<=0||t.fx<=0)throw Error(`Invalid camera dimensions or calibration.`);if(e.orientation!==0||t.fx!==t.fy||t.cx!==e.width/2||t.cy!==e.height/2)throw Error(`Recorded view requires the centered calibration used to fit this clip.`);return{frame:[e.width,e.height],orientation:0,viewport:[n,r],span:.5,focal:Math.fround(Math.fround(.5*t.fy)/e.height),offset:[0,0],...Cc(i),orthographic_scale:1}}function Dc(e,t,n){let{near:r,far:i}=Cc(n);e.position.set(0,0,0),e.quaternion.identity(),e.scale.set(1,1,1),e.near=Math.fround(r),e.far=Math.fround(i),e.projectionMatrix.fromArray(t.map(Math.fround)),e.projectionMatrixInverse.copy(e.projectionMatrix).invert(),e.updateMatrixWorld(!0)}var Oc=/^[a-f0-9]{64}$/;function kc(e,t){if(e.schema!==`spark-revival.recorded-imagery.v1`||e.source_video_sha256!==t.source_video_sha256||e.motion_sha256!==t.verified_sha256||!Oc.test(e.motion_sha256)||e.width!==t.capture.width||e.height!==t.capture.height||e.orientation!==0||e.fps!==t.fps||e.frame_index_origin!==`zero-based`||!Array.isArray(e.frames)||e.frames.length!==t.frames.length)throw Error(`Recorded imagery does not match the recovered motion.`);for(let[n,r]of e.frames.entries())if(r.index!==t.frames[n].index||!Oc.test(r.sha256)||!Oc.test(r.rgb_sha256)||r.file!==r.sha256+`.png`||!Number.isInteger(r.bytes)||r.bytes<1||r.bytes>2097152)throw Error(`Invalid recorded image frame.`)}function Ac(e,t,n,r){if([e,t,n,r].some(e=>!Number.isFinite(e)||e<=0))throw Error(`Invalid image dimensions.`);let i=Math.max(n/e,r/t),a=n/(e*i),o=r/(t*i);return{repeat:[a,o],offset:[(1-a)/2,(1-o)/2]}}async function jc(e){let t=await fetch(Ji(`/assets/face/imagery/`+(e.variant===`temporal`?`temporal.json`:`catalog.json`)));if(!t.ok)throw Error(`Recorded camera images are missing. Rebuild the editor.`);let n=await t.text();if(n.length>65536)throw Error(`Oversized imagery catalog.`);let r=JSON.parse(n);return kc(r,e),r}function Mc(e){return[e.source_video_sha256,e.width,e.height,e.fps,e.orientation,...e.frames.map(e=>`${e.index}:${e.sha256}:${e.rgb_sha256}`)].join(`|`)}async function Nc(e,t){let n=[],r=0,i=0,a;if(await Promise.all(Array.from({length:4},async()=>{for(;r<e.frames.length&&!a;){let o=r++,s=e.frames[o];try{let r=await fetch(Ji(`/assets/face/imagery/`+s.file));if(!r.ok)throw Error(`Recorded camera image could not be loaded.`);let a=await r.arrayBuffer();if(a.byteLength!==s.bytes)throw Error(`Recorded camera image size changed.`);if(Array.from(new Uint8Array(await crypto.subtle.digest(`SHA-256`,a)),e=>e.toString(16).padStart(2,`0`)).join(``)!==s.sha256)throw Error(`Recorded camera image fingerprint changed.`);let c=await createImageBitmap(new Blob([a],{type:`image/png`}),{imageOrientation:`flipY`,premultiplyAlpha:`none`,colorSpaceConversion:`none`});if(n[o]=c,c.width!==e.width||c.height!==e.height)throw Error(`Recorded camera image dimensions changed.`);i++,t?.(i,e.frames.length)}catch(e){a=e}}})),a){for(let e of n)e?.close();throw a}return n}var Pc=new Map,Fc=class e{images;clip;source=new H;background=new H;constructor(e,t){this.images=e,this.clip=t;for(let e of[this.source,this.background])e.colorSpace=ot,e.flipY=!1,e.generateMipmaps=!1,e.minFilter=L,e.magFilter=L;this.setFrame(0)}static async load(t,n){let r=await jc(t),i=Mc(r),a=Pc.has(i),o=Pc.get(i);if(!o){let e;e=Nc(r,n).catch(t=>{throw Pc.get(i)===e&&Pc.delete(i),t}),Pc.set(i,e),o=e}let s=await o;return a&&n?.(s.length,s.length),new e(s,t)}setFrame(e){if(!Number.isInteger(e)||!this.images[e])throw Error(`Recorded image frame is unavailable.`);for(let t of[this.source,this.background])t.image=this.images[e],t.needsUpdate=!0}resize(e,t){let n=Ac(this.clip.capture.width,this.clip.capture.height,e,t);this.background.repeat.set(...n.repeat),this.background.offset.set(...n.offset),this.background.updateMatrix()}dispose(){this.source.dispose(),this.background.dispose()}},Ic=class{source=new u;background=new u;pixels;disposed=!1;width=0;height=0;constructor(){for(let e of[this.source,this.background])e.colorSpace=ot,e.flipY=!1,e.generateMipmaps=!1,e.minFilter=L,e.magFilter=L}setFrame(e,t,n){if(this.disposed)throw Error(`Tracked imagery is disposed`);if(!Number.isInteger(e)||!Number.isInteger(t)||e<1||t<1||e>1920||t>1080||!(n instanceof Uint8Array)||n.length!==e*t*4)throw Error(`Invalid tracked image`);if(e!==this.width||t!==this.height){this.pixels&&(this.source.dispose(),this.background.dispose()),this.pixels=new Uint8Array(n.length);let r=new Le({data:this.pixels,width:e,height:t});this.source.source=r,this.background.source=r,this.width=e,this.height=t}let r=this.pixels,i=e*4;n.buffer===r.buffer&&(n=n.slice());for(let e=0;e<t;e++)r.set(n.subarray(e*i,(e+1)*i),(t-1-e)*i);this.source.needsUpdate=!0,this.background.needsUpdate=!0}resize(e,t){let n=Ac(this.width,this.height,e,t);this.background.repeat.set(...n.repeat),this.background.offset.set(...n.offset),this.background.updateMatrix()}dispose(){this.disposed||(this.disposed=!0,this.source.dispose(),this.background.dispose(),this.pixels=void 0,this.source.image={data:new Uint8Array,width:0,height:0},this.width=0,this.height=0)}};function Lc(e,t){let n=e.preview.compiled_document;if(n){let r=e.compiled_scenes?.[n],i=r?.textures.filter(e=>e.identifier===t&&e.model===`souceImageRegionTexture`);if(i?.length!==1||!i[0].source_identifier)throw Error(`Compiled face texture reference is unresolved.`);let a=r.objects.filter(e=>e.base.identifier===i[0].source_identifier),o=a.length===1?e.preview.nodes.find(e=>e.id===n+`#`+a[0].pointer):void 0;if(!o?.face?.extracted_texture_ids.includes(t)||o.face.resolution!==`high`||o.face.draw_halo||o.face.face_id!==0)throw Error(`Compiled face extraction requires an admitted high-resolution, halo-off source.`);return o.id}let r=e.nodes.filter(e=>e.identifier===t);if(r.length!==1||r[0].model!==`image_sourced_texture_model`)throw Error(`Face texture reference is unresolved.`);let i=JSON.parse(r[0].properties_json),a=e.nodes.filter(e=>e.identifier===i.sourceSceneObjectIdentifier);if(a.length!==1)throw Error(`Face extraction source is unresolved.`);let o=e.preview.nodes.find(e=>e.id===a[0].id);if(!o?.face?.extracted_texture_ids.includes(t)||o.face.resolution!==`high`||o.face.draw_halo||o.face.face_id!==0)throw Error(`Face extraction requires the preserved high-resolution, halo-off source.`);return o.id}function Rc(e){let t=e.diffuse_texture_transform;if(t==null)return!0;let n={offsetU:0,offsetV:0,rotation:0,scaleU:1,scaleV:1};return Object.keys(t).every(e=>e in n)&&Object.entries(n).every(([e,n])=>t[e]===void 0||t[e]===n)}var zc=`
uniform mat4 sourceMvp;
uniform vec2 videoScale;
uniform vec2 texCoordOffset;
uniform mat3 cameraTextureTransform;
varying vec2 sampleUv;
void main(){
  gl_Position=vec4(2.0*((uv+texCoordOffset)-0.5),0.0,1.0);
  vec4 projected=sourceMvp*vec4(position,1.0);
  vec2 cameraUv=(projected.xy/projected.w)*videoScale*0.5+0.5;
  sampleUv=(cameraTextureTransform*vec3(cameraUv,1.0)).xy;
}`,Bc=`
uniform sampler2D cameraTexture;
uniform int cameraColorMode;
varying vec2 sampleUv;
${wt}
void main(){gl_FragColor=sparkTextureColor(texture2D(cameraTexture,sampleUv),cameraColorMode);}
`,Vc=class{target=new fe(1024,1024,{depthBuffer:!1,stencilBuffer:!1,minFilter:L,magFilter:L,generateMipmaps:!1,wrapS:Ke,wrapT:Ke});material=new X({vertexShader:zc,fragmentShader:Bc,uniforms:{sourceMvp:{value:new J},videoScale:{value:new I(1,1)},texCoordOffset:{value:new I(0,-1/1024)},cameraTextureTransform:{value:new K},cameraTexture:{value:null},cameraColorMode:{value:0}},depthTest:!1,depthWrite:!1,side:2,blending:0,toneMapped:!1});scene=new be;camera=new Te;geometry;constructor(e){this.geometry=e.clone(),this.target.texture.colorSpace=M;let t=new V(this.geometry,this.material);t.frustumCulled=!1,this.scene.add(t)}render(e,t,n,r,i,a){if(a){if(a.transform.length!==9||!Array.from(a.transform).every(e=>Number.isFinite(e)&&Number.isFinite(Math.fround(e))))throw Error(`Camera texture transform must have nine finite float32 components.`);if(!Number.isInteger(a.color.mode)||a.color.mode<0||a.color.mode>4)throw Error(`Unsupported camera color decoder.`)}let o=this.geometry.getAttribute(`position`);o.array.length===t.length?(o.array.set(t),o.needsUpdate=!0):(o=new E(t,3).setUsage(k),this.geometry.setAttribute(`position`,o)),this.material.uniforms.sourceMvp.value.copy(n),this.material.uniforms.videoScale.value.set(r[0],r[1]),this.material.uniforms.cameraTexture.value=i,a?this.material.uniforms.cameraTextureTransform.value.fromArray(Array.from(a.transform,Math.fround)):this.material.uniforms.cameraTextureTransform.value.identity(),this.material.uniforms.cameraColorMode.value=a?.color.mode??0;let s=e.getRenderTarget(),c=e.getClearColor(new G),l=e.getClearAlpha(),{autoClear:u,autoClearColor:d,autoClearDepth:f,autoClearStencil:p}=e;try{e.setRenderTarget(this.target),e.setClearColor(0,0),e.autoClear=!0,e.autoClearColor=!0,e.autoClearDepth=!1,e.autoClearStencil=!1,e.render(this.scene,this.camera)}finally{e.setRenderTarget(s),e.setClearColor(c,l),Object.assign(e,{autoClear:u,autoClearColor:d,autoClearDepth:f,autoClearStencil:p})}}dispose(){this.geometry.dispose(),this.material.dispose(),this.target.dispose()}};function Hc(e,t){if(typeof e!=`boolean`||typeof t!=`boolean`)throw Error(`Vertex color eligibility requires explicit booleans`);return e&&t}function Uc(e,{fallbackSceneEnvironment:t=!1}={}){let n=new Map,r=new Map,i=[],a=[],o=[],s=e=>{if(e&&typeof e==`object`){if(e.modelName===`environment_texture_model`&&typeof e.identifier==`string`){if(n.has(e.identifier))throw Error(`Duplicate environment identifier: `+e.identifier);n.set(e.identifier,e)}t&&e.modelName===`environment_light_source_model`&&e.isEnvironmentTextureIdentifierEnabled===!0&&o.push(e),Array.isArray(e)?e.forEach(s):Object.values(e).forEach(s)}};for(let[n,i]of Object.entries(e))n.endsWith(`.arproj`)&&s(i.content),t&&n.endsWith(`.scene`)&&s(i.content),n.endsWith(`.texture`)&&r.set(n,i.content);let c=o.length===1?o[0]:null;for(let[t,o]of Object.entries(e)){let e=o.content;if(!t.endsWith(`.material`)||e.environmentEnabled!==!0)continue;let s=e.environmentTextureName||c?.environmentTextureName,l=n.get(s);if(!l){a.push({material:t,reason:`Missing environment`,identifier:s});continue}let u={};for(let n of[`diffuse`,`specular`]){if(e[`is`+n[0].toUpperCase()+n.slice(1)+`EnvironmentTextureIdentifierEnabled`]===!0){a.push({material:t,role:n,reason:`Individual environment texture override is not resolved yet`});continue}let i=l[n+`EnvironmentTextureIdentifier`],o=r.get(i);o?u[n]={document:i,identifier:o.identifier,assetLocator:o.assetLocator,colorEncoding:o.colorEncoding,alphaPremultiplicationMode:o.alphaPremultiplicationMode,width:o.width,height:o.height,coordMapping:o.coordMapping,filter:o.filter,uWrapMode:o.uWrapMode,vWrapMode:o.vWrapMode,hasOfflineMipmaps:o.hasOfflineMipmaps,sourceTransform:structuredClone(e[n+`EnvironmentTextureTransform`]??(e.environmentTextureName?null:c?.environmentTextureTransform)??null)}:a.push({material:t,role:n,reason:`Missing texture document`,path:i})}i.push({document:t,identifier:e.identifier,environmentIdentifier:l.identifier,environmentName:l.name,bindings:u})}return{materials:i,issues:a}}async function Wc(e,t,n=fetch){if(!e||!Number.isInteger(e.width)||!Number.isInteger(e.height)||e.width<1||e.height<1||e.width>8192||e.height>8192||!/^[a-f0-9]{64}$/.test(e.sha256)||e.file!==e.sha256+`.rgba8`||![`linear`,`rgbd`].includes(e.colorEncoding))throw Error(`Invalid environment pixel metadata`);let r=(await Ws(e,t,e.width*e.height*4,n)).buffer;if(r.byteLength!==e.width*e.height*4)throw Error(`Environment pixel dimensions do not match`);if([...new Uint8Array(await crypto.subtle.digest(`SHA-256`,r))].map(e=>e.toString(16).padStart(2,`0`)).join(``)!==e.sha256)throw Error(`Environment pixel fingerprint mismatch`);return{width:e.width,height:e.height,colorEncoding:e.colorEncoding,layout:`rgba8-top-down-straight-encoded`,data:new Uint8Array(r)}}function Gc(e,t){let n={};for(let[r,i]of Object.entries(t)){let t=e.source_documents[r];if(!t||t.original_sha256!==i)throw Error(`Environment preservation catalog does not match project: `+r);n[r]={content:JSON.parse(t.original_json)}}for(let t of e.edits??[]){if(!Object.hasOwn(n,t.document))continue;let e=n[t.document].content;if(typeof t.pointer!=`string`||t.pointer!==``&&!t.pointer.startsWith(`/`))throw Error(`Invalid environment edit pointer`);for(let n of t.pointer===``?[]:t.pointer.slice(1).split(`/`)){let t=n.replace(/~1/g,`/`).replace(/~0/g,`~`);if(!e||typeof e!=`object`||!Object.hasOwn(e,t))throw Error(`Environment edit target does not exist`);e=e[t]}let r=JSON.parse(t.properties_json);if(!e||typeof e!=`object`||Array.isArray(e)||!r||typeof r!=`object`||Array.isArray(r))throw Error(`Environment edit must target an object with object properties`);for(let[t,n]of Object.entries(r)){if([`identifier`,`modelName`,`children`].includes(t))throw Error(`Environment edit cannot change `+t);Object.defineProperty(e,t,{value:n,writable:!0,enumerable:!0,configurable:!0})}}return n}async function Kc(e,t,n,r,i=fetch){if(t.schema!==`spark-revival.environment-pixels/1`||t.layout!==`rgba8-top-down-straight-encoded`)throw Error(`Unsupported environment pixel catalog`);let a=Uc(Gc(e,n)),o=new Map;for(let e of t.textures){if(o.has(e.document))throw Error(`Duplicate environment catalog document`);o.set(e.document,e)}let s=new Map,c=new Map;for(let e of a.materials){let t={};for(let[n,a]of Object.entries(e.bindings)){let e=o.get(a.document);if(!e||e.assetLocator!==a.assetLocator||e.width!==a.width||e.height!==a.height||e.colorEncoding!==a.colorEncoding)throw Error(`Environment catalog binding mismatch: `+a.document);let c=s.get(e.sha256);c||(c=await Wc(e,r,i),s.set(e.sha256,c)),t[n]={...a,pixels:c}}c.set(e.document,{...e,bindings:t})}return{materials:c,issues:a.issues,uniqueTextures:s.size}}var qc=class{cache=new Map;disposed=!1;acquire(e,t){if(this.disposed)throw Error(`Environment texture library is disposed`);let n=e.pixels,r=e.alphaPremultiplicationMode.toLowerCase().replace(/[^a-z]/g,``);if(n.layout!==`rgba8-top-down-straight-encoded`||n.width!==e.width||n.height!==e.height||n.colorEncoding!==e.colorEncoding||n.data.length!==n.width*n.height*4)throw Error(`Environment pixel metadata mismatch`);if(![`linear`,`srgb`,`rgbd`].includes(e.colorEncoding.toLowerCase())||![`none`,`shouldpremultiply`].includes(r)||![`none`,`equirectangular`].includes(e.coordMapping)||![`clamp`,`repeat`,`mirror`].includes(e.uWrapMode)||![`clamp`,`repeat`,`mirror`].includes(e.vWrapMode)||![`nearest`,`bilinear`,`bilinear+mipmap`,`trilinear`].includes(e.filter)||!Number.isInteger(e.decodeMode)||e.decodeMode<0||e.decodeMode>4||e.hasOfflineMipmaps)throw Error(`Unsupported environment texture settings`);let i=JSON.stringify([e.decodeMode,e.alphaPremultiplicationMode,e.coordMapping,e.filter,e.uWrapMode,e.vWrapMode,t]),a=this.cache.get(n),o=a?.get(i);if(o)return o;let s=[`bilinear+mipmap`,`trilinear`].includes(e.filter),c=n.data.slice();r===`shouldpremultiply`&&Tt(c);let l=new u(c,n.width,n.height,j,x);l.colorSpace=``,l.premultiplyAlpha=!1,l.flipY=t;let d={clamp:Ke,repeat:Ae,mirror:De};l.unpackAlignment=1,l.wrapS=d[e.uWrapMode],l.wrapT=d[e.vWrapMode],l.magFilter=e.filter===`nearest`?je:L,l.minFilter=e.filter===`nearest`?je:e.filter===`bilinear+mipmap`?pe:e.filter===`trilinear`?ue:L,l.generateMipmaps=s,l.needsUpdate=!0;let f={texture:l,decodeMode:e.decodeMode,maxLod:s?Math.floor(Math.log2(Math.max(n.width,n.height))):0,fidelityNotes:Object.freeze([`Native image orientation remains unverified`,...e.coordMapping===`none`?[`Environment coordinates are generated by the recovered direction-to-equirectangular shader`]:[],...r===`shouldpremultiply`?[`Source pixels use the captured shouldPremultiply byte conversion`]:[],...s?[`WebGL mip generation remains unverified against Spark`]:[]])};return a||(a=new Map,this.cache.set(n,a)),a.set(i,f),f}dispose(){if(!this.disposed){for(let e of this.cache.values())for(let t of e.values())t.texture.dispose();this.cache.clear(),this.disposed=!0}}},Jc=`
float sparkSafeAtan(float y, float x) {
  float pi = uintBitsToFloat(1078530011u);
  float halfPi = uintBitsToFloat(1070141403u);
  if (x == 0.0) return halfPi * sign(y);
  float ax = abs(x), ay = abs(y);
  float ratio = min(ax, ay) / max(ax, ay);
  float squared = ratio * ratio;
  float a = uintBitsToFloat(3160202544u) * squared + uintBitsToFloat(1030450517u);
  a = a * squared - uintBitsToFloat(1039682609u);
  a = a * squared + uintBitsToFloat(1044927689u);
  a = a * squared - uintBitsToFloat(1051360837u);
  a = a * squared + uintBitsToFloat(1065353143u);
  float result = a * ratio;
  if (ay > ax) result = halfPi - result;
  if (x < 0.0) result = pi - result;
  if (y < 0.0) result = -result;
  return result;
}
float sparkFastAcos(float x) {
  float negative = x < 0.0 ? 1.0 : 0.0;
  float a = abs(x);
  float result = uintBitsToFloat(3164171824u) * a + uintBitsToFloat(1033377319u);
  result = result * a - uintBitsToFloat(1046033540u);
  result = result * a + uintBitsToFloat(1070140836u);
  result = result * sqrt(1.0 - a);
  result = result - (2.0 * negative) * result;
  return negative * uintBitsToFloat(1078530011u) + result;
}
vec2 sparkEnvironmentCoordinates(vec3 direction) {
  return vec2(sparkSafeAtan(direction.z, direction.x) * uintBitsToFloat(1042479491u),
              sparkFastAcos(direction.y) * uintBitsToFloat(1050868099u));
}

vec4 sparkDecodeEnvironmentColor(vec4 encoded, int mode) {
  if (mode == 4) return vec4(encoded.rgb / encoded.a, 1.0);
  if (mode == 2 || mode == 3) encoded.rgb = min(pow(encoded.rgb, vec3(2.2)), vec3(1.0));
  if (mode == 1 || mode == 3) encoded.rgb = min(encoded.rgb / max(encoded.a, 0.001), vec3(1.0));
  return encoded;
}
vec4 sparkSampleEnvironmentLod(sampler2D image, mat3 transform, vec3 direction,
                               float normalizedLod, float maxLod, int colorMode) {
  vec3 transformed = normalize(transform * direction);
  vec2 uv = sparkEnvironmentCoordinates(transformed);
  return sparkDecodeEnvironmentColor(textureLod(image, uv, normalizedLod * maxLod), colorMode);
}
`,Yc=`
vec3 sparkEnvironmentBrdf(vec3 f0, float roughness, float ndotv) {
  vec4 c0 = vec4(-1.0, uintBitsToFloat(3168880558u), uintBitsToFloat(3205656216u), uintBitsToFloat(1018444120u));
  vec4 c1 = vec4(1.0, uintBitsToFloat(1026430075u), uintBitsToFloat(1065688760u), uintBitsToFloat(3173242634u));
  vec4 r = c0 * roughness + c1;
  float a004 = min(r.x * r.x, exp2(uintBitsToFloat(3239344865u) * ndotv)) * r.x + r.y;
  vec2 ab = vec2(uintBitsToFloat(3213172408u), uintBitsToFloat(1065688760u)) * a004 + r.zw;
  return f0 * ab.x + ab.y;
}
`,Xc={"87798819e923aa7a1df352c412d6cf13.png":{sha256:`7be6784316d437ddfcbdf73c39732ae2ac78eaa0997efcbb10a8353b2c6411f2`,width:64,height:32},"d0ad2eb085ec23eaae4044c7d47a2ad4.png":{sha256:`ef8fb8ae4c62cf295da41653b3a6e51e0cc26532afaa423c566d3f2b3b1d1f68`,width:512,height:256}};function Zc(e,t){let n=e.nodes.map(e=>({node:e,props:JSON.parse(e.properties_json)})),r=n.filter(({props:e})=>e.modelName===`environment_light_source_model`&&e.isEnvironmentTextureIdentifierEnabled===!0),i=r.length===1?r[0].props:void 0,a={},o=[];for(let{node:e,props:r}of n){if(r.modelName===`environment_texture_model`&&o.push(r),r.modelName===`texture`){if(t===135||t===171||t===174){if(r.colorEncoding!==2||r.alphaPremultiplicationMode!==1||r.coordMapping!==1||r.uWrapMode!==1||r.vWrapMode!==0||![1,3].includes(r.filter))continue;a[r.identifier+`.texture`]={content:{...r,colorEncoding:`rgbd`,alphaPremultiplicationMode:`none`,coordMapping:`equirectangular`,uWrapMode:`repeat`,vWrapMode:`clamp`,filter:r.filter===3?`trilinear`:`bilinear`,hasOfflineMipmaps:r.hasOfflineMipmaps??!1}}}else if(t===181){if(r.colorEncoding!==`rgbd`||r.alphaPremultiplicationMode!==`none`||r.coordMapping!==`equirectangular`||r.uWrapMode!==`repeat`||r.vWrapMode!==`clamp`||![`bilinear`,`trilinear`].includes(r.filter)||r.hasOfflineMipmaps!==!1)continue;a[r.identifier+`.texture`]={content:{...r}}}}if(r.modelName===`metallicRoughnessPbrMaterial`&&r.environmentEnabled){let n={...r};!n.environmentTextureName&&i&&(n.environmentTextureName=i.environmentTextureName,t===174?(n.diffuseEnvironmentTextureTransform??=i.environmentTextureTransform,n.specularEnvironmentTextureTransform??=i.environmentTextureTransform):n.diffuseEnvironmentTextureTransform=n.specularEnvironmentTextureTransform=i.environmentTextureTransform),a[e.id+`.material`]={content:n}}}return a[`inline.arproj`]={content:o.map(e=>({...e,diffuseEnvironmentTextureIdentifier:e.diffuseEnvironmentTextureIdentifier+`.texture`,specularEnvironmentTextureIdentifier:e.specularEnvironmentTextureIdentifier+`.texture`}))},a}async function Qc(e,t){let n=e.package;if(!n||e.source_sha256!==n.sha256||e.preview.compiled_document||e.versions.length!==1||![135,171,174,178,181].includes(e.versions[0])||!e.source_documents[n.root_document])throw Error(`Packaged authored environments require a supported preserved source project.`);let r={};for(let[t,n]of Object.entries(e.source_documents)){if(!n.original_sha256||!/^[a-f0-9]{64}$/.test(n.original_sha256))throw Error(`Missing packaged environment source identity.`);r[t]=n.original_sha256}let i=e.versions[0],a=i===171||i===174||i===181?JSON.parse(e.source_documents[n.root_document].original_json).projectFormatType:null;if(i===171&&a!==0)throw Error(`Unsupported preserved v171 project format.`);if(i===174&&a!==`separated_files`&&a!==0)throw Error(`Unsupported preserved v174 project format.`);if(i===181&&![`single_file`,`separated_files`].includes(a))throw Error(`Unsupported preserved v181 project format.`);let o=Uc(i===178||(i===174||i===181)&&a===`separated_files`?Gc(e,r):Zc(e,i),{fallbackSceneEnvironment:i===174}),s=[...new Set(o.materials.flatMap(e=>Object.values(e.bindings).map(e=>e.assetLocator)))],c=new Map;for(let e of Object.keys(r)){let t=e.indexOf(`!/`),n=t<0?e:e.slice(t+2);if([...c.values()].includes(n))throw Error(`Ambiguous packaged environment document locator: `+n);c.set(e,n)}let l=new Set;if(i===174&&a===0){let t=new Set(e.asset_candidates);for(let e of s)Object.hasOwn(Xc,e)&&!t.has(e)&&!t.has(`internal/`+e)&&l.add(e)}let u=t.packageAssets(n,[...c.values(),...s.filter(e=>!l.has(e))]),d=new TextDecoder(`utf-8`,{fatal:!0});for(let[t,n]of Object.entries(r)){let r=u[c.get(t)];if(!r||r.sha256!==n||d.decode(vt(r.data_hex))!==e.source_documents[t].original_json)throw Error(`Packaged environment source differs from its archive: `+t)}let f=new Map,p=new Map,m=new Map;for(let e of o.materials){let n={};for(let[r,i]of Object.entries(e.bindings)){let e=u[i.assetLocator],a,o;if(e)a=vt(e.data_hex),o=e.sha256;else{let e=l.has(i.assetLocator)?Xc[i.assetLocator]:void 0;if(!e||i.width!==e.width||i.height!==e.height)throw Error(`Missing packaged environment image: `+i.assetLocator);let t=p.get(i.assetLocator);if(!t){let e=await fetch(Ji(`/assets/studio/builtin-env/`+i.assetLocator));if(!e.ok)throw Error(`Missing preserved Spark built-in environment image: `+i.assetLocator);t=new Uint8Array(await e.arrayBuffer()),p.set(i.assetLocator,t)}a=t,o=e.sha256}let s=o+`:`+i.colorEncoding,c=f.get(s);if(!c){let e=t.png(a);if(e.source_sha256!==o||e.width!==i.width||e.height!==i.height)throw Error(`Packaged environment image identity or dimensions differ.`);c={width:e.width,height:e.height,colorEncoding:i.colorEncoding,layout:`rgba8-top-down-straight-encoded`,data:Uint8Array.from(e.rgba)},f.set(s,c)}if(c.width!==i.width||c.height!==i.height)throw Error(`Shared environment dimensions differ.`);n[r]={...i,pixels:c}}m.set(e.document,{...e,bindings:n})}return{materials:m,issues:o.issues,uniqueTextures:f.size}}var $c=`
uniform bool sparkEnvironmentEnabled;
uniform sampler2D sparkDiffuseEnvironment;
uniform sampler2D sparkSpecularEnvironment;
uniform int sparkDiffuseColorMode;
uniform int sparkSpecularColorMode;
uniform float sparkSpecularMaxLod;
uniform mat3 sparkEnvironmentRotation;
`+Jc+Yc,el=`
if (sparkEnvironmentEnabled) {
  vec3 sparkWorldNormal = normalize(geometryNormal * mat3(viewMatrix));
  vec3 sparkWorldReflection = normalize(reflect(-geometryViewDir, geometryNormal) * mat3(viewMatrix));
  vec3 sparkDiffuse = sparkSampleEnvironmentLod(sparkDiffuseEnvironment, sparkEnvironmentRotation,
    sparkWorldNormal, 0.0, 0.0, sparkDiffuseColorMode).rgb;
  vec3 sparkSpecular = sparkSampleEnvironmentLod(sparkSpecularEnvironment, sparkEnvironmentRotation,
    sparkWorldReflection, roughnessFactor, sparkSpecularMaxLod, sparkSpecularColorMode).rgb;
  vec3 sparkDiffuseFactor = mix(diffuseColor.rgb * uintBitsToFloat(1064682127u), vec3(0.0), metalnessFactor);
  vec3 sparkF0 = mix(vec3(uintBitsToFloat(1025758986u)), diffuseColor.rgb, metalnessFactor);
  float sparkRoughness = max(roughnessFactor, uintBitsToFloat(1035355554u));
  float sparkNdotV = max(dot(geometryNormal, geometryViewDir), uintBitsToFloat(981668463u));
  reflectedLight.indirectDiffuse += sparkDiffuseFactor * sparkDiffuse;
  reflectedLight.indirectSpecular += sparkEnvironmentBrdf(sparkF0, sparkRoughness, sparkNdotV) * sparkSpecular;
}
`;function tl(e){let t=e.sourceTransform;if(t===null)return[0,0,0];let n=[`rotationX`,`rotationY`,`rotationZ`].map(e=>t[e]);if(!n.every(e=>typeof e==`number`&&Number.isFinite(e)))throw Error(`Invalid saved environment rotation.`);return n}function nl(e,t){let n={linear:0,srgb:1,rgbd:2}[t.colorEncoding.toLowerCase()],r=t.alphaPremultiplicationMode.toLowerCase().replace(/[^a-z]/g,``),i=r===`none`?0:r===`shouldpremultiply`?1:null;if(n===void 0||i===null)throw Error(`Unsupported environment texture color mode`);return e.textureColor({studio_version:181,encoding:n,premultiplied:i}).mode}function rl(e,t,n,r){let i=e.source_documents[t];if(!i?.original_sha256)return{pair:null,issue:`Original source document identity is unavailable`};let a;try{a=Gc(e,{[t]:i.original_sha256})[t]?.content}catch(e){return{pair:null,issue:`Original source edits could not be replayed: `+(e instanceof Error?e.message:String(e))}}if(!a||typeof a!=`object`)return{pair:null,issue:`Original source document is unavailable`};let o=[],s=[],c=e=>{if(Array.isArray(e)){for(let t of e)c(t);return}if(!e||typeof e!=`object`)return;let t=e;t.modelName===`environment_light_source_model`&&o.push(t),t.modelName===`environment_texture_model`&&s.push(t);for(let e of Object.values(t))c(e)};c(a);let l=o.filter(e=>e.identifier===n&&e.isEnvironmentTextureIdentifierEnabled===!0);if(l.length!==1)return{pair:null,issue:`No unique enabled authored environment light matches the compiled object identifier`};let u=l[0],d=u.environmentTextureName;if(typeof d!=`string`||!d)return{pair:null,issue:`Authored environment light has no environment texture reference`};let f=s.filter(e=>e.identifier===d);if(f.length!==1)return{pair:null,issue:`Authored environment texture reference is missing or ambiguous`};let p=f[0],m=p.diffuseEnvironmentTextureIdentifier,h=p.specularEnvironmentTextureIdentifier;if(typeof m!=`string`||!m||typeof h!=`string`||!h)return{pair:null,issue:`Authored environment record has no complete diffuse/specular texture pair`};let g=u.environmentTextureTransform,_=g&&typeof g==`object`&&!Array.isArray(g)?g:{},v=[`rotationX`,`rotationY`,`rotationZ`].map(e=>_[e]),y=[...r];for(let e=0;e<v.length;e++){let t=v[e];if(t!==void 0){if(typeof t!=`number`||!Number.isFinite(t))return{pair:null,issue:`Authored environment texture rotation is invalid`};y[e]=t}}return{pair:{diffuse:m,specular:h,angles:y},issue:null}}var il=class e{textures=new qc;materials=new Map;enabled={value:!1};notes=[`Saved environments use the recovered analytic lighting shader; original runtime specialization remains unverified.`,`Decoded top-down rows map to texture v=0; original backend orientation remains unverified.`,`Specular mips are generated by WebGL; native mip filtering and original GPU appearance remain unverified.`];issues=[];get size(){return this.materials.size}static async load(t,n){let r=new e;try{let e;if(t.package)e=await Qc(t,n);else{let[n,r]=await Promise.all([fetch(Ji(`/assets/gaze-environments/index.json`)),fetch(Ji(`/assets/gaze/catalog.json`))]);if(!n.ok||!r.ok)throw Error(`Preserved environment catalog is missing.`);let i=await n.json(),a=await r.json();if(a.schema!==`spark-revival-assets/0.1`||!a.source_document_hashes||!Object.keys(a.source_document_hashes).length)throw Error(`Invalid preservation identity catalog.`);e=await Kc(t,i,a.source_document_hashes,new URL(Ji(`/assets/gaze-environments/`),location.href))}r.issues.push(...e.issues.map(e=>`${e.material}: ${e.reason}`));for(let i of e.materials.values()){let e=t.nodes.find(e=>e.id+`.material`===i.document)??t.nodes.find(e=>e.document===i.document&&e.pointer===``);if(!e)continue;let{diffuse:a,specular:o}=i.bindings;if(!a||!o)continue;let s=n.environmentTransform(tl(o));tl(a);let c=new K().fromArray([s[0],s[1],s[2],s[4],s[5],s[6],s[8],s[9],s[10]]),l=r.textures.acquire({...a,decodeMode:nl(n,a)},!1),u=r.textures.acquire({...o,decodeMode:nl(n,o)},!1);r.materials.set(e.id,{sparkEnvironmentEnabled:r.enabled,sparkDiffuseEnvironment:{value:l.texture},sparkSpecularEnvironment:{value:u.texture},sparkDiffuseColorMode:{value:l.decodeMode},sparkSpecularColorMode:{value:u.decodeMode},sparkSpecularMaxLod:{value:u.maxLod},sparkEnvironmentRotation:{value:c}})}return r}catch(e){throw r.dispose(),e}}static loadCompiled(t,n){let r=new e;try{let e=t.preview.compiled_document,i=e&&t.compiled_scenes?.[e];if(!e||!i||!t.package)throw Error(`Compiled environments require their archive.`);let a=n.compiledTextureDefaults(),o=n.compiledMaterialDefaults(`metallicRoughnessPbrMaterial`),s=i.objects.filter(e=>e.model===`environmentLightSource`),c=null;if(s.length===1){let n=s[0],a=JSON.parse(yt(t,n.pointer).properties_json),o=typeof a.diffuseEnvironmentTextureIdentifier==`string`?a.diffuseEnvironmentTextureIdentifier:``,l=typeof a.specularEnvironmentTextureIdentifier==`string`?a.specularEnvironmentTextureIdentifier:``,u=a.staticEnvironmentTextureRotation&&typeof a.staticEnvironmentTextureRotation==`object`&&!Array.isArray(a.staticEnvironmentTextureRotation)?a.staticEnvironmentTextureRotation:{},d=[`rotationX`,`rotationY`,`rotationZ`].map(e=>{let t=u[e];if(t===void 0)return 0;if(typeof t!=`number`||!Number.isFinite(t))throw Error(`Invalid environmentLightSource rotation`);return t});if(o&&l)c={diffuse:o,specular:l,angles:d,source:`environmentLightSource`};else if(!o&&!l){let a=rl(t,e,n.base.identifier,d),o=a.pair,s=e=>i.textures.filter(t=>t.model===`texture`&&t.identifier===e).length===1;if(o&&s(o.diffuse)&&s(o.specular))c={...o,source:`authoredEnvironmentTexture`};else{let e=o?`authored environment texture IDs are not unique compiled textures`:a.issue??`authored source pair could not be resolved`;r.issues.push(`environmentLightSource has no compiled pair and source fallback failed: `+e)}}else r.issues.push(`environmentLightSource has an incomplete compiled diffuse/specular texture pair`)}else s.length>1&&r.issues.push(`Multiple environmentLightSource objects; scene provider is not selected`);let l=[];for(let e of Object.values(t.preview.materials).filter(e=>e.kind===`pbr`)){let n=t.nodes.find(t=>t.id===e.source_node_id);if(!n)throw Error(`Missing compiled material`);let i=new bt(JSON.parse(n.properties_json),o.fields),a=i.text(`diffuseEnvironmentTextureIdentifier`),s=i.text(`specularEnvironmentTextureIdentifier`),u=i.boolean(`isEnvironmentEnabled`);a&&s?l.push({m:e,angles:[`rotationX`,`rotationY`,`rotationZ`].map(e=>i.number(`staticEnvironmentTextureRotation.`+e)),diffuse:a,specular:s,source:`static`}):u&&c?l.push({m:e,angles:c.angles,diffuse:c.diffuse,specular:c.specular,source:c.source}):u&&r.issues.push(e.name+`: static environment pair is unavailable; dynamic provider is not reconstructed.`)}if(!l.length)return r;let u=new Map([...new Set(l.flatMap(e=>[e.diffuse,e.specular]))].map(e=>{let n=i.textures.filter(t=>t.identifier===e&&t.model===`texture`);if(n.length!==1)throw Error(`Missing or ambiguous compiled file texture: `+e);let r=yt(t,n[0].pointer);return[e,new bt(JSON.parse(r.properties_json),a.fields)]})),d=[...new Set([...u.values()].map(e=>e.text(`fileName`)))];if(d.some(e=>!e))throw Error(`Compiled environment has no packaged filename.`);let f=d.length?n.packageAssets(t.package,d):{},p=new Map(d.map(e=>{let t=f[e],r=n.png(vt(t.data_hex));if(r.source_sha256!==t.sha256)throw Error(`Decoded environment identity mismatch`);return[e,r]})),m=new Map([...u].map(([e,t])=>{let i=p.get(t.text(`fileName`)),a=t.enumeration(`colorEncoding`).name.toLowerCase(),o=t.enumeration(`alphaPremultiplicationMode`).name,s={width:t.integer(`originalWidth`),height:t.integer(`originalHeight`),colorEncoding:a,alphaPremultiplicationMode:o,decodeMode:n.textureColor({studio_version:181,encoding:t.enumeration(`colorEncoding`).value,premultiplied:o===`none`?0:1}).mode,coordMapping:t.enumeration(`coordMapping`).name,filter:t.enumeration(`filter`).name,uWrapMode:t.enumeration(`sWrapMode`).name,vWrapMode:t.enumeration(`tWrapMode`).name,hasOfflineMipmaps:t.boolean(`hasOfflineMipmaps`),pixels:{width:i.width,height:i.height,colorEncoding:a,layout:`rgba8-top-down-straight-encoded`,data:Uint8Array.from(i.rgba)}},c=r.textures.acquire(s,!1);return c.texture.userData.sparkCompiledTexture={id:e,fileName:t.text(`fileName`),png_sha256:i.source_sha256,rgba_sha256:i.rgba_sha256},[e,c]}));for(let{m:e,angles:t,diffuse:i,specular:a,source:o}of l){let s=n.environmentTransform(t),c=new K().fromArray([s[0],s[1],s[2],s[4],s[5],s[6],s[8],s[9],s[10]]),l=m.get(i),u=m.get(a);r.materials.set(e.source_node_id,{sparkEnvironmentEnabled:r.enabled,sparkDiffuseEnvironment:{value:l.texture},sparkSpecularEnvironment:{value:u.texture},sparkDiffuseColorMode:{value:l.decodeMode},sparkSpecularColorMode:{value:u.decodeMode},sparkSpecularMaxLod:{value:u.maxLod},sparkEnvironmentRotation:{value:c}}),o===`environmentLightSource`?r.notes.push(e.name+`: bound through environmentLightSource after empty static pair with isEnvironmentEnabled`):o===`authoredEnvironmentTexture`&&r.notes.push(e.name+`: bound by exact source identifier join through environmentTextureName to environment_texture_model`)}return r}catch(e){throw r.dispose(),e}}setEnabled(e){this.enabled.value=e}uniformsFor(e){return this.materials.get(e)}apply(e,t){let n=this.materials.get(t);return n?(e.onBeforeCompile=e=>{if(Object.assign(e.uniforms,n),!e.fragmentShader.includes(`#include <lights_fragment_end>`))throw Error(`Unsupported host material shader.`);e.fragmentShader=$c+e.fragmentShader.replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
`+el)},e.customProgramCacheKey=()=>`spark-preserved-environment-analytic-v1`,e.userData.sparkEnvironment={sourceId:t,notes:[...this.notes]},!0):!1}dispose(){this.textures.dispose(),this.materials.clear(),this.enabled.value=!1}},al=Yc+`
struct SparkClassicSample { vec4 value; bool present; };
struct SparkClassicMaterial {
 vec3 emission; vec3 ambientFactor; vec3 diffuseFactor; vec3 specularFactor;
 float clampedRoughness; float originalRoughness; float occlusion; float alpha;
};
struct SparkClassicFlags {
 bool vertexLighting; bool bakedIbl; bool simpleAnalytic; bool vertexNormals; bool doubleSided;
};
struct SparkClassicLight { vec3 direction; vec3 color; };
vec3 sparkClassicSafeNormalize(vec3 value) {
 float scale=max((abs(value.x)+abs(value.y))+abs(value.z),0.0001);
 return normalize(value/scale);
}
SparkClassicMaterial sparkClassicMaterialParameters(mat4 lighting,SparkClassicSample baseSample,
 SparkClassicSample mrSample,SparkClassicSample occlusionSample,SparkClassicSample emissionSample,
 SparkClassicSample vertexColor) {
 vec4 base=baseSample.present?lighting[2]*baseSample.value:lighting[2];
 if(vertexColor.present)base*=vertexColor.value;
 float occlusion=occlusionSample.present?occlusionSample.value.r*lighting[3].r:lighting[3].r;
 float roughness=mrSample.present?mrSample.value.g*lighting[3].g:lighting[3].g;
 float metallic=mrSample.present?mrSample.value.b*lighting[3].b:lighting[3].b;
 vec4 emission=emissionSample.present?emissionSample.value*lighting[0]:lighting[0];
 SparkClassicMaterial p;
 p.emission=emission.rgb;p.alpha=base.a;p.occlusion=mix(1.0,occlusion,lighting[1].a);
 p.originalRoughness=roughness;p.clampedRoughness=max(roughness,uintBitsToFloat(1035355554u));
 p.specularFactor=mix(vec3(uintBitsToFloat(1025758986u)),base.rgb,vec3(metallic));
 p.diffuseFactor=mix(base.rgb*vec3(uintBitsToFloat(1064682127u)),vec3(0.0),vec3(metallic));
 p.ambientFactor=p.diffuseFactor;
 return p;
}
// Slots: base0, metallicRoughness1, occlusion2, combinedORM3, emissive4,
// normal5. Selection uses texture-object presence, before sampling/valueOr.
bool sparkClassicTexturePresent(int slot);
SparkClassicSample sparkClassicSampleTexture(int slot,vec2 uv,bool explicitLodZero);
SparkClassicSample sparkClassicReadTexture(int slot,vec2 uv,bool explicitLodZero) {
 if(!sparkClassicTexturePresent(slot))return SparkClassicSample(vec4(0.0),false);
 return sparkClassicSampleTexture(slot,uv,explicitLodZero);
}
SparkClassicMaterial sparkClassicMaterialFromTextures(mat4 lighting,vec2 uv,
 SparkClassicSample vertexColor,bool vertexLighting) {
 int mr=sparkClassicTexturePresent(1)?1:3;
 int occlusion=sparkClassicTexturePresent(2)?2:3;
 return sparkClassicMaterialParameters(lighting,
  sparkClassicReadTexture(0,uv,vertexLighting),sparkClassicReadTexture(mr,uv,vertexLighting),
  sparkClassicReadTexture(occlusion,uv,vertexLighting),sparkClassicReadTexture(4,uv,vertexLighting),vertexColor);
}
float sparkClassicVisibility(float a,float nl,float nv) {
 float a2=a*a;
 float iGL=nl+sqrt(a2+((1.0-a2)*nl)*nl);
 float iGV=nv+sqrt(a2+((1.0-a2)*nv)*nv);
 return 1.0/(iGL*iGV);
}
float sparkClassicDistribution(float a,float nh,vec3 nCrossH) {
 float t=a*nh,t2=dot(nCrossH,nCrossH),denominator=t*t+t2;
 float g=a/denominator;
 return min((g*g)*uintBitsToFloat(1050868099u),65500.0);
}
vec3 sparkClassicFresnel(vec3 f0,float vh) {
 float t=pow(1.0-vh,5.0);
 return t+f0*(1.0-t);
}
vec3 sparkClassicSimplifiedLight(SparkClassicLight light,float shadow,vec3 normal,
 vec3 view,SparkClassicMaterial p) {
 vec3 halfway=sparkClassicSafeNormalize(light.direction+view);
 float nl=dot(normal,light.direction),nh=dot(normal,halfway);
 float a=p.clampedRoughness*p.clampedRoughness;
 float n=2.0-1.9*p.clampedRoughness;
 vec3 spec=p.specularFactor*(n*pow(nh,min(1.0/(a*a),512.0)));
 vec3 diffuse=((vec3(1.0)-p.specularFactor)*p.diffuseFactor)/uintBitsToFloat(1078530011u);
 // The original does not clamp nl or nh in this specialization.
 return ((light.color*shadow)*nl)*(diffuse*p.occlusion+spec);
}
vec3 sparkClassicApplyLight(SparkClassicLight light,float shadow,vec3 normal,
 vec3 view,SparkClassicMaterial p,bool simpleAnalytic) {
 if(simpleAnalytic)return sparkClassicSimplifiedLight(light,shadow,normal,view,p);
 vec3 halfway=sparkClassicSafeNormalize(light.direction+view);
 float nl=max(dot(normal,light.direction),0.001),nv=max(dot(normal,view),0.001);
 float nh=max(dot(normal,halfway),0.0),vh=max(dot(view,halfway),0.0);
 vec3 nCrossH=cross(normal,halfway);float a=p.clampedRoughness*p.clampedRoughness;
 float visibility=sparkClassicVisibility(a,nl,nv),distribution=sparkClassicDistribution(a,nh,nCrossH);
 vec3 fresnel=sparkClassicFresnel(p.specularFactor,vh);
 vec3 diffuse=((vec3(1.0)-fresnel)*p.diffuseFactor)/uintBitsToFloat(1078530011u);
 vec3 specular=(fresnel*distribution)*visibility;
 return ((light.color*shadow)*nl)*(diffuse*p.occlusion+specular);
}
vec3 sparkClassicDirectLighting(vec3 ambient,int activeLightCount,SparkClassicLight lights[4],
 float shadows[4],vec3 normal,vec3 view,SparkClassicMaterial p,bool simpleAnalytic) {
 vec3 result=p.emission+p.ambientFactor*ambient;
 for(int i=0;i<4;i++){
  if(activeLightCount<=i)break;
  result+=sparkClassicApplyLight(lights[i],shadows[i],normal,view,p,simpleAnalytic);
 }
 return result;
}
// TextureEnv slots: mode0 sample, mode1 sampleNormalizedLod,
// mode2 sampleNormalizedLodVertex. The latter two consume normalized roughness.
SparkClassicSample sparkClassicSampleEnvironment(int slot,vec3 direction,float lod,int mode);
vec3 sparkClassicEnvironmentLighting(vec3 normal,vec3 view,SparkClassicMaterial p,
 mat3 viewMatrix,SparkClassicFlags flags) {
 vec3 reflected=reflect(-view,normal);
 vec3 wsReflected=sparkClassicSafeNormalize(reflected*viewMatrix);
 vec3 wsNormal=sparkClassicSafeNormalize(normal*viewMatrix);
 float nv=max(dot(normal,view),0.001);
 SparkClassicSample d=sparkClassicSampleEnvironment(0,wsNormal,0.0,flags.vertexLighting?2:0);
 SparkClassicSample s=sparkClassicSampleEnvironment(1,wsReflected,p.originalRoughness,flags.vertexLighting?2:1);
 vec3 diffuse=d.present?(p.diffuseFactor*p.occlusion)*d.value.rgb:vec3(0.0);
 vec3 brdf=flags.bakedIbl?p.specularFactor:sparkEnvironmentBrdf(p.specularFactor,p.clampedRoughness,nv);
 vec3 specular=s.present?brdf*s.value.rgb:vec3(0.0);
 return diffuse+specular;
}
`,ol=`
struct SparkClassicBasis { vec4 worldPosition; vec4 cameraPosition; vec3 normal; vec3 tangent; };
SparkClassicBasis sparkClassicPrepareGeometry(vec4 localPosition,vec3 normal,vec3 tangent,
 mat4 modelMatrix,mat4 modelViewMatrix,mat3 normalMatrix) {
 SparkClassicBasis b;
 b.worldPosition=modelMatrix*localPosition;b.cameraPosition=modelViewMatrix*localPosition;
 b.normal=normalize(normalMatrix*normal);b.tangent=normalize(mat3(modelViewMatrix)*tangent);
 return b;
}
mat3 sparkClassicTbn(SparkClassicBasis b,float handedness,SparkClassicFlags flags) {
 vec3 normal=b.normal,tangent=b.tangent;
 if(!flags.vertexLighting&&!flags.vertexNormals){normal=normalize(normal);tangent=normalize(tangent);}
 return mat3(tangent,cross(normal,tangent)*handedness,normal);
}
vec3 sparkClassicNormal(mat3 tbn,vec2 uv,float scale,bool frontFacing,SparkClassicFlags flags) {
 bool vertex=flags.vertexLighting||flags.vertexNormals;
 SparkClassicSample sampleValue=sparkClassicReadTexture(5,uv,vertex);
 vec3 normal=tbn[2];
 if(sampleValue.present){
  vec3 sampled=(sampleValue.value.rgb*2.0-1.0)*vec3(scale,scale,1.0);
  normal=normalize(tbn*sampled);
 }
 if(flags.doubleSided){
  if(vertex){if(normal.z<0.0)normal=-normal;}
  else normal=mix(-normal,normal,vec3(frontFacing?1.0:0.0));
 }
 return normal;
}
`,sl=`
struct SparkLight {
 vec3 intensity;
 vec4 position;
 vec3 direction;
 vec3 attenuation;
 vec2 spotConeCosCutoff;
};
struct SparkLightData { vec3 direction; vec3 color; };
SparkLight sparkUnpackLight(mat4 packedLight) {
 return SparkLight(packedLight[0].rgb,packedLight[1],packedLight[2].rgb,
  packedLight[3].rgb,vec2(packedLight[2].a,packedLight[3].a));
}
float sparkLightSafeLength(vec3 value) {
 // ShadingUtils48 scales before length to avoid overflow/underflow. This does
 // not clamp the returned distance; the exact zero vector still has length0.
 float m=max((abs(value.x)+abs(value.y))+abs(value.z),0.0001);
 return length(value/m)*m;
}
SparkLightData sparkLightData(SparkLight light,vec3 position) {
 vec3 toLight=light.position.xyz-position*light.position.w;
 float distance=sparkLightSafeLength(toLight);
 vec3 direction=toLight/distance;
 vec3 att=light.attenuation*vec3(1.0,distance,distance);
 float attenuation=1.0/((att.x+att.y)+att.z*att.z);
 if(light.spotConeCosCutoff.y>-1.0) {
  float cosAngle=dot(-direction,light.direction);
  attenuation*=smoothstep(light.spotConeCosCutoff.y,light.spotConeCosCutoff.x,cosAngle);
 }
 return SparkLightData(direction,light.intensity*attenuation);
}
vec4 sparkLightSpacePosition(mat4 shadowView,vec4 worldPosition) {
 // Native std::getLightSpacePosition performs no perspective divide here.
 return shadowView*worldPosition;
}
`,cl=al+ol+sl+`
struct SparkClassicSurfaceResult {
 vec4 color; vec3 direct; vec3 environment; vec3 normal; vec3 view;
 SparkClassicMaterial material;
};
SparkClassicSurfaceResult sparkClassicSurface(SparkClassicBasis basis,mat4 lighting,
 vec2 uv,SparkClassicSample vertexColor,float handedness,float normalScale,bool frontFacing,
 SparkClassicFlags flags,mat4 viewMatrix,vec3 ambient,int count,SparkClassicLight lights[4],float shadows[4]) {
 SparkClassicSurfaceResult r;
 r.material=sparkClassicMaterialFromTextures(lighting,uv,vertexColor,flags.vertexLighting);
 r.view=sparkClassicSafeNormalize(-basis.cameraPosition.xyz);
 r.normal=sparkClassicNormal(sparkClassicTbn(basis,handedness,flags),uv,normalScale,frontFacing,flags);
 r.direct=sparkClassicDirectLighting(ambient,count,lights,shadows,r.normal,r.view,r.material,flags.simpleAnalytic);
 r.environment=sparkClassicEnvironmentLighting(r.normal,r.view,r.material,mat3(viewMatrix),flags);
 r.color=vec4(r.direct+r.environment,r.material.alpha);
 return r;
}
SparkClassicSurfaceResult sparkClassicSceneSurface(SparkClassicBasis basis,mat4 lighting,
 vec2 uv,SparkClassicSample vertexColor,float handedness,float normalScale,bool frontFacing,
 SparkClassicFlags flags,mat4 viewMatrix,vec3 ambient,int count,mat4 packedLights[4],float shadows[4]) {
 SparkClassicLight lights[4];
 for(int i=0;i<4;i++){
  lights[i]=SparkClassicLight(vec3(0.0),vec3(0.0));
  if(count>i){
   SparkLightData light=sparkLightData(sparkUnpackLight(packedLights[i]),basis.cameraPosition.xyz);
   lights[i]=SparkClassicLight(light.direction,light.color);
  }
 }
 return sparkClassicSurface(basis,lighting,uv,vertexColor,handedness,normalScale,frontFacing,
  flags,viewMatrix,ambient,count,lights,shadows);
}
`;function ll(e,t,n){let r={records:[],bindings:[],issues:[]},i=[];for(let e of t.nodes){if(![`ambient_light_source_model`,`directional_light_source_model`,`point_light_source_model`,`spot_light_source_model`].includes(e.model))continue;let t=t=>r.issues.push({nodeId:e.id,message:`${e.name}: ${t}`}),a;try{if(a=JSON.parse(e.properties_json),!a||typeof a!=`object`||Array.isArray(a))throw Error()}catch{t(`Invalid saved light properties.`);continue}let o=n.nodeState(e.id);if(!o){t(`Current scene transform and visibility are unavailable.`);continue}if(!o.visible||a.hidden===!0)continue;let s=[[`cameraVisibility`,n.camera,[`front`,`back`]],[`outputVisibility`,n.output,[`preview`,`capture`]]],c=!0,l=!0;for(let[e,n,r]of s){let i=a[e];if(typeof i!=`string`||i.split(`|`).some(e=>!r.includes(e))){t(`Unresolved ${e} mask.`),l=!1;break}i.split(`|`).includes(n)||(c=!1)}if(!l||!c)continue;if(e.model===`point_light_source_model`||e.model===`spot_light_source_model`){t(`Saved attenuation/degree conversion is not yet connected; use explicit runtime fields for numerical tests.`);continue}if(typeof a.color!=`string`||!/^0x[0-9a-fA-F]{8}$/.test(a.color)||typeof a.intensity!=`number`||!Number.isFinite(a.intensity)){t(`Explicit packed color and finite intensity are required.`);continue}if(!Array.isArray(a.tags)||a.tags.length!==0){t(`Tagged light filtering is not yet resolved.`);continue}if(a.castShadow!==void 0&&a.castShadow!==!1){t(`Saved shadow projection and sampling are not yet connected.`);continue}let u={color_argb:Number.parseInt(a.color.slice(2),16),intensity:a.intensity},d=e.model===`ambient_light_source_model`?{kind:`ambient`,...u}:{kind:`directional`,...u,global_matrix:o.globalMatrix};i.push(d),r.bindings.push({nodeId:e.id,name:e.name,recordIndex:i.length-1})}return r.records=e.lightModels({linearize_colors:n.linearizeColors,camera_view:n.cameraView,models:i}),r}function ul(e,t){let n=new DataView(Uint8Array.from(e.ubo).buffer),r=(e,t)=>Array.from({length:t},(t,r)=>n.getFloat32(e+r*4,!0)),i=e=>{let t=new DataView(new ArrayBuffer(e.length*4));return e.forEach((e,n)=>t.setUint32(n*4,e,!0)),e.map((e,n)=>t.getFloat32(n*4,!0))};return t?{lights:Array.from({length:4},(e,t)=>r(t*64,16)),shadowViews:Array.from({length:4},(e,t)=>r(256+t*64,16)),count:n.getInt32(512,!0),ambient:r(528,4)}:{lights:e.separate_lights.map(i),shadowViews:e.separate_shadows.map(i),count:e.separate_count,ambient:i(e.separate_ambient)}}var dl={schema:`spark-revival.gaze-default-materials.v1`,manifest_sha256:`e5c09a504333419381817829ee2781f0d59983d98e04902740c5284383b3e4b8`,compiled_sha256:`5c11b3a56bad47bd35a5799f6b2cbdd927664ac461b15995a14ed22178012cdb`,source_document_hashes:{"observer.arproj":`5c7cb87127ce75b1722547d2ef1b33e7a601759d1af92869ad0073f85a7442be`,"textures/DiffuseEnvironment.texture":`87e10b56cec67b7c5bef3a31f2d8dd3ee57a51f9caa89e22490c3eb3d5e23f51`,"textures/PreviewEnvironment.texture":`887015e26230b9f03e98b545c5e0ebf6852288babaa987111d21977c7568404a`,"textures/SpecularEnvironment.texture":`0be5673e0328aa9c37332d3325e779d5ab4153aee226a03c293c245019fd1a42`,"textures/DiffuseEnvironment-3.texture":`8866fb89d810df2d3138f541646e70727d285bb32caf0e10c955734a21a1f5ea`,"textures/PreviewEnvironment-3.texture":`6f14fed9ced588323f699d2b8ee9464c7e9b46d4bb0002add24bdb571e59e2ca`,"textures/SpecularEnvironment-3.texture":`c780fff86be578a9cac03497985edb956881b5566f2002c73062dd7da27846e9`,"objects/observer/Phong737373.material":`c35c4c494d44b52abdb3407d0c97cee6057f0b8396666b24fffe3e6a944f0c6a`,"objects/observer/PhongFFFFFF.material":`1333d3662e4160a3b30f048c72007cd4538b99d4229469a218f54f931db6da90`,"materials/Standard03D500.material":`dd660fabb2b754176738097545e6c6e2463ad9eba09cf462a476ace549154fa3`,"materials/Standard0A00FF.material":`801e489babcbad064dc927bd516a0448ea41e54b7864a5c73567e32fd80242a3`,"objects/observer/Standard737373.material":`3bb44517dafe04cf099a0edd9f950bfc3c3d648d19d54cf581709aadabaf8a51`,"materials/StandardEBFF20.material":`56a38843d9ed1538313468edd07d95368a7c5eae9eb4439fd86f5cdf0f5d3689`,"materials/Cartoon7D9CFE.material":`ddb8b48e2581899e0a165c4175b76326864956036da026b0279976abf20d1b7d`,"materials/material0.material":`250ce7b7d6bd38bac35a155771c52c401ef462f325c1f85c4f938a4278e90486`,"materials/material1.material":`346b86e63935b1ed84ad1621bf54f328a4a0113896eb6278d27c49bde4111f8b`,"objects/dz_07/brass_dark.material":`cccd4a4c35e07ce786022fc3212fb2a1feed8c8a24ad08f509d5f204c1deef9c`,"objects/dz_07/brass.material":`182c3867a697089ebc810f041bffbaa1815d31b66c689f8bc84a594dd39d7631`,"objects/dz_07/brasslight.material":`56417e538b0a20ae45365692b83731e8d5a890f6b3493d5d6087f74ec7d9bf31`,"objects/dz_07/glass.material":`744d6783a008007916addbf67b923053d4988e3ba14c62fd23a0ac099d0192b6`,"objects/dz_07/rubber.material":`cbd117b32bbe28b406ea158022920fb30f73b85b5db71b3b6d2ec7b40dc03b8d`,"objects/dz_07/black_metal.material":`621c716399d6aab0950fcb0cfe59da279792f467d27a92a570f33935c073db05`,"objects/dz_07/white.material":`c5dd234c140415a4fc3b512407c9eae0c3a10a3261b806a71715b09b5a0a44b8`,"materials/material2.material":`dceaf80de6e16caece9c69b5546f09e614458f9a64b44fe91d62ae61abaad853`,"objects/observer/observer.object":`0763826c06f6cff97f521b60f8d991a74b8e1b69ba2c5320597e5119e7b7e131`,"objects/dz_07/dz_07.object":`1f9d230e1f5a0ff2df32f48ecd258b16c2b65675b10348a581de254ac623b0e3`,"observer.scene":`a2ac33b715926e42a7a576e90d329bea16059a8422a59b06dd9abc63fc42f997`},materials:[{document:`objects/observer/Phong737373.material`,identifier:`dependent_material_model:11271-41ccd367-fc51-4a1b-82e8-cd3536640b1e`,model:`dependent_material_model`,name:`Phong737373`,shading_params:{ambientFactor:4285756275,diffuseFactor:4285756275,emissiveFactor:4278190080,modelName:`materialLightingParams`,shininessFactor:0,specularFactor:4278190080},compiled_lighting_enabled:!0,compiled_diffuse_texture:null,compiled_multiply_mode:`alphaOnly`},{document:`objects/observer/PhongFFFFFF.material`,identifier:`dependent_material_model:11273-41ccd367-fc51-4a1b-82e8-cd3536640b1e`,model:`dependent_material_model`,name:`PhongFFFFFF`,shading_params:{ambientFactor:4294967295,diffuseFactor:4294967295,emissiveFactor:4278190080,modelName:`materialLightingParams`,shininessFactor:0,specularFactor:4278190080},compiled_lighting_enabled:!0,compiled_diffuse_texture:null,compiled_multiply_mode:`alphaOnly`},{document:`objects/observer/Standard737373.material`,identifier:`dependent_material_model:11279-41ccd367-fc51-4a1b-82e8-cd3536640b1e`,model:`dependent_material_model`,name:`Standard737373`,shading_params:{ambientFactor:4285756275,diffuseFactor:4285756275,emissiveFactor:4278255479,modelName:`materialLightingParams`,shininessFactor:0,specularFactor:4278190080},compiled_lighting_enabled:!0,compiled_diffuse_texture:null,compiled_multiply_mode:`alphaOnly`},{document:`materials/material0.material`,identifier:`defaultMaterial:97539-41ccd367-fc51-4a1b-82e8-cd3536640b1e`,model:`defaultMaterial`,name:`material0`,shading_params:{ambientFactor:4294967295,diffuseFactor:4294967295,emissiveFactor:4278190080,modelName:`materialLightingParams`,specularFactor:4278190080},compiled_lighting_enabled:null,compiled_diffuse_texture:`image_sourced_texture_model:14314-41ccd367-fc51-4a1b-82e8-cd3536640b1e`,compiled_multiply_mode:`alphaOnly`},{document:`materials/material2.material`,identifier:`defaultMaterial:65685-41ccd367-fc51-4a1b-82e8-cd3536640b1e`,model:`defaultMaterial`,name:`material2`,shading_params:{ambientFactor:4294903808,diffuseFactor:4294903808,emissiveFactor:4278255543,modelName:`materialLightingParams`,specularFactor:4278190080},compiled_lighting_enabled:!0,compiled_diffuse_texture:null,compiled_multiply_mode:`alphaOnly`}]},fl={schema:`spark-revival.preserved-default-materials.v1`,profile:`sdk178-geordellzee`,package_sha256:`e3a00f2be6b6ef18a8fb4b79e6d6f95ae16232b19d591dd4580cf85faba24485`,compiled_sha256:`4f751ee3e88091ba6b162d01c774790f6618b91aa64a3a2dc0c39f37c10be66e`,source_document_hashes:{"materials/material0.material":`884300f8a061525ca4011cbab74a9bce9a0e315ba9aba8690bd29769868c9cee`,"materials/material1.material":`216d44f12428bb4d83e9398939442619d747d4bf7a095187d8234892cb61f88e`,"materials/material2-2.material":`9e0ae870b2c80aaf00f0eec0df0284aa59638e798c99de1ab4ef417229a5a97c`,"materials/material3.material":`edb2f7f2addb5ccec50c91a91c63f53e0eb90ed763cc2dc6114a6f9257e3b516`,"materials/Material_0.material":`969bcd5e65939f824d9311909ab1120b177e70d345b765c4e74043a0e623c476`,"objects/filter3RAM3LZ33/filter3RAM3LZ33.object":`ecf45d8c241faa53307fa90d8ff474ce483bb6b07da7ab593a22c20c37cfc429`,"objects/filter3RAM3LZ33/Image_0 - Copy.texture":`1726bf39f3ad12949d37476e56b4c48d1a0690a81648bc2cca59cd9ebc29e5c8`,"objects/filter3RAM3LZ33/Material.material":`7b22ad03a9eb64bca3f39648400c4000855ebabd60f2538aa65ffc2854c4eee6`,"objects/geordi_la_forges_visor_-_star_trek_tng/geordi_la_forges_visor_-_star_trek_tng.object":`294ea676bec1f366a0f3562606de7534e141e0c8c35d8238a91e1a00ab1a8643`,"objects/geordi_la_forges_visor_-_star_trek_tng/Scene_-_Root.material":`660cb99f506552328584c12ebbb03369eaf6e1e04246fb9fe2df6ddc4c769a7f`,"ramelzee2.arproj":`e3be929e514ecd61850217c83624239caddeceebde657ea2307ebb2ccddafd92`,"ramelzee2.scene":`38e30cda8e7a19201035deb2759930039d510d3838a4e2c82551962ddd08fc0f`,"textures/DiffuseEnvironment-2.texture":`4e0c61b4f009ac6594d2edf542fb955cc9f97ea8ca3729a74a50a85f82e030bb`,"textures/DiffuseEnvironment.texture":`f23c922e368b9f4c5a6131c4869dd30ac9053ee8a94899efe9ea125fbb03191c`,"textures/Image_0 - Copy.texture":`f1af5a14fbbfb33732c7eb22c6a543d2d6855aa827fea6abc06e127ed227ff5d`,"textures/PreviewEnvironment-2.texture":`f3e81fd9ea77bc9212b223a71f84bb711a7ea77d33216260c22985eab4f49e1a`,"textures/PreviewEnvironment.texture":`40c6068818abc83502b996cbfa3a6936c2cab4b535bada785c3c8239f31233e6`,"textures/SpecularEnvironment-2.texture":`beb5329b2ae05126cb4855668823c416cb71e8658942b76bcee2db6b2da42fff`,"textures/SpecularEnvironment.texture":`aef92325666ccfad50009963b9a178f668fdf8887bff7db54998298e4b3de250`},materials:[{document:`materials/material0.material`,identifier:`defaultMaterial:2974-c6263ada-56f3-4b33-85c9-a639e1ea0e27`,model:`defaultMaterial`,name:`material0`,shading_params:{ambientFactor:4294967295,diffuseFactor:4294967295,emissiveFactor:4278190080,modelName:`materialLightingParams`,specularFactor:4278190080},compiled_diffuse_texture:`image_sourced_texture_model:126921-2cd3b35e-fb14-4155-8ca6-023cbe3970dd`},{document:`objects/filter3RAM3LZ33/Material.material`,identifier:`dependent_material_model:13508-c6263ada-56f3-4b33-85c9-a639e1ea0e27`,model:`dependent_material_model`,name:`Material`,shading_params:{ambientFactor:4291611852,diffuseFactor:4291611852,emissiveFactor:4286085240,modelName:`materialLightingParams`,shininessFactor:36,specularFactor:4278190080},compiled_diffuse_texture:`dependent_texture_model:13510-c6263ada-56f3-4b33-85c9-a639e1ea0e27`,compiled_diffuse_file_sha256:`07f90eb25c71359793d3e085a9ba837bff12875d4a2085f193bb155d6c42b667`,compiled_emissive_texture:`texture:126667-2cd3b35e-fb14-4155-8ca6-023cbe3970dd`,compiled_emissive_file_sha256:`3dc6e210c8207822a389a3a54d1613cc6612999674770197b31aab76a199ff34`}]};function pl(e,t){if(!Array.isArray(e)||e.length!==4||e.some(e=>!(e instanceof Float32Array)||e.length!==3)||!(t instanceof Float32Array)||t.length!==1)throw TypeError(`Default material packing requires four float32 RGB vectors and one float32 shininess value.`);let n=new Float32Array(16);for(let t=0;t<4;t++)n.set(e[t],4*t),t<3&&(n[4*t+3]=1);return n.set(t,15),n}var ml=`
${Eo}
struct SparkDefaultSample { vec4 value; bool present; };
struct SparkDefaultBasis { vec4 worldPosition; vec4 cameraPosition; vec3 normal; vec3 tangent; };
struct SparkDefaultMaterial { vec3 emission; vec3 ambientFactor; vec3 diffuseFactor; vec3 specularFactor; float shininess; };
struct SparkDefaultLight { vec3 direction; vec3 color; };
struct SparkDefaultResult { vec4 color; vec3 normal; vec3 view; SparkDefaultMaterial material; vec3 litColor; };
SparkDefaultSample sparkDefaultSampleTexture(int slot,vec2 uv);
vec3 sparkDefaultSafeNormalize(vec3 value){
 float scale=max((abs(value.x)+abs(value.y))+abs(value.z),0.0001);
 return normalize(value/scale);
}
SparkDefaultBasis sparkDefaultPrepareGeometry(vec4 position,vec3 normal,vec3 tangent,
 mat4 modelMatrix,mat4 modelViewMatrix,mat3 normalMatrix){
 return SparkDefaultBasis(modelMatrix*position,modelViewMatrix*position,
  normalize(normalMatrix*normal),normalize(mat3(modelViewMatrix)*tangent));
}
SparkDefaultMaterial sparkDefaultParameters(mat4 lighting,vec2 uv,int multiplyMode,out float alpha){
 SparkDefaultSample d=sparkDefaultSampleTexture(0,uv),m=sparkDefaultSampleTexture(1,uv);
 SparkDefaultSample s=sparkDefaultSampleTexture(4,uv),e=sparkDefaultSampleTexture(5,uv);
 vec4 diffuse=d.present?lighting[2]*d.value:lighting[2];
 if(m.present)diffuse=sparkDefaultMultiply(diffuse,m.value,multiplyMode);
 vec4 specular=s.present?lighting[3]*s.value:lighting[3];
 vec4 emission=e.present?lighting[0]*e.value:lighting[0];
 alpha=diffuse.a;
 // The retained ambient column is read but not used by materialMain128.
 return SparkDefaultMaterial(emission.rgb,diffuse.rgb,diffuse.rgb,specular.rgb,clamp(specular.a*100.0,1.0,100.0));
}
vec3 sparkDefaultApplyLight(SparkDefaultLight light,float shadow,vec3 normal,vec3 view,SparkDefaultMaterial material){
 vec3 reflected=reflect(-light.direction,normal);
 vec3 intensity=light.color*shadow;
 float nl=dot(light.direction,normal),rv=max(dot(reflected,view),0.0);
 vec3 diffuse=material.diffuseFactor*(intensity*max(nl,0.0));
 vec3 specular=material.specularFactor*(intensity*(pow(rv,material.shininess)*step(0.0,nl)));
 return diffuse+specular;
}
vec3 sparkDefaultApplyLights(vec3 normal,vec3 view,SparkDefaultMaterial material,
 vec3 ambient,int count,SparkDefaultLight lights[4],float shadows[4]){
 vec3 color=material.emission+material.ambientFactor*ambient;
 for(int i=0;i<4;i++)if(count>i)color+=sparkDefaultApplyLight(lights[i],shadows[i],normal,view,material);
 return color;
}
vec2 sparkDefaultReflectionUV(vec3 normal,vec3 view){
 vec3 direction=reflect(-view,normal);
 float m=2.0*sqrt(2.0*(direction.z+1.0));
 return vec2(0.5)+vec2(direction.x,-direction.y)/m;
}
SparkDefaultResult sparkDefaultSurface(SparkDefaultBasis basis,mat4 lighting,vec2 uv,
 float handedness,vec3 normalScale,int multiplyMode,bool lightingEnabled,bool doubleSided,bool frontFacing,
 vec3 ambient,int count,SparkDefaultLight lights[4],float shadows[4]){
 float alpha;SparkDefaultMaterial material=sparkDefaultParameters(lighting,uv,multiplyMode,alpha);
 // ShadingUtils55 normalizes before AND after the fragment boundary.
 vec3 normal=normalize(basis.normal),tangent=normalize(basis.tangent);
 mat3 tbn=mat3(tangent,cross(normal,tangent)*handedness,normal);
 SparkDefaultSample normalMap=sparkDefaultSampleTexture(3,uv);
 if(normalMap.present)normal=normalize(tbn*((normalMap.value.rgb*2.0-1.0)*normalScale));
 if(doubleSided)normal=mix(-normal,normal,vec3(frontFacing?1.0:0.0));
 vec3 view=sparkDefaultSafeNormalize(-basis.cameraPosition.xyz);
 vec3 lit=lightingEnabled?sparkDefaultApplyLights(normal,view,material,ambient,count,lights,shadows):material.diffuseFactor;
 SparkDefaultSample reflective=sparkDefaultSampleTexture(2,sparkDefaultReflectionUV(normal,view));
 vec3 reflection=reflective.present?reflective.value.rgb:vec3(0.0);
 return SparkDefaultResult(vec4(lit+reflection,alpha),normal,view,material,lit);
}
`,hl=`
struct SparkMaterialOutput { vec4 color; bool discarded; };
SparkMaterialOutput sparkMaterialOutput(vec4 color,float opacity,float threshold,
 bool applyOpacity,bool premultiply,bool delinearize,bool alphaTest){
 if(applyOpacity)color.a*=opacity;
 if(premultiply)color.rgb*=color.a;
 if(delinearize)color.rgb=pow(max(color.rgb,vec3(0.0)),vec3(0.4545454680919647));
 return SparkMaterialOutput(color,alphaTest&&color.a<=threshold);
}
`;function gl(e,t,n,r,i){if(!t){if(typeof i!=`boolean`)throw Error(`Saved alpha-test activation must be explicit.`);return{declarations:``,body:`
 gl_FragColor=vec4(r.color.rgb,r.color.a*${n});
 ${i?`if(gl_FragColor.a<=${r})discard;`:``}
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <premultiplied_alpha_fragment>`}}if(typeof t.opacityEnabled!=`boolean`)throw Error(`Output opacity activation must be explicit.`);let a=e.materialOutput(t.request),o=e=>e?`true`:`false`;return{declarations:hl,options:a,body:`
 SparkMaterialOutput outputStage=sparkMaterialOutput(r.color,${n},${r},
  ${o(t.opacityEnabled)},${o(a.premultiply)},${o(a.delinearize)},${o(a.alpha_test)});
 if(outputStage.discarded)discard;
 gl_FragColor=outputStage.color;`}}var _l=`
varying vec4 defaultWorld,defaultCamera;
varying vec3 defaultNormal;
varying vec2 defaultUv;
void main(){
 vec4 p=vec4(position,1.0);
 defaultWorld=modelMatrix*p;defaultCamera=modelViewMatrix*p;
 defaultNormal=normalize(normalMatrix*normal);
 defaultUv=uv;
 gl_Position=projectionMatrix*defaultCamera;
}`,vl=e=>`
#include <common>
varying vec4 defaultWorld,defaultCamera;
varying vec3 defaultNormal;
varying vec2 defaultUv;
uniform mat4 defaultLighting,classicLights[4];uniform vec3 defaultNormalScale,classicAmbient;
uniform int classicCount;uniform bool defaultLightingEnabled,defaultDoubleSided;
uniform float defaultOpacity,defaultAlphaTest;
uniform vec4 defaultSolidSpecular;uniform bool defaultSolidSpecularPresent;
uniform sampler2D defaultDiffuseTexture;uniform bool defaultDiffusePresent;
uniform sampler2D defaultEmissiveTexture;uniform bool defaultEmissivePresent;
${ml}
${sl}
${e.declarations}
SparkDefaultSample sparkDefaultSampleTexture(int slot,vec2 uv){
 if(slot==4&&defaultSolidSpecularPresent)return SparkDefaultSample(defaultSolidSpecular,true);
 if(slot==0&&defaultDiffusePresent)return SparkDefaultSample(texture2D(defaultDiffuseTexture,uv),true);
 if(slot==5&&defaultEmissivePresent)return SparkDefaultSample(texture2D(defaultEmissiveTexture,uv),true);
 return SparkDefaultSample(vec4(0.0),false);
}
void main(){
 SparkDefaultLight lights[4];float shadows[4];
 for(int i=0;i<4;i++){
  lights[i]=SparkDefaultLight(vec3(0.0),vec3(0.0));shadows[i]=1.0;
  if(classicCount>i){
   SparkLightData data=sparkLightData(sparkUnpackLight(classicLights[i]),defaultCamera.xyz);
   lights[i]=SparkDefaultLight(data.direction,data.color);
  }
 }
 // Admitted sources have no normal/reflection/multiply texture, so the
 // arbitrary tangent and fixed multiply specialization are unobserved.
 SparkDefaultBasis basis=SparkDefaultBasis(defaultWorld,defaultCamera,defaultNormal,vec3(1,0,0));
 SparkDefaultResult r=sparkDefaultSurface(basis,defaultLighting,defaultUv,1.0,defaultNormalScale,2,
  defaultLightingEnabled,defaultDoubleSided,gl_FrontFacing,classicAmbient,classicCount,lights,shadows);
 ${e.body}
}`;function yl(e,t){if(e.userData.sparkMaterialFamily!=="default"||!e.userData.sparkDiffuseTextureId)throw Error(`The recovered material has no admitted face-image binding.`);if(t&&t.colorSpace!==`srgb-linear`)throw Error(`Face-image extraction must supply the existing linear RGB target.`);e.uniforms.defaultDiffuseTexture.value=t,e.uniforms.defaultDiffusePresent.value=t!==null}var bl=class{project;core;linearizeColors;lights;entries=new Map;catalog;constructor(e,t,n,r){this.project=e,this.core=t,this.linearizeColors=n,this.lights=r;let i=[dl,fl].find(t=>Object.entries(t.source_document_hashes).every(([t,n])=>e.source_documents[t]?.original_sha256===n));if(!i)throw Error(`No matching preserved default-material compiler reference (Gaze requires observer.arproj).`);this.catalog=i;for(let[t,n]of Object.entries(i.source_document_hashes))if(e.source_documents[t]?.original_sha256!==n)throw Error(`Gaze default-material preservation identity mismatch: `+t);for(let t of i.materials){let n=e.nodes.filter(e=>e.document===t.document&&e.pointer===``&&e.identifier===t.identifier&&e.model===t.model);if(n.length!==1)throw Error(`Missing preserved default material: `+t.name);this.entries.set(n[0].id,t)}}create(e,t,n,r={}){if(e.kind===`pbr`)return null;let i=this.entries.get(e.source_node_id);if(!i)return null;let a=this.project.nodes.find(t=>t.id===e.source_node_id),o=JSON.parse(a.properties_json),s=this.catalog,c=Object.keys(o).filter(e=>/^is.+TextureIdentifierEnabled$/.test(e)&&o[e]===!0),l=!1;if(c.length){for(let t of c){if(![`isDiffuseTextureIdentifierEnabled`,`isEmissiveTextureIdentifierEnabled`].includes(t))throw Error(`${e.name}: this recovered default-material texture binding is not supported.`);let n=t===`isDiffuseTextureIdentifierEnabled`?`diffuse`:`emissive`,a=o[n+`TextureName`],s=i[`compiled_`+n+`_texture`];if(typeof a!=`string`||a!==s)throw Error(`${e.name}: preserved ${n} image identity mismatch.`);let c=o[n+`TextureTransform`];if(c!==void 0&&(!c||typeof c!=`object`||Array.isArray(c)||!Rc({...e,diffuse_texture_transform:c})))throw Error(`${e.name}: transformed ${n} image is not supported.`);if(n===`diffuse`&&a.startsWith(`image_sourced_texture_model:`)){if(e.diffuse_texture_id!==a||!Rc(e))throw Error(`Saved face-image binding mismatch`);Lc(this.project,a),l=!0}else{let t=r[n],o=t?.userData.sparkSourceFile,s=i[`compiled_`+n+`_file_sha256`];if(!t||o?.id!==a||!s||o.sha256!==s||t.colorSpace!==`srgb-linear`)throw Error(`${e.name}: preserved ${n} file image is unavailable or has changed.`)}}let n=t.getAttribute(`uv`);if(!n||n.itemSize!==2||n.count!==t.getAttribute(`position`)?.count)throw Error(`${e.name}: face-image sampling requires the preserved mesh UVs.`)}if(typeof o.lightingEnabled!=`boolean`||typeof o.doubleSided!=`boolean`)throw Error(`Invalid saved default-material flags.`);let u=(e,t)=>{let n=o[e];if(n===void 0)return t;if(typeof n!=`string`||!/^0x[0-9a-f]{8}$/i.test(n))throw Error(`Invalid default-material `+e);return parseInt(n.slice(2),16)},d=e=>{let t=o[e];if(typeof t!=`number`||!Number.isFinite(t)||!Number.isFinite(Math.fround(t)))throw Error(`Invalid default-material `+e);return t},f=i.shading_params,p=this.core.materialUniforms({linearize_colors:this.linearizeColors,base_color_argb:u(`diffuseFactor`,f.diffuseFactor),emissive_argb:o.emissiveEnabled===!0?u(`emissiveFactor`,f.emissiveFactor):4278190080,specular_color_argb:u(`specularFactor`,f.specularFactor),sheen_color_argb:u(`ambientFactor`,f.ambientFactor),emissive_strength:1,roughness:1,metallic:0,occlusion_strength:1,normal_scale:1,specular_weight:1,sheen_roughness:0,clearcoat_strength:0,clearcoat_roughness:0,clearcoat_normal_scale:1}),m=pl([new Float32Array(p.material_lighting.slice(0,3)),new Float32Array(p.extended_material_lighting.slice(4,7)),new Float32Array(p.material_lighting.slice(8,11)),new Float32Array(p.extended_material_lighting.slice(0,3))],new Float32Array([d(`shininessFactor`)/100])),h=Math.fround(d(`normalTextureScale`)),g=gl(this.core,n,`defaultOpacity`,`defaultAlphaTest`,o.alphaTestEnabled===!0),v=co(e.blend_mode,!0);l&&e.blend_mode===`alpha`&&Object.assign(v,{transparent:!1});let y=new X({name:e.name+` (recovered default)`,vertexShader:_l,fragmentShader:vl(g),uniforms:{...this.lights,defaultLighting:{value:new J().fromArray(m)},defaultNormalScale:{value:new _(h,h,1)},defaultLightingEnabled:{value:o.lightingEnabled},defaultSolidSpecular:{value:new w(1,1,1,1)},defaultSolidSpecularPresent:{value:!1},defaultDiffuseTexture:{value:o.isDiffuseTextureIdentifierEnabled===!0&&!l?r.diffuse??null:null},defaultDiffusePresent:{value:o.isDiffuseTextureIdentifierEnabled===!0&&!l&&!!r.diffuse},defaultEmissiveTexture:{value:o.isEmissiveTextureIdentifierEnabled===!0?r.emissive??null:null},defaultEmissivePresent:{value:o.isEmissiveTextureIdentifierEnabled===!0&&!!r.emissive},defaultDoubleSided:{value:o.doubleSided},defaultOpacity:{value:e.opacity},defaultAlphaTest:{value:e.alpha_test}},...v,side:e.double_sided||e.cull_mode===`none`?2:+(e.cull_mode===`front`),depthTest:e.depth_test,depthWrite:e.depth_write});return y.userData.classicSourceId=e.source_node_id,y.userData.sparkMaterialFamily=`default`,l&&(y.userData.sparkDiffuseTextureId=e.diffuse_texture_id),n&&(y.userData.sparkOutputContract={...structuredClone(n),options:g.options}),y.userData.sparkDefaultEvidence={compiled_sha256:s.compiled_sha256,document:i.document,source_sha256:s.source_document_hashes[i.document],linearizeColors:this.linearizeColors},y}},xl=class{project;core;linearizeColors;lights;verified=new Set;constructor(e,t,n,r){this.project=e,this.core=t,this.linearizeColors=n,this.lights=r}create(e,t,n){let r=this.project.nodes.find(t=>t.id===e.source_node_id);if(!this.project.package||this.project.versions.length!==1||this.project.versions[0]!==178||r?.model!==`defaultMaterial`||r.pointer!==``||!r.document.endsWith(`.material`))return null;let i=JSON.parse(r.properties_json);if(i.lightingEnabled!==!1)return null;if(i.colorEncoding!==`linear`||i.vertexColorEnabled===!0)throw Error(`Unsupported saved unlit color context`);if(!this.verified.has(r.document)){let e=this.project.source_documents[r.document],t=this.core.packageAssets(this.project.package,[r.document])[r.document];if(!e||t.sha256!==e.original_sha256||new TextDecoder(`utf-8`,{fatal:!0}).decode(vt(t.data_hex))!==e.original_json)throw Error(`Saved unlit material differs from its preserved archive: `+r.document);let n=JSON.parse(e.original_json);if(n.identifier!==r.identifier||n.modelName!==`defaultMaterial`)throw Error(`Saved unlit material identity mismatch`);this.verified.add(r.document)}let a=e=>{let t=i[e];if(typeof t!=`boolean`)throw Error(`Explicit saved unlit flag required: `+e);return t},o=e=>{let t=i[e];if(typeof t!=`number`||!Number.isFinite(t)||!Number.isFinite(Math.fround(t)))throw Error(`Invalid saved unlit number: `+e);return t};for(let e of[`Emissive`,`Multiply`,`Normal`,`Reflective`,`Specular`])if(a(`is`+e+`TextureIdentifierEnabled`))throw Error(`Saved unlit texture slot is not connected: `+e);for(let e of[`Alpha`,`Blue`,`Green`,`Red`])if(!a(`writesToColorBuffer`+e))throw Error(`Partial saved color masks are not implemented`);let s=a(`isDiffuseTextureIdentifierEnabled`);if(s){if(typeof i.diffuseTextureName!=`string`||i.diffuseTextureName!==e.diffuse_texture_id||!Rc(e))throw Error(`Saved unlit diffuse binding or transform mismatch`);if(i.diffuseTextureTransform!==void 0&&(!i.diffuseTextureTransform||typeof i.diffuseTextureTransform!=`object`||Array.isArray(i.diffuseTextureTransform)||!Rc({...e,diffuse_texture_transform:i.diffuseTextureTransform})))throw Error(`Saved unlit diffuse source transform is unsupported`);Lc(this.project,i.diffuseTextureName);let n=t.getAttribute(`uv`);if(!n||n.itemSize!==2||n.count!==t.getAttribute(`position`)?.count)throw Error(`Saved unlit extraction needs source UVs`)}if(typeof i.diffuseFactor!=`string`||!/^0x[0-9a-f]{8}$/i.test(i.diffuseFactor))throw Error(`Explicit saved diffuse ARGB required`);let c=this.core.materialUniforms({linearize_colors:this.linearizeColors,base_color_argb:parseInt(i.diffuseFactor.slice(2),16),emissive_argb:4278190080,specular_color_argb:4278190080,sheen_color_argb:4278190080,emissive_strength:1,roughness:1,metallic:0,occlusion_strength:1,normal_scale:1,specular_weight:1,sheen_roughness:0,clearcoat_strength:0,clearcoat_roughness:0,clearcoat_normal_scale:1}),l=new Float32Array(3),u=pl([l,l,new Float32Array(c.material_lighting.slice(8,11)),l],new Float32Array([0])),d=a(`alphaTestEnabled`),f=o(`alphaTestThreshold`),p=gl(this.core,n,`defaultOpacity`,`defaultAlphaTest`,d),m=co(e.blend_mode,!0);s&&e.blend_mode===`alpha`&&Object.assign(m,{transparent:!1});let h=new X({name:e.name+` (recovered unlit default)`,vertexShader:_l,fragmentShader:vl(p),uniforms:{...this.lights,defaultLighting:{value:new J().fromArray(u)},defaultNormalScale:{value:new _(1,1,1)},defaultLightingEnabled:{value:!1},defaultSolidSpecular:{value:new w(1,1,1,1)},defaultSolidSpecularPresent:{value:!1},defaultDiffuseTexture:{value:null},defaultDiffusePresent:{value:!1},defaultEmissiveTexture:{value:null},defaultEmissivePresent:{value:!1},defaultDoubleSided:{value:a(`doubleSided`)},defaultOpacity:{value:o(`transparency`)},defaultAlphaTest:{value:f}},...m,side:e.double_sided||e.cull_mode===`none`?2:+(e.cull_mode===`front`),depthTest:a(`readDepth`),depthWrite:a(`writeDepth`)});return h.userData.classicSourceId=r.id,h.userData.sparkMaterialFamily=`default`,s&&(h.userData.sparkDiffuseTextureId=e.diffuse_texture_id),n&&(h.userData.sparkOutputContract={...structuredClone(n),options:p.options}),h.userData.sparkDefaultEvidence={profile:`saved-sdk178-unlit-default`,document:r.document,source_sha256:this.project.source_documents[r.document].original_sha256,linearizeColors:this.linearizeColors,unusedLightingFields:`Emission, ambient, specular and shininess are bypassed by the original unlit branch.`},h}},Sl=`
#include <common>
#include <color_pars_vertex>
varying vec4 classicWorld,classicCamera;
varying vec3 classicNormal;
varying vec2 classicUv;
void main(){
 #include <color_vertex>
 vec4 p=vec4(position,1.0);
 classicWorld=modelMatrix*p;classicCamera=modelViewMatrix*p;
 classicNormal=normalize(normalMatrix*normal);
 classicUv=uv;
 gl_Position=projectionMatrix*classicCamera;
}`,Cl=e=>`
#include <common>
#include <color_pars_fragment>
varying vec4 classicWorld,classicCamera;
varying vec3 classicNormal;
varying vec2 classicUv;
uniform mat4 classicLighting,classicLights[4];uniform vec3 classicAmbient;uniform int classicCount;
uniform bool classicDoubleSided;uniform float classicOpacity,classicAlphaTest;
uniform bool sparkEnvironmentEnabled;
uniform sampler2D sparkDiffuseEnvironment,sparkSpecularEnvironment;
uniform sampler2D sparkPbrColorTexture;uniform bool sparkPbrBaseColorPresent,sparkPbrEmissivePresent;
uniform int sparkDiffuseColorMode,sparkSpecularColorMode;uniform float sparkSpecularMaxLod;uniform mat3 sparkEnvironmentRotation;
${cl}
${Jc}
${e.declarations}
bool sparkClassicTexturePresent(int slot){
 return (slot==0&&sparkPbrBaseColorPresent)||(slot==4&&sparkPbrEmissivePresent);
}
SparkClassicSample sparkClassicSampleTexture(int slot,vec2 uv,bool explicitLodZero){
 if((slot==0&&sparkPbrBaseColorPresent)||(slot==4&&sparkPbrEmissivePresent))
  return SparkClassicSample(texture2D(sparkPbrColorTexture,uv),true);
 return SparkClassicSample(vec4(0.0),false);
}
SparkClassicSample sparkClassicSampleEnvironment(int slot,vec3 direction,float lod,int mode){
 if(!sparkEnvironmentEnabled)return SparkClassicSample(vec4(0.0),false);
 vec4 sampleValue=slot==0?sparkSampleEnvironmentLod(sparkDiffuseEnvironment,sparkEnvironmentRotation,direction,0.0,0.0,sparkDiffuseColorMode):
  sparkSampleEnvironmentLod(sparkSpecularEnvironment,sparkEnvironmentRotation,direction,lod,sparkSpecularMaxLod,sparkSpecularColorMode);
 return SparkClassicSample(sampleValue,true);
}
void main(){
 SparkClassicSample vertexSample=SparkClassicSample(vec4(1.0),false);
 #if defined(USE_COLOR_ALPHA)
 vertexSample=SparkClassicSample(vColor,true);
 #elif defined(USE_COLOR)
 vertexSample=SparkClassicSample(vec4(vColor,1.0),true);
 #endif
 // Gaze's enabled environment materials have no normal-map sampling. The
 // arbitrary tangent is unobserved by this admitted material subset.
 SparkClassicBasis basis=SparkClassicBasis(classicWorld,classicCamera,classicNormal,vec3(1,0,0));
 SparkClassicFlags flags=SparkClassicFlags(false,false,false,false,classicDoubleSided);
 float shadows[4]=float[4](1.0,1.0,1.0,1.0);
 SparkClassicSurfaceResult r=sparkClassicSceneSurface(basis,classicLighting,classicUv,vertexSample,1.0,1.0,
  gl_FrontFacing,flags,viewMatrix,classicAmbient,classicCount,classicLights,shadows);
 ${e.body}
}`,wl=class e{project;core;linearizeColors;environments;ownsEnvironments=!1;owned=new Set;lighting={classicLights:{value:Array.from({length:4},()=>new J)},classicAmbient:{value:new _},classicCount:{value:0}};state={ubo:Array(544).fill(0),separate_lights:Array.from({length:4},()=>Array(16).fill(0)),separate_shadows:Array.from({length:4},()=>Array(16).fill(0)),separate_count:0,separate_ambient:[0,0,0,0]};defaults;unlitDefaults;constructor(e,t,n){this.project=e,this.core=t,this.linearizeColors=n}static async load(t,n,r){let i=new e(t,n,r);if(i.environments=await il.load(t,n),i.ownsEnvironments=!0,i.environments.issues.length){let e=i.environments.issues.join(`; `);throw i.dispose(),Error(e)}return i}static borrow(t,n,r,i){let a=new e(t,n,r);return a.environments=i,a}static supports(e){let t=e.nodes.filter(e=>e.model===`manifest`);if(t.length!==1)return!1;let n=t[0],r=JSON.parse(n.properties_json),i=r.additionalEnabledChanges,a=i===null||Array.isArray(i)&&i.length===0;return r.engineSDKVersion===`178.0`&&r.effectUsesGltfPbrShader===!1&&a&&[`effectPbrClearcoatMaterialExtension`,`effectPbrSheenMaterialExtension`,`effectPbrSpecularMaterialExtension`].every(e=>r[e]===!1)}get size(){return this.owned.size}get sourceCount(){return new Set([...this.owned].map(e=>e.userData.classicSourceId)).size}create(e,t,n,r,i){if(e.kind!==`pbr`){this.unlitDefaults??=new xl(this.project,this.core,this.linearizeColors,this.lighting);let a=this.unlitDefaults.create(e,t,n);if(a)return this.owned.add(a),a;this.defaults??=new bl(this.project,this.core,this.linearizeColors,this.lighting);let o=this.defaults.create(e,t,n,{diffuse:r,emissive:i});return o&&this.owned.add(o),o}let a=this.environments.uniformsFor(e.source_node_id);if(!a||e.kind!==`pbr`)return null;let o=this.project.nodes.find(t=>t.id===e.source_node_id);if(!o)throw Error(`Missing saved material`);let s=JSON.parse(o.properties_json),c=e=>{let t=e[0].toLowerCase()+e.slice(1);return s[`is${e}TextureIdentifierEnabled`]===!0||s[`${t}TextureEnabled`]===!0},l=c(`BaseColor`),u=c(`Emissive`);for(let[e,t]of Object.entries(s))if(t===!0&&/texture.*enabled/i.test(e)&&!/environment/i.test(e)&&!(/^(?:is)?baseColorTexture(?:Identifier)?Enabled$/i.test(e)||/^(?:is)?emissiveTexture(?:Identifier)?Enabled$/i.test(e)))throw Error(`${o.name}: decoded material texture feature ${e} is not connected to this preview adapter.`);let d=null,f=e=>{let n=e[0].toLowerCase()+e.slice(1),i=s[`${n}TextureName`];if(typeof i!=`string`||!i)throw Error(`${o.name}: ${e} texture has no saved identifier.`);let a=r?.userData?.sparkSourceFile;if(!r||a?.id!==i)throw Error(`${o.name}: packaged ${e} image is unavailable.`);if(d&&d!==r)throw Error(`${o.name}: base-color and emissive textures must resolve to the same preserved image.`);let c=t.getAttribute(`uv`),l=t.getAttribute(`position`);if(!c||c.itemSize!==2||!l||c.count!==l.count)throw Error(`${o.name}: source-image sampling requires matching mesh UVs.`);let u=s[`${n}TextureTransform`];if(u!==void 0){if(!u||typeof u!=`object`||Array.isArray(u))throw Error(`${o.name}: invalid ${e} texture transform.`);let t=u;if((t.offsetU??0)!==0||(t.offsetV??0)!==0||(t.rotation??0)!==0||(t.scaleU??1)!==1||(t.scaleV??1)!==1)throw Error(`${o.name}: transformed ${e} texture coordinates are not rendered.`)}let f=this.project.nodes.find(e=>e.identifier===i&&e.model===`texture`);if(!f)throw Error(`${o.name}: missing preserved texture record ${i}.`);let p=JSON.parse(f.properties_json);if(p.colorEncoding!==`linear`||typeof p.assetLocator!=`string`||!/\.jpe?g$/i.test(p.assetLocator)||p.filter!==`bilinear`||p.hasOfflineMipmaps===!0)throw Error(`${o.name}: only the preserved linear bilinear JPEG material profile is admitted.`);if(r.colorSpace!==`srgb-linear`)throw Error(`${o.name}: source JPEG color space does not match the saved linear encoding.`);d=r};l&&f(`BaseColor`),u&&f(`Emissive`);let p=e=>{let t=s[e];if(typeof t!=`number`||!Number.isFinite(t))throw Error(`Invalid ${e}`);return t},m=e=>{let t=s[e];if(typeof t!=`string`||!/^0x[0-9a-f]{8}$/i.test(t))throw Error(`Invalid ${e}`);return parseInt(t.slice(2),16)},h=this.core.materialUniforms({linearize_colors:this.linearizeColors,base_color_argb:m(`baseColorFactor`),emissive_argb:s.emissiveEnabled===!0?m(`emissiveFactor`):4278190080,emissive_strength:p(`emissiveStrength`),roughness:p(`roughnessFactor`),metallic:p(`metallicFactor`),occlusion_strength:p(`occlusionStrength`),normal_scale:p(`normalTextureScale`),specular_color_argb:4294967295,sheen_color_argb:4278190080,specular_weight:1,sheen_roughness:0,clearcoat_strength:0,clearcoat_roughness:0,clearcoat_normal_scale:1}),g=gl(this.core,n,`classicOpacity`,`classicAlphaTest`,s.alphaTestEnabled===!0),_=new X({name:e.name+` (recovered classic)`,vertexShader:Sl,fragmentShader:Cl(g),uniforms:{...a,...this.lighting,classicLighting:{value:new J().fromArray(h.material_lighting)},sparkPbrColorTexture:{value:d},sparkPbrBaseColorPresent:{value:l},sparkPbrEmissivePresent:{value:u},classicDoubleSided:{value:e.double_sided},classicOpacity:{value:e.opacity},classicAlphaTest:{value:e.alpha_test}},vertexColors:Hc(e.vertex_color_enabled,t.hasAttribute(`color`)),...co(e.blend_mode,!0),side:e.double_sided||e.cull_mode===`none`?2:+(e.cull_mode===`front`),depthTest:e.depth_test,depthWrite:e.depth_write});return n&&(_.userData.sparkOutputContract={...structuredClone(n),options:g.options}),_.userData.classicSourceId=e.source_node_id,_.userData.sparkMaterialFamily=`classicPbr`,d&&(_.userData.sparkNativeTextureSlots={baseColor:l,emissive:u,id:r.userData.sparkSourceFile.id}),this.owned.add(_),_}update(e,t){e.updateMatrixWorld(!0),this.lighting.classicCount.value=0,this.lighting.classicAmbient.value.set(0,0,0);let n=ll(this.core,this.project,{linearizeColors:this.linearizeColors,cameraView:e.matrixWorldInverse.elements,camera:`front`,output:`preview`,nodeState:t});if(n.issues.length)throw Error(n.issues.map(e=>e.message).join(`; `));let r=this.core.lightUniforms({use_uniform_block:!1,block_available:!0,draw_name:``,records:n.records,previous:this.state});this.state=r.state;let i=ul(this.state,!1);return i.lights.forEach((e,t)=>this.lighting.classicLights.value[t].fromArray(e)),this.lighting.classicCount.value=i.count,this.lighting.classicAmbient.value.fromArray(i.ambient),{records:n.records.length,qualifying:i.count,ambient:i.ambient}}dispose(){for(let e of this.owned)e.dispose();this.owned.clear(),this.ownsEnvironments&&this.environments?.dispose()}};function Tl(e){if(!(e.quadratic>=0)||!Number.isFinite(e.quadratic))throw Error(`Spark point attenuation quadratic must be finite and >=0`);return new _(e.constant,e.linear,Math.fround(Math.sqrt(e.quadratic)))}var El=`light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );`,Dl=`vec3 sparkAtt = sparkPointAttenuation * vec3(1.0, lightDistance, lightDistance);
		light.color *= 1.0 / max((sparkAtt.x + sparkAtt.y) + sparkAtt.z * sparkAtt.z, 1e-4);`;function Ol(e,t){if(e.userData.sparkPointAttenuationBound===!0){let n=e.userData.sparkPointAttenuationUniform;n&&n.value.copy(t);return}let n=e.onBeforeCompile,r=e.customProgramCacheKey();e.customProgramCacheKey=()=>r+`:spark-point-attenuation`,e.onBeforeCompile=(r,i)=>{typeof n==`function`&&n.call(e,r,i),r.uniforms.sparkPointAttenuation={value:t.clone()},e.userData.sparkPointAttenuationUniform=r.uniforms.sparkPointAttenuation,r.fragmentShader.includes(`uniform vec3 sparkPointAttenuation`)||(r.fragmentShader=`uniform vec3 sparkPointAttenuation;
`+r.fragmentShader),r.fragmentShader=r.fragmentShader.replace(`#include <lights_pars_begin>`,()=>Z.lights_pars_begin),r.fragmentShader.includes(El)&&(r.fragmentShader=r.fragmentShader.replace(El,Dl))},e.userData.sparkPointAttenuationBound=!0,e.userData.sparkPointAttenuationPacked=[t.x,t.y,t.z],e.needsUpdate=!0}function kl(e){if(!e.length)return;let t=e[0];for(let n of e)if(n.x!==t.x||n.y!==t.y||n.z!==t.z)return;return t.clone()}function Al(e){let t=typeof e==`number`?e:typeof e==`string`&&/^0x[0-9a-f]{8}$/i.test(e)?Number.parseInt(e.slice(2),16):NaN;if(!Number.isSafeInteger(t)||t<0||t>4294967295)throw Error(`Explicit packed ARGB light color required`);return[(t>>>16&255)/255,(t>>>8&255)/255,(t&255)/255,(t>>>24&255)/255]}function jl(e){if(typeof e!=`number`||!Number.isFinite(e)||!Number.isFinite(Math.fround(e)))throw Error(`Explicit finite light intensity required`);return e}function Ml(e,t){if(typeof e!=`number`||!Number.isFinite(e)||!Number.isFinite(Math.fround(e)))throw Error(`Explicit finite attenuation.${t} required`);return e}function Nl(e){if(!e||typeof e!=`object`||Array.isArray(e))throw Error(`pointLightSource attenuation Vector3 required`);let t=e;if(t.modelName!==`Vector3`)throw Error(`pointLightSource attenuation must be Vector3`);return{constant:Object.hasOwn(t,`x`)?Ml(t.x,`x`):1,linear:Object.hasOwn(t,`y`)?Ml(t.y,`y`):0,quadratic:Object.hasOwn(t,`z`)?Ml(t.z,`z`):(()=>{throw Error(`pointLightSource attenuation.z (quadratic) required`)})()}}var Pl=class e{lights=[];notes=[];issues=[];sharedPackedAttenuation=null;static load(t){let n=new e,r=t.preview.compiled_document,i=r&&t.compiled_scenes?.[r],a=r&&t.source_documents[r]?.original_json;if(!r){for(let e of t.preview.nodes){if(e.model!==`point_light_source_model`||!e.visible)continue;let r=t.nodes.find(t=>t.id===e.id);if(r)try{let t=JSON.parse(r.properties_json),i={constant:Ml(t.attenuationConstant,`constant`),linear:Ml(t.attenuationLinear,`linear`),quadratic:Ml(t.attenuationQuadratic,`quadratic`)},a=Tl(i);n.lights.push({name:e.name,identifier:r.identifier??e.id,previewNodeId:e.id,color:Al(t.color),intensity:jl(t.intensity),intensitySource:`explicit`,attenuation:i,packedAttenuation:[a.x,a.y,a.z]})}catch(t){n.issues.push(e.name+`: `+String(t))}}return n.finish(),n}if(!i||!a)return n;let o;try{o=JSON.parse(a)}catch{return n}if(!o||typeof o!=`object`||Array.isArray(o))return n;let s=[],c=e=>{if(!e||typeof e!=`object`)return;if(Array.isArray(e)){for(let t of e)c(t);return}let t=e;t.modelName===`pointLightSource`&&(typeof t.identifier!=`string`||typeof t.name!=`string`?n.issues.push(`pointLightSource omitted name/identifier; light skipped`):s.push({name:t.name,identifier:t.identifier,color:t.color,intensity:t.intensity,hasIntensity:Object.hasOwn(t,`intensity`),attenuation:t.attenuation}));for(let e of Object.values(t))c(e)};c(o);for(let e of s)try{let a=i.objects.find(t=>t.base.identifier===e.identifier);if(!a){n.issues.push(`${e.name}: compiled scene object missing for point light`);continue}let o=`${r}#${a.pointer}`;if(!t.preview.nodes.some(e=>e.id===o)){n.issues.push(`${e.name}: preview node missing for point light`);continue}let s=e.hasIntensity?jl(e.intensity):1,c=Nl(e.attenuation),l=Tl(c);n.lights.push({name:e.name,identifier:e.identifier,previewNodeId:o,color:Al(e.color),intensity:s,intensitySource:e.hasIntensity?`explicit`:`captured-constructor-default`,attenuation:c,packedAttenuation:[l.x,l.y,l.z]})}catch(t){n.issues.push(`${e.name}: ${t instanceof Error?t.message:String(t)}`)}return n.finish(),n}finish(){let e=this;if(e.lights.length){let t=e.lights.filter(e=>e.intensitySource===`captured-constructor-default`).length,n=kl(e.lights.map(e=>Tl(e.attenuation)));e.sharedPackedAttenuation=n?[n.x,n.y,n.z]:null;let r=n?` shared Spark packed attenuation [${n.x},${n.y},${n.z}] (light-inputs 1/(c+l*d+(sqrt(q)*d)^2)); THREE decay=0 retained only as disabled non-Spark falloff`:` mixed per-light Spark attenuation (no shared MeshStandard patch); THREE decay=0 interim only`;e.notes.push(`Host point lights: ${e.lights.length} bound`+(t?` (${t} using captured constructor intensity default 1)`:``)+`.${r}. Whole-effect lighting unresolved.`)}}},Fl=class{project;core;linearizeColors;profile;environments;owned=new Set;lighting={classicLights:{value:Array.from({length:4},()=>new J)},classicAmbient:{value:new _},classicCount:{value:0}};state={ubo:Array(544).fill(0),separate_lights:Array.from({length:4},()=>Array(16).fill(0)),separate_shadows:Array.from({length:4},()=>Array(16).fill(0)),separate_count:0,separate_ambient:[0,0,0,0]};constructor(e,t,n){this.project=e,this.core=t,this.linearizeColors=n,this.profile=_t(e,t,{allowPbrOnly:!0}),this.environments=il.loadCompiled(e,t)}get sourceCount(){return new Set([...this.owned].map(e=>e.userData.classicSourceId)).size}get size(){return this.owned.size}create(e,t,n){let r=this.profile.requiredSdkVersion===`171.0`,i=this.project.nodes.find(t=>t.id===e.source_node_id);if(!i||![`defaultMaterial`,`metallicRoughnessPbrMaterial`].includes(i.model))throw Error(`Missing compiled material`);let a=i.model===`metallicRoughnessPbrMaterial`;if(this.profile.pbrOnly&&!a)return null;let o=new bt(JSON.parse(i.properties_json),this.core.compiledMaterialDefaults(a?`metallicRoughnessPbrMaterial`:`defaultMaterial`).fields),s;for(let e of Object.keys(o.fields).filter(e=>e.endsWith(`TextureIdentifier`)))if(o.text(e)){if(r&&!a&&e===`specularTextureIdentifier`){let t=this.project.nodes.find(t=>t.model===`colorTexture`&&t.identifier===o.text(e)),n=t&&JSON.parse(t.properties_json).color;if(!Number.isSafeInteger(n)||n<0||n>4294967295)throw Error(`Missing compiled specular color`);s=new w(n>>>16&255,n>>>8&255,n&255,n>>>24).multiplyScalar(1/255)}else if((e!==`base.diffuseTextureIdentifier`||a)&&!(a&&[`diffuseEnvironmentTextureIdentifier`,`specularEnvironmentTextureIdentifier`].includes(e)))throw Error(`Unsupported compiled texture slot: `+e)}if(a){for(let e of[`specularEnabled`,`sheenEnabled`,`clearcoatEnabled`,`transmissionEnabled`,`iorEnabled`])if(o.boolean(e))throw Error(`Unsupported compiled material extension: `+e)}if(o.integer(`base.colorMask`)!==15||o.boolean(`base.composableParams`))throw Error(`Unsupported compiled output mask/composition`);let c=this.core.materialUniforms({linearize_colors:this.linearizeColors,base_color_argb:o.color(a?`baseColorFactor`:`base.shadingParams.diffuseFactor`),emissive_argb:o.color(a?`emissiveFactor`:`base.shadingParams.emissiveFactor`),specular_color_argb:a?4294967295:o.color(`base.shadingParams.specularFactor`),sheen_color_argb:a?4278190080:o.color(`base.shadingParams.ambientFactor`),emissive_strength:a?o.number(`emissiveStrength`):1,roughness:a?o.number(`roughnessFactor`):1,metallic:a?o.number(`metallicFactor`):0,occlusion_strength:a?o.number(`occlusionStrength`):1,normal_scale:o.number(`normalTextureScale`),specular_weight:1,sheen_roughness:0,clearcoat_strength:0,clearcoat_roughness:0,clearcoat_normal_scale:1}),l=a?`classic`:`default`,u=gl(this.core,n,a?`classicOpacity`:`defaultOpacity`,a?`classicAlphaTest`:`defaultAlphaTest`,o.boolean(`base.alphaTestEnabled`)),d={...this.lighting,[l+`DoubleSided`]:{value:o.boolean(`base.doubleSided`)},[l+`Opacity`]:{value:o.number(`base.opacity`)},[l+`AlphaTest`]:{value:o.boolean(`base.alphaTestEnabled`)?o.number(`base.alphaTestThreshold`):0}},f=``;if(a){let e=this.environments.uniformsFor(i.id);if(!e&&o.boolean(`isEnvironmentEnabled`))throw Error(`Compiled static environment is not bound`);d={...d,...e??{},sparkEnvironmentEnabled:e?.sparkEnvironmentEnabled??{value:!1},classicLighting:{value:new J().fromArray(c.material_lighting)}}}else{if(f=o.text(`base.diffuseTextureIdentifier`),f){if(e.diffuse_texture_id!==f||!Rc(e))throw Error(`Unsupported compiled diffuse transform`);Lc(this.project,f);let n=t.getAttribute(`uv`);if(!n||n.itemSize!==2||n.count!==t.getAttribute(`position`)?.count)throw Error(`Compiled extraction requires mesh UVs`)}let n=pl([new Float32Array(c.material_lighting.slice(0,3)),new Float32Array(c.extended_material_lighting.slice(4,7)),new Float32Array(c.material_lighting.slice(8,11)),new Float32Array(c.extended_material_lighting.slice(0,3))],new Float32Array([o.number(`base.shadingParams.shininessFactor`)/(r?100:1)])),i=Math.fround(o.number(`normalTextureScale`));d={...d,defaultLighting:{value:new J().fromArray(n)},defaultNormalScale:{value:new _(i,i,1)},defaultLightingEnabled:{value:o.boolean(`lightingEnabled`)},defaultSolidSpecular:{value:s??new w(1,1,1,1)},defaultSolidSpecularPresent:{value:!!s},defaultDiffuseTexture:{value:null},defaultDiffusePresent:{value:!1},defaultEmissiveTexture:{value:null},defaultEmissivePresent:{value:!1}}}let p=o.enumeration(`base.cullMode`).name,m=oo(o.enumeration(`blendMode`).value,!0);!a&&f&&o.enumeration(`blendMode`).name===`alpha`&&Object.assign(m,{transparent:!1});let h=new X({name:e.name+` (recovered compiled)`,vertexShader:a?Sl:_l,fragmentShader:a?Cl(u):vl(u),uniforms:d,vertexColors:a&&Hc(o.boolean(`vertexColorEnabled`),t.hasAttribute(`color`)),...m,side:o.boolean(`base.doubleSided`)||p===`none`?2:+(p===`front`),depthTest:o.boolean(`base.depthTestEnabled`),depthWrite:o.boolean(`base.depthWriteEnabled`)});return h.userData.classicSourceId=i.id,h.userData.sparkMaterialFamily=a?`classicPbr`:`default`,h.userData.sparkCompiledProfile=this.profile,f&&(h.userData.sparkDiffuseTextureId=f),n&&(h.userData.sparkOutputContract={...structuredClone(n),options:u.options}),this.owned.add(h),h}update(e,t){e.updateMatrixWorld(!0),this.lighting.classicCount.value=0,this.lighting.classicAmbient.value.set(0,0,0);let n=this.project.compiled_scenes[this.project.preview.compiled_document],r=[];for(let e of n.objects){if(![`ambientLightSource`,`directionalLightSource`,`pointLightSource`,`spotLightSource`].includes(e.model))continue;let n=yt(this.project,e.pointer),i=JSON.parse(n.properties_json),a=t(n.id);if(!a)throw Error(n.name+`: missing compiled light transform`);if(!a.visible||e.base.hidden||!e.base.camera_visibility.frontCamera||!e.base.output_visibility.preview)continue;if(e.model===`spotLightSource`)throw Error(`Compiled spot lights are not admitted`);if(!Array.isArray(i.tags)||i.tags.length||!Array.isArray(i.layers)||i.layers.length||!Array.isArray(i.renderPassIdentifiers)||i.renderPassIdentifiers.length||i.castShadow!==void 0&&i.castShadow!==!1)throw Error(`Compiled tagged/layered/shadow light is not admitted`);if((i.intensity===void 0||i.intensity===null)&&((e.model===`ambientLightSource`||e.model===`directionalLightSource`)&&(i.intensity=1),e.model===`pointLightSource`&&(i.intensity=1)),!Number.isInteger(i.color)||i.color<0||i.color>4294967295||typeof i.intensity!=`number`||!Number.isFinite(i.intensity)||!Number.isFinite(Math.fround(i.intensity)))throw Error(`Explicit compiled light ARGB/intensity required`);let o={color_argb:i.color,intensity:i.intensity};if(e.model===`ambientLightSource`)r.push({kind:`ambient`,...o});else if(e.model===`directionalLightSource`)r.push({kind:`directional`,...o,global_matrix:a.globalMatrix});else{let e=Nl(i.attenuation);r.push({kind:`point`,...o,global_matrix:a.globalMatrix,attenuation:[e.constant,e.linear,e.quadratic]})}}let i=this.core.lightModels({linearize_colors:this.linearizeColors,camera_view:e.matrixWorldInverse.elements,models:r});this.state=this.core.lightUniforms({use_uniform_block:!1,block_available:!0,draw_name:``,records:i,previous:this.state}).state;let a=ul(this.state,!1);return a.lights.forEach((e,t)=>this.lighting.classicLights.value[t].fromArray(e)),this.lighting.classicCount.value=a.count,this.lighting.classicAmbient.value.fromArray(a.ambient),{records:i.length,qualifying:a.count,ambient:a.ambient}}dispose(){for(let e of this.owned)e.dispose();this.owned.clear(),this.environments.dispose()}};function Il(e){let t=new Map;if(e.preview.compiled_document)return t;let n=new Map;for(let t of e.nodes){if(t.model!==`retouchingMaterial`&&t.model!==`blend_shape_to_warp_map_material_model`||!t.identifier)continue;let e=n.get(t.document);e||n.set(t.document,e=new Map),e.set(t.identifier,t.model)}if(!n.size)return t;for(let r of e.nodes){if(r.model!==`facehigh`)continue;let e=JSON.parse(r.properties_json),i=n.get(r.document)?.get(e.materialIdentifier);(e.renderPass===5||e.renderPass===`retouchingProcessor`)&&i===`retouchingMaterial`?t.set(r.id,`retouchingProcessor`):(e.renderPass===8||e.renderPass===`preProcessorWarp`)&&i===`blend_shape_to_warp_map_material_model`&&t.set(r.id,`preProcessorWarp`)}return t}var Ll={"textures/sick.png":`5c6ea1d8e3dbbafb40e23755fe9a66958fa5eab17954c648ebf9ceebdbb1a45b`,"textures/eyes.png":`9e5071f93b2efa5f6f21ecad9b996faa1d45147108974dbf460f6577d64af4de`},Rl=e=>`emissive:`+e,zl=e=>`premultiplied-diffuse:`+e;function Bl(e){return(e.filter===1||e.filter===`bilinear`)&&(e.hasOfflineMipmaps===void 0||e.hasOfflineMipmaps===!1)}function Vl(e){return Bl(e)&&(e.colorEncoding===0||e.colorEncoding===`linear`)&&(e.uWrapMode===0||e.uWrapMode===`clamp`)&&(e.vWrapMode===0||e.vWrapMode===`clamp`)&&(e.coordMapping===0||e.coordMapping===`none`)}async function Hl(e,t,n=[]){let r=new Map;if(!e.package||e.preview.compiled_document)return r;let i=Kl(e),a=new Map;for(let t of Object.values(e.preview.materials)){let e=t.diffuse_texture_id,n=e&&i.get(e);n&&a.set(e,n)}let o=new Map(e.nodes.map(e=>[e.identifier,e])),s=new Map(e.nodes.map(e=>[e.id,e])),c=new Map;for(let n of Object.values(e.preview.materials)){if(r.has(n.source_node_id))continue;let i=s.get(n.source_node_id);if(!i)continue;let a=JSON.parse(i.properties_json),l=n.kind===`pbr`&&a.isBaseColorTextureIdentifierEnabled;if(!l&&!n.diffuse_texture_id?.startsWith(`dependent_texture_model:`))continue;let u=l?a.baseColorTextureName:n.diffuse_texture_id,d=l?a.baseColorTextureTransform:a.diffuseTextureTransform;if(d&&((d.scaleU??1)!==1||(d.scaleV??1)!==1||d.offsetU||d.offsetV||d.rotation)||!u)continue;let f=o.get(u);if(!f)continue;let p=JSON.parse(f.properties_json),m=p.assetLocator;if(typeof m!=`string`||!/\.(png|jpe?g)$/i.test(m))continue;let h=f.model===`dependent_texture_model`&&!m.includes(`/`)?`internal/`+m:m,g=c.get(u);if(!g){let n=(await ql(t,e,[h]))[h];if(!n)continue;g=await Jl(u,h,n),(p.colorEncoding===0||p.colorEncoding===`linear`)&&(g.colorSpace=M),Bl(p)&&(g.minFilter=L,g.generateMipmaps=!1),c.set(u,g)}r.set(n.source_node_id,g)}let l=new Set;for(let i of Object.values(e.preview.materials)){if(l.has(i.source_node_id))continue;l.add(i.source_node_id);let a=s.get(i.source_node_id);if(!a||![`defaultMaterial`,`dependent_material_model`].includes(a.model))continue;let u=JSON.parse(a.properties_json);if(u.lightingEnabled===!0&&u.emissiveEnabled===!0&&u.isEmissiveTextureIdentifierEnabled===!0)try{let n=u.emissiveTextureName,a=o.get(n);if(typeof n!=`string`||!a||![`texture`,`dependent_texture_model`].includes(a.model))throw Error(`Emissive input is not a packaged file texture`);let s=u.emissiveTextureTransform;if(s&&((s.scaleU??1)!==1||(s.scaleV??1)!==1||s.offsetU||s.offsetV||s.rotation))throw Error(`Emissive UV transform is not implemented`);let l=JSON.parse(a.properties_json),d=l.assetLocator;if(typeof d!=`string`||!/\.(png|jpe?g)$/i.test(d))throw Error(`Emissive file locator is unsupported`);if(!Vl(l))throw Error(`Emissive sampler configuration is not implemented`);let f=a.model===`dependent_texture_model`&&!d.includes(`/`)?`internal/`+d:d,p=c.get(n);if(!p){let r=(await ql(t,e,[f]))[f];if(!r)throw Error(`Missing packaged emissive image: `+f);p=await Jl(n,f,r),p.colorSpace=M,p.minFilter=L,p.generateMipmaps=!1,c.set(n,p)}r.set(Rl(i.source_node_id),p)}catch(e){n.push(i.name+`: `+(e instanceof Error?e.message:String(e)))}}if(!a.size)return r;let d=new Set(Object.values(e.preview.materials).filter(e=>e.kind===`unlit`).map(e=>e.diffuse_texture_id)),f=await ql(t,e,[...a.values()]);for(let[e,n]of a){let i=f[n]??await Gl(n);if(!i)throw Error(`Missing packaged image: `+n);let a=await Jl(e,n,i),s=o.get(e);if(s){let o=JSON.parse(s.properties_json);if((o.colorEncoding===0||o.colorEncoding===`linear`)&&(a.colorSpace=M),Bl(o)&&(a.minFilter=L,a.generateMipmaps=!1),d.has(e)&&/\.png$/i.test(n)&&Vl(o)&&(o.alphaPremultiplicationMode===2||o.alphaPremultiplicationMode===`should_premultiply`)){let n=t.png(vt(i.data_hex));if(n.source_sha256!==i.sha256)throw Error(`PNG bytes differ from the saved asset.`);let a=Uint8Array.from(n.rgba),o=!1;for(let e=3;e<a.length&&!o;e+=4)o=a[e]!==255;if(o){Tt(a);let i=new u(a,n.width,n.height,j);i.minFilter=i.magFilter=L,i.generateMipmaps=!1,i.flipY=!1,i.unpackAlignment=1,i.colorSpace=``,i.needsUpdate=!0,i.userData.sparkDiffuseMode=t.textureColor({studio_version:181,encoding:0,premultiplied:1}).mode,r.set(zl(e),i)}}}r.set(e,a)}return r}async function Ul(e,t,n=[]){let r=new Map;if(!e.package||e.preview.compiled_document)return r;let i=new Map(e.nodes.filter(e=>typeof e.identifier==`string`).map(e=>[e.identifier,e])),a=new Map(e.nodes.map(e=>[e.id,e])),o=new Map;for(let s of Object.values(e.preview.materials)){if(s.kind!==`pbr`)continue;let c=a.get(s.source_node_id);if(c)try{let n=JSON.parse(c.properties_json);if(n.isNormalTextureIdentifierEnabled!==!0)continue;let a=n.normalTextureName;if(typeof a!=`string`)throw Error(`Enabled PBR normal input has no texture identifier`);let l=i.get(a);if(!l||![`texture`,`dependent_texture_model`].includes(l.model))throw Error(`PBR normal input does not resolve to a source file texture`);let u=JSON.parse(l.properties_json),d=u.assetLocator;if(typeof d!=`string`||!/\.(png|jpe?g)$/i.test(d))throw Error(`PBR normal texture has no supported packaged image locator`);let f=n.normalTextureScale;if(typeof f!=`number`||!Number.isFinite(f)||!Number.isFinite(Math.fround(f)))throw Error(`PBR normal texture scale is not a finite saved number`);let p=n.normalTextureTransform;if(p!==void 0){if(!p||typeof p!=`object`||Array.isArray(p))throw Error(`PBR normal texture transform has an unsupported shape`);let e=p;if((e.scaleU??1)!==1||(e.scaleV??1)!==1||(e.offsetU??0)!==0||(e.offsetV??0)!==0||(e.rotation??0)!==0)throw Error(`Non-identity PBR normal texture transform is not implemented`)}if(!Vl(u))throw Error(`PBR normal texture sampler is outside the recovered profile`);let m=l.model===`dependent_texture_model`&&!d.includes(`/`)?`internal/`+d:d,h=o.get(a);if(!h){let n=(await ql(t,e,[m]))[m];if(!n)throw Error(`Missing packaged normal image: `+m);h=await Jl(a,m,n),h.colorSpace=``,h.minFilter=L,h.generateMipmaps=!1,o.set(a,h)}r.set(s.source_node_id,{texture:h,scale:f})}catch(e){n.push(s.name+`: `+(e instanceof Error?e.message:String(e)))}}return r}async function Wl(e,t){let n=new Map;if(!e.package||!e.preview.compiled_document)return n;let r=Kl(e),i=e.compiled_scenes?.[e.preview.compiled_document],a=new Map;for(let n of Object.values(e.preview.materials)){let o=n.diffuse_texture_id,s=o&&r.get(o);if(!o||!s||a.has(o))continue;let c=i?.textures.find(e=>e.identifier===o&&e.model===`texture`)?.file_name;c&&await ql(t,e,[c]).then(e=>!!e[c]).catch(()=>!1)||a.set(o,s)}if(!a.size)return n;let o=await ql(t,e,[...a.values()]);for(let[e,t]of a){let r=o[t]??await Gl(t);r&&n.set(e,await Jl(e,t,r))}return n}async function Gl(e){let t=Ll[e];if(!t)return;let n=e.slice(e.lastIndexOf(`/`)+1),r=await fetch(Ji(`/assets/chromaviruz/`+n));if(!r.ok)return;let i=new Uint8Array(await r.arrayBuffer()),a=Array.from(new Uint8Array(await crypto.subtle.digest(`SHA-256`,i)),e=>e.toString(16).padStart(2,`0`)).join(``);if(a===t)return{path:e,sha256:a,bytes:i.length,data_hex:[...i].map(e=>e.toString(16).padStart(2,`0`)).join(``)}}function Kl(e){let t=new Map;if(!e.preview.compiled_document){for(let n of e.nodes){if(n.model!==`texture`||!n.identifier)continue;let{assetLocator:e}=JSON.parse(n.properties_json);typeof e==`string`&&/\.(png|jpe?g)$/i.test(e)&&t.set(n.identifier,e)}return t}let n=e=>{if(!e||typeof e!=`object`)return;if(Array.isArray(e)){for(let t of e)n(t);return}let r=e;r.modelName===`texture`&&typeof r.identifier==`string`&&typeof r.assetLocator==`string`&&/\.(png|jpe?g)$/i.test(r.assetLocator)&&t.set(r.identifier,r.assetLocator);for(let e of Object.values(r))n(e)};for(let t of Object.values(e.source_documents))try{n(JSON.parse(t.original_json))}catch{}return t}async function ql(e,t,n){let r=[...new Set(n)],i={};for(let n of r)try{let r=e.packageAssets(t.package,[n])[n];r&&(i[n]=r)}catch{}return i}async function Jl(e,t,n){let r=vt(n.data_hex),i=await createImageBitmap(new Blob([new Uint8Array(r)]),{imageOrientation:`none`,premultiplyAlpha:`none`,colorSpaceConversion:`none`}),a=new H(i);return a.colorSpace=ot,a.flipY=!1,a.wrapS=Ke,a.wrapT=Ke,a.needsUpdate=!0,a.userData.sparkSourceFile={id:e,locator:t,sha256:n.sha256},a}function Yl(e,t,n,r){if(typeof r!=`string`||!r)return;let i=e.nodes.filter(e=>e.document===t&&e.model===n&&e.identifier===r);return i.length===1?i[0]:void 0}function Xl(e,t=Il(e)){if(!e.package||!t.size)return[];let n=new Map(e.preview.nodes.filter(e=>e.face).map(e=>[e.id,e])),r=new Map(e.nodes.map(e=>[e.id,e])),i=[];for(let[a,o]of t){if(o!==`retouchingProcessor`)continue;let t=r.get(a),s=n.get(a),c=s?.face;if(!t||!s?.visible||!c||!c.material_enabled||c.face_id!==0||c.resolution!==`high`||c.distortion_mode!==`vertex`)continue;let l=JSON.parse(t.properties_json);if(l.isMaterialIdentifierEnabled!==!0)continue;let u=Yl(e,t.document,`retouchingMaterial`,l.materialIdentifier);if(!u)continue;let d=JSON.parse(u.properties_json),f=d.smoothingFactor,p=d.diffuseTextureTransform;if(d.isDiffuseTextureIdentifierEnabled!==!0||typeof f!=`number`||!Number.isFinite(f)||f<=0||f>1||typeof d.fullFrameSmoothing!=`boolean`||!p||p.scaleU!==1||p.scaleV!==1||p.offsetU!==0||p.offsetV!==0||(p.rotation??0)!==0)continue;let m=Yl(e,t.document,`texture`,d.diffuseTextureName);if(!m)continue;let h=JSON.parse(m.properties_json);if(!Vl(h)||h.alphaPremultiplicationMode!==2||typeof h.assetLocator!=`string`||!/\.png$/i.test(h.assetLocator)||!Number.isSafeInteger(h.width)||!Number.isSafeInteger(h.height)||h.width<1||h.height<1||h.width>4096||h.height>4096||h.width*h.height>4194304)continue;let{eyes_mode:g,mouth_mode:_,draw_halo:v}=c;i.push({node:a,texture:d.diffuseTextureName,intensity:f,fullFrame:d.fullFrameSmoothing,authored:{locator:h.assetLocator,width:h.width,height:h.height,topology:{eyes_mode:g,mouth_mode:_,draw_halo:v}}})}return i}function Zl(e,t,n){if(!t.package)throw Error(`This project has no packaged retouch image.`);let r=e.packageAssets(t.package,[n.locator])[n.locator];if(!r)throw Error(`Missing saved retouch texture `+n.locator);let i=vt(r.data_hex),a=Ot(i);if(i.length!==r.bytes||a.kind!==`png`||a.width!==n.width||a.height!==n.height)throw Error(`The saved retouch texture dimensions do not match its PNG.`);let o=e.png(i);if(o.source_sha256!==r.sha256||o.rgba.length!==a.width*a.height*4)throw Error(`Retouch texture integrity check failed.`);let s=Uint8Array.from(o.rgba);Tt(s);let c=new u(s,a.width,a.height,j,x);return c.colorSpace=``,c.wrapS=c.wrapT=Ke,c.minFilter=c.magFilter=L,c.generateMipmaps=!1,c.premultiplyAlpha=!1,c.flipY=!1,c.unpackAlignment=1,c.needsUpdate=!0,c}function Ql(e,t){let n=e.preview.compiled_document,r=n&&e.compiled_scenes?.[n];if(!n)return Xl(e,t);if(!r)return[];let i=new Map(r.materials.filter(e=>e.model===`retouchingMaterial`).map(e=>[e.identifier,e])),a=new Map(e.nodes.filter(e=>e.document===n).map(e=>[e.pointer,e])),o=[];for(let e of r.objects){let t=i.get(e.base.material_identifier);if(!t||e.base.render_pass!==`retouchingProcessor`||e.base.hidden||e.face?.face_id_decimal!==`0`)continue;let r=a.get(t.pointer);if(!r)continue;let s=JSON.parse(r.properties_json),c=s.diffuseTextureIdentifier??s.diffuseTextureName;typeof c!=`string`||typeof s.skinSmoothingFactor!=`number`||s.skinSmoothingFactor<=0||s.skinSmoothingFactor>1||s.fullScreen!==void 0&&typeof s.fullScreen!=`boolean`||o.push({node:n+`#`+e.pointer,texture:c,intensity:s.skinSmoothingFactor,fullFrame:s.fullScreen===!0})}return o}var $l=`varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,eu=e=>Object.fromEntries(Object.entries(e).map(([e,t])=>[e,{value:t}]));function tu(e,t){return new X({vertexShader:$l,fragmentShader:e,uniforms:eu(t),depthWrite:!1,depthTest:!1,blending:0,toneMapped:!1})}function nu(){return new fe(1,1,{depthBuffer:!1,stencilBuffer:!1,minFilter:L,magFilter:L})}var ru=`varying vec2 at;uniform sampler2D pixels;uniform vec2 stepUV;`,iu=`vec4 box4(sampler2D tex,vec2 st,vec2 d){return .25*(texture2D(tex,st-d)+texture2D(tex,st+d)+texture2D(tex,st+vec2(d.x,-d.y))+texture2D(tex,st+vec2(-d.x,d.y)));}`,au=class{config;mask;source;scene=new be;maskScene=new be;camera=new Te;quad=new V(new xe(2,2),new X);maskGeometry;maskMesh;maskShader;targets=Array.from({length:6},nu);mean2=tu(ru+`uniform mat3 crop;void main(){vec3 p=sRGBTransferOETF(texture2D(pixels,(crop*vec3(at,1.)).xy)).rgb;gl_FragColor=vec4(p,dot(p,vec3(.2989,.587,.114)));}`,{pixels:null,crop:new K});mean8=tu(ru+iu+`void main(){gl_FragColor=box4(pixels,at,stepUV);}`,{pixels:null,stepUV:new I});coefficients=tu(`varying vec2 at;uniform sampler2D pixels;uniform vec2 stepUV;uniform float intensity;
    void main(){vec4 mean=vec4(0.),corr=vec4(0.);
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec4 s=texture2D(pixels,at+vec2(float(x),float(y))*stepUV);mean+=s;corr+=s.a*s;}
      mean/=9.;float variance=corr.a/9.-mean.a*mean.a;float e=.015+.02*intensity;
      float a=max(0.,variance/(variance+e*e));gl_FragColor=vec4(mean.rgb*(1.-a),a);}`,{pixels:null,stepUV:new I,intensity:0});average=tu(`varying vec2 at;uniform sampler2D pixels;uniform vec2 stepUV;void main(){vec4 sum=vec4(0.);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)sum+=texture2D(pixels,at+vec2(float(x),float(y))*stepUV);gl_FragColor=sum/9.;}`,{pixels:null,stepUV:new I});composite=tu(`varying vec2 at;uniform sampler2D pixels;uniform vec2 stepUV;vec4 box4(sampler2D tex,vec2 st,vec2 d){return .25*(texture2D(tex,st-d)+texture2D(tex,st+d)+texture2D(tex,st+vec2(d.x,-d.y))+texture2D(tex,st+vec2(-d.x,d.y)));}uniform mat3 crop;uniform sampler2D coefficients,halfMean,faceMask;uniform float floorMask;
    void main(){vec3 src=sRGBTransferOETF(texture2D(pixels,(crop*vec3(at,1.)).xy)).rgb;
      vec4 ba=texture2D(coefficients,at);float mask=max(floorMask,texture2D(faceMask,at).r);
      vec3 smoothed=mix(src,ba.rgb+ba.a*src,mask);
      vec3 color=smoothed+mask*.56*(src-box4(halfMean,at,stepUV).rgb);
      gl_FragColor=sRGBTransferEOTF(vec4(clamp(color,0.,1.),1.));}`,{pixels:null,crop:new K,coefficients:null,halfMean:null,faceMask:null,floorMask:0,stepUV:new I});mvp=new J;positions;constructor(e,t,n,r){this.config=e,this.mask=n,this.source=r,this.maskGeometry=t.clone(),this.maskGeometry.getAttribute(`position`).setUsage(k),this.maskShader=new X({uniforms:eu({faceMvp:this.mvp,mask:n}),vertexShader:`uniform mat4 faceMvp;varying vec2 at;void main(){at=uv;gl_Position=faceMvp*vec4(position,1.);}`,fragmentShader:`uniform sampler2D mask;varying vec2 at;void main(){gl_FragColor=vec4(texture2D(mask,at).rrr,1.);}`,blending:0,depthTest:!1,depthWrite:!1,side:2,toneMapped:!1}),this.maskMesh=new V(this.maskGeometry,this.maskShader),this.maskMesh.frustumCulled=!1,this.maskScene.add(this.maskMesh),this.quad.frustumCulled=!1,this.quad.material.dispose(),this.scene.add(this.quad),this.targets[5].texture.colorSpace=ot}track(e){this.positions=e}render(e,t,n,r){if(!this.positions||!this.source.visible)return n;for(let e=this.source.parent;e;e=e.parent)if(!e.visible)return n;let[i,a,o,s,c,l]=this.targets,u=Math.max(1,Math.round(r[0])),d=Math.max(1,Math.round(r[1])),f=Math.max(d,u<=d?1024:576),p=Math.round(u/d*f),m=Math.max(1,Math.round(p/2)),h=Math.max(1,Math.round(f/2)),g=Math.max(1,Math.round(p/8)),_=Math.max(1,Math.round(f/8));i.setSize(u,d),l.setSize(u,d),a.setSize(m,h);for(let e of[o,s,c])e.setSize(g,_);let v=this.maskGeometry.getAttribute(`position`);v.array.set(this.positions),v.needsUpdate=!0,this.source.updateWorldMatrix(!0,!1),this.mvp.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse).multiply(this.source.matrixWorld),n.matrixAutoUpdate&&n.updateMatrix(),this.mean2.uniforms.pixels.value=n,this.mean2.uniforms.crop.value.copy(n.matrix),this.mean8.uniforms.pixels.value=a.texture,this.mean8.uniforms.stepUV.value.set(1/m,1/h),this.coefficients.uniforms.pixels.value=o.texture,this.coefficients.uniforms.stepUV.value.set(1/g,1/_),this.coefficients.uniforms.intensity.value=this.config.intensity,this.average.uniforms.pixels.value=s.texture,this.average.uniforms.stepUV.value.set(1/g,1/_);let y=this.composite.uniforms;y.pixels.value=n,y.crop.value.copy(n.matrix),y.coefficients.value=c.texture,y.halfMean.value=a.texture,y.faceMask.value=i.texture,y.floorMask.value=this.config.fullFrame?.65:0,y.stepUV.value.set(1/m,1/h);let b=e.getRenderTarget(),x=e.getClearColor(new G),S=e.getClearAlpha(),C=e.getViewport(new w),T=e.getScissor(new w),E=e.getScissorTest(),D=e.autoClear,O=(t,n)=>{this.quad.material=t,e.setRenderTarget(n),e.render(this.scene,this.camera)};try{e.autoClear=!1,e.setScissorTest(!1),e.setRenderTarget(i),e.setClearColor(0,0),e.clear(!0,!1,!1),e.render(this.maskScene,this.camera),O(this.mean2,a),O(this.mean8,o),O(this.coefficients,s),O(this.average,c),O(this.composite,l)}finally{e.setRenderTarget(b),e.setViewport(C),e.setScissor(T),e.setScissorTest(E),e.autoClear=D,e.setClearColor(x,S)}return l.texture}dispose(){this.config.authored&&this.mask.dispose(),this.maskGeometry.dispose(),this.maskShader.dispose(),this.quad.geometry.dispose();for(let e of[this.mean2,this.mean8,this.coefficients,this.average,this.composite])e.dispose();for(let e of this.targets)e.dispose()}};function ou(e,t){if(!t.length)return;let n=new Map(e.nodes.filter(e=>e.model===`facetracker`).map(e=>[e.id,e])),r=new Map,i=t.length===1||e.versions.length===1&&e.versions[0]===171;for(let e of t){let t=n.get(e.id);if(!t)return;let a=JSON.parse(t.properties_json),o=a.faceId===void 0&&i?0:a.faceId;if(!Number.isInteger(o)||o<0||o>=5)return;r.set(e.id,o)}return r}function su(e,t){return Math.max(Math.abs(e)+Math.abs(t),1e-4)}function cu(e,t){let n=su(e,t),r=e/n,i=t/n;return Math.hypot(r,i)*n}function lu(e,t){let n=su(e,t),r=e/n,i=t/n,a=Math.hypot(r,i)||1;return[r/a,i/a]}function uu(e,t,n,r,i){return cu(e-n,t-r)-i}function du(e,t){return e-t*Math.floor(e/t)}function fu(e,t,n,r){let i=Math.PI/r,a=Math.abs(du(Math.atan2(t,e),i*2)-i),o=cu(e,t),s=Math.cos(a)*o,c=Math.sin(a)*o,l=Math.cos(i)*n,u=Math.sin(i)*n;return[s-l,c-u,l,u]}function pu(e,t,n,r,i){let a=fu(e,t,n,i),[o,s]=lu(a[3],r-a[2]);return a[0]*o+a[1]*s}function mu(e,t,n,r,i){let a=Math.cos(i),o=Math.sin(i),s=e-n,c=t-r;return[a*s-o*c+n,o*s+a*c+r]}var hu=`Host SDF math ports Studio SkSL safeLengthVec2/sdfCircle/sdf_poly_dv/sdf_star_sharp/sdfRotation templates; full eyeColor component graph → diffuseTextureSlot executor still open.`;function gu(e,t){if(Array.isArray(e)){for(let n of e)gu(n,t);return}if(!e||typeof e!=`object`)return;t(e);let n=e.children;if(Array.isArray(n))for(let e of n)gu(e,t)}function _u(e){if(typeof e!=`string`)return e??null;try{return JSON.parse(e)}catch{return e}}function vu(e){return Array.isArray(e)&&e.length>=3?[Number(e[0])||0,Number(e[1])||0,Number(e[2])||0,e.length>3&&Number.isFinite(Number(e[3]))?Number(e[3]):1]:typeof e==`number`?[e,e,e,1]:[0,0,0,1]}function yu(e){return typeof e==`number`&&Number.isFinite(e)?e:Array.isArray(e)&&Number(e[0])||0}function bu(e){return Array.isArray(e)&&e.length>=2?[Number(e[0])||0,Number(e[1])||0]:typeof e==`number`?[e,e]:[0,0]}function xu(e,t,n){let r=vu(e),i=vu(t),a=yu(n);return[r[0]*(1-a)+i[0]*a,r[1]*(1-a)+i[1]*a,r[2]*(1-a)+i[2]*a,r[3]*(1-a)+i[3]*a]}function Su(e,t,n){let r=Math.min(Math.max((n-e)/(t-e+1e-12),0),1);return r*r*(3-2*r)}function Cu(e,t=128,n={}){let r=new Map,i=[];gu(e,e=>{typeof e.identifier==`string`&&r.set(e.identifier,e),e.modelName===`component`&&i.push(e)});let a=i.filter(e=>e.type===`builtin.shaders.diffuseTextureSlot`&&(n.materialId===void 0||_u(e.parameters)?.materialId===n.materialId));if(a.length!==1)return;let o=a[0],s=new Set,c=new Map,l=e=>{if(!e)return null;let t=e.startsWith(`stub:`)?e.slice(5):e;return r.get(e)||r.get(t)||null},u=e=>{if(!e)return;let t=_u(e.parameters);if(t&&typeof t==`object`&&`value`in t)return t.value;if(e.defaultValue!==void 0)return e.defaultValue;if(e.value!==void 0)return e.value},d=(e,t,n,r)=>{let i=l(e);if(!i)return s.add(`missing:`+e),0;if(i.modelName===`component`)return p(i,t,n,r);let a=u(i);return a===void 0?(s.add(`const:`+String(i.identifier)),0):a},f=(e,t,n,r)=>{let i=(Array.isArray(e.inputs)?e.inputs:[]).find(e=>e&&typeof e==`object`&&!Array.isArray(e)&&e.name===t),a=i?.connection&&typeof i.connection==`object`&&!Array.isArray(i.connection)?i.connection:void 0;if(a)return d(typeof a.componentIdentifier==`string`?a.componentIdentifier:void 0,typeof a.portName==`string`?a.portName:void 0,n,r)},p=(e,t,r,i)=>{let a=String(e.identifier),o=a+`|`+(t||``)+`|`+r[0].toFixed(4)+`|`+r[1].toFixed(4);if(c.has(o))return c.get(o);if(i.has(a))return s.add(`cycle:`+a),0;let l=new Set(i);l.add(a);let u=String(e.type||``),p=_u(e.parameters)||{},m=0;if(u===`builtin.blockOutputOutside`){let e=n.blockOutputs?.get(a);e?m=d(e.componentIdentifier,e.portName,r,l):s.add(`unbound-block-output:`+a)}else if(u===`builtin.constantScalarSignal`||u===`builtin.constantVec2Signal`||u===`builtin.constantVec4Signal`||u===`builtin.constantBoolSignal`)m=u===`builtin.constantBoolSignal`?p.value===!0||p.value===`true`:p.value;else if(u===`builtin.blockInputInside`)m=p.value,p.type===`Boolean`&&(m=p.value===!0||p.value===`true`);else if(u===`builtin.variadicMathMul`){let t=f(e,`value1`,r,l),n=f(e,`value2`,r,l);if(Array.isArray(t)||Array.isArray(n)){let e=vu(t),r=vu(n);m=typeof t==`number`?r.map(e=>e*t):typeof n==`number`?e.map(e=>e*n):e.map((e,t)=>e*r[t])}else m=yu(t)*yu(n)}else if(u===`builtin.variadicMathAdd`){let t=f(e,`value1`,r,l),n=f(e,`value2`,r,l);if(Array.isArray(t)||Array.isArray(n)){let e=bu(t),r=bu(n);m=[e[0]+r[0],e[1]+r[1]]}else m=yu(t)+yu(n)}else if(u===`builtin.variadicMathDiv`)m=yu(f(e,`value1`,r,l))/(yu(f(e,`value2`,r,l))||1e-12);else if(u===`builtin.mathMix`)m=xu(f(e,`left`,r,l),f(e,`right`,r,l),f(e,`third`,r,l));else if(u===`builtin.mathSmoothStep`)m=Su(yu(f(e,`right`,r,l)),yu(f(e,`third`,r,l)),yu(f(e,`left`,r,l)));else if(u===`builtin.mathToRange`){let t=yu(f(e,`left`,r,l)),n=yu(f(e,`right`,r,l));m=n+t*(yu(f(e,`third`,r,l))-n)}else if(u===`builtin.IfThenElseOperator`)m=f(e,`condition`,r,l)?f(e,`then`,r,l):f(e,`else`,r,l);else if(u===`builtin.2DPointPack`)m=[yu(f(e,`x`,r,l)),yu(f(e,`y`,r,l))];else if(u===`builtin.shaders.sdfCircle`){let t=bu(f(e,`in0`,r,l)),n=yu(f(e,`in1`,r,l));m=uu(r[0],r[1],t[0],t[1],n)}else if(u===`builtin.shaders.sdfStar`){let t=bu(f(e,`in0`,r,l)),n=yu(f(e,`in1`,r,l)),i=yu(f(e,`in2`,r,l)),a=yu(f(e,`in3`,r,l));m=pu(r[0]-t[0],r[1]-t[1],n,i,a)}else if(u===`builtin.shaders.sdfRotation`){let t=bu(f(e,`in1`,r,l)),n=yu(f(e,`in2`,r,l))*Math.PI/180,[i,a]=mu(r[0],r[1],t[0],t[1],-n),o=(Array.isArray(e.inputs)?e.inputs:[]).find(e=>e&&typeof e==`object`&&!Array.isArray(e)&&e.name===`in0`),s=o?.connection&&typeof o.connection==`object`&&!Array.isArray(o.connection)?o.connection:void 0;m=s?d(typeof s.componentIdentifier==`string`?s.componentIdentifier:void 0,typeof s.portName==`string`?s.portName:void 0,[i,a],l):0}else if(u===`builtin.shaders.sdfScale`){let t=bu(f(e,`in1`,r,l)),n=bu(f(e,`in2`,r,l)),i=n[0]||1e-12,a=n[1]||1e-12,o=[(r[0]-t[0])/i+t[0],(r[1]-t[1])/a+t[1]],c=(Array.isArray(e.inputs)?e.inputs:[]).find(e=>e&&typeof e==`object`&&!Array.isArray(e)&&e.name===`in0`),u=c?.connection&&typeof c.connection==`object`&&!Array.isArray(c.connection)?c.connection:void 0;m=yu(u?d(typeof u.componentIdentifier==`string`?u.componentIdentifier:void 0,typeof u.portName==`string`?u.portName:void 0,o,l):0)*Math.min(Math.abs(i),Math.abs(a)),(Math.abs(i-1)>1e-6||Math.abs(a-1)>1e-6)&&s.add(`sdfScale-nonunit-IQ`)}else u===`builtin.shaders.diffuseTextureSlot`?m=f(e,`in0`,r,l):(s.add(u),m=0);return c.set(o,m),m},m=new Uint8ClampedArray(t*t*4),h=0;for(let e=0;e<t;e++)for(let n=0;n<t;n++){let r=(n+.5)/t,i=(e+.5)/t;c.clear();let a=vu(p(o,`in0`,[r,i],new Set));h=Math.max(h,c.size);let s=(e*t+n)*4;m[s]=Math.max(0,Math.min(255,Math.round(a[0]*255))),m[s+1]=Math.max(0,Math.min(255,Math.round(a[1]*255))),m[s+2]=Math.max(0,Math.min(255,Math.round(a[2]*255))),m[s+3]=Math.max(0,Math.min(255,Math.round(a[3]*255)))}return{size:t,rgba:m,unsupported:[...s].sort(),peakMemoEntries:h,note:hu+` Graph executor fills eyeball diffuseTextureSlot.`}}function wu(e){let t=[],n=e=>{Array.isArray(e)?e.forEach(n):e&&typeof e==`object`&&(t.push(e),Array.isArray(e.children)&&e.children.forEach(n))};return n(e),t}function Tu(e){try{let t=typeof e.parameters==`string`?JSON.parse(e.parameters):e.parameters;return t&&typeof t==`object`&&!Array.isArray(t)?t:{}}catch{return{}}}var Eu=e=>e.length===1?e[0]:void 0;function Du(e,t){if(!Array.isArray(e.inputs))return;let n=Eu(e.inputs.filter(e=>!!e&&typeof e==`object`&&!Array.isArray(e)&&e.name===t))?.connection;if(n&&typeof n==`object`&&!Array.isArray(n)&&typeof n.componentIdentifier==`string`&&typeof n.portName==`string`)return{componentIdentifier:n.componentIdentifier,portName:n.portName}}function Ou(e,t){let n=wu(e),r=new Map;for(let e of n.filter(e=>e.modelName===`component`&&e.type===`builtin.blockOutputOutside`)){let i=Tu(e);if(typeof e.identifier!=`string`||typeof i.name!=`string`||typeof i.targetBlockInstanceIdentifier!=`string`||![`Scalar`,`Vec4`,`Boolean`].includes(String(i.type)))continue;let a=Eu(n.filter(e=>e.modelName===`blockSceneRoot`&&e.identifier===i.targetBlockInstanceIdentifier)),o=typeof a?.prototypeIdentifier==`string`?t.get(a.prototypeIdentifier):void 0;if(!o)continue;let s=wu(o),c=Eu(s.filter(e=>e.modelName===`component`&&e.type===`builtin.blockOutputInside`&&Tu(e).name===i.name&&Tu(e).type===i.type)),l=c&&Du(c,`input`);if(!l||l.portName!==`output`)continue;let u=Eu(s.filter(e=>e.modelName===`component`&&e.type===`builtin.blockInputInside`&&e.identifier===l.componentIdentifier));if(!u||Tu(u).type!==i.type)continue;let d=Tu(u).name,f=Eu(n.filter(e=>e.modelName===`component`&&e.type===`builtin.blockInputOutside`&&Tu(e).targetBlockInstanceIdentifier===i.targetBlockInstanceIdentifier&&Tu(e).name===d&&Tu(e).type===i.type)),p=f&&Du(f,`input`);p&&r.set(e.identifier,p)}return r}var ku=new Map;function Au(e,t){if(e.length!==t*2||!/^[0-9a-f]*$/.test(e))throw Error(`Invalid packaged block document bytes.`);let n=new Uint8Array(t);for(let r=0;r<t;r++)n[r]=parseInt(e.slice(r*2,r*2+2),16);return n}function ju(e,t){if(Array.isArray(e)){for(let n of e)ju(n,t);return}if(!e||typeof e!=`object`)return;t(e);let n=e.children;if(Array.isArray(n))for(let e of n)ju(e,t)}function Mu(e,t){return`${e.package?.sha256??e.source_sha256??`project`}:${t}`}function Nu(e){return ku.get(e)}function Pu(e,t,n){if(!t.package)return;let r=Mu(t,n),i=ku.get(r);if(i)return i;try{let i=e.packageAssets(t.package,[n])[n];if(!i)return;let a=JSON.parse(new TextDecoder().decode(Au(i.data_hex,i.bytes))),o=!1;if(ju(a,e=>{e.modelName===`component`&&e.type===`builtin.shaders.diffuseTextureSlot`&&(o=!0)}),!o)return;let s=Cu(a,128);if(!s)return;let c={...s,key:r};return ku.set(r,c),c}catch{return}}var Fu=`Eyeball diffuse samples host-executed eyeColor SDF graph (sealed Studio math) via diffuseTextureSlot.`;function Iu(e,t,n){if(!t.package)return;let r=Mu(t,`main.json:${n}`),i=ku.get(r);if(i)return i;try{let i=JSON.parse(t.source_documents[`main.json`].original_json),a=new Map;ju(i,n=>{if(n.modelName!==`blockPrototype`||n.name!==`eyeColor`||typeof n.fileName!=`string`||typeof n.identifier!=`string`)return;let r=e.packageAssets(t.package,[n.fileName])[n.fileName];r&&a.set(n.identifier,JSON.parse(new TextDecoder().decode(Au(r.data_hex,r.bytes))))});let o=Cu(i,128,{materialId:n,blockOutputs:Ou(i,a)});if(!o||o.unsupported.length)return;let s={...o,key:r};return ku.set(r,s),s}catch{return}}var Lu=`Packaged eyeColor block meshes (Eyeball_L/R) are grafted under the host face tracker from the prototype compiled document. Eyeball materials draw unlit from Iris Color blockInput defaults without depth test so helm sockets do not occlude them; native layer/depth ordering and iris/pupil/sclera patches remain unresolved.`,Ru=`Inlined eyeball_left/right materials use their main-scene diffuseTextureSlot graph with instance-specific eyeColor controls. Materials without a matching supported slot retain their authored settings. Native lighting and depth ordering remain unresolved.`,zu=`Packaged eyeColor faceMesh with indicesType.eyes=empty and opacity-0 occluder material is grafted as a colorWrite-disabled depth occluder under the host face tracker. Native helm hole compositing and component patch iris graphs remain unresolved.`,Bu=Fu;function Vu(e,t){if(e.length!==t*2||!/^[0-9a-f]*$/.test(e))throw Error(`Invalid packaged block document bytes.`);let n=new Uint8Array(t);for(let r=0;r<t;r++)n[r]=parseInt(e.slice(r*2,r*2+2),16);return n}function Hu(e,t){if(Array.isArray(e)){for(let n of e)Hu(n,t);return}if(!e||typeof e!=`object`)return;t(e);let n=e.children;if(Array.isArray(n))for(let e of n)Hu(e,t)}function Uu(e){if(!(typeof e!=`number`||!Number.isSafeInteger(e)||e<0||e>4294967295))return[(e>>16&255)/255,(e>>8&255)/255,(e&255)/255,(e>>24&255)/255]}function Wu(e){let t=e&&typeof e==`object`?e:{},n=(e,n)=>{let r=t[e];return typeof r==`number`&&Number.isFinite(r)?r:n};return{position:[n(`x`,0),n(`y`,0),n(`z`,0)],rotation:[n(`rotationX`,0),n(`rotationY`,0),n(`rotationZ`,0)],scale:[n(`scaleX`,1),n(`scaleY`,1),n(`scaleZ`,1)]}}function Gu(e){if(!e)return;let t=e.x,n=e.y,r=e.z,i=e.w,a=(e,t)=>typeof e==`number`&&Number.isFinite(e)?e:t;if(typeof t==`number`||typeof n==`number`||typeof r==`number`)return[a(t,0),a(n,0),a(r,0),a(i,1)]}function Ku(e){return!!e&&(e[0]>1e-6||e[1]>1e-6||e[2]>1e-6)}function qu(e){let t=new Map;Hu(e,e=>{if(e.modelName!==`vec4Input`||typeof e.name!=`string`||!e.name.startsWith(`Iris Color `))return;let n=e.defaultValue,r=Gu(n&&typeof n==`object`&&!Array.isArray(n)?n:void 0);r&&t.set(e.name,r)});for(let e of[`Iris Color A`,`Iris Color B`,`Iris Color C`]){let n=t.get(e);if(Ku(n))return n}}function Ju(e,t,n,r,i){let a=Uu((t?.shadingParams&&typeof t.shadingParams==`object`&&!Array.isArray(t.shadingParams)?t.shadingParams:void 0)?.diffuseFactor)??n?.color??[1,1,1,1],o=i?[1,1,1,1]:r??a,s=typeof t?.opacity==`number`&&Number.isFinite(t.opacity)?t.opacity:n?.opacity??1,c=typeof t?.name==`string`?t.name:n?.name??e,l=i?[`blockEyeColorSdfDiffuse`,`blockPhongWithoutLights`,`blockEyeDepthOrdering`]:[`blockPatchIrisShading`,`blockPhongWithoutLights`,`blockEyeDepthOrdering`];return{source_node_id:n?.source_node_id??`block-admit:${e}`,name:c,kind:`unlit`,color:o,color_encoding:n?.color_encoding??`linear`,emissive:[0,0,0,1],emissive_strength:1,metallic:0,roughness:1,shininess:0,opacity:s,blend_mode:`alpha`,cull_mode:`back`,double_sided:!1,depth_test:!1,depth_write:!1,alpha_test:0,vertex_color_enabled:!1,omitted_features:l,diffuse_texture_id:i?`eyecolor-sdf:${i}`:null,diffuse_texture_transform:null}}function Yu(e,t,n){try{let r=e.packageAssets(t.package,[n])[n];return r?JSON.parse(new TextDecoder().decode(Vu(r.data_hex,r.bytes))):void 0}catch{return}}function Xu(e,t){let n=[];if(!t.package)return n;let r=t.source_documents[`main.json`]?.original_json;if(!r)return n;let i;try{i=JSON.parse(r)}catch{return n}let a=[],o=[];if(Hu(i,e=>{e.modelName===`blockPrototype`&&a.push(e),e.modelName===`blockSceneRoot`&&o.push(e)}),!a.length||!o.length||!o.some(e=>!Array.isArray(e.children)||e.children.length===0))return n;let s=t.preview.nodes.find(e=>e.model===`facetracker`),c=new Map;Hu(i,e=>{e.modelName===`defaultMaterial`&&typeof e.identifier==`string`&&c.set(e.identifier,e)});let l=t.preview.nodes.some(e=>e.id.startsWith(`block-admit:`)&&!e.face);if(!l&&s&&!t.preview.notes.includes(Lu)){for(let n of a){let r=n.fileName,i=n.identifier;if(typeof r!=`string`||!r.endsWith(`.json`)||typeof i!=`string`||!o.some(e=>e.prototypeIdentifier===i))continue;let a=Yu(e,t,r);if(!a||typeof a!=`object`||Array.isArray(a)||a.modelName!==`document`||a.version!==30)continue;let c=new Map,u=new Map,d=qu(a);Hu(a,e=>{e.modelName===`gltf`&&typeof e.identifier==`string`&&typeof e.fileName==`string`&&c.set(e.identifier,e.fileName),e.modelName===`defaultMaterial`&&typeof e.identifier==`string`&&u.set(e.identifier,e)});let f=Pu(e,t,r),p=f?Mu(t,r):void 0;f&&!t.preview.notes.includes(Bu)&&t.preview.notes.push(Bu),Hu(a,n=>{if(n.modelName!==`master3_d_object_model`||n.name!==`Eyeball_L`&&n.name!==`Eyeball_R`)return;let r=typeof n.identifier==`string`?n.identifier:`${n.name}`,i=(Array.isArray(n.children)?n.children:[]).find(e=>e&&typeof e==`object`&&!Array.isArray(e)&&e.modelName===`mesh`);if(!i)return;let a=i.prefabIdentifier,o=typeof a==`string`?c.get(a):void 0;if(!o)return;let f=Array.isArray(i.surfaces)?i.surfaces:[],m=[];for(let e of f){if(!e||typeof e!=`object`||Array.isArray(e))continue;let n=e.materialIdentifier;if(typeof n==`string`&&n&&(m.push(n),!t.preview.materials[n]?.omitted_features.includes(`blockEyeDepthOrdering`))){let e=Ju(n,u.get(n),t.preview.materials[n],d,p);e&&(t.preview.materials[n]=e)}}if(!m.length)return;let h=`block-admit:${r}`,g=`block-admit:${typeof i.identifier==`string`?i.identifier:r+`:mesh`}`;if(t.preview.nodes.some(e=>e.id===h||e.id===g))return;let _=Wu(n.transform&&typeof n.transform==`object`&&!Array.isArray(n.transform)?n.transform:void 0),v=Wu(i.transform&&typeof i.transform==`object`&&!Array.isArray(i.transform)?i.transform:void 0),y,b;try{y=e.sceneTransform(_),b=e.sceneTransform(v)}catch{return}t.preview.nodes.push({id:h,name:String(n.name),model:`master3_d_object_model`,parent:s.id,transform:_,local_matrix:y,visible:!0,asset_locator:null,material_ids:[],light:null,face:null},{id:g,name:typeof i.name==`string`?i.name:`eyeball`,model:`mesh`,parent:h,transform:v,local_matrix:b,visible:!0,asset_locator:o,material_ids:m,light:null,face:null}),t.preview.mesh_instances+=1,l=!0})}l&&t.preview.notes.push(Lu)}if(s&&!t.preview.notes.includes(zu)&&!t.preview.nodes.some(e=>e.id.startsWith(`block-admit:`)&&!!e.face))for(let n of a){if(typeof n.fileName!=`string`||typeof n.identifier!=`string`||!o.some(e=>e.prototypeIdentifier===n.identifier))continue;let r=Yu(e,t,n.fileName);if(!r||typeof r!=`object`||Array.isArray(r)||r.modelName!==`document`||r.version!==30)continue;let i=new Map;if(Hu(r,e=>{e.modelName===`defaultMaterial`&&typeof e.identifier==`string`&&i.set(e.identifier,e)}),Hu(r,n=>{if(n.modelName!==`facehigh`||(n.indicesType&&typeof n.indicesType==`object`&&!Array.isArray(n.indicesType)?n.indicesType:void 0)?.eyes!==`empty`)return;let r=n.materialIdentifier;if(typeof r!=`string`||!r)return;let a=i.get(r);if(!a||typeof a.opacity!=`number`||a.opacity>1e-6)return;let o=`block-admit:${typeof n.identifier==`string`?n.identifier:`eye-occluder`}`;if(t.preview.nodes.some(e=>e.id===o))return;let c=Wu(n.transform&&typeof n.transform==`object`&&!Array.isArray(n.transform)?n.transform:void 0),l;try{l=e.sceneTransform(c)}catch{return}t.preview.materials[r]={source_node_id:o,name:typeof a.name==`string`?a.name:r,kind:`unlit`,color:[0,0,0,1],color_encoding:`linear`,emissive:[0,0,0,1],emissive_strength:1,metallic:0,roughness:1,shininess:0,opacity:1,blend_mode:`replace`,cull_mode:`back`,double_sided:!1,depth_test:!0,depth_write:!0,alpha_test:0,vertex_color_enabled:!1,omitted_features:[`blockEyeOccluderDepth`,`blockPatchIrisShading`],diffuse_texture_id:null,diffuse_texture_transform:null},t.preview.nodes.push({id:o,name:typeof n.name==`string`?n.name:`faceMesh0`,model:`facehigh`,parent:s.id,transform:c,local_matrix:l,visible:!0,asset_locator:null,material_ids:[r],light:null,face:{face_id:0,eyes_mode:`empty`,mouth_mode:`patched`,draw_halo:!1,resolution:`high`,distortion_mode:`vertex`,material_enabled:!0,extracted_texture_ids:[]}}),t.preview.dynamic_face_meshes+=1,t.preview.notes.push(zu)}),t.preview.notes.includes(zu))break}if(!t.preview.notes.includes(Ru)){let n=t.preview.nodes.filter(e=>e.name===`eyeball_left`||e.name===`eyeball_right`);if(n.length){let r=0;for(let i of n)for(let n of t.preview.nodes.filter(e=>e.parent===i.id&&e.model===`mesh`))for(let i of n.material_ids){let n=t.preview.materials[i];if(!n||n.omitted_features.includes(`blockEyeDepthOrdering`))continue;let a=Iu(e,t,i);if(!a)continue;let o=Ju(i,c.get(i),n,void 0,a.key);o&&(t.preview.materials[i]=o,a&&!t.preview.notes.includes(Bu)&&t.preview.notes.push(Bu),r+=1)}r>0&&t.preview.notes.push(Ru)}}return n}function Zu(e,t){if(e.face||e.model===`facehigh`)return!1;if(e.id.startsWith(`block-admit:`)&&e.model===`mesh`)return!0;if(e.model!==`mesh`||e.name!==`eyeball`||!e.parent)return!1;let n=t.find(t=>t.id===e.parent);return n?.name===`eyeball_left`||n?.name===`eyeball_right`||n?.name===`Eyeball_L`||n?.name===`Eyeball_R`}var Qu={offsetU:0,offsetV:0,rotation:0,scaleU:1,scaleV:1};function $u(e){let t=e.preview.compiled_document,n=t&&e.compiled_scenes?.[t];if(!t||!n)return;for(let r of n.materials){if(r.model!==`colorPaintMaterial`||e.preview.materials[r.identifier])continue;let i;try{i=JSON.parse(yt(e,r.pointer).properties_json)}catch{continue}let a=i.diffuseTextureIdentifier??i.diffuseTextureName;if(typeof a!=`string`||!a.startsWith(`texture:`)||!n.textures.find(e=>e.identifier===a&&e.model===`texture`&&!!e.file_name&&/\.(png|jpe?g|ktx)$/i.test(e.file_name)))continue;let o=i.diffuseTextureTransform;if(o&&typeof o==`object`){let e=o;if(Object.keys(Qu).some(t=>e[t]!==void 0&&e[t]!==Qu[t]))continue}let s=td(i.opacity??i.transparency,1),c=td(i.paintBrightness,1),l=td(i.backgroundInfluence,1);if(c===void 0||l===void 0||s===void 0||s<0||s>1)continue;let u={source_node_id:`${t}#${r.pointer}`,name:typeof i.name==`string`?i.name:r.identifier,kind:`unlit`,color:[1,1,1,1],color_encoding:`linear`,emissive:[c,l,0,1],emissive_strength:1,metallic:0,roughness:1,shininess:0,opacity:s,blend_mode:`alpha`,cull_mode:`back`,double_sided:!1,depth_test:(i.depthTestEnabled??i.readDepth)===!0,depth_write:(i.depthWriteEnabled??i.writeDepth)===!0,alpha_test:0,vertex_color_enabled:!1,omitted_features:[`compiledColorPaintFile`],diffuse_texture_id:null,diffuse_texture_transform:{...Qu},image_textures:{diffuse:{texture_id:a,scale:1}},specular_color:null};e.preview.materials[r.identifier]=u}let r=e.preview.notes.indexOf(`Compiled material model is not rendered: colorPaintMaterial`);r>=0&&Object.values(e.preview.materials).some(e=>e.omitted_features.includes(`compiledColorPaintFile`))&&(e.preview.notes[r]=`Packaged color paint uses the recovered camera luminance. Solid colorTexture paint remains unresolved.`)}function ed(e){if(!(typeof e!=`number`||!Number.isSafeInteger(e)||e<0||e>4294967295))return[(e>>16&255)/255,(e>>8&255)/255,(e&255)/255,(e>>24&255)/255]}function td(e,t){return e===void 0?t:typeof e==`number`&&Number.isFinite(e)?e:void 0}function nd(e){let t=e.preview.compiled_document,n=t&&e.compiled_scenes?.[t];if(!t||!n)return;let r=!1;for(let i of n.materials){if(i.model!==`colorPaintMaterial`||e.preview.materials[i.identifier])continue;let a;try{a=JSON.parse(yt(e,i.pointer).properties_json)}catch{continue}let o=a.diffuseTextureIdentifier??a.diffuseTextureName;if(typeof o!=`string`||!o.startsWith(`colorTexture:`)||a.blendMode!==void 0&&a.blendMode!==`alpha`)continue;let s=a.diffuseTextureTransform;if(s&&typeof s==`object`){let e=s;if(Object.keys(Qu).some(t=>e[t]!==void 0&&e[t]!==Qu[t]))continue}let c=n.textures.find(e=>e.identifier===o&&e.model===`colorTexture`);if(!c)continue;let l;try{l=JSON.parse(yt(e,c.pointer).properties_json)}catch{continue}let u=ed(l.color),d=td(a.paintBrightness,1),f=td(a.backgroundInfluence,1),p=td(a.opacity??a.transparency,1);if(!u||d===void 0||f===void 0||p===void 0||p<0||p>1)continue;let m=a.cullMode===`front`||a.cullMode===`none`||a.cullMode===`back`?a.cullMode:`back`,h={source_node_id:`${t}#${i.pointer}`,name:typeof a.name==`string`?a.name:i.identifier,kind:`unlit`,color:u,color_encoding:`linear`,emissive:[d,f,0,1],emissive_strength:1,metallic:0,roughness:1,shininess:0,opacity:p,blend_mode:`alpha`,cull_mode:m,double_sided:a.doubleSided===!0,depth_test:(a.depthTestEnabled??a.readDepth)===!0,depth_write:(a.depthWriteEnabled??a.writeDepth)===!0,alpha_test:0,vertex_color_enabled:!1,omitted_features:[`compiledColorPaintSolid`],diffuse_texture_id:null,diffuse_texture_transform:{...Qu},specular_color:null};e.preview.materials[i.identifier]=h,r=!0}if(!r)return;let i=Object.values(e.preview.materials).some(e=>e.omitted_features.includes(`compiledColorPaintFile`))?`Packaged color paint uses the recovered camera luminance. Solid colorTexture paint uses the recovered camera luminance.`:`Solid colorTexture paint uses the recovered camera luminance.`,a=[`Compiled material model is not rendered: colorPaintMaterial`,`Packaged color paint uses the recovered camera luminance. Solid colorTexture paint remains unresolved.`],o=e.preview.notes.findIndex(e=>a.includes(e));o>=0?e.preview.notes[o]=i:e.preview.notes.push(i)}var rd=`
#ifdef PAINT_FILE
varying vec2 paintUv;
#endif
#ifdef PAINT_BASE_POSITION
attribute vec3 paintBasePosition;
#endif
uniform mat4 paintVideoProjection;
uniform vec2 paintVideoScale;
varying vec2 paintCameraUv;
${io}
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
}`,id=`
#ifdef PAINT_FILE
uniform sampler2D paintImage;
uniform int paintImageMode;
varying vec2 paintUv;
${wt}
#endif
uniform sampler2D paintCameraTexture;
uniform vec3 paintControls;
uniform vec4 paintDiffuse;
uniform float paintOpacity;
uniform bool paintActive;
varying vec2 paintCameraUv;
${io}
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
}`;function ad(e,t,n,r=!1){if(!n&&!t.omitted_features.includes(`compiledColorPaintSolid`))throw Error(`Compiled paint image binding is missing.`);let i=t.emissive[0],a=t.emissive[1],o=e.facePaintUniforms({paint_brightness:i,background_influence:a}).controls;if(o.length<3||o.some(e=>!Number.isFinite(e)))throw Error(`Solid color paint controls are incomplete.`);let s=new X({name:t.name+` (color paint)`,defines:{...n?{PAINT_FILE:1}:{},...r?{PAINT_BASE_POSITION:1}:{}},vertexShader:rd,fragmentShader:id,uniforms:{paintVideoProjection:{value:new J},paintVideoScale:{value:new I(1,1)},paintCameraTexture:{value:null},paintControls:{value:new _(o[0],o[1],o[2])},paintDiffuse:{value:new w(t.color[0],t.color[1],t.color[2],t.color[3])},...n?{paintImage:{value:n.texture},paintImageMode:{value:n.decodeMode}}:{},paintOpacity:{value:t.opacity},paintActive:{value:!1}},...oo(5,!0),side:t.double_sided||t.cull_mode===`none`?2:+(t.cull_mode===`front`),depthTest:t.depth_test,depthWrite:t.depth_write});return s.userData.sparkMaterialFamily=n?`colorPaintFile`:`colorPaintSolid`,s}var od=new WeakMap;function sd(e,t){let r=od.get(e);if(r)return r;let i=[],a=[];if(!e.preview.compiled_document&&e.package){let r=new Set(e.preview.nodes.filter(e=>e.model===`block_scene_model`).map(e=>e.id)),o=new Map(e.nodes.filter(e=>r.has(e.id)&&e.identifier).map(e=>[JSON.stringify([e.document,e.identifier]),e.id])),s=new Map;for(let t of e.nodes){if(t.model!==`block_model`)continue;let e=JSON.parse(t.properties_json);if(!e.excludeFromPackage&&Array.isArray(e.instances)&&typeof e.assetLocator==`string`&&e.assetLocator.toLowerCase().endsWith(`.arblock`))for(let n of e.instances){let r=o.get(JSON.stringify([t.document,n]));if(!r)continue;let i=s.get(r)??[];i.push(e.assetLocator),s.set(r,i)}}let c=new Map;for(let[r,o]of s)try{if(o.length!==1)throw Error(`Several block definitions claim the same instance`);let a=o[0],s=c.get(a);if(!s){let r=t.packageAssets(e.package,[a])[a];if(!r)throw Error(`Missing packaged block`);let i=vt(r.data_hex),o=t.import(i,`block.arprojpkg`),l=a.slice(0,a.lastIndexOf(`/`)+1),u=new Set(e.asset_candidates),d=new Set(o.asset_candidates),f=Object.create(null),p=new Set,m=[];for(let e of o.nodes){if(![`texture`,`dependent_texture_model`,`block_model`].includes(e.model))continue;let t=JSON.parse(e.properties_json).assetLocator;typeof t==`string`&&(p.add(t),e.model===`block_model`&&t.includes(`/`)&&m.push(t.slice(0,t.lastIndexOf(`/`)+1)))}for(let n of u){if(!n.startsWith(l)||n===a)continue;let r=n.slice(l.length);if(!p.has(r)&&!m.some(e=>r.startsWith(e))||!/\.(png|jpe?g|arblock)$/i.test(r)||d.has(r)||d.has(`internal/`+r)||!r||r.split(`/`).some(e=>!e||e===`.`||e===`..`))continue;let i=t.packageAssets(e.package,[n])[n];i&&(f[r]=vt(i.data_hex))}Object.keys(f).length&&(f[`block.arproj`]=i,o=t.import(n(f,{level:0}),`block.arprojpkg`));let h=o.preview.nodes.filter(e=>e.model===`block_root_object_model`);if(h.length!==1)throw Error(`Expected one authored block root`);let g=h[0],_=[],v=new Map;for(let e of o.preview.nodes){if(!e.parent)continue;let t=v.get(e.parent)??[];t.push(e),v.set(e.parent,t)}let y=[g];for(let e=0;e<y.length;e++){let t=y[e];_.push(t),y.push(...v.get(t.id)??[])}s={project:o,root:g,branch:_},c.set(a,s)}s.branch.some(e=>e.asset_locator||e.model===`block_scene_model`)&&i.push({at:r,...s})}catch(e){a.push(o[0]+`: `+(e instanceof Error?e.message:String(e)))}}let o={mounts:i,issues:a};return od.set(e,o),o}function cd(e,t,n,r){let i=[],a=new Set,o=0;function s(e,n,c){let l=sd(e,t);r.push(...l.issues);for(let e of l.mounts){let t=n.get(e.at);if(!t)continue;let l=e.project.source_sha256;if(a.has(l)||a.size>=16||++o>1024){r.push(`Nested block instance limit or cycle`);return}let u=c??e.at,d=new Map;for(let n of e.branch){let r=n.model===`joint`?new Fe:new T;r.name=n.name,r.visible=n.visible,r.userData.sourceId=u,rc(r,n.local_matrix),(n.id===e.root.id?t:d.get(n.parent)).add(r),d.set(n.id,r),n.asset_locator&&i.push({node:n,group:r,project:e.project,groups:d,instance:u})}a.add(l),s(e.project,d,u),a.delete(l)}}return s(e,n),i}var ld={"builtin.nose":{100:239,101:106,102:648,103:12},"builtin.forehead":{100:347,101:7}};function ud(e,t){let n=[];if(e.preview.compiled_document)return n;for(let r of e.nodes.filter(e=>e.model===`document`&&e.pointer===``)){let i=JSON.parse(r.properties_json).visual_programming;if(!Array.isArray(i?.patches)||!Array.isArray(i.connections)||i.graphs?.length!==1)continue;let a=new Set(i.graphs[0]?.subpatches??[]),o=new Map,s=!1;for(let e of i.patches)a.has(e.identifier)&&(o.has(e.identifier)&&(s=!0),o.set(e.identifier,e));if(s)continue;let c=new Map,l=(e,t)=>JSON.stringify([e,t]);for(let e of i.connections){if(!o.has(e.fromPatch)||!o.has(e.toPatch))continue;let t=l(e.toPatch,String(e.toPort));c.set(t,c.has(t)?null:e)}let u=new Map;for(let n of e.nodes)if(n.document===r.document&&n.identifier&&t.has(n.id)){let e=u.get(n.identifier)??[];e.push(n),u.set(n.identifier,e)}let d=(e,t)=>c.get(l(e.identifier,t)),f=(e,t)=>e.values?.find(e=>String(e.port)===t)?.value;function p(e){let t=d(e,`1`),n=t&&o.get(t.fromPatch);if(!t||t.fromPort!==`1001`||!n||n.modelName!==`producer_patch_model`)return!1;let r=u.get(n.object??``);if(r?.length!==1||r[0].model!==`facetracker`||(JSON.parse(r[0].properties_json).faceId??0)!==0)return!1;let i=d(n,`100`),a=i&&o.get(i.fromPatch);if(!i||i.fromPort!==`100`||!a||a.templateId!==`builtin.facePicker`||d(a,`1`)!==void 0||(f(a,`1`)?.v??0)!==0)return!1;let s=d(a,`2`);return!!s&&s.fromPort===`101`&&o.get(s.fromPatch)?.templateId===`builtin.faceTracker`}function m(e,t){let n=o.get(e.fromPatch);if(!n||n.modelName!==`template_patch_model`||t.has(n.identifier)||t.size>=32)return;let r=n.templateId??``,i=ld[r]?.[String(e.fromPort)];if(i!==void 0)return p(n)?e=>[e[i*3],e[i*3+1],e[i*3+2]]:void 0;if(String(e.fromPort)!==`100`||n.variantInfo!==5||n.variadicInfo?.input!==2||![`builtin.variadicMathAdd`,`builtin.variadicMathSub`,`builtin.variadicMathMul`].includes(r))return;t.add(n.identifier);let a=[];for(let e of[`1`,`2`]){let r=d(n,e),i=f(n,e);if(r){let e=m(r,t);e&&a.push(e)}else if(r===void 0&&i?.t===`vec3`&&Array.isArray(i.v)&&i.v.length===3&&i.v.every(Number.isFinite)){let e=i.v;a.push(()=>e)}}if(t.delete(n.identifier),a.length===2)return e=>{let t=a[0](e),n=a[1](e);return t.map((e,t)=>r===`builtin.variadicMathAdd`?e+n[t]:r===`builtin.variadicMathSub`?e-n[t]:e*n[t])}}let h=new Map;for(let e of o.values())if(e.modelName===`consumer_patch_model`&&e.objectProperty===1&&e.object&&d(e,`101`)!==void 0){let t=h.get(e.object)??[];t.push(e),h.set(e.object,t)}for(let[e,r]of h){let i=u.get(e);if(r.length!==1||i?.length!==1)continue;let a=d(r[0],`101`),o=a&&m(a,new Set);o&&n.push({object:t.get(i[0].id),read:o})}}return n}function dd(e,t){if(t.length===3879)for(let{object:n,read:r}of e){let e=r(t);e.every(Number.isFinite)&&(n.matrix.setPosition(e[0],e[1],e[2]),n.matrixWorldNeedsUpdate=!0)}}var fd=`edeb0c3c1e30a44fafe5f988b5babf968dca82f40e148728968e938f1a11440a`,pd=`materials/Metal_Chrom_Satin.001.material`,md=`42d7ce085b744ae64c6758be93f2c70e8b17013bf53d2511aa6b96fd9f65d074`,hd=`
uniform mat4 paintVideoProjection;
uniform vec2 paintVideoScale;
varying vec2 paintCameraUv,paintDiffuseUv;
${io}
void main(){
 vec4 base=vec4(position,1.0);
 paintCameraUv=sparkFacePaintCameraUv(paintVideoProjection*modelMatrix,base,paintVideoScale);
 paintDiffuseUv=uv;
 gl_Position=projectionMatrix*modelViewMatrix*base;
}`,gd=`
uniform sampler2D paintCameraTexture,paintDiffuseTexture;
uniform vec3 paintControls;
uniform float paintOpacity,paintAlphaTest;
uniform bool paintActive;
varying vec2 paintCameraUv,paintDiffuseUv;
${io}
void main(){
 vec4 color=paintActive?sparkFacePaintColor(texture2D(paintCameraTexture,paintCameraUv),texture2D(paintDiffuseTexture,paintDiffuseUv),paintControls):vec4(1.0);
 gl_FragColor=vec4(color.rgb,color.a*paintOpacity);
 if(gl_FragColor.a<paintAlphaTest)discard;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,_d=class{project;core;materials=new Set;projection={value:new J};scale={value:new I(1,1)};camera={value:null};sourceIds=new Set;textureIds=new Set;constructor(e,t){if(this.project=e,this.core=t,e.versions.length!==1||e.versions[0]!==178||e.package?.sha256!==fd||e.source_documents[pd]?.original_sha256!==md)throw Error(`Color-paint playback requires the preserved Chandelirium source profile.`);for(let t of Object.values(e.preview.materials).filter(e=>e.kind===`color_paint`))this.validate(t),this.textureIds.add(t.diffuse_texture_id)}get sourceCount(){return this.sourceIds.size}validate(e){let t=this.project.nodes.find(t=>t.id===e.source_node_id);if(!t||t.model!==`colorPaintMaterial`||t.document!==pd||t.pointer!==``)throw Error(`Color-paint source binding is missing.`);let n=JSON.parse(t.properties_json);if(e.kind!==`color_paint`||e.blend_mode!==`alpha`||n.blendMode!==void 0||n.isDiffuseTextureIdentifierEnabled!==!0||!e.diffuse_texture_id||n.diffuseTextureName!==e.diffuse_texture_id||!Rc(e))throw Error(`Unsupported color-paint texture or blend binding.`);for(let e of[`writesToColorBufferAlpha`,`writesToColorBufferBlue`,`writesToColorBufferGreen`,`writesToColorBufferRed`])if(n[e]!==!0)throw Error(`Unsupported color-paint output mask.`);for(let e of Object.keys(n))if(/^is.+TextureIdentifierEnabled$/.test(e)&&n[e]===!0&&e!==`isDiffuseTextureIdentifierEnabled`)throw Error(`Unsupported color-paint texture slot.`);return Lc(this.project,e.diffuse_texture_id),this.core.facePaintUniforms({paint_brightness:n.paintBrightness,background_influence:n.backgroundInfluence})}create(e,t){let{controls:n}=this.validate(e),r=t.getAttribute(`uv`),i=t.getAttribute(`position`);if(!r||r.itemSize!==2||!i||r.count!==i.count)throw Error(`Color paint requires preserved mesh UVs.`);let a=new X({name:e.name+` (recovered face paint)`,vertexShader:hd,fragmentShader:gd,uniforms:{paintVideoProjection:this.projection,paintVideoScale:this.scale,paintCameraTexture:this.camera,paintDiffuseTexture:{value:null},paintActive:{value:!1},paintControls:{value:new _().fromArray(n)},paintOpacity:{value:e.opacity},paintAlphaTest:{value:e.alpha_test}},...oo(5,!0),side:e.double_sided||e.cull_mode===`none`?2:+(e.cull_mode===`front`),depthTest:e.depth_test,depthWrite:e.depth_write});return a.userData.sparkMaterialFamily=`colorPaint`,a.userData.sparkSourceId=e.source_node_id,a.userData.sparkDiffuseTextureId=e.diffuse_texture_id,this.materials.add(a),this.sourceIds.add(e.source_node_id),a}updateFrame(e,t,n,r){if(!e.elements.every(Number.isFinite)||t.length!==2||!t.every(Number.isFinite))throw Error(`Invalid color-paint camera projection.`);for(let e of this.materials){let t=r(e.userData.sparkDiffuseTextureId);if(!t||t.colorSpace!==`srgb-linear`)throw Error(`Color paint requires the existing linear face extraction target.`)}this.projection.value.copy(e),this.scale.value.fromArray(t),this.camera.value=n;for(let e of this.materials)e.uniforms.paintDiffuseTexture.value=r(e.userData.sparkDiffuseTextureId),e.uniforms.paintActive.value=!0}reset(){this.camera.value=null;for(let e of this.materials)e.uniforms.paintDiffuseTexture.value=null,e.uniforms.paintActive.value=!1}clear(){this.reset(),this.materials.clear(),this.sourceIds.clear(),this.textureIds.clear()}},vd=e=>!!e&&typeof e==`object`&&!Array.isArray(e),yd=e=>typeof e==`string`&&e.length>0,bd=e=>typeof e==`number`&&Number.isFinite(Math.fround(e)),xd=e=>Array.isArray(e)&&e.length===3&&e.every(bd)?e.map(Math.fround):void 0,Sd=(e,t)=>Object.keys(e).length===t.length&&t.every(t=>Object.hasOwn(e,t)),Cd=(e,t)=>Object.keys(e).every(e=>t.includes(e)),wd=e=>e===!0||e===`true`?!0:e===!1||e===`false`?!1:void 0,Td=Math.fround(Math.PI/180);function Ed(e){if(typeof e==`string`)try{let t=JSON.parse(e.replace(/^\uFEFF/,``));return vd(t)?t:void 0}catch{return}}function Dd(e){if(!Array.isArray(e))return[];let t=new Map;for(let n of e){if(!vd(n)||n.modelName!==`component`||!yd(n.identifier)||!yd(n.type)||t.has(n.identifier))return[];let e=Ed(n.parameters),r=new Map;if(!e||!Array.isArray(n.inputs))return[];for(let e of n.inputs){if(!vd(e)||e.modelName!==`inputPort`||!yd(e.name)||r.has(e.name))return[];let t=e.connection;if(!vd(t)||t.modelName!==`connection`||!yd(t.componentIdentifier)||!yd(t.portName))return[];r.set(e.name,{source:t.componentIdentifier,output:t.portName})}t.set(n.identifier,{type:n.type,parameters:e,inputs:r})}let n=(e,t,n,r)=>!!e&&e.type===`builtin.`+t&&Sd(e.parameters,n)&&e.inputs.size===r.length&&r.every(t=>e.inputs.has(t)),r=(e,n,r)=>{let i=e?.inputs.get(n);return i?.output===r?t.get(i.source):void 0},i=(e,t,i)=>{let a=r(e,t,`signal`);return n(a,i,[`value`],[])?a.parameters.value:void 0},a=new Map,o=new Set;for(let e of t.values()){let t=/^builtin\.sceneObject(Position|Rotation|Scale)([XYZ]?)$/.exec(e.type);if(!t)continue;let r=e.parameters.identifier;if(!yd(r))return[];if(!t[2]||t[1]===`Scale`||!n(e,`sceneObject`+t[1]+t[2],[`identifier`],[`signal`])){o.add(r);continue}let i=t[1].toLowerCase(),s=i+`|`+r,c=t[2].toLowerCase(),l=a.get(s)??{target:r,field:i,axes:new Map};l.axes.has(c)&&o.add(r),l.axes.set(c,e),a.set(s,l)}function s(e,t){let a=r(t.get(`x`),`signal`,`x`);if(!n(a,`pointSignal`,[],[`point`])||a!==r(t.get(`y`),`signal`,`y`)||a!==r(t.get(`z`),`signal`,`z`))return;let o=r(a,`point`,`value`),s=1;if(e===`rotation`){let e=r(a,`point`,`output`);if(!n(e,`variadicMathMul`,[`inputsCount`],[`value1`,`value2`])||e.parameters.inputsCount!==2)return;let t=xd(i(e,`value2`,`constantVec3Signal`));if(!t||t.some(e=>e!==Td))return;o=r(e,`value1`,`value`),s=t[0]}if(!n(o,`animation`,[],[`progress`,`sampler`]))return;let c=r(o,`progress`,`driver`),l=r(o,`sampler`,`sampler`);if(!n(c,`timeDriverWithEnabled`,[`looped`,`mirrored`],[`duration`,`enabled`,`reverse`,`reset`])||!n(l,`sampler`,[`curve`],[`start`,`end`])||l.parameters.curve!==0||![`reverse`,`reset`].every(e=>n(r(c,e,`signal`),`triggerStub`,[],[])))return;let u=i(c,`duration`,`constantScalarSignal`),d=wd(i(c,`enabled`,`constantBoolSignal`)),f=wd(c.parameters.mirrored),p=wd(c.parameters.looped),m=xd(i(l,`start`,`constantVec3Signal`)),h=xd(i(l,`end`,`constantVec3Signal`));if(!(!d||!p||f===void 0||!bd(u)||Math.fround(u)<=0||!m||!h))return{durationSeconds:Math.fround(u),mirrored:f,start:m,end:h,multiplier:s}}let c=Array.from(a.values(),({target:e,field:t,axes:n})=>({target:e,field:t,signal:s(t,n)}));for(let e of c)e.signal||o.add(e.target);return c.filter(e=>!o.has(e.target))}function Od(e){if(!Array.isArray(e.patches)||!Array.isArray(e.connections)||!Array.isArray(e.graphs)||e.graphs.length!==1||!Cd(e,[`graphs`,`patches`,`connections`,`comments`,`ports`])||e.ports!==void 0&&(!Array.isArray(e.ports)||e.ports.length))return[];let t=e.graphs[0];if(!vd(t)||t.modelName!==`patch_graph`||!Cd(t,[`modelName`,`identifier`,`name`,`subpatches`])||!Array.isArray(t.subpatches)||!t.subpatches.every(yd))return[];let n=new Set(t.subpatches),r=new Map;if(n.size!==t.subpatches.length)return[];for(let t of e.patches){if(!vd(t)||!yd(t.identifier)||r.has(t.identifier)||!n.has(t.identifier))return[];r.set(t.identifier,t)}if(n.size!==r.size)return[];let i=new Map;for(let t of e.connections){if(!vd(t)||t.modelName!==`patch_connection_model`||!yd(t.fromPatch)||!yd(t.toPatch)||!yd(t.fromPort)||!yd(t.toPort))return[];let e=r.get(t.toPatch);if(!e||!r.has(t.fromPatch))return[];let n=i.get(e)??new Map,a=n.get(t.toPort)??[];a.push(t),n.set(t.toPort,a),i.set(e,n)}function a(e){let t=i.get(e),n=t?.get(`101`);if(t?.size===1&&n?.length===1&&n[0].fromPort===`1001`)return r.get(n[0].fromPatch)}function o(e,t){let n=new Map;if(Array.isArray(e.values)){for(let r of e.values){if(!vd(r)||!yd(r.port)||!vd(r.value)||r.value.t!==t[r.port]||!Object.hasOwn(t,r.port)||n.has(r.port))return;n.set(r.port,r.value.v)}return n}}function s(e){let t=[`modelName`,`identifier`,`name`,`position`,`values`];if(e.variantInfo!==`local_transform`||!Cd(e,[...t,`object`,`objectProperty`,`variantInfo`]))return;let n=a(e);if(!n||n.modelName!==`template_patch_model`||n.templateId!==`builtin.group.transition`||n.variantInfo!==`vec3`)return;let r=a(n);if(!r||r.modelName!==`template_patch_model`||r.templateId!==`builtin.group.loopAnimation`||i.has(r)||!Cd(r,[...t,`templateId`])||!Cd(n,[...t,`templateId`,`variantInfo`]))return;let s=o(n,{102:`vec3`,103:`vec3`}),c=o(r,{102:`double`,103:`bool`});if(!s||!c)return;let l=xd(s.get(`102`)),u=xd(s.get(`103`)),d=c.get(`102`),f=c.get(`103`)??!1;if(!(!l||!u||!bd(d)||Math.fround(d)<=0||f!==!1))return{durationSeconds:Math.fround(d),mirrored:f,start:l,end:u,multiplier:Td}}let c=[],l=new Set,u=new Set;for(let e of r.values()){if(e.modelName!==`consumer_patch_model`||!yd(e.object)||!i.has(e)||e.variantInfo!==`local_transform`)continue;if(e.objectProperty!==`rotation`||u.has(e.object)){l.add(e.object);continue}u.add(e.object);let t=s(e);t&&c.push({target:e.object,field:`rotation`,signal:t})}return c.filter(e=>!l.has(e.target))}function kd(e,t,n){if(!yd(n))return;let r=n.replaceAll(`\\`,`/`),i=t.slice(0,t.lastIndexOf(`/`)+1),a=[...new Set([i+r,r])].filter(t=>Object.hasOwn(e.source_documents,t));if(a.length===1)return a[0]}function Ad(e){let t=new Map(e.preview.nodes.map(e=>[e.id,e])),n=[],r=(e,r)=>{let i=r&&t.get(r);i&&e.signal&&[`master3_d_object_model`,`3_d_object_instance_model`,`sceneObject`,`plane`,`mesh`].includes(i.model)&&n.push({...e.signal,node:i,targetIdentifier:e.target,field:e.field})},i=e.preview.compiled_document;if(i){let t=e.compiled_scenes?.[i],a=Ed(e.source_documents[i]?.original_json);if(!t||!Array.isArray(a?.children))return n;let o=a.children.filter(e=>vd(e)&&e.modelName===`components`);if(o.length!==1)return n;let s=new Map;for(let e of t.objects){let t=e.base.identifier;s.set(t,s.has(t)?void 0:i+`#`+e.pointer)}for(let e of Dd(o[0].children))r(e,s.get(e.target));return n}for(let n of e.nodes.filter(e=>!e.pointer&&e.model===`document`)){let i=Ed(n.properties_json);if(!vd(i?.visual_programming))continue;let a=i.visual_programming;if(a.sectionFileLocation){let t=kd(e,n.document,a.sectionFileLocation),r=t&&Ed(e.source_documents[t].original_json);if(!r||!vd(r.visual_programming))continue;a=r.visual_programming}let o=new Set([n.document]),s=Ed(e.source_documents[n.document]?.original_json);for(let t of Array.isArray(s?.children)?s.children:[])if(vd(t)&&yd(t.sectionFileLocation)&&t.sectionFileLocation.toLowerCase().endsWith(`.scene`)){let r=kd(e,n.document,t.sectionFileLocation);r&&o.add(r)}let c=new Map;for(let n of e.nodes)n.identifier&&o.has(n.document)&&t.has(n.id)&&c.set(n.identifier,c.has(n.identifier)?void 0:n.id);for(let e of Od(a))r(e,c.get(e.target))}let a=new Map;for(let e of n){let t=e.node.id+`|`+e.field;a.set(t,(a.get(t)??0)+1)}return n.filter(e=>a.get(e.node.id+`|`+e.field)===1)}function jd(e,t){let n=Math.fround(ic(t/1e3,e.durationSeconds,!0,e.mirrored)),r=e.start.map((t,r)=>{let i=e.end[r],a=n===0?t:n===1?i:Math.fround(t+(i-t)*n);return Math.fround(a*e.multiplier)});return{name:e.node.name,previewNodeId:e.node.id,targetIdentifier:e.targetIdentifier,field:e.field,durationSeconds:e.durationSeconds,looped:!0,mirrored:e.mirrored,curve:0,start:e.start,end:e.end,progress:n,value:r}}var Md=class e{routes;constructor(e){this.routes=e}static load(t){let n=Ad(t);return n.length?new e(n):null}sample(e){if(!Number.isFinite(e))throw Error(`Animation time must be finite`);return this.routes.map(t=>jd(t,e))}apply(e,t,n){let r=this.sample(n),i=new Map;this.routes.forEach((e,t)=>{let n=e.node.id,a=i.get(n)??{...e.node.transform};a[e.field]=r[t].value,i.set(n,a)});for(let[n,r]of i){let i=e.get(n);i&&rc(i,t.sceneTransform(r))}return r}};function Nd(e){if(e===void 0)return()=>!0;if(!Number.isFinite(e)||e<=0)throw Error(`Render cadence must be positive and finite.`);let t=1e3/e,n,r=-1/0;return e=>Number.isFinite(e)?(e<r&&(n=void 0),r=e,n===void 0?(n=e+t,!0):e+.1<n?!1:(n+=Math.max(1,Math.floor((e+.1-n)/t)+1)*t,!0)):!1}var Pd=(e,t=`linear`)=>new G().setRGB(e[0],e[1],e[2],t===`srgb`?ot:M),Fd=128;function Id(e){let t=e=>{let t=typeof e==`number`?e:typeof e==`string`&&/^-?\d+$/.test(e)?Number(e):0;return Number.isSafeInteger(t)?t:0},n=new Map(e.nodes.map(e=>[e.id,e])),r=new Set,i=new Map,a=new Map,o=0;for(let s of e.preview.nodes){let c={};try{let e=JSON.parse(n.get(s.id)?.properties_json??`{}`);e&&typeof e==`object`&&!Array.isArray(e)&&(c=e)}catch{}let l=n.get(s.id),u=l&&xt(e,l.document,c.layerIdentifier);u?.hidden&&r.add(s.id),i.set(s.id,u?.order??0);let d=t(c.renderingOrder);a.set(s.id,d),(s.asset_locator||s.face||s.model===`emitter`)&&(o=Math.max(o,d))}return{layerByNode:i,objectOrders:a,hiddenNodes:r,lateRenderOrder:(o+1)*Fd}}function Ld(e){let{nodes:t,edits:n,diagnostics:r,...i}=e;return JSON.stringify({...i,nodes:t.map(e=>{if(e.model!==`emitter`)return e;let t=JSON.parse(e.properties_json);for(let e of Go)delete t[e.source];return{...e,properties_json:JSON.stringify(t)}})})}var Rd=class{renderer;scene=new be;camera=new st(45,1,.001,1e3);orthographicCamera=new ge;orthographic=!1;objects=new T;screenCanvas;studioLights=new T;sourceLights=new T;grid=new b(20,40,4870997,2567728);controls;library;faces;core;generation=0;framedSource=``;nodeGroups=new Map;facePositions=[];scriptPositions;authoring;installAuthoring(e){return this.authoring=e(this.scene,this.camera,this.renderer.domElement,e=>{this.controls.enabled=e&&!this.cameraView}),this.authoring}selection;showEditorGizmos=!0;selected=``;environment;savedEnvironments;compiledImages;retouch;sourceFileTextures=new Map;sourceFileNormalMaps=new Map;transformAnimation;animationClock=0;lastAnimationMs;classic;tinselMaterials;compiledWarp;warpPositions;tinselWarp;tinselWarpSurfaces=[];tinselFaceDepth;tinselFaceDepthMaterial=new R({colorWrite:!1,depthWrite:!0,depthTest:!0,side:0});fallbackTexture;particles;particleDraws=new Map;authoredFaces=new Set;particleClock=0;simulatorTimeSeconds;particleSimulatorTimeSeconds;particleFailed=!1;particleBindings=new Map;particleIdentity=``;particleDefinitionValues=``;materialPairs=new Map;materialBases=new Map;classicFailed=!1;recoveredLightState;renderStatus;lighting=`studio`;motion;imagery;extractions=new Map;extractionMaterials=[];facePaint;solidColorPaint=[];warheadMakeupPaint=[];liveImagery;compiledCameraCanvas=!1;screenVideo;simulatorImage;simulatorBackdrop;cameraPlane;cameraOutline;focalDepth=0;liveCamera;liveTracking=!1;motionActive=!1;motionPlaying=!1;motionLoading=!1;motionLoadRequest=0;motionLoadDrawRequested=!1;motionFrame=0;motionLoadStage=null;motionLoadCompleted=0;motionLoadTotal=0;motionClock=0;motionAllowed=!1;motionUnavailableReasons=[];motionMeshes=[];firstFaceSurfaces=[];motionRig;motionRigs=[];trackedEyes=[];cameraView=!1;viewportSize=[1,1];cameraKey=``;cameraClipping;presentation=!1;lightingDirty=!0;sparkPointAttenuationPacked;onMotion=()=>{};onStatus=()=>{};onSelect=()=>{};simulateTouch=!0;gestureTransforms;gestureClockStart=0;onScreenTap=()=>{};onScreenPinch=()=>{};pinchCanvas(e,t=0){this.screenCanvas?.pinch(e),this.gestureTransforms?.update(e,t)}instructions=new eo;toggleCanvasTap(){let e=this.screenCanvas?.toggleTap()??!1;return this.instructions.tap()||e}restartPatches(){this.screenCanvas?.restart(),this.gestureClockStart=performance.now(),this.gestureTransforms?.restart(),this.instructions.reset()}constructor(e,t={}){let n=Nd(t.maxRenderFps),r=document.createElement(`canvas`),i=r.getContext(`webgl2`,{alpha:!1,antialias:!0,depth:!0,stencil:!1});if(!i)throw Error(`WebGL 2 is required to display the mirror.`);this.renderer=new qi({canvas:r,context:i,antialias:!0}),this.renderer.setPixelRatio(Math.min(devicePixelRatio,t.pixelRatioCap??2)),this.renderer.setClearColor(t.clearColor??`#131718`),e.append(this.renderer.domElement),this.renderer.domElement.setAttribute(`aria-label`,`3D preview of preserved geometry and authored scenes`),e.append(this.instructions.element),this.camera.position.set(4,3,5),this.controls=new ws(this.camera,this.renderer.domElement),this.controls.target.set(0,.5,0),this.controls.enableDamping=!0,this.studioLights.add(new gt(15005951,4602936,2));let a=new f(16773595,2.5);a.position.set(3,6,4),this.studioLights.add(a);let o=new Ls,s=new $t(this.renderer);this.environment=s.fromScene(o,.04).texture,o.dispose(),s.dispose(),this.scene.add(this.studioLights,this.sourceLights,this.grid,this.objects),this.scene.environment=this.environment,new ResizeObserver(()=>{let t=Math.max(1,e.clientWidth),n=Math.max(1,e.clientHeight);this.viewportSize=[t,n],this.renderer.setSize(t,n),this.screenCanvas?.setSize(t,n),this.camera.aspect=t/n,this.cameraView?this.updateRecordedCamera():this.camera.updateProjectionMatrix(),this.motionLoadDrawRequested=!0}).observe(e),this.renderer.setAnimationLoop(e=>{this.advanceMotion(),this.cameraView||this.controls.update();let t=performance.now(),r=this.simulatorTimeSeconds;this.gestureTransforms?.animated&&this.gestureTransforms.step(r??(t-this.gestureClockStart)/1e3);let i=(r===void 0?void 0:r*1e3)??t-this.animationClock;this.transformAnimation&&this.lastAnimationMs!==i&&this.stepTransformAnimation(i),this.particles&&!this.particleFailed&&(r===void 0?this.stepParticles(t-this.particleClock):this.particleSimulatorTimeSeconds!==r&&(this.particleSimulatorTimeSeconds!==void 0&&r<this.particleSimulatorTimeSeconds&&this.particles.reset(),this.stepParticles(r*1e3),this.particleSimulatorTimeSeconds=r)),n(e)&&(!this.motionLoading||this.motionLoadDrawRequested)&&(this.motionLoadDrawRequested=!1,this.renderFrame())});let c,l=new Map,u,d=-1,p=()=>{if(l.size!==2)return;let[e,t]=l.values();return[t.x-e.x,t.y-e.y]};r.addEventListener(`pointerdown`,e=>{d!==this.generation&&(l.clear(),d=this.generation),c=e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:void 0,e.pointerType===`touch`&&this.presentation&&this.cameraView&&this.simulateTouch&&this.screenHandlesPinch&&(l.set(e.pointerId,{x:e.clientX,y:e.clientY}),u=p(),l.size>1&&(c=void 0),r.setPointerCapture(e.pointerId))}),r.addEventListener(`pointermove`,e=>{if(!l.has(e.pointerId)||d!==this.generation)return;l.set(e.pointerId,{x:e.clientX,y:e.clientY});let t=p(),n=u&&t?xc(u,t):void 0;n&&(this.pinchCanvas(n.ratio,n.angle),this.onScreenPinch(n.ratio,n.angle)),u=t});let m=e=>{l.delete(e.pointerId),u=p()};r.addEventListener(`pointercancel`,e=>{m(e),c=void 0}),r.addEventListener(`lostpointercapture`,m),this.renderer.domElement.addEventListener(`pointerup`,e=>{m(e);let t=c;if(c=void 0,!t||t.id!==e.pointerId||this.authoring?.busy||Math.hypot(e.clientX-t.x,e.clientY-t.y)>4)return;if(this.presentation&&this.cameraView&&this.simulateTouch&&this.toggleCanvasTap()){this.onScreenTap();return}let n=this.renderer.domElement.getBoundingClientRect(),r=new I((e.clientX-n.left)/n.width*2-1,-(e.clientY-n.top)/n.height*2+1),i=new U;i.setFromCamera(r,this.editorCamera());let a=i.intersectObject(this.objects,!0).find(e=>e.object instanceof V&&this.visible(e.object));if(a){let e=a.object;for(;e&&!e.userData.sourceId;)e=e.parent;e&&this.onSelect(e.userData.sourceId)}})}get trackingAvailable(){return this.motionAllowed}get trackingUnavailableReasons(){return[...this.motionUnavailableReasons]}get screenCameraAvailable(){return this.compiledCameraCanvas||!!this.screenCanvas?.count}get screenLayerCount(){return this.screenCanvas?.count??0}get screenHandlesTap(){return this.screenCanvas?.handlesTap??!1}get screenHandlesPinch(){return!!(this.screenCanvas?.handlesPinch||this.gestureTransforms?.handlesGesture)}get compiledCameraWarpAvailable(){return!!this.compiledWarp}get compiledWarpProducerCount(){return this.compiledWarp?.pass.producerCount??0}get compiledRetouchAvailable(){return!!this.retouch}get usesTrackedEyes(){return this.trackedEyes.length>0}get sceneGeneration(){return this.generation}setExternalMeshes(e,t){this.library?.setExternalMeshes(e,t)}setCore(e){this.core=e,this.library=new Gs(e),this.faces=new Xs(e)}reportMotion(){this.onMotion({active:this.motionActive,playing:this.motionPlaying,loading:this.motionLoading,frame:this.motionFrame,count:this.motion?.frames.length??0,available:this.motionAllowed,cameraView:this.cameraView,loadStage:this.motionLoadStage,loadCompleted:this.motionLoadCompleted,loadTotal:this.motionLoadTotal})}applyCameraWarp(e){let t=this.compiledWarp;if(t){let n=this.warpPositions;if(!n)return;let r=new J().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse),i=t.surfaces.map(e=>{let t=this.visible(e.group),i=n.concat(e.tail);return{base:i,distorted:t?e.shape.apply(i):i,visible:t,mvp:new J().multiplyMatrices(r,e.group.matrixWorld)}});i.some(e=>e.visible)&&(this.scene.background=t.pass.render(this.renderer,i,e,...this.viewportSize));return}if(!this.tinselWarp||this.tinselWarpSurfaces.length!==this.tinselWarp.producerCount)return;let n=Math.round(this.viewportSize[0]),r=Math.round(this.viewportSize[1]);try{if(this.tinselWarpSurfaces.some(({mesh:e,base:t})=>{let n=e.geometry.getAttribute(`position`);return n.count*n.itemSize!==t.length}))return;let t=this.tinselWarpSurfaces.map(({mesh:e,base:t})=>{let n=e.geometry.getAttribute(`position`),r=n.count*n.itemSize;return{base:t,distorted:n.array.subarray(0,r),mvp:new J().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse).multiply(e.matrixWorld)}}),i=this.tinselWarp.render(this.renderer,t,e,n,r);i.matrix.identity(),i.matrixAutoUpdate=!1,this.scene.background=i}catch(e){let t=`Tinsel camera warp unavailable: `+(e instanceof Error?e.message:String(e));this.renderStatus&&!this.renderStatus.errors.includes(t)&&(this.renderStatus.errors.push(t),this.onStatus({...this.renderStatus}))}}applyCameraEffects(e){this.applyCameraWarp(e);let t=this.scene.background;this.retouch&&t instanceof H&&(this.scene.background=this.retouch.render(this.renderer,this.camera,t,this.viewportSize))}updateRecordedCamera(){if(this.lightingDirty=!0,this.screenVideo){this.resizeScreenVideo();return}if(this.simulatorBackdrop&&this.liveCamera&&this.core&&this.cameraView){let e=this.simulatorBackdrop.image,t=this.cameraClipping?Ec({width:e.width,height:e.height,orientation:0},this.liveCamera,...this.viewportSize,this.cameraClipping):void 0,n=t?JSON.stringify(t):[e.width,e.height,...this.viewportSize].join(`/`);if(n!==this.cameraKey){t&&this.cameraClipping&&Dc(this.camera,this.core.cameraProjection(t).perspective,this.cameraClipping);let r=Ac(e.width,e.height,...this.viewportSize);this.simulatorBackdrop.repeat.set(...r.repeat),this.simulatorBackdrop.offset.set(...r.offset),this.cameraKey=n}this.screenCanvas?.cameraImage(this.simulatorBackdrop),this.scene.background=this.simulatorBackdrop,this.applyCameraEffects(this.simulatorBackdrop);return}if(!this.cameraClipping)return;if(this.liveTracking&&this.liveImagery&&this.liveCamera&&this.core){let e=Ec({...this.liveImagery,orientation:0},this.liveCamera,...this.viewportSize,this.cameraClipping);Dc(this.camera,this.core.cameraProjection(e).perspective,this.cameraClipping),this.liveImagery.resize(...this.viewportSize),this.scene.background=this.liveImagery.background,this.applyCameraEffects(this.liveImagery.background);return}if(!this.cameraView||!this.motion||!this.core)return;let e=Tc(this.motion,this.motion.frames[this.motionFrame],...this.viewportSize,this.cameraClipping),t=JSON.stringify(e);t!==this.cameraKey&&(Dc(this.camera,this.core.cameraProjection(e).perspective,this.cameraClipping),this.cameraKey=t),this.imagery?.resize(...this.viewportSize),this.scene.background=this.imagery?.background??null,this.imagery&&this.applyCameraEffects(this.imagery.background)}toggleCameraView(){(this.motionActive||this.simulatorImage)&&(this.cameraView?this.frameFaces():(this.cameraView=!0,this.cameraPlane&&(this.cameraPlane.visible=!1),this.cameraOutline&&(this.cameraOutline.visible=!1),this.authoring?.select(``),this.cameraKey=``,this.controls.enabled=!1,this.grid.visible=!1,this.updateRecordedCamera(),this.reportMotion()))}orbitView(){let e=this.cameraView;this.cameraView=!1,this.cameraPlane&&(this.cameraPlane.visible=!0),this.cameraOutline&&(this.cameraOutline.visible=this.showEditorGizmos),e&&this.authoring&&this.select(this.selected),this.cameraKey=``,this.controls.enabled=!0,this.grid.visible=!this.presentation,this.scene.background=null,this.camera.updateProjectionMatrix(),this.reportMotion()}async playRecordedPreview(){return this.liveTracking||!this.motionAllowed?!1:this.motionActive?(this.motionPlaying=!0,this.motionClock=performance.now()-this.motionFrame/this.motion.fps*1e3,this.cameraView?this.updateRecordedCamera():this.toggleCameraView(),this.reportMotion(),this.cameraView):(await this.toggleMotion(`legacy`),this.motionActive&&this.cameraView)}async toggleMotion(e=`legacy`){if(this.liveTracking&&this.resetMotion(),!this.motionAllowed)throw Error(`Recorded motion is unavailable for this scene: `+this.motionUnavailableReasons.join(`, `));if(this.motionActive){this.motionPlaying=!this.motionPlaying,this.motionClock=performance.now()-this.motionFrame/this.motion.fps*1e3,this.reportMotion();return}let t=this.generation,n=++this.motionLoadRequest;this.motionLoading=!0,this.motionLoadStage=`motion`,this.motionLoadCompleted=0,this.motionLoadTotal=0,this.motionLoadDrawRequested=!0,this.reportMotion();try{let r=await $s(e);if(t!==this.generation||n!==this.motionLoadRequest)return;this.motionLoadStage=`imagery`,this.motionLoadCompleted=0,this.motionLoadTotal=r.frames.length,this.reportMotion();let i=await Fc.load(r,(e,r)=>{t===this.generation&&n===this.motionLoadRequest&&(this.motionLoadCompleted=e,this.motionLoadTotal=r,(e===1||e%3==0||e===r)&&this.reportMotion())});if(t!==this.generation||n!==this.motionLoadRequest){i.dispose();return}this.imagery?.dispose(),this.imagery=i,this.motion=r,this.motionActive=!0,this.motionPlaying=!0,this.motionFrame=0,this.motionClock=performance.now(),this.applyMotion(),this.toggleCameraView()}finally{n===this.motionLoadRequest&&(this.motionLoading=!1,this.motionLoadStage=null,this.motionLoadCompleted=0,this.motionLoadTotal=0,this.reportMotion())}}seekMotion(e){this.motionActive&&this.motion&&(this.motionFrame=Math.max(0,Math.min(this.motion.frames.length-1,Math.round(e))),this.motionPlaying=!1,this.applyMotion(),this.reportMotion())}applyTrackedFace(e,t=performance.now()){if(this.lightingDirty=!0,!this.motionAllowed||!this.motionRig||!this.core)throw Error(`Project does not support tracked face playback: `+this.motionUnavailableReasons.join(`, `));if(e&&wo(e),!this.liveTracking){this.resetMotion();for(let e of this.motionRigs)e.visible=e.object.visible;this.liveTracking=!0}for(let t of this.motionRigs)t.object.visible=!!e&&t.faceSlot===0&&t.visible;let n=this.nodeGroups.get(this.selected);if(this.selection&&n&&(this.selection.visible=this.showEditorGizmos&&this.visible(n)),this.compiledWarp&&(this.warpPositions=e?.positions),!e)this.scriptPositions?.apply(this.scriptPositions.bindings,void 0,t),this.retouch?.track(void 0),this.facePaint?.reset(),this.resetSolidColorPaint(),this.resetWarheadMakeupPaint(),this.selection?.update();else{this.retouch?.track(e.positions),To(this.firstFaceSurfaces,e),dd(this.facePositions,e.positions),this.applyTrackedEyes(e);for(let t of this.motionRigs)t.faceSlot===0&&tc(t.object,new J().fromArray(this.core.faceScene(e.matrix,t.base.elements)));this.scriptPositions&&this.scriptPositions.apply(this.scriptPositions.bindings,new J().fromArray(this.core.faceScene(e.matrix,new J().elements)),t),this.objects.updateMatrixWorld(!0),this.selection?.update()}}applyTrackedImage(e,t){if(!this.cameraClipping)throw Error(`Tracked camera clipping is unavailable for this project.`);if(Ec({...t,orientation:0},t.camera,...this.viewportSize,this.cameraClipping),!Number.isInteger(t.width)||!Number.isInteger(t.height)||t.width>1920||t.height>1080||!(t.rgba instanceof Uint8Array)||t.rgba.length!==t.width*t.height*4)throw Error(`Invalid tracked image`);this.applyTrackedFace(e),this.liveImagery||=new Ic,this.liveImagery.setFrame(t.width,t.height,t.rgba),this.liveCamera={...t.camera},this.cameraView=!0,this.controls.enabled=!1,this.grid.visible=!1,this.updateRecordedCamera(),this.screenCanvas?.cameraImage(this.liveImagery.source),this.updateCameraMaterials(e,t.width,t.height,t.camera,this.liveImagery.source)}startScreenCamera(e){if(!this.screenCameraAvailable||!e.videoWidth||!e.videoHeight)throw Error(`Screen camera input is unavailable.`);this.resetMotion();let t=new Xe(e);t.colorSpace=ot;let n=new be;n.background=t,this.screenVideo={video:e,texture:t,scene:n},this.cameraView=!0,this.controls.enabled=!1,this.grid.visible=!1,e.addEventListener(`resize`,this.resizeScreenVideo),this.resizeScreenVideo(),this.reportMotion()}resizeScreenVideo=()=>{if(!this.screenVideo)return;let{video:e,texture:t}=this.screenVideo;if(!e.videoWidth||!e.videoHeight)return;let n=Ac(e.videoWidth,e.videoHeight,...this.viewportSize);t.repeat.set(...n.repeat),t.offset.set(...n.offset),t.updateMatrix(),this.screenCanvas?.cameraImage(t)};applySimulatorFrame(e,t,n,r,i){if(!Number.isFinite(i)||i<0)throw Error(`Simulator media time must be a finite nonnegative number.`);if(this.motionAllowed&&this.applyTrackedFace(e,i*1e3),this.simulatorTimeSeconds===void 0&&(this.particles?.reset(),this.particleSimulatorTimeSeconds=void 0,this.particleClock=performance.now()),this.simulatorTimeSeconds=i,!this.simulatorImage&&(this.simulatorImage=new ke(t),this.simulatorImage.colorSpace=ot,this.simulatorImage.generateMipmaps=!1,this.simulatorImage.minFilter=L,this.simulatorBackdrop=this.simulatorImage.clone(),!r&&this.focalDepth>0)){let e=this.focalDepth,r=new R({map:this.simulatorImage,transparent:!0,opacity:.48,depthWrite:!1,side:2,toneMapped:!1});this.cameraPlane=new V(new xe(t.width*e/n.fx,t.height*e/n.fy),r),this.cameraPlane.position.z=-e,this.cameraPlane.renderOrder=-1,this.scene.add(this.cameraPlane);let i=[[0,0],[t.width,0],[t.width,t.height],[0,t.height]].map(([t,r])=>[(t-n.cx)*e/n.fx,(n.cy-r)*e/n.fy,-e]),a=[];for(let e=0;e<4;e++)a.push(0,0,0,...i[e],...i[e],...i[(e+1)%4]);let o=new ze;o.setAttribute(`position`,new E(a,3)),this.cameraOutline=new S(o,new Ye({color:10263708,transparent:!0,opacity:.45,depthWrite:!1})),this.cameraOutline.visible=this.showEditorGizmos&&!this.cameraView,this.scene.add(this.cameraOutline)}this.simulatorImage.needsUpdate=!0,this.simulatorBackdrop.needsUpdate=!0,this.liveCamera=n,r&&(this.cameraView=!0,this.controls.enabled=!1,this.grid.visible=!1),this.cameraView?this.updateRecordedCamera():this.screenCanvas?.cameraImage(this.simulatorImage),this.motionAllowed&&this.updateCameraMaterials(e,t.width,t.height,n,this.simulatorImage)}updateCameraMaterials(e,t,n,r,i){if(e&&(this.extractions.size||this.solidColorPaint.length||this.warheadMakeupPaint.length)){let a=this.core.cameraProjection(Ec({width:t,height:n,orientation:0},r,t,n,this.cameraClipping)),o=new J().fromArray(a.perspective);if(this.extractions.size){for(let{bake:t,source:n}of this.extractions.values())this.rigSlot(n)===0&&t.render(this.renderer,e.positions,new J().multiplyMatrices(o,n.matrixWorld),a.video_texture_scale,i);this.bindExtractionTextures(!0),this.facePaint?.updateFrame(o,a.video_texture_scale,i,e=>this.extractions.get(e)?.bake.target.texture)}this.bindSolidColorPaint(o,a.video_texture_scale,i),this.bindWarheadMakeupPaint(o,a.video_texture_scale,i)}}applyTrackedEyes(e){for(let t of this.trackedEyes){let n=e?.eyes?.[t.side]??t.neutral,r=new J().fromArray(t.baseMatrix),i=e?.eyes?.rotation?.[t.side];if(i){let e=new _,t=new ie,n=new _;r.decompose(e,t,n),r.compose(e,new ie().fromArray(i),n)}for(let e=0;e<3;e++)r.elements[12+e]=n[e];t.object.matrix.copy(r),t.object.matrixWorldNeedsUpdate=!0}}resetMotion(){if(this.screenVideo&&=(this.screenVideo.video.removeEventListener(`resize`,this.resizeScreenVideo),this.screenVideo.scene.background=null,this.screenVideo.texture.dispose(),void 0),this.simulatorTimeSeconds=void 0,this.particleSimulatorTimeSeconds=void 0,this.particleClock=performance.now(),this.particles?.reset(),this.screenCanvas?.cameraImage(null),this.motionLoadRequest++,this.motionLoading=!1,this.facePaint?.reset(),this.resetSolidColorPaint(),this.resetWarheadMakeupPaint(),this.liveImagery?.dispose(),this.liveImagery=void 0,this.liveCamera=void 0,this.cameraPlane&&=(this.cameraPlane.removeFromParent(),this.cameraPlane.geometry.dispose(),this.cameraPlane.material.dispose(),void 0),this.cameraOutline&&=(this.cameraOutline.removeFromParent(),this.cameraOutline.geometry.dispose(),this.cameraOutline.material.dispose(),void 0),this.simulatorImage?.dispose(),this.simulatorImage=void 0,this.simulatorBackdrop?.dispose(),this.simulatorBackdrop=void 0,this.liveTracking||this.motionActive)for(let e of this.motionRigs)e.object.visible=e.visible;this.warpPositions=void 0,this.retouch?.track(void 0),this.liveTracking=!1,this.motionActive=!1,this.motionPlaying=!1,this.motionFrame=0,this.bindExtractionTextures(!1),this.orbitView();let e=new Set;for(let{mesh:t,neutral:n}of this.motionMeshes)t.geometry!==n&&(e.has(t.geometry)||(t.geometry.dispose(),e.add(t.geometry)),t.geometry=n);for(let e of this.motionRigs)nc(e.object),rc(e.object,e.base.elements);this.applyTrackedEyes(),this.objects.updateMatrixWorld(!0),this.select(this.selected),this.reportMotion()}rigSlot(e){for(let t=e;t;t=t.parent){let e=this.motionRigs.find(e=>e.object===t);if(e)return e.faceSlot}}advanceMotion(){if(!this.motionActive||!this.motionPlaying||!this.motionAllowed||!this.motion)return;let e=Math.floor((performance.now()-this.motionClock)*this.motion.fps/1e3)%this.motion.frames.length;e!==this.motionFrame&&(this.motionFrame=e,this.applyMotion(),this.reportMotion())}applyMotion(){if(!this.motionActive||!this.motion||!this.motionRig)return;let e=this.motion.frames[this.motionFrame];this.imagery?.setFrame(this.motionFrame),this.retouch?.track(e.positions),this.compiledWarp&&(this.warpPositions=e.positions),To(this.firstFaceSurfaces,e),dd(this.facePositions,e.positions);for(let t of this.motionRigs){if(t.object.visible=t.faceSlot===0&&t.visible,t.faceSlot!==0)continue;let n=this.core.faceScene(e.matrix,t.base.elements);tc(t.object,new J().fromArray(n))}if(this.scriptPositions&&this.scriptPositions.apply(this.scriptPositions.bindings,new J().fromArray(this.core.faceScene(e.matrix,new J().elements)),1e3*this.motionFrame/this.motion.fps),this.objects.updateMatrixWorld(!0),this.selection?.update(),this.imagery&&(this.extractions.size||this.solidColorPaint.length||this.warheadMakeupPaint.length)){let t=this.core.cameraProjection(Tc(this.motion,e,this.motion.capture.width,this.motion.capture.height,this.cameraClipping)),n=new J().fromArray(t.perspective);if(this.extractions.size){for(let{bake:r,source:i}of this.extractions.values())this.rigSlot(i)===0&&r.render(this.renderer,e.positions,new J().multiplyMatrices(n,i.matrixWorld),t.video_texture_scale,this.imagery.source);this.bindExtractionTextures(!0),this.facePaint?.updateFrame(n,t.video_texture_scale,this.imagery.source,e=>this.extractions.get(e)?.bake.target.texture)}this.bindSolidColorPaint(n,t.video_texture_scale,this.imagery.source),this.bindWarheadMakeupPaint(n,t.video_texture_scale,this.imagery.source)}this.updateRecordedCamera()}bindExtractionTextures(e){for(let{material:t,recovered:n,textureId:r,role:i}of this.extractionMaterials){let a=e?this.extractions.get(r).bake.target.texture:null;i===`diffuse`?(t.map!==a&&(t.map=a,t.needsUpdate=!0),n&&yl(n,a)):(t instanceof W||t instanceof Y)&&t.emissiveMap!==a&&(t.emissiveMap=a,t.needsUpdate=!0)}}recordFaceExtractionBindings(e,t,n,r){if(t.kind===`color_paint`)return;let i=this.materialBases.get(e)??e,a=this.materialPairs.get(i);for(let[e,o]of[[`diffuse`,t.diffuse_texture_id],[`emissive`,t.emissive_face_texture_id]]){if(!o?.startsWith(`image_sourced_texture_model:`))continue;let s=i instanceof R||i instanceof W||i instanceof Y,c=i instanceof W||i instanceof Y;!Rc(t)||!s||e===`emissive`&&!c||!this.extractions.has(o)||e===`diffuse`&&a&&a.userData.sparkDiffuseTextureId!==o?r.errors.push(`${n}: ${e} face texture binding is not supported by the recorded extraction adapter.`):this.extractionMaterials.some(t=>t.material===i&&t.role===e&&t.textureId===o)||this.extractionMaterials.push({material:i,recovered:e===`diffuse`?a:void 0,textureId:o,role:e})}}setPresentation(e){this.presentation=e,this.grid.visible=!e&&!this.cameraView,this.instructions.setPresentation(e)}setLighting(e){if(this.lightingDirty=!0,![`studio`,`source`,`recovered`].includes(e))throw Error(`Unknown lighting mode`);this.lighting=e,this.studioLights.visible=e===`studio`,this.scene.environment=e===`studio`?this.environment:null,this.sourceLights.visible=e!==`studio`,this.savedEnvironments?.setEnabled(e!==`studio`);let t=e===`recovered`&&!this.classicFailed;this.objects.traverse(e=>{if(e instanceof V){let n=e=>{let n=this.materialBases.get(e)??e;return t?this.materialPairs.get(n)??n:n};e.material=Array.isArray(e.material)?e.material.map(n):n(e.material)}})}setOrthographic(e){this.orbitView(),this.orthographic=e,this.lightingDirty=!0,this.renderFrame()}editorCamera(){if(!this.orthographic||this.cameraView||this.presentation)return this.camera;let e=this.orthographicCamera,t=Math.max(this.camera.near,this.camera.position.distanceTo(this.controls.target))*Math.tan(it.degToRad(this.camera.getEffectiveFOV()/2));return e.top=t,e.bottom=-t,e.right=t*this.camera.aspect,e.left=-e.right,e.near=this.camera.near,e.far=this.camera.far,e.position.copy(this.camera.position),e.quaternion.copy(this.camera.quaternion),e.updateProjectionMatrix(),e.updateMatrixWorld(),e}renderFrame(){let e=this.editorCamera();if(this.authoring&&this.authoring.gizmo.camera!==e&&(this.authoring.gizmo.camera=e),this.screenVideo){this.renderer.render(this.screenVideo.scene,this.camera),this.screenCanvas?.setView(!0),this.screenCanvas?.draw(this.renderer);return}if(this.lighting===`recovered`&&this.classic&&!this.classicFailed&&(!this.presentation||!this.liveTracking||this.lightingDirty)){this.lightingDirty=!1,this.objects.updateMatrixWorld(!0);try{this.recoveredLightState=this.classic.update(e,e=>{let t=this.nodeGroups.get(e);return t?{globalMatrix:t.matrixWorld.elements,visible:this.visible(t)}:void 0})}catch(e){this.recoveredLightState=void 0,this.classicFailed=!0,this.setLighting(this.lighting),this.renderStatus&&(this.renderStatus.errors.push(`Recovered lighting unavailable: `+(e instanceof Error?e.message:String(e))),this.onStatus({...this.renderStatus}))}}let t=this.tinselFaceDepth;if(this.screenCanvas?.setView(this.cameraView),!t){this.renderer.render(this.scene,e),this.cameraView&&this.screenCanvas?.draw(this.renderer);return}let n=new Set,r=t;for(;r;)n.add(r),r=r.parent;let i=[];this.scene.traverse(e=>{e!==this.scene&&e.visible&&!n.has(e)&&(i.push(e),e.visible=!1)});let a=t.material;t.material=this.tinselFaceDepthMaterial;let o=this.renderer.autoClear;this.renderer.autoClear=!1;try{this.renderer.clear(!0,!0,!1),this.renderer.render(this.scene,e),t.material=a;for(let e of i)e.visible=!0;this.renderer.clear(!0,!1,!1),this.renderer.render(this.scene,e)}finally{t.material=a;for(let e of i)e.visible=!0;this.renderer.autoClear=o}}visible(e){let t=e;for(;t;){if(!t.visible)return!1;t=t.parent}return!0}stepTransformAnimation(e){return!this.transformAnimation||!this.core?[]:(this.lastAnimationMs=e,this.transformAnimation.apply(this.nodeGroups,this.core,e))}stepMaskToWig(e){let t=this.stepTransformAnimation(e).find(e=>e.field===`position`);return t?{...t,position:t.value}:null}stepChandeliriumSpin(e){let t=this.stepTransformAnimation(e).filter(e=>e.field===`rotation`);return t.length?t.map(e=>({name:e.name,progress:e.progress,rotation:e.value})):null}stepParticles(e){if(this.particles&&!this.particleFailed)try{let t=this.editorCamera();this.objects.updateMatrixWorld(!0),t.updateMatrixWorld(!0);let n=new Map(Array.from(this.particleDraws.keys(),e=>[e,this.nodeGroups.get(e).matrixWorld.elements])),r=this.particles.step(Math.round(e*1e6),n);for(let e of r){let n=this.particleDraws.get(e.id),r=this.nodeGroups.get(e.id),i=t.matrixWorldInverse;e.worldSpace||(i=new J().multiplyMatrices(i,r.matrixWorld)),n.update(e,i.elements,t.projectionMatrix.elements,this.visible(r))}}catch(e){this.particleFailed=!0;for(let e of this.particleDraws.values())e.mesh.visible=!1;this.renderStatus&&(this.renderStatus.particleEmitters=0,this.renderStatus.errors.push(`Particle playback stopped: `+(e instanceof Error?e.message:String(e))),this.onStatus({...this.renderStatus}))}}clear(){this.simulatorTimeSeconds=void 0,this.particleSimulatorTimeSeconds=void 0,this.screenHandlesPinch&&this.renderer.domElement.style.setProperty(`touch-action`,`none`),this.gestureTransforms=void 0,this.screenCanvas?.dispose(),this.screenCanvas=void 0,this.authoring?.select(``),this.motionLoadRequest++,this.motionLoading=!1;for(let e of this.authoredFaces)e.dispose();this.authoredFaces.clear();for(let e of this.particleDraws.values())e.dispose();this.particleDraws.clear(),this.particles=void 0,this.particleFailed=!1,this.particleBindings.clear(),this.particleIdentity=``,this.particleDefinitionValues=``;for(let e of this.materialPairs.keys())e.dispose();this.objects.traverse(e=>{if(e instanceof V){let t=e=>this.materialBases.get(e)??e;e.material=Array.isArray(e.material)?e.material.map(t):t(e.material)}});let e=new Set(this.materialPairs.keys());this.classic?.dispose(),this.classic=void 0,this.materialPairs.clear(),this.materialBases.clear(),this.classicFailed=!1,this.recoveredLightState=void 0,this.renderStatus=void 0,this.savedEnvironments?.dispose(),this.savedEnvironments=void 0,this.retouch?.dispose(),this.retouch=void 0,this.compiledImages?.dispose(),this.compiledImages=void 0;for(let e of new Set(this.sourceFileTextures.values()))e.dispose();this.sourceFileTextures.clear();for(let e of new Set([...this.sourceFileNormalMaps.values()].map(e=>e.texture)))e.dispose();if(this.sourceFileNormalMaps.clear(),this.transformAnimation=void 0,this.animationClock=0,this.lastAnimationMs=void 0,this.tinselMaterials?.dispose(),this.tinselMaterials=void 0,this.compiledWarp){this.scene.background=null,this.compiledWarp.pass.dispose(),this.compiledWarp.mask.dispose();for(let e of this.compiledWarp.surfaces)e.shape.dispose();this.compiledWarp=void 0,this.warpPositions=void 0}this.scene.background&&this.tinselWarp&&(this.scene.background=null);for(let e of this.tinselWarpSurfaces)e.neutral!==e.mesh.geometry&&e.neutral.dispose();this.tinselWarp?.dispose(),this.tinselWarp=void 0,this.tinselWarpSurfaces=[],this.tinselFaceDepth=void 0,this.facePaint?.clear(),this.facePaint=void 0,this.solidColorPaint=[],this.resetWarheadMakeupPaint(),this.fallbackTexture?.dispose(),this.fallbackTexture=void 0,(this.liveTracking||this.simulatorImage||this.screenVideo)&&this.resetMotion(),this.compiledCameraCanvas=!1,this.warheadMakeupPaint=[],this.extractionMaterials=[];for(let{bake:e}of this.extractions.values())e.dispose();this.extractions.clear();let t=new Set;for(let{mesh:e,neutral:n}of this.motionMeshes)e.geometry!==n&&!t.has(e.geometry)&&(e.geometry.dispose(),t.add(e.geometry),n.userData.preservedAsset||n.dispose());this.motionMeshes=[],this.firstFaceSurfaces=[],this.motionRig=void 0,this.motionRigs=[],this.trackedEyes=[],this.motionAllowed=!1,this.motionUnavailableReasons=[],this.selection&&=(this.scene.remove(this.selection),this.selection.geometry.dispose(),this.selection.material.dispose(),void 0);let n=new Set;this.objects.traverse(e=>{e instanceof lt&&e.skeleton.dispose()}),this.objects.traverse(e=>{if(e instanceof V){e.geometry.userData.preservedAsset||e.geometry.dispose();for(let t of Array.isArray(e.material)?e.material:[e.material])n.add(t)}});for(let t of n)e.has(t)||t.dispose();this.objects.clear(),this.sourceLights.clear(),this.nodeGroups.clear(),this.sparkPointAttenuationPacked=void 0}bindSolidColorPaint(e,t,n){if(this.solidColorPaint.length&&e.elements.every(Number.isFinite)&&t.length===2&&t.every(Number.isFinite))for(let r of this.solidColorPaint)r.uniforms.paintVideoProjection.value.copy(e),r.uniforms.paintVideoScale.value.fromArray(t),r.uniforms.paintCameraTexture.value=n,r.uniforms.paintActive.value=!0}resetSolidColorPaint(){for(let e of this.solidColorPaint)e.uniforms.paintCameraTexture.value=null,e.uniforms.paintActive.value=!1}bindWarheadMakeupPaint(e,t,n){if(e.elements.every(Number.isFinite)&&t.length===2&&t.every(Number.isFinite))for(let r of this.warheadMakeupPaint)r.uniforms.paintVideoProjection.value.copy(e),r.uniforms.paintVideoScale.value.fromArray(t),r.uniforms.paintCameraTexture.value=n,r.uniforms.paintActive.value=!0}resetWarheadMakeupPaint(){for(let e of this.warheadMakeupPaint)e.uniforms.paintCameraTexture.value=null,e.uniforms.paintActive.value=!1}material(e,t,n){if(e.omitted_features.includes(`compiledColorPaintSolid`)||e.omitted_features.includes(`compiledColorPaintFile`)){let n=e.image_textures?.diffuse?.texture_id,r=n?this.compiledImages?.paintSampler(n):void 0,i=ad(this.core,e,r,t.hasAttribute(`paintBasePosition`));return this.solidColorPaint.push(i),i}if(e.kind===`color_paint`){if(!this.facePaint)throw Error(`Recovered color-paint bindings are unavailable.`);return this.facePaint.create(e,t)}let r=n&&e.kind===`phong`?e.opacity:e.opacity*e.color[3],i=co(e.blend_mode,!0),a=n?.textures??this.sourceFileTextures,o=a.get(e.source_node_id)??(e.diffuse_texture_id?a.get(e.diffuse_texture_id):void 0);e.diffuse_texture_id&&e.blend_mode===`alpha`&&!o&&(i.transparent=!1);let s={color:Pd(e.color,e.color_encoding),opacity:r,...i,side:e.double_sided||e.cull_mode===`none`?2:+(e.cull_mode===`front`),depthTest:e.depth_test,depthWrite:e.depth_write,alphaTest:e.alpha_test},c={...s,emissive:Pd(e.emissive,e.color_encoding),emissiveIntensity:e.emissive_strength},l;if(e.kind===`pbr`){let r=new Y({...c,metalness:e.metallic,roughness:e.roughness,vertexColors:Hc(e.vertex_color_enabled,t.hasAttribute(`color`))});n||this.savedEnvironments?.apply(r,e.source_node_id),l=r}else l=e.kind===`unlit`?new R(s):new W({...c,shininess:e.shininess,specular:Pd(e.specular_color??[0,0,0,1],e.color_encoding)});e.omitted_features.includes(`blockEyeOccluderDepth`)&&(l.colorWrite=!1);try{if(Object.keys(e.image_textures??{}).length){if(!this.compiledImages)throw Error(`Packaged image resources are unavailable`);this.compiledImages.apply(e,t,l)}let r=o;if(r&&t.hasAttribute(`uv`)&&`map`in l){let t=l;t.map=r;let n=e.diffuse_texture_id&&a.get(zl(e.diffuse_texture_id));n&&t instanceof R&&Et(t,n)}let i=a.get(Rl(e.source_node_id));i&&t.hasAttribute(`uv`)&&`emissiveMap`in l&&(l.emissiveMap=i);let s=(n?.normals??this.sourceFileNormalMaps).get(e.source_node_id);if(s&&l instanceof Y&&t.hasAttribute(`uv`)&&(l.normalMap=s.texture,l.normalScale.setScalar(s.scale),l.needsUpdate=!0),e.omitted_features.includes(`blockEyeColorSdfDiffuse`)&&t.hasAttribute(`uv`)&&`map`in l){let t=e.diffuse_texture_id?.startsWith(`eyecolor-sdf:`)?e.diffuse_texture_id.slice(13):void 0,n=t?Nu(t):void 0;if(n){let e=new Uint8Array(n.rgba),t=new u(e,n.size,n.size,j);t.colorSpace=ot,t.needsUpdate=!0,t.flipY=!1;let r=l;r.map=t,r.color=new G(1,1,1),r.needsUpdate=!0}}}catch(e){throw l.dispose(),e}this.sparkPointAttenuationPacked&&(l instanceof Y||l instanceof W)&&Ol(l,this.sparkPointAttenuationPacked);let d=!!e.diffuse_texture_id&&this.extractions.has(e.diffuse_texture_id);if(!n&&this.classic&&!Object.keys(e.image_textures??{}).length&&!d)try{let n=this.classic.create(e,t,void 0,o,this.sourceFileTextures.get(Rl(e.source_node_id)));if(n&&(this.materialPairs.set(l,n),this.materialBases.set(n,l),this.lighting===`recovered`&&!this.classicFailed))return n}catch(t){this.renderStatus?.errors.push(`${e.name}: ${t instanceof Error?t.message:String(t)}`)}return l}select(e){this.selected=e;let t=this.nodeGroups.get(e);this.authoring?.select(e,this.cameraView||this.motionRigs.some(e=>e.object===t)||this.trackedEyes.some(e=>e.object===t)?void 0:t),this.selection&&=(this.scene.remove(this.selection),this.selection.geometry.dispose(),this.selection.material.dispose(),void 0);let n=this.nodeGroups.get(e);n&&(new _e().setFromObject(n).isEmpty()||(this.selection=new $e(n,14024602),this.selection.visible=this.showEditorGizmos,this.scene.add(this.selection)))}setEditorGizmos(e){this.showEditorGizmos=e,this.cameraOutline&&(this.cameraOutline.visible=e&&!this.cameraView);let t=this.nodeGroups.get(this.selected);this.selection&&(this.selection.visible=e&&!!t&&this.visible(t))}setPickerSelection(e,t){for(let n of e){let e=this.nodeGroups.get(n.nodeId);e&&(e.visible=n.index===t)}}setViewDirection(e){let t={Left:[-1,0,0],Right:[1,0,0],Front:[0,0,1],Back:[0,0,-1],Top:[0,1,0],Bottom:[0,-1,0]}[e];if(!t)return;this.orbitView();let n=Math.max(this.controls.target.distanceTo(this.camera.position),this.camera.near*2);this.camera.position.set(...t).multiplyScalar(n).add(this.controls.target),this.controls.update()}frame(e=!1){this.orbitView();let t=new _e,n=e?this.nodeGroups.get(this.selected):this.objects;if(!n||(n.updateWorldMatrix(!0,!0),n.traverse(e=>{e instanceof V&&this.visible(e)&&t.union(new _e().setFromObject(e))}),t.isEmpty()))return;let r=t.getCenter(new _),i=Math.max(t.getSize(new _).length()/2,.01),a=i/Math.sin(it.degToRad(this.camera.fov/2))/Math.min(1,this.camera.aspect)*1.12;this.camera.position.copy(r).add(new _(.38,.22,1).normalize().multiplyScalar(a)),this.controls.target.copy(r),this.camera.near=Math.max(1e-4,a/1e3),this.camera.far=Math.max(100,a*100),this.camera.updateProjectionMatrix(),this.controls.update(),this.grid.position.set(r.x,t.min.y-i*.02,r.z),this.grid.scale.setScalar(Math.max(i/5,.005))}frameFaces(){this.orbitView();let e=new _e;if(this.objects.updateWorldMatrix(!0,!0),this.objects.traverse(t=>{t instanceof V&&t.userData.neutralFace&&this.visible(t)&&e.union(new _e().setFromObject(t))}),e.isEmpty())return;let t=e.getCenter(new _),n=e.getSize(new _),r=Math.max(n.y,n.x/this.camera.aspect)/2/Math.tan(it.degToRad(this.camera.fov/2))*1.3+n.z/2;this.camera.position.set(t.x,t.y,t.z+r),this.controls.target.copy(t),this.camera.near=1e-4,this.camera.updateProjectionMatrix(),this.controls.update()}async update(t,n){if(this.instructions.load(t),this.particles&&!this.particleFailed&&!this.renderStatus?.loading&&this.particleIdentity===Ld(t))try{let e=t.nodes.filter(e=>this.particleBindings.has(e.id)).map(e=>Jo(e,this.particleBindings.get(e.id))),r=JSON.stringify(e);if(r!==this.particleDefinitionValues){this.particles.applyDefinitions(e),this.particleDefinitionValues=r,this.select(n);return}}catch{}this.framedSource!==t.source_sha256&&this.motionActive&&this.resetMotion();let r=++this.generation;this.clear(),this.selected=n,this.reportMotion();let i={loading:!1,meshes:0,triangles:0,requested:t.preview.mesh_instances,errors:[],dynamicFaces:t.preview.dynamic_face_meshes,neutralFaces:0,extractionFaces:0,environmentMaterials:0,recoveredMaterials:0,sourceLights:0,particleEmitters:0};this.renderStatus=i;let a=t.preview.compiled_document,o=a?t.compiled_scenes?.[a]:void 0;if(o?.textures.some(e=>e.model===`cameraTexture`)){let e=new Set(o.objects.filter(e=>e.model===`canvas`).map(e=>e.base.identifier));this.compiledCameraCanvas=o.objects.some(t=>t.model===`image`&&t.parent_identifier!==null&&e.has(t.parent_identifier))}let s=Il(t),c=Ql(t,s);this.core&&i.errors.push(...Xu(this.core,t));let l=Id(t);if(i.requested=t.preview.mesh_instances,$u(t),nd(t),Object.values(t.preview.materials).some(e=>e.kind===`color_paint`))try{this.facePaint=new _d(t,this.core)}catch(e){i.errors.push(e instanceof Error?e.message:String(e))}let u=a?t.preview.notes.map(e=>e===`Compiled renderingOrder is retained; native draw ordering is not implemented`?`Saved layer group order and object renderingOrder are mapped separately; native cross-queue transparency behavior and dynamic changes remain unverified.`:e.replace(`layer/render order`,`dynamic layer changes and native render-pass ordering`)):[];this.cameraClipping=void 0,this.cameraKey=``;let d=t.preview.nodes.find(e=>e.model.toLowerCase()===`focaldistance`);this.focalDepth=d?-d.transform.position[2]:0;try{this.cameraClipping=wc(t)}catch(e){i.errors.push(e instanceof Error?e.message:String(e))}if(a){if(c.length||Object.values(t.preview.materials).some(e=>Object.keys(e.image_textures??{}).length)){i.loading=!0,this.onStatus({...i});try{let e=await kt.load(t,this.core,c.map(e=>e.texture));if(r!==this.generation){e.dispose();return}this.compiledImages=e,i.errors.push(...e.issues)}catch(e){if(r!==this.generation)return;i.errors.push(`Compiled images unavailable: `+String(e))}}try{let e=await Wl(t,this.core);if(r!==this.generation){for(let t of e.values())t.dispose();return}this.sourceFileTextures=e}catch(e){if(r!==this.generation)return;i.errors.push(`Packaged source images unavailable: `+(e instanceof Error?e.message:String(e)))}try{let e=new Fl(t,this.core,!0);this.classic=e,this.savedEnvironments=e.environments,e.environments.setEnabled(this.lighting!==`studio`),i.environmentMaterials=e.environments.size,i.errors[0]=e.profile.pbrOnly?`Compiled preview offers the recovered classic PBR shader for admitted material nodes. Unsupported material inputs, dynamic layer changes, other project features, environment details and whole-effect appearance remain unverified.`:`Compiled preview offers recovered classic/default shaders and archived environment textures. Native output context, environment orientation/mips, dynamic layer changes, scripts and whole-effect appearance remain unverified.`}catch(e){i.errors.push(`Recovered compiled lighting unavailable: `+(e instanceof Error?e.message:String(e)));try{let e=il.loadCompiled(t,this.core);this.savedEnvironments=e,e.setEnabled(this.lighting!==`studio`),i.environmentMaterials=e.size,i.errors.push(...e.issues),e.size&&i.errors.push(`Compiled host environment textures bound without recovered SDK178 classic shaders. Native orientation/mips and whole-effect appearance remain unverified.`)}catch(e){i.errors.push(`Compiled environments unavailable: `+(e instanceof Error?e.message:String(e)))}}}else{if(t.package&&Object.values(t.preview.materials).some(e=>e.diffuse_texture_id?.startsWith(`texture:`)||e.diffuse_texture_id?.startsWith(`dependent_texture_model:`)||e.omitted_features.includes(`isBaseColorTextureIdentifierEnabled`)||e.omitted_features.includes(`isEmissiveTextureIdentifierEnabled`))){i.loading=!0,this.onStatus({...i});try{let e=await Hl(t,this.core,i.errors);if(r!==this.generation){for(let t of new Set(e.values()))t.dispose();return}this.sourceFileTextures=e}catch(e){if(r!==this.generation)return;i.errors.push(`Packaged images unavailable: `+(e instanceof Error?e.message:String(e)))}}try{let e=await Ul(t,this.core,i.errors);if(r!==this.generation){for(let t of new Set([...e.values()].map(e=>e.texture)))t.dispose();return}this.sourceFileNormalMaps=e}catch(e){if(r!==this.generation)return;i.errors.push(`Packaged normal maps unavailable: `+(e instanceof Error?e.message:String(e)))}let e=await ro(t);if(r!==this.generation){e?.texture.dispose(),e?.normalMap?.dispose();return}if(e&&(this.sourceFileTextures.set(e.material,e.texture),e.normalMap&&this.sourceFileNormalMaps.set(e.material,{texture:e.normalMap,scale:e.normalScale})),Object.values(t.preview.materials).some(e=>e.kind===`pbr`&&e.omitted_features.includes(`environmentEnabled`))){i.loading=!0,this.onStatus({...i});try{let e=await il.load(t,this.core);if(r!==this.generation){e.dispose();return}this.savedEnvironments=e,e.setEnabled(this.lighting!==`studio`),wl.supports(t)&&(this.classic=wl.borrow(t,this.core,!0,e)),i.environmentMaterials=e.size,i.errors.push(...e.issues)}catch(e){if(r!==this.generation)return;i.errors.push(e instanceof Error?e.message:String(e))}}}for(let e of t.nodes){if(e.model!==`revival.cube`)continue;let t=JSON.parse(e.properties_json),n=(e,t)=>typeof e==`number`&&Number.isFinite(e)?e:t,r=new V(new Ue(1,1,1),new Y({color:typeof t.color==`string`?t.color:`#b8ff65`,roughness:.3,metalness:.18}));r.position.set(n(t.position?.x,0),n(t.position?.y,.5),n(t.position?.z,0)),r.rotation.set(n(t.rotation?.x,0),n(t.rotation?.y,0),n(t.rotation?.z,0)),r.scale.set(n(t.scale?.x,1),n(t.scale?.y,1),n(t.scale?.z,1)),r.userData.sourceId=e.id,this.objects.add(r),this.nodeGroups.set(e.id,r),i.meshes++,i.triangles+=12}let p=t.preview.nodes.some(e=>e.name===`eyeball_left`||e.name===`eyeball_right`),m,h=t.preview.compiled_document?t.compiled_scenes?.[t.preview.compiled_document]:void 0;if(p&&this.faces&&h?.scripting_world_unit===`m`)try{if(m=await this.faces.eyeCenters(),r!==this.generation)return}catch(e){if(r!==this.generation)return;i.errors.push(`Eye openings unavailable: `+(e instanceof Error?e.message:String(e)))}let g=!1;for(let e of t.preview.nodes){let t=e.model===`joint`?new Fe:new T;if(t.name=e.name,t.userData.sourceId=e.id,t.visible=e.visible&&!l.hiddenNodes.has(e.id),t.renderOrder=l.layerByNode.get(e.id)??0,rc(t,e.local_matrix),m&&(e.name===`eyeball_left`||e.name===`eyeball_right`)){let n=t.matrix.elements;if(n[12]===0&&n[13]===0&&n[14]===0){let r=e.name===`eyeball_left`?m.left:m.right;n[12]=r.x,n[13]=r.y,n[14]=r.z,this.trackedEyes.push({object:t,side:e.name===`eyeball_left`?`left`:`right`,neutral:[r.x,r.y,r.z],baseMatrix:t.matrix.toArray()}),g=!0}}this.nodeGroups.set(e.id,t)}g&&i.errors.push(`Inline eyeballs use original neutral fallback and recovered live center tracking. Iris position and eye rotation remain unresolved.`);for(let e of t.preview.nodes){let t=this.nodeGroups.get(e.id);(e.parent?this.nodeGroups.get(e.parent):this.objects)?.add(t)}if(this.facePositions=ud(t,this.nodeGroups),this.scriptPositions=void 0,this.core&&!a&&t.nodes.some(e=>e.model===`script_patch_read_variable_model`)){let n=await e(()=>import(`./script-vector-patches-d1q2ooox.js`),__vite__mapDeps([11,12,10,13]));if(r!==this.generation)return;let a=n.scriptVectorPatches(t,this.core,this.nodeGroups,i.errors);a.length&&(this.scriptPositions={bindings:a,apply:n.applyScriptVectors})}if(!a&&this.core&&(this.gestureTransforms=new Sc(bc(t,this.core),this.nodeGroups,this.core),this.gestureTransforms.active&&(this.gestureClockStart=performance.now(),this.gestureTransforms.restart(),this.gestureTransforms.handlesGesture&&this.renderer.domElement.style.setProperty(`touch-action`,`none`,`important`))),t.preview.nodes.some(e=>e.model===`rectangle_model`||a&&e.model===`image`)){if(this.screenCanvas=new Wa(t,this.nodeGroups,this.core,this.sourceFileTextures),await this.screenCanvas.ready,r!==this.generation)return;if(this.screenCanvas.setSize(...this.viewportSize),this.screenCanvas.handlesPinch&&this.renderer.domElement.style.setProperty(`touch-action`,`none`,`important`),i.meshes+=this.screenCanvas.count,i.triangles+=2*this.screenCanvas.count,o&&this.screenCanvas.count>0){let e=this.screenCanvas.count===o.objects.filter(e=>e.model===`image`).length;i.errors=i.errors.flatMap(t=>t===`Compiled components contents retained; execution remains unresolved`?[`Additional compiled patch outputs have partial support.`]:e&&[`canvas`,`image`].some(e=>t===`Model-specific execution is unresolved: `+e+`; common scene fields are inspected only`)?[]:[t])}i.errors.push(...this.screenCanvas.issues)}this.objects.updateMatrixWorld(!0),this.transformAnimation=Md.load(t)??void 0,this.animationClock=performance.now(),this.stepTransformAnimation(0);let v=t.preview.nodes.filter(e=>e.model===`facetracker`),y=o?void 0:ou(t,v),b=!!y;(y||o)&&(this.motionRigs=v.map(e=>{let t=this.nodeGroups.get(e.id);return{object:t,base:t.matrix.clone(),visible:t.visible,faceSlot:y?.get(e.id)??0}}),this.motionRig=this.motionRigs.find(e=>e.faceSlot===0)?.object);let x=new Set,S=0;for(let e of t.preview.nodes){let t=e.light;if(!t)continue;S++;let n=this.nodeGroups.get(e.id);if(t.kind===`ambient`)this.sourceLights.add(new Ve(Pd(t.color),t.intensity));else if(t.kind===`point`){let r=new ft(Pd(t.color),t.intensity,0,0);n.getWorldPosition(r.position),r.userData.sourceId=e.id,r.userData.intensitySource=`preview`,r.userData.sparkAttenuationNote=`three-decay-disabled`,this.sourceLights.add(r),x.add(e.id)}else{let e=new f(Pd(t.color),t.intensity);n.getWorldPosition(e.position);let r=new _(0,0,-1).applyQuaternion(n.getWorldQuaternion(new ie));e.target.position.copy(e.position).add(r),this.sourceLights.add(e,e.target)}}i.sourceLights=S;try{let e=Pl.load(t);i.errors.push(...e.issues,...e.notes);for(let t of e.lights){if(x.has(t.previewNodeId))continue;let n=this.nodeGroups.get(t.previewNodeId);if(!n){i.errors.push(`${t.name}: preview group missing for host point light`);continue}let r=new ft(Pd(t.color),t.intensity,0,0);n.getWorldPosition(r.position),r.userData.sourceId=t.previewNodeId,r.userData.intensitySource=t.intensitySource,r.userData.sparkAttenuation=t.attenuation,r.userData.sparkPackedAttenuation=t.packedAttenuation,r.userData.sparkAttenuationNote=e.sharedPackedAttenuation?`spark-light-inputs-shared`:`three-decay-disabled`,this.sourceLights.add(r),i.sourceLights++}e.sharedPackedAttenuation&&(this.sparkPointAttenuationPacked=new _(e.sharedPackedAttenuation[0],e.sharedPackedAttenuation[1],e.sharedPackedAttenuation[2]),i.errors.push(`Host Spark point attenuation: shared packed [${e.sharedPackedAttenuation.join(`,`)}] queued for MeshStandard/Phong materials (locate-prayer-attenuation-decay 1/(c+l*d+(sqrt(q)*d)^2)).`))}catch(e){i.errors.push(`Host point-light staging unavailable: `+(e instanceof Error?e.message:String(e)))}this.setLighting(this.lighting);let C=Co(t),w=ya(t,i.errors),D=o?.objects.filter(e=>e.base.render_pass===`preProcessorWarp`&&!e.base.hidden&&e.face?.halo===`on`)??[],O=[],k;if(D.length)try{if(k=xa(t,this.core),k)for(let e of D){if(!e.face||e.face.face_id_decimal!==`0`)throw Error(`Unsupported tracked face index`);let n=a+`#`+e.pointer,r=t.nodes.find(e=>e.id===n),i=o.materials.filter(t=>t.identifier===e.base.material_identifier);if(!r||i.length!==1)throw Error(`Missing or ambiguous face warp binding`);O.push({id:n,targets:va(t,r),materialPointer:i[0].pointer,eyes:e.face.eyes,mouth:e.face.mouth})}}catch(e){O.length=0,i.errors.push(`Compiled face warp unavailable: `+String(e))}let A=[...new Set([...w.values(),...O.map(e=>e.targets)].flat().map(e=>e.locator))],j=new Set;if(a&&o)for(let e of o.objects)e.face&&e.base.render_pass!==`mainScene`&&j.add(`${a}#${e.pointer}`);else if(!a){for(let e of s.keys())j.add(e);[...s.values()].includes(`preProcessorWarp`)&&i.errors.push(`Authored preProcessorWarp is retained separately. Its Scene compositor is pending.`)}let ee=new Set,te=new Map;if(a){for(let e of t.nodes.filter(e=>e.model===`layer`&&e.document===a)){let t=JSON.parse(e.properties_json);!t.hidden&&typeof t.identifier==`string`&&Number.isSafeInteger(t.renderingOrder)&&te.set(t.identifier,t.renderingOrder)}let e=(o?.objects??[]).filter(e=>[`mesh`,`facehigh`,`plane`].includes(e.model)&&!e.base.hidden&&e.base.render_pass===`mainScene`).map(e=>te.get(e.base.layer_identifier)).filter(e=>e!==void 0);for(let[t,n]of te)e.some(e=>e>n)&&ee.add(t)}let ne=t.preview.nodes.filter(e=>e.face&&!j.has(e.id));w.size&&(i.dynamicFaces=ne.length);let N=C?ne.filter(e=>!e.face.draw_halo):ne;N.length!==ne.length&&i.errors.push(`The authored halo-on retouch surface is pending.`);let P=ma(t),re=N.filter(e=>e.face.resolution===`high`&&e.face.distortion_mode===`vertex`&&!e.face.draw_halo),ae=!!o||P||C||xo(t)||t.versions.includes(178)||re.length>0,oe=o||P||C||t.versions.includes(178)?N:re;for(let e of N)oe.includes(e)||i.errors.push(e.name+`: unsupported authored face topology or distortion.`);xo(t)&&i.errors.push(`Partial v150 geometry with recovered v181 tracking. Original textures, retouching, visual patches and whole-filter appearance remain unfinished.`);let se=t.preview.nodes.filter(e=>e.model===`emitter`).length;if(N.length&&!ae&&i.errors.push(`Legacy face topology, distortion and retouching are preserved but not rendered. Tracking is unavailable for this project profile.`),N.length&&ae||O.length){i.loading=!0,this.onStatus({...i});let e;if(P||w.size||O.length){try{e=await this.library.bind(t,A)}catch(e){if(r!==this.generation)return;i.errors.push(e instanceof Error?e.message:String(e))}if(r!==this.generation)return}if(P){i.errors.push(`Tinsel uses recovered v181 face deformation and fallback materials, plus original compiled textures. Original v150 tracking, texture upload orientation, lighting, retouching and full appearance remain unverified.`);try{let e=await jo.load(t);if(r!==this.generation){e.dispose();return}this.tinselMaterials=e}catch(e){if(r!==this.generation)return;i.errors.push(e instanceof Error?e.message:String(e))}}let n=new Set(t.preview.nodes.flatMap(e=>e.material_ids.flatMap(e=>{let n=t.preview.materials[e];return[n?.diffuse_texture_id,n?.emissive_face_texture_id].filter(e=>!!e?.startsWith(`image_sourced_texture_model:`))})));for(let e of n)try{let n=Lc(t,e),{mouth_mode:i,eyes_mode:a,draw_halo:o}=N.find(e=>e.id===n).face,s=await this.faces.neutral({mouth_mode:i,eyes_mode:a,draw_halo:o});if(r!==this.generation)return;this.extractions.set(e,{bake:new Vc(s.geometry),source:this.nodeGroups.get(n)})}catch(e){i.errors.push(e instanceof Error?e.message:String(e))}let s=[];for(let n of oe)try{if(!n.face.material_enabled||!n.material_ids.length){let e=t.nodes.find(e=>e.id===n.id);if(o||!t.versions.includes(171)||!e||JSON.parse(e.properties_json).materialIdentifier||n.face.extracted_texture_ids.length){i.extractionFaces++;continue}let{mouth_mode:a,eyes_mode:s,draw_halo:c}=n.face,u=await this.faces.neutral({mouth_mode:a,eyes_mode:s,draw_halo:c});if(r!==this.generation)return;let d=Pa(this.fallbackTexture??=Na(),u.geometry.hasAttribute(`uv`)),f=new V(u.geometry,d);f.userData.sourceId=n.id,f.userData.neutralFace=!0,f.renderOrder=(l.objectOrders.get(n.id)??0)*Fd+N.indexOf(n),this.nodeGroups.get(n.id).add(f),this.motionMeshes.push({mesh:f,neutral:u.geometry}),i.neutralFaces++,i.meshes++,i.triangles+=u.triangles;continue}if(n.face.resolution!==`high`)throw Error(`This face resolution is not yet available.`);if(n.material_ids.length!==1)throw Error(`Expected one face material binding.`);let c=t.preview.materials[n.material_ids[0]];if(!c)throw Error(`Face material binding is unresolved.`);let u=null;if(P){if(!e)throw Error(`No verified authored face asset bundle.`);if(n.face.distortion_mode!==`vertex`||n.face.draw_halo)throw Error(`Only verified vertex deformation with halo disabled is supported.`);let r=t.nodes.find(e=>e.id===c.source_node_id);if(!r)throw Error(`Original face material is missing.`);let i=JSON.parse(r.properties_json);if(Object.keys(i).filter(e=>/^is.+TextureIdentifierEnabled$/.test(e)&&i[e]===!0).map(e=>e.slice(2,-17)).filter(e=>i[e[0].toLowerCase()+e.slice(1)+`Name`]).length&&!this.tinselMaterials)throw Error(`Verified Tinsel face texture resources are unavailable.`);u=this.tinselMaterials?.prepare(t,c)??null}let{mouth_mode:d,eyes_mode:f,draw_halo:p}=n.face,m=await this.faces.neutral({mouth_mode:d,eyes_mode:f,draw_halo:p});if(r!==this.generation)return;let h=m.geometry,g,_;if(P||w.has(n.id)){if(!e)throw Error(`Face target assets unavailable.`);let i=await ba.load(this.core,t,n.id,m.geometry,e,w.get(n.id));if(r!==this.generation){i.dispose();return}this.authoredFaces.add(i),g=e=>i.apply(e),_=Array.from(m.geometry.getAttribute(`position`).array);let a=g(_);h=m.geometry.clone(),h.userData={...m.geometry.userData,preservedAsset:!1},c.omitted_features.includes(`compiledColorPaintFile`)&&h.setAttribute(`paintBasePosition`,m.geometry.getAttribute(`position`).clone()),h.setAttribute(`position`,new E(a,3)),h.computeBoundingBox(),h.computeBoundingSphere()}let v;try{v=this.material(c,h);try{P&&this.tinselMaterials?.apply(t,c,v,u)}catch(e){throw v.dispose(),e}}catch(e){throw h!==m.geometry&&h.dispose(),e}let y=new V(h,v);y.userData.sourceId=n.id,y.userData.neutralFace=!0;let b=o?.objects.find(e=>a+`#`+e.pointer===n.id);if(b&&ee.has(b.base.layer_identifier)&&c.blend_mode===`alpha`&&c.opacity===0&&c.depth_test&&c.depth_write){let e=this.materialBases.get(v)??v;for(let t of[e,this.materialPairs.get(e)])t&&(t.colorWrite=!1,t.transparent=!1,t.blending=0);y.userData.sparkEarlierDepth=!0}P&&n.name===`faceMesh2`&&v.depthWrite!==!1&&v.depthTest!==!1&&(this.tinselFaceDepth=y);let x=N.filter(e=>e.parent===n.parent&&e.face.material_enabled&&e.material_ids.length).indexOf(n);if(y.renderOrder=(l.objectOrders.get(n.id)??0)*Fd+(x>=0?x:0),x>=0&&(y.userData.sparkFaceSiblingOrder=x),this.recordFaceExtractionBindings(v,c,n.name,i),this.nodeGroups.get(n.id).add(y),i.neutralFaces++,i.meshes++,i.triangles+=m.triangles,this.motionMeshes.push({mesh:y,neutral:h,deform:g}),n.name===`facemeshMakeup`){let e=await yo(t,n.name,this.core);if(r!==this.generation){e?.dispose();return}if(e){this.warheadMakeupPaint.push(e),v.colorWrite=!1,v.depthWrite=!1;let t=new V(h,e);t.name=`Warhead authored makeup`,t.renderOrder=y.renderOrder+1,y.add(t),this.motionMeshes.push({mesh:t,neutral:h,deform:g})}}if(P){let e=t.nodes.find(e=>{if(e.name!==n.name)return!1;try{return JSON.parse(e.properties_json).modelName===`facehigh`}catch{return!1}});if(e&&Bo(JSON.parse(e.properties_json))){let e=1293,t=h.getAttribute(`position`),r=h.getAttribute(`uv`),i=h.getIndex();if(!r||r.itemSize!==2||!i||t.count<e||r.count<e)throw Error(`Warp producer is missing tracked face UVs.`);if(!_)throw Error(`Warp producer is missing its template.`);if(!g)throw Error(`Warp producer is missing deformation.`);let a=g(_.slice(0,e*3));if(a.length!==e*3)throw Error(`Warp producer rest pose is not the tracked face.`);let o=new ze;o.setAttribute(`position`,new E(a,3)),o.setAttribute(`uv`,new E(Array.from(r.array).slice(0,e*2),2));let c=[],l=i.array;for(let t=0;t<l.length;t+=3){let n=l[t],r=l[t+1],i=l[t+2];n<e&&r<e&&i<e&&c.push(n,r,i)}if(!c.length)throw o.dispose(),Error(`Warp producer has no tracked triangles.`);o.setIndex(c),s.push({name:n.name,mesh:y,neutral:o,base:a.slice()})}}}catch(e){if(r!==this.generation)return;i.errors.push(`${n.name}: ${e instanceof Error?e.message:String(e)}`)}if(k&&O.length&&e){let n=[],a=[],o;try{for(let i of O){let s=await Sa(t,this.core,i.materialPointer,k);if(!o)o=s;else{let e=s.userData.sparkCompiledWarpMask.sha256===o.userData.sparkCompiledWarpMask.sha256;if(s.dispose(),!e)throw Error(`Distinct masks in a shared warp pass`)}if(r!==this.generation)return;let c=this.nodeGroups.get(i.id);if(!c)throw Error(`Missing face warp scene transform`);let{geometry:l}=await this.faces.neutral({mouth_mode:i.mouth,eyes_mode:i.eyes,draw_halo:!0}),u=await ba.load(this.core,t,i.id,l,e,i.targets);if(n.push({shape:u,group:c,tail:Array.from(l.getAttribute(`position`).array).slice(3879)}),a.push(l),r!==this.generation)return}if(!o)throw Error(`Face warp mask unavailable`);this.compiledWarp={pass:new da(a,o),mask:o,surfaces:n.splice(0)},o=void 0}catch(e){if(r!==this.generation)return;i.errors.push(`Compiled face warp unavailable: `+String(e))}finally{for(let e of n)e.shape.dispose();o?.dispose()}}if(P&&s.length){let e=[`faceMesh2`,`faceMesh3`,`faceMesh4`,`faceMesh0`];s.sort((t,n)=>e.indexOf(t.name)-e.indexOf(n.name));try{let e=s.map(e=>({name:e.name,geometry:e.neutral})),n=await Vo.load(t,e);if(r!==this.generation){n.dispose();return}this.tinselWarp=n,this.tinselWarpSurfaces=s,i.errors.push(`Tinsel WarpPreProcessor ImageWarp composites the camera (inputImage) through the multi-surface pass-2 facehighs. Those meshes stay visible. This is not a camera-skin underlay.`)}catch(e){if(r!==this.generation)return;i.errors.push(`Tinsel camera warp unavailable: `+(e instanceof Error?e.message:String(e)))}}}if(!a){let e=t.preview.nodes.filter(e=>e.model===`plane`&&!e.asset_locator);if(e.length){let n=new Map(t.nodes.filter(e=>e.model===`plane`).map(e=>[e.id,e])),{geometry:r,triangles:a}=this.library.defaultPlane();for(let o of e){let e=n.get(o.id);if(!e)continue;let s=JSON.parse(e.properties_json),c=s.textureWidth??.1,u=s.textureHeight??.1,d=t.preview.materials[s.materialIdentifier],f=!s.materialIdentifier&&s.isMaterialIdentifierEnabled!==!0&&(s.renderPass===2||s.renderPass===`main_scene`)&&!s.renderPassIdentifiers?.length&&!s.deformationPrefabIdentifier;if(!Number.isFinite(c)||!Number.isFinite(u)||c<=0||u<=0||!f&&(!s.isMaterialIdentifierEnabled||!d))i.errors.push(o.name+`: source plane size or material binding is unresolved.`);else try{let e=f?Pa(this.fallbackTexture??=Na(),r.hasAttribute(`uv`)):this.material(d,r);f||this.recordFaceExtractionBindings(e,d,o.name,i);let t=new V(r,e);t.scale.set(c/.1,u/.1,1),t.userData.sourceId=o.id,t.renderOrder=(l.objectOrders.get(o.id)??0)*Fd,this.nodeGroups.get(o.id).add(t),i.meshes++,i.triangles+=a}catch(e){i.errors.push(o.name+`: `+String(e))}}}}let ce=this.core?cd(t,this.core,this.nodeGroups,i.errors):[];i.requested+=ce.length;let le=t.preview.nodes.filter(e=>e.asset_locator),F=[...le,...ce.map(e=>e.node)];if(F.length){i.loading=!0,this.onStatus({...i});try{let e=await this.library.bind(t,A),n=0,a=new Map,o=new Map;for(let e of new Set(ce.map(e=>e.project)))try{let t=e.package.sha256,n=await this.library.bind(e),a=await Hl(e,this.core,i.errors);if(r!==this.generation){for(let e of new Set(a.values()))e.dispose();return}for(let[e,n]of a)this.sourceFileTextures.set(t+`/`+e,n);let s=await Ul(e,this.core,i.errors);if(r!==this.generation){for(let e of new Set([...s.values()].map(e=>e.texture)))e.dispose();return}for(let[e,n]of s)this.sourceFileNormalMaps.set(t+`/`+e,n);o.set(e,{load:n,textures:a,normals:s})}catch(e){if(r!==this.generation)return;i.errors.push(`Block assets: `+(e instanceof Error?e.message:String(e)))}let s=Array(F.length);if(await Promise.all(Array.from({length:4},async()=>{for(;n<F.length;){let t=n++,i=F[t],a=ce[t-le.length];try{let n=a?o.get(a.project)?.load:e;if(!n)throw Error(`Block resources could not be loaded`);s[t]={asset:await n(i.asset_locator)}}catch(e){s[t]={error:e}}if(r!==this.generation)return}})),r!==this.generation)return;for(let e=0;e<F.length;e++){let n=F[e];try{let r=s[e];if(`error`in r)throw r.error;let c=r.asset,u=ce[e-le.length],d=u?.project??t,f=u?o.get(d):void 0,p=!u&&!n.material_ids.length&&P,m=c.surfaces??[c];if(n.material_ids.length&&n.material_ids.length!==m.length)throw Error(`Saved material bindings do not match the GLB surface count.`);for(let e=0;e<m.length;e++)try{let r=m[e],o=n.material_ids[e],s=d.preview.materials[o],c=!p&&!o?r.embeddedMaterialInfo:void 0,h=c===null,g=!!c;if(!p&&!h&&!g&&!s)throw Error(`Material binding is unresolved.`);let _=JSON.stringify([u?.project.package?.sha256,p?`spark-fallback`:h?`gltf-default-no-properties`:g?c:o,r.geometry.hasAttribute(`color`),r.geometry.hasAttribute(`uv`),!!s?.image_textures?.normal&&r.geometry.hasAttribute(`tangent`)]),v=a.get(_);if(!v){if(p)this.fallbackTexture??=Na(),v=Pa(this.fallbackTexture,r.geometry.hasAttribute(`uv`));else if(h)v=new Y({name:`glTF default material (no properties)`,color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:0,vertexColors:r.geometry.hasAttribute(`color`)});else if(g){let e=c,t=e.baseColorFactor,n=e.emissiveFactor,i=e=>new G().setRGB(e[0],e[1],e[2],M);v=new Y({name:e.name||`glTF material ${e.index}`,color:i(t),emissive:i(n),metalness:e.metallicFactor,roughness:e.roughnessFactor,opacity:e.alphaMode===`OPAQUE`?1:t[3],transparent:e.alphaMode===`BLEND`,alphaTest:e.alphaMode===`MASK`?e.alphaCutoff:0,side:e.doubleSided?2:0,vertexColors:r.geometry.hasAttribute(`color`)})}else v=this.material(s,r.geometry,f);a.set(_,v)}s&&!u&&this.recordFaceExtractionBindings(v,s,n.name,i);let y=this.materialBases.get(v)??v,b=this.lighting===`recovered`&&!this.classicFailed?this.materialPairs.get(y)??y:y,x=r.geometry.hasAttribute(`skinIndex`)?fa(d,n.id,u?.groups??this.nodeGroups,r.geometry,b):new V(r.geometry,b),S=u?.instance??n.id;x.userData.sourceId=S,x.userData.surfaceIndex=e,x.renderOrder=(l.objectOrders.get(S)??0)*Fd,!u&&Zu(n,t.preview.nodes)&&(x.renderOrder=l.lateRenderOrder),(u?.group??this.nodeGroups.get(n.id)).add(x),i.meshes++,i.triangles+=r.triangles}catch(t){i.errors.push(`${n.name} surface ${e+1}: ${t instanceof Error?t.message:String(t)}`)}}catch(e){if(r!==this.generation)return;i.errors.push(`${n.name}: ${e instanceof Error?e.message:String(e)}`)}i.meshes%16==0&&this.onStatus({...i})}}catch(e){i.errors.push(e instanceof Error?e.message:String(e))}}if(se&&!P){let e=new Map,n=[];try{if(n=is(this.core,t),!n.length)throw Error(`No preserved particle export for this project.`);let r=new ls(this.core,n.map(e=>e.definition),181);for(let r of n){let n=r.materialId?t.preview.materials[r.materialId]:void 0;if(r.materialId&&!n)throw Error(`Particle material binding is unresolved.`);let i=n?this.material(n,r.geometry):Pa(this.fallbackTexture??=Na(),r.geometry.hasAttribute(`uv`)),a;try{a=new ms(this.core,r.geometry,i,r.definition.id)}catch(e){throw i.dispose(),e}a.mesh.renderOrder=(l.objectOrders.get(r.definition.id)??0)*Fd,e.set(r.definition.id,a)}for(let t of n){let n=e.get(t.definition.id);(this.core.particleConfig(t.definition.source).world_space?this.objects:this.nodeGroups.get(t.definition.id)).add(n.mesh)}this.particleDraws=e,this.particles=r,this.particleClock=performance.now(),this.particleBindings=new Map(n.map(e=>[e.definition.id,e.binding])),this.particleIdentity=Ld(t),this.particleDefinitionValues=JSON.stringify(t.nodes.filter(e=>this.particleBindings.has(e.id)).map(e=>Jo(e,this.particleBindings.get(e.id)))),i.particleEmitters=e.size,i.errors.push(`${e.size} particle emitters use the preserved compiled export, prefab torus and recovered simulation. Original effect RNG ordering and camera sorting remain unverified.`)}catch(t){for(let t of e.values())t.dispose();let n=t instanceof Error?t.message:String(t);n===`No preserved particle export for this project.`?i.errors.push(`${se} particle emitters have no verified runtime binding for this project generation.`):i.errors.push(`Particles unavailable: `+n)}finally{for(let e of n)e.geometry.dispose()}}if(!this.particles&&o){let e=new Map,n=[];try{if(n=ss(this.core,t),n.length){for(let e of n){let t=new T;t.name=e.definition.name,rc(t,e.localMatrix);let n=e.parentKey?this.nodeGroups.get(e.parentKey):this.objects;if(!n)throw Error(`Particle emitter parent is not in the scene.`);n.add(t),this.nodeGroups.set(e.definition.id,t)}let r=new ls(this.core,n.map(e=>e.definition),181);for(let r of n){let n=t.preview.materials[r.materialId];if(!n)throw Error(`Particle material binding is unresolved.`);let i=this.material(n,r.geometry),a;try{a=new ms(this.core,r.geometry,i,r.definition.id)}catch(e){throw i.dispose(),e}a.mesh.renderOrder=(l.objectOrders.get(r.definition.id)??0)*Fd,e.set(r.definition.id,a)}for(let t of n){let n=e.get(t.definition.id);(this.core.particleConfig(t.definition.source).world_space?this.objects:this.nodeGroups.get(t.definition.id)).add(n.mesh)}this.particleDraws=e,this.particles=r,this.particleClock=performance.now(),this.particleIdentity=Ld(t),this.particleDefinitionValues=`[]`,i.particleEmitters=e.size,i.errors.push(`${e.size} particle emitters use the compiled prefab and recovered simulation. Original effect RNG ordering and camera sorting remain unverified.`)}}catch(t){for(let t of e.values())t.dispose();i.errors.push(`Particles unavailable: `+(t instanceof Error?t.message:String(t)))}finally{for(let e of n)e.geometry.dispose()}}if(se&&P){i.loading=!0,this.onStatus({...i});let e=new Map,n=[];try{if(n=await Qo(this.core,t),r!==this.generation)return;let a=new ls(this.core,n.map(e=>e.definition),181);for(let r of n){let n;if(r.materialId){let e=t.preview.materials[r.materialId];if(!e)throw Error(`Particle material binding is unresolved.`);if(!this.tinselMaterials)throw Error(`Verified particle texture resources are unavailable.`);let i=this.tinselMaterials.prepare(t,e);n=this.material(e,r.geometry);try{this.tinselMaterials.apply(t,e,n,i)}catch(e){throw n.dispose(),e}}else this.fallbackTexture??=Na(),n=Pa(this.fallbackTexture,r.geometry.hasAttribute(`uv`));let i;try{i=new ms(this.core,r.geometry,n,r.definition.id)}catch(e){throw n.dispose(),e}i.mesh.renderOrder=(l.objectOrders.get(r.definition.id)??0)*Fd,e.set(r.definition.id,i)}for(let t of n){let n=e.get(t.definition.id);(this.core.particleConfig(t.definition.source).world_space?this.objects:this.nodeGroups.get(t.definition.id)).add(n.mesh)}this.particleDraws=e,this.particles=a,this.particleClock=performance.now(),this.particleBindings=new Map(n.map(e=>[e.definition.id,e.binding])),this.particleIdentity=Ld(t),this.particleDefinitionValues=JSON.stringify(t.nodes.filter(e=>this.particleBindings.has(e.id)).map(e=>Jo(e,this.particleBindings.get(e.id)))),i.particleEmitters=e.size,i.errors.push(`${e.size} particle emitters use recovered simulation, prefab geometry and vertex/color shaders. Original effect RNG ordering, camera sorting mode, curves, v150 lighting and final appearance remain unverified.`)}catch(t){for(let t of e.values())t.dispose();i.errors.push(`Particles unavailable: `+(t instanceof Error?t.message:String(t)))}finally{for(let e of n)e.geometry.dispose()}}if(r!==this.generation)return;if(this.sparkPointAttenuationPacked){let e=0,t=new Set;this.objects.traverse(n=>{if(n instanceof V)for(let r of Array.isArray(n.material)?n.material:[n.material])t.has(r)||(t.add(r),r.userData.sparkPointAttenuationBound&&e++)}),i.errors.push(`Host Spark point attenuation materials patched: ${e}`)}if(c.length>1)i.errors.push(`Multiple face retouch inputs are not yet rendered.`);else if(c.length===1)try{let e=c[0],n=t.nodes.find(t=>t.id===e.node&&t.model===`facehigh`),i=this.nodeGroups.get(e.node);if(!n||!i||!this.faces)throw Error(`Saved face-retouch geometry is unresolved.`);let a=e.authored?await this.faces.neutral(e.authored.topology):await this.faces.neutralCompiled(JSON.parse(n.properties_json));if(r!==this.generation)return;let o=e.authored?Zl(this.core,t,e.authored):this.compiledImages?.paintSampler(e.texture).texture;if(!o)throw Error(`Saved face-retouch texture is unresolved.`);this.retouch=new au(e,a.geometry,o,i)}catch(e){if(r!==this.generation)return;i.errors.push(`Face retouch unavailable: `+(e instanceof Error?e.message:String(e)))}if(a&&o){let e=o.objects.filter(e=>e.base.render_pass===`preProcessorWarp`&&!e.base.hidden),t=new Set(O.map(e=>e.id)),n=!!this.compiledWarp&&e.length>0&&e.every(e=>t.has(a+`#`+e.pointer)),r=o.objects.filter(e=>e.base.render_pass===`retouchingProcessor`&&!e.base.hidden),s=new Set(c.map(e=>e.node)),l=!!this.retouch&&r.length>0&&r.every(e=>s.has(a+`#`+e.pointer)),d=new Set;if(n||l)for(let e of o.objects){let r=a+`#`+e.pointer;(n&&t.has(r)||l&&s.has(r))&&d.add(e.base.name)}let f=new Set(o.objects.filter(e=>e.model===`facehigh`&&e.base.hidden).map(e=>e.base.name));i.errors.push(...u.filter(e=>n&&(e===`Compiled material model is not rendered: blendShapeToWarpMapMaterial`||e===`Non-main compiled render pass is not rendered: preProcessorWarp`)||l&&(e===`Compiled material model is not rendered: retouchingMaterial`||e===`Non-main compiled render pass is not rendered: retouchingProcessor`)||e.startsWith(`Compiled material model is not rendered: blendShapeToWarpMapMaterial`)&&n||e.startsWith(`Compiled material model is not rendered: retouchingMaterial`)&&l?!1:![...d,...f].some(t=>e===t+`: compiled face deformation, distortion, halo or nonzero face ID is not rendered`)))}else i.errors.push(...u);i.loading=!1,i.recoveredMaterials=(this.classic?.sourceCount??0)+(this.facePaint?.sourceCount??0),this.objects.updateMatrixWorld(!0),this.select(this.selected);let I=e=>this.rigSlot(e)!==void 0;this.firstFaceSurfaces=b?this.motionMeshes.filter(e=>this.rigSlot(e.mesh)===0):this.motionMeshes;let ue=!o||this.motionRigs.length>0&&o.objects.filter(e=>e.model===`facetracker`).every(e=>e.tracker_face_id_decimal===`0`),de=ae||b&&ne.length===0,L=this.motionMeshes.length>0;de&&this.objects.traverse(e=>{e instanceof V&&I(e)&&(L=!0)});let fe=N.every(e=>{if(e.face.draw_halo||e.face.resolution!==`high`)return!1;if(!b)return e.face.face_id===0;let t=this.nodeGroups.get(e.id);return!!t&&this.rigSlot(t)===e.face.face_id}),pe=[[`face-tracker-scene`,de],[`compiled-tracker-profile`,ue],[`camera-clipping`,!!this.cameraClipping],[`face-tracker-rig`,!!this.motionRig],[`tracked-geometry`,L],[`face-mesh-parenting`,this.motionMeshes.every(e=>I(e.mesh))],[`extraction-parenting`,[...this.extractions.values()].every(e=>I(e.source))],[`supported-face-slots`,fe]];this.motionUnavailableReasons=pe.filter(([,e])=>!e).map(([e])=>e),this.motionAllowed=this.motionUnavailableReasons.length===0,this.motionActive&&this.motionAllowed?this.applyMotion():this.motionActive&&this.resetMotion(),this.framedSource!==t.source_sha256&&(this.frame(),this.framedSource=t.source_sha256),this.onStatus({...i}),this.reportMotion()}},zd=window.revivalDesktop;function Bd(e){let t=crypto.randomUUID(),n=new BroadcastChannel(`revival-preview-`+t),r=setTimeout(()=>n.close(),6e4);n.onmessage=t=>{t.data===`ready`&&n.postMessage({type:`project`,text:e}),t.data===`received`&&(clearTimeout(r),n.close())};let i=new URL(location.href);i.search=``,i.searchParams.set(`mode`,`player`),i.searchParams.set(`transfer`,t);let a=window.open(i,`_blank`);if(!a)throw clearTimeout(r),n.close(),Error(`Allow a new tab to open the player.`);a.opener=null}function Vd(e){return/^[a-f0-9-]{36}$/.test(e)?new Promise((t,n)=>{let r=new BroadcastChannel(`revival-preview-`+e),i=setTimeout(()=>{r.close(),n(Error(`Preview transfer expired. Open the player again from the editor.`))},15e3);r.onmessage=e=>{e.data?.type===`project`&&typeof e.data.text==`string`&&(clearTimeout(i),r.postMessage(`received`),r.close(),t(e.data.text))},r.postMessage(`ready`)}):Promise.reject(Error(`Invalid preview transfer.`))}async function Hd(e){if(e.size>67108864)throw Error(`Choose a project under 64 MiB, or generate an inspection manifest.`);return new Uint8Array(await e.arrayBuffer())}export{Rd as a,so as c,ia as d,Ji as f,Vd as i,ma as l,Bd as n,qo as o,Hd as r,Go as s,zd as t,ca as u};