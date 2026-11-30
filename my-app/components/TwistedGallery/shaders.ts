/**
 * ==============================================================================
 * TWISTED GALLERY SHADERS
 * ==============================================================================
 *
 * 1. Image Mesh Distortion (Vertex displacement ripple + Fragment liquid ripple)
 * 2. Post-processing Screen Twist (Velocity-driven barrel / lens distortion)
 */

/**
 * ------------------------------------------------------------------------------
 * 1. MAIN VERTEX SHADER
 * ------------------------------------------------------------------------------
 * - Displaces plane mesh vertices along the Z-axis in concentric ripples.
 * - Scales smoothly using uHoverState (0.0 -> 1.0).
 */
export const twistedGalleryMainVertexShader = /* glsl */ `
uniform float uTime;
uniform vec2 uHoverUv;
uniform float uHoverState;
uniform float uWaveAmp;

varying vec2 vUv;
varying float vNoise;

void main() {
    vec3 newPos = position;
    
    // Distance from current vertex UV to cursor UV
    float dist = distance(uv, uHoverUv);
    
    // Concentric wave ripple along Z axis
    float wave = sin(10.0 * dist - uTime * 3.0);
    float amp = uWaveAmp > 0.0 ? uWaveAmp : 15.0;
    newPos.z += amp * wave * uHoverState;
    
    // Noise value passed to fragment shader for specular highlight
    float noise = sin(10.0 * dist - uTime * 3.0) * uHoverState;
    
    vec4 modelPosition = modelMatrix * vec4(newPos, 1.0);
    vec4 viewPosition = viewMatrix * modelPosition;
    vec4 projectedPosition = projectionMatrix * viewPosition;
    
    gl_Position = projectedPosition;
    vUv = uv;
    vNoise = noise;
}
`;

/**
 * ------------------------------------------------------------------------------
 * 2. MAIN FRAGMENT SHADER
 * ------------------------------------------------------------------------------
 * - Samples texture with interactive liquid refraction wave on hover.
 * - Highlights wave crests with subtle brightness shift.
 */
export const twistedGalleryMainFragmentShader = /* glsl */ `
uniform float uTime;
uniform vec2 uHoverUv;
uniform float uHoverState;
uniform sampler2D uTexture;

varying vec2 vUv;
varying float vNoise;

void main() {
    vec2 newUv = vUv;
    
    // Liquid ripple refraction in UV space
    float dist = distance(vUv, uHoverUv);
    vec2 dir = vUv - uHoverUv;
    float ripple = sin(12.0 * dist - uTime * 3.5) * uHoverState;
    newUv += normalize(dir + 0.0001) * ripple * 0.02;
    
    // Sample texture
    vec4 textureColor = texture2D(uTexture, clamp(newUv, 0.0, 1.0));
    vec3 color = textureColor.rgb;
    
    // Specular highlight on ripple ridges
    color.rgb += 0.15 * vNoise;
    
    gl_FragColor = vec4(color, 1.0);
}
`;

/**
 * ------------------------------------------------------------------------------
 * 3. POST-PROCESSING VERTEX SHADER
 * ------------------------------------------------------------------------------
 */
export const twistedGalleryPostprocessingVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    vec4 viewPosition = viewMatrix * modelPosition;
    vec4 projectedPosition = projectionMatrix * viewPosition;
    gl_Position = projectedPosition;
    
    vUv = uv;
}
`;

/**
 * ------------------------------------------------------------------------------
 * 4. POST-PROCESSING FRAGMENT SHADER (Barrel / Twist Distortion on Scroll)
 * ------------------------------------------------------------------------------
 * - Uses radial distance from screen center: `d = vUv - vec2(0.5)`
 * - Calculates magnification: `mag = 2.0 - cos(gr - 1.0)`
 * - `uPower` is driven by scroll velocity.
 * - When uPower == 0 (rest), `gr = 1.0` -> `mag = 1.0` -> `uvR = vUv` (Zero distortion!).
 * - When scrolling, `uPower > 0` -> dynamic lens barrel distortion!
 */
export const twistedGalleryPostprocessingFragmentShader = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uRadius;
uniform float uPower;

varying vec2 vUv;

void main() {
    vec2 pivot = vec2(0.5);
    vec2 d = vUv - pivot;
    
    // Safe non-zero distance calculation prevents NaN at center
    float rDist = max(length(d), 0.0001);
    
    // Radial distortion power based on scroll velocity
    float gr = pow(clamp(rDist / uRadius, 0.0001, 10.0), uPower);
    float mag = 2.0 - cos(gr - 1.0);
    
    // Displaced UV coordinate
    vec2 uvR = pivot + d * mag;
    
    // Clamp to prevent edge bleeding
    uvR = clamp(uvR, 0.0, 1.0);
    
    vec4 color = texture2D(tDiffuse, uvR);
    gl_FragColor = color;
}
`;
