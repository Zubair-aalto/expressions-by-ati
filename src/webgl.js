import * as THREE from 'three';

/*
  Curved 3D gallery ring.
  The camera sits inside a cylinder of photo planes. Drag / scroll spins the ring,
  and the spin velocity bends the planes and splits the colour channels.
*/

const vertex = /* glsl */ `
  uniform float uVel;
  uniform float uTime;
  uniform float uHover;
  varying vec2 vUv;
  varying float vBend;
  void main() {
    vUv = uv;
    vec3 p = position;
    float curve = sin(uv.x * 3.14159265);
    p.z -= curve * uVel * 1.4;
    p.z += curve * uHover * 0.18;
    p.y += sin(uv.x * 3.14159265 + uTime * 0.6) * 0.035;
    vBend = curve;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2 uPlane;
  uniform vec2 uImage;
  uniform float uVel;
  uniform float uAlpha;
  uniform float uHover;
  uniform float uReady;
  varying vec2 vUv;
  varying float vBend;

  vec2 cover(vec2 uv, vec2 plane, vec2 image) {
    float rp = plane.x / plane.y;
    float ri = image.x / image.y;
    vec2 s = rp < ri ? vec2(rp / ri, 1.0) : vec2(1.0, ri / rp);
    return (uv - 0.5) * s + 0.5;
  }

  void main() {
    vec2 uv = cover(vUv, uPlane, uImage);
    uv = (uv - 0.5) * (1.0 - uHover * 0.06) + 0.5;
    float shift = uVel * 0.06 * vBend;
    vec4 c;
    c.r = texture2D(uTex, uv + vec2(shift, 0.0)).r;
    c.g = texture2D(uTex, uv).g;
    c.b = texture2D(uTex, uv - vec2(shift, 0.0)).b;
    c.a = 1.0;
    vec3 placeholder = vec3(0.09, 0.08, 0.065);
    c.rgb = mix(placeholder, c.rgb, uReady);
    float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
    c.rgb = mix(vec3(lum), c.rgb, 0.82 + uHover * 0.18);
    vec2 e = smoothstep(0.0, 0.025, vUv) * smoothstep(0.0, 0.025, 1.0 - vUv);
    gl_FragColor = vec4(c.rgb, uAlpha * e.x * e.y);
    #include <colorspace_fragment>
  }
`;

