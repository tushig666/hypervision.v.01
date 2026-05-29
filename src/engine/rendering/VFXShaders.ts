export const HologramShader = {
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vPosition;
    void main() {
      vUv = uv;
      vNormal = normalize(normalMatrix * normal);
      vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float time;
    uniform vec3 color;
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vPosition;
    
    void main() {
      float fresnel = pow(1.0 - dot(vNormal, vec3(0,0,1)), 3.0);
      float scanline = sin(vPosition.y * 50.0 + time * 10.0) * 0.1;
      float glitch = step(0.98, sin(time * 2.0 + vPosition.y * 2.0)) * 0.1;
      float alpha = (fresnel + scanline + glitch) * 0.8;
      gl_FragColor = vec4(color + vec3(glitch), alpha);
    }
  `
};

export const PlasmaShader = {
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float time;
    uniform vec3 color;
    varying vec2 vUv;

    float noise(vec2 p) {
      return sin(p.x * 10.0 + time) * cos(p.y * 10.0 - time);
    }

    void main() {
      float n = noise(vUv * 5.0);
      float dist = distance(vUv, vec2(0.5));
      float mask = smoothstep(0.5, 0.2, dist);
      vec3 finalColor = color + vec3(n * 0.2);
      gl_FragColor = vec4(finalColor, mask * (0.5 + n * 0.5));
    }
  `
};