export function createHero(canvas, photos, { reduced = false, onProgress = () => {}, onSelect = () => {} } = {}) {
  const host = canvas.parentElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x0d0b09, 1);

  const scene = new THREE.Scene();
  scene.fog = null;
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
  camera.position.set(0, 0, 0);

  const ring = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.add(ring);
  tilt.rotation.z = -0.06;
  scene.add(tilt);

  const N = photos.length;
  const R = 8.5;
  const H = 3.3;
  const W = H * 0.78;
  const geometry = new THREE.PlaneGeometry(W, H, 40, 40);
  const loader = new THREE.TextureLoader();
  const meshes = [];
  let loaded = 0;

  const load = Promise.all(
    photos.map(
      (p, i) =>
        new Promise((resolve) => {
          const mat = new THREE.ShaderMaterial({
            vertexShader: vertex,
            fragmentShader: fragment,
            transparent: true,
            side: THREE.DoubleSide,
            uniforms: {
              uTex: { value: null },
              uPlane: { value: new THREE.Vector2(W, H) },
              uImage: { value: new THREE.Vector2(4, 5) },
              uVel: { value: 0 },
              uTime: { value: 0 },
              uAlpha: { value: 1 },
              uHover: { value: 0 },
              uReady: { value: 0 },
            },
          });
          const mesh = new THREE.Mesh(geometry, mat);
          const a = (i / N) * Math.PI * 2;
          const y = (i % 2 ? 0.42 : -0.42) + (i % 3 === 0 ? 0.15 : 0);
          mesh.position.set(Math.sin(a) * R, y, -Math.cos(a) * R);
          mesh.lookAt(0, y, 0);
          mesh.userData = { index: i, hover: 0 };
          ring.add(mesh);
          meshes.push(mesh);

          const done = () => {
            loaded++;
            onProgress(loaded / N);
            resolve();
          };
          loader.load(
            p.src,
            (tex) => {
              tex.colorSpace = THREE.SRGBColorSpace;
              tex.minFilter = THREE.LinearMipmapLinearFilter;
              tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
              mat.uniforms.uTex.value = tex;
              mat.uniforms.uImage.value.set(tex.image.width, tex.image.height);
              mat.uniforms.uReady.value = 1;
              done();
            },
            undefined,
            done
          );
        })
    )
  );

  // ------------------------------------------------------------- interaction
  const state = {
    rot: 0,
    target: 0,
    vel: 0,
    auto: reduced ? 0 : 0.0009,
    dragging: false,
    lastX: 0,
    downX: 0,
    downY: 0,
    mx: 0,
    my: 0,
    scroll: 0,
    intro: 1,
    visible: true,
  };
  const pointer = new THREE.Vector2(-10, -10);
  const raycaster = new THREE.Raycaster();
  let hovered = null;

  host.addEventListener('pointerdown', (e) => {
    state.dragging = true;
    state.lastX = state.downX = e.clientX;
    state.downY = e.clientY;
  });
  window.addEventListener('pointerup', (e) => {
    if (!state.dragging) return;
    state.dragging = false;
    const moved = Math.hypot(e.clientX - state.downX, e.clientY - state.downY);
    if (moved < 6 && hovered) onSelect(hovered.userData.index);
  });
  window.addEventListener('pointermove', (e) => {
    const rect = host.getBoundingClientRect();
    state.mx = (e.clientX / window.innerWidth) * 2 - 1;
    state.my = (e.clientY / window.innerHeight) * 2 - 1;
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    if (state.dragging) {
      const dx = e.clientX - state.lastX;
      state.lastX = e.clientX;
      state.target -= dx * (e.pointerType === 'touch' ? 0.006 : 0.0035);
    }
  });
  host.addEventListener('pointerleave', () => pointer.set(-10, -10));
  host.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) state.target += e.deltaX * 0.002;
  }, { passive: true });

  // ------------------------------------------------------------- sizing
  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 46 : 52;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  new IntersectionObserver(([entry]) => (state.visible = entry.isIntersecting)).observe(host);

  // ------------------------------------------------------------- loop
  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    if (!state.visible) return;
    const t = clock.getElapsedTime();

    if (!state.dragging) state.target += state.auto;
    const prev = state.rot;
    state.rot += (state.target + state.scroll - state.rot) * 0.075;
    const v = THREE.MathUtils.clamp((state.rot - prev) * 9, -0.6, 0.6);
    state.vel += (v - state.vel) * 0.12;
    ring.rotation.y = state.rot;

    // mouse parallax + intro zoom
    camera.rotation.y += (-state.mx * 0.06 - camera.rotation.y) * 0.05;
    camera.rotation.x += (-state.my * 0.04 - camera.rotation.x) * 0.05;
    tilt.position.z = state.intro * 6;
    tilt.rotation.x = state.intro * 0.25 - state.scrollTilt * 0.22;
    tilt.position.y = state.scrollTilt * 1.2;

    // hover detection
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(meshes)[0];
    hovered = hit ? hit.object : null;
    host.classList.toggle('is-over-photo', !!hovered);

    for (const m of meshes) {
      const u = m.material.uniforms;
      m.userData.hover += ((m === hovered ? 1 : 0) - m.userData.hover) * 0.1;
      u.uHover.value = m.userData.hover;
      u.uVel.value = state.vel;
      u.uTime.value = t + m.userData.index;
      u.uAlpha.value = 1 - state.intro * 0.85;
    }
    renderer.render(scene, camera);
  }
  state.scrollTilt = 0;
  tick();

  return {
    ready: load,
    state,
    setScroll(p) {
      state.scroll = p * 1.6;
      state.scrollTilt = p;
    },
    nudge(amount) {
      state.target += amount;
    },
  };
}
