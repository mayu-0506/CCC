// ルクス・クロノス・スフィア - 極限グラフィック版
document.addEventListener('DOMContentLoaded', function() {
    const container = document.getElementById('clock-3d');
    if (!container) return;

    // Three.jsのセットアップ
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, container.offsetWidth / container.offsetHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ 
        antialias: true, 
        alpha: true,
        powerPreference: "high-performance"
    });
    
    renderer.setSize(container.offsetWidth, container.offsetHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.5;
    container.appendChild(renderer.domElement);

    // 高品質大理石惑星シェーダー
    const marblePlanetVertexShader = `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vWorldPosition;
        uniform float time;
        
        // パーリンノイズ
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
        
        float snoise(vec3 v) {
            const vec2 C = vec2(1.0/6.0, 1.0/3.0);
            const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
            vec3 i = floor(v + dot(v, C.yyy));
            vec3 x0 = v - i + dot(i, C.xxx);
            vec3 g = step(x0.yzx, x0.xyz);
            vec3 l = 1.0 - g;
            vec3 i1 = min(g.xyz, l.zxy);
            vec3 i2 = max(g.xyz, l.zxy);
            vec3 x1 = x0 - i1 + C.xxx;
            vec3 x2 = x0 - i2 + C.yyy;
            vec3 x3 = x0 - D.yyy;
            i = mod289(i);
            vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
            float n_ = 0.142857142857;
            vec3 ns = n_ * D.wyz - D.xzx;
            vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
            vec4 x_ = floor(j * ns.z);
            vec4 y_ = floor(j - 7.0 * x_);
            vec4 x = x_ *ns.x + ns.yyyy;
            vec4 y = y_ *ns.x + ns.yyyy;
            vec4 h = 1.0 - abs(x) - abs(y);
            vec4 b0 = vec4(x.xy, y.xy);
            vec4 b1 = vec4(x.zw, y.zw);
            vec4 s0 = floor(b0) * 2.0 + 1.0;
            vec4 s1 = floor(b1) * 2.0 + 1.0;
            vec4 sh = -step(h, vec4(0.0));
            vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
            vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
            vec3 p0 = vec3(a0.xy, h.x);
            vec3 p1 = vec3(a0.zw, h.y);
            vec3 p2 = vec3(a1.xy, h.z);
            vec3 p3 = vec3(a1.zw, h.w);
            vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
            p0 *= norm.x;
            p1 *= norm.y;
            p2 *= norm.z;
            p3 *= norm.w;
            vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
            m = m * m;
            return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
        }
        
        void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            
            // 大理石の変位マッピング
            float displacement = 0.0;
            displacement += snoise(position * 2.0 + time * 0.1) * 0.1;
            displacement += snoise(position * 5.0 + time * 0.05) * 0.05;
            displacement += snoise(position * 10.0) * 0.02;
            
            vec3 newPosition = position + normal * displacement;
            vPosition = newPosition;
            vWorldPosition = (modelMatrix * vec4(newPosition, 1.0)).xyz;
            
            gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
        }
    `;

    const marblePlanetFragmentShader = `
        uniform float time;
        uniform vec3 goldColor;
        uniform vec3 whiteColor;
        uniform vec3 blackColor;
        
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vWorldPosition;
        
        // パーリンノイズ（フラグメントシェーダー用）
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
        
        float snoise(vec3 v) {
            const vec2 C = vec2(1.0/6.0, 1.0/3.0);
            const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
            vec3 i = floor(v + dot(v, C.yyy));
            vec3 x0 = v - i + dot(i, C.xxx);
            vec3 g = step(x0.yzx, x0.xyz);
            vec3 l = 1.0 - g;
            vec3 i1 = min(g.xyz, l.zxy);
            vec3 i2 = max(g.xyz, l.zxy);
            vec3 x1 = x0 - i1 + C.xxx;
            vec3 x2 = x0 - i2 + C.yyy;
            vec3 x3 = x0 - D.yyy;
            i = mod289(i);
            vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
            float n_ = 0.142857142857;
            vec3 ns = n_ * D.wyz - D.xzx;
            vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
            vec4 x_ = floor(j * ns.z);
            vec4 y_ = floor(j - 7.0 * x_);
            vec4 x = x_ *ns.x + ns.yyyy;
            vec4 y = y_ *ns.x + ns.yyyy;
            vec4 h = 1.0 - abs(x) - abs(y);
            vec4 b0 = vec4(x.xy, y.xy);
            vec4 b1 = vec4(x.zw, y.zw);
            vec4 s0 = floor(b0) * 2.0 + 1.0;
            vec4 s1 = floor(b1) * 2.0 + 1.0;
            vec4 sh = -step(h, vec4(0.0));
            vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
            vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
            vec3 p0 = vec3(a0.xy, h.x);
            vec3 p1 = vec3(a0.zw, h.y);
            vec3 p2 = vec3(a1.xy, h.z);
            vec3 p3 = vec3(a1.zw, h.w);
            vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
            p0 *= norm.x;
            p1 *= norm.y;
            p2 *= norm.z;
            p3 *= norm.w;
            vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
            m = m * m;
            return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
        }
        
        void main() {
            // 大理石のベースパターン
            float marble = 0.0;
            marble += snoise(vPosition * 3.0) * 0.5;
            marble += snoise(vPosition * 6.0) * 0.3;
            marble += snoise(vPosition * 12.0) * 0.2;
            marble = sin(marble * 5.0 + vPosition.y * 3.0) * 0.5 + 0.5;
            
            // 金の時計機構パターン
            vec2 polarUv = vec2(atan(vUv.x - 0.5, vUv.y - 0.5), length(vUv - 0.5));
            
            // 時計の歯車パターン
            float gearPattern = 0.0;
            float radius = polarUv.y;
            float angle = polarUv.x;
            
            // メイン歯車
            if (radius > 0.2 && radius < 0.4) {
                float teeth = sin(angle * 24.0 + time * 2.0) * 0.5 + 0.5;
                gearPattern = step(0.7, teeth);
            }
            
            // セカンダリ歯車
            if (radius > 0.45 && radius < 0.6) {
                float teeth = sin(angle * -16.0 + time * 3.0) * 0.5 + 0.5;
                gearPattern += step(0.8, teeth) * 0.7;
            }
            
            // 時針の軌道
            float hourTrack = smoothstep(0.15, 0.17, radius) - smoothstep(0.18, 0.2, radius);
            
            // 分針の軌道
            float minuteTrack = smoothstep(0.25, 0.27, radius) - smoothstep(0.28, 0.3, radius);
            
            // ルーン文字のような装飾
            float decorativePattern = 0.0;
            for (int i = 0; i < 12; i++) {
                float targetAngle = float(i) * 3.14159 * 2.0 / 12.0;
                float angleDiff = abs(angle - targetAngle);
                angleDiff = min(angleDiff, abs(angleDiff - 6.28318));
                
                if (radius > 0.35 && radius < 0.42 && angleDiff < 0.2) {
                    decorativePattern = 1.0;
                }
            }
            
            // 時空間の歪みエフェクト
            float distortion = sin(length(vWorldPosition) * 2.0 - time * 4.0) * 0.5 + 0.5;
            
            // 材質の混合
            vec3 baseColor = mix(whiteColor, blackColor * 0.1, marble);
            
            // 金の要素を追加
            float metallic = gearPattern + hourTrack + minuteTrack + decorativePattern;
            metallic = clamp(metallic, 0.0, 1.0);
            
            vec3 finalColor = mix(baseColor, goldColor, metallic);
            
            // 物理ベースの照明
            vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
            float NdotL = max(dot(vNormal, lightDir), 0.0);
            
            vec3 viewDir = normalize(cameraPosition - vWorldPosition);
            vec3 halfVector = normalize(lightDir + viewDir);
            float NdotH = max(dot(vNormal, halfVector), 0.0);
            
            // スペキュラーハイライト
            float specular = pow(NdotH, 128.0) * metallic;
            
            // フレネル効果
            float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 3.0);
            
            // 最終的な色の計算
            finalColor *= (NdotL * 0.8 + 0.2);
            finalColor += specular * goldColor * 2.0;
            finalColor += fresnel * whiteColor * 0.3;
            finalColor *= (1.0 + distortion * 0.2);
            
            gl_FragColor = vec4(finalColor, 1.0);
        }
    `;

    // 時空間リングシェーダー
    const spaceTimeRingVertexShader = `
        varying vec2 vUv;
        varying vec3 vPosition;
        uniform float time;
        
        void main() {
            vUv = uv;
            vPosition = position;
            
            // 時空間の歪み
            vec3 displaced = position;
            float wave = sin(length(position.xz) * 5.0 - time * 3.0) * 0.1;
            displaced.y += wave;
            
            gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
    `;

    const spaceTimeRingFragmentShader = `
        uniform float time;
        uniform vec3 goldColor;
        uniform vec3 whiteColor;
        varying vec2 vUv;
        varying vec3 vPosition;
        
        void main() {
            vec2 center = vec2(0.5, 0.5);
            float dist = distance(vUv, center);
            
            // リングパターン
            float ring1 = smoothstep(0.3, 0.32, dist) - smoothstep(0.35, 0.37, dist);
            float ring2 = smoothstep(0.4, 0.42, dist) - smoothstep(0.45, 0.47, dist);
            float ring3 = smoothstep(0.48, 0.49, dist) - smoothstep(0.51, 0.52, dist);
            
            // 時間的な脈動
            float pulse = sin(time * 3.0) * 0.3 + 0.7;
            
            // エネルギーフロー
            float angle = atan(vUv.y - 0.5, vUv.x - 0.5);
            float flow = sin(angle * 8.0 - time * 5.0) * 0.5 + 0.5;
            
            float rings = (ring1 + ring2 + ring3) * pulse;
            vec3 color = mix(goldColor, whiteColor, flow) * rings;
            
            float alpha = rings * 0.8;
            
            gl_FragColor = vec4(color, alpha);
        }
    `;

    // パーティクル時計針シェーダー
    const particleClockVertexShader = `
        attribute float size;
        attribute vec3 customColor;
        varying vec3 vColor;
        uniform float time;
        
        void main() {
            vColor = customColor;
            
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = size * (300.0 / -mvPosition.z);
            gl_Position = projectionMatrix * mvPosition;
        }
    `;

    const particleClockFragmentShader = `
        varying vec3 vColor;
        uniform float time;
        
        void main() {
            vec2 center = gl_PointCoord - vec2(0.5);
            float dist = length(center);
            
            // 星型パーティクル
            float star = 0.0;
            float angle = atan(center.y, center.x);
            float radius = 0.5;
            
            for (int i = 0; i < 5; i++) {
                float a = float(i) * 1.25663 + time * 2.0;
                vec2 point = vec2(cos(a), sin(a)) * radius;
                star += 1.0 / (1.0 + 50.0 * length(center - point));
            }
            
            star = clamp(star, 0.0, 1.0);
            float alpha = star * (1.0 - smoothstep(0.3, 0.5, dist));
            
            gl_FragColor = vec4(vColor * (1.0 + star), alpha);
        }
    `;

    // カラーパレット
    const colors = {
        white: new THREE.Color(0xffffff),
        black: new THREE.Color(0x000000),
        gold: new THREE.Color(0xffd700)
    };

    // メイン惑星グループ
    const planetGroup = new THREE.Group();

    // 大理石惑星の作成
    const planetGeometry = new THREE.SphereGeometry(2, 256, 256);
    const planetMaterial = new THREE.ShaderMaterial({
        vertexShader: marblePlanetVertexShader,
        fragmentShader: marblePlanetFragmentShader,
        uniforms: {
            time: { value: 0 },
            goldColor: { value: colors.gold },
            whiteColor: { value: colors.white },
            blackColor: { value: colors.black }
        }
    });
    const planet = new THREE.Mesh(planetGeometry, planetMaterial);
    planet.castShadow = true;
    planet.receiveShadow = true;
    planetGroup.add(planet);

    // 時空間リング群
    const createSpaceTimeRing = (innerRadius, outerRadius, segments = 128) => {
        const ringGeometry = new THREE.RingGeometry(innerRadius, outerRadius, segments);
        const ringMaterial = new THREE.ShaderMaterial({
            vertexShader: spaceTimeRingVertexShader,
            fragmentShader: spaceTimeRingFragmentShader,
            uniforms: {
                time: { value: 0 },
                goldColor: { value: colors.gold },
                whiteColor: { value: colors.white }
            },
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        });
        
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        return ring;
    };

    // 複数のリング
    const mainRing = createSpaceTimeRing(3, 4);
    mainRing.rotation.x = Math.PI / 2;
    planetGroup.add(mainRing);

    const innerRing = createSpaceTimeRing(2.5, 2.8);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.rotation.z = Math.PI / 4;
    planetGroup.add(innerRing);

    const outerRing = createSpaceTimeRing(4.2, 5);
    outerRing.rotation.x = Math.PI / 3;
    outerRing.rotation.y = Math.PI / 6;
    planetGroup.add(outerRing);

    // パーティクル時計針システム
    const createParticleClockHand = (length, particleCount, color, speed) => {
        const particles = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);
        const colors = new Float32Array(particleCount * 3);
        
        for (let i = 0; i < particleCount; i++) {
            const t = i / particleCount;
            const distance = t * length;
            
            positions[i * 3] = distance;
            positions[i * 3 + 1] = 0;
            positions[i * 3 + 2] = 0;
            
            sizes[i] = Math.random() * 10 + 5;
            
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }
        
        particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particles.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        particles.setAttribute('customColor', new THREE.BufferAttribute(colors, 3));
        
        const particleMaterial = new THREE.ShaderMaterial({
            vertexShader: particleClockVertexShader,
            fragmentShader: particleClockFragmentShader,
            uniforms: {
                time: { value: 0 }
            },
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        
        const hand = new THREE.Points(particles, particleMaterial);
        hand.userData = { speed, length };
        return hand;
    };

    // 時計針の作成
    const hourHand = createParticleClockHand(1.5, 30, colors.gold, 1/12);
    const minuteHand = createParticleClockHand(2, 50, colors.white, 1);
    const secondHand = createParticleClockHand(2.3, 70, colors.gold, 60);

    planetGroup.add(hourHand);
    planetGroup.add(minuteHand);
    planetGroup.add(secondHand);

    // 宇宙塵エフェクト
    const stardust = new THREE.BufferGeometry();
    const stardustCount = 5000;
    const stardustPositions = new Float32Array(stardustCount * 3);
    const stardustColors = new Float32Array(stardustCount * 3);
    
    for (let i = 0; i < stardustCount; i++) {
        const radius = 10 + Math.random() * 40;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        
        stardustPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        stardustPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        stardustPositions[i * 3 + 2] = radius * Math.cos(phi);
        
        const colorChoice = Math.random();
        if (colorChoice < 0.4) {
            stardustColors[i * 3] = colors.white.r;
            stardustColors[i * 3 + 1] = colors.white.g;
            stardustColors[i * 3 + 2] = colors.white.b;
        } else if (colorChoice < 0.8) {
            stardustColors[i * 3] = colors.gold.r;
            stardustColors[i * 3 + 1] = colors.gold.g;
            stardustColors[i * 3 + 2] = colors.gold.b;
        } else {
            stardustColors[i * 3] = 0.3;
            stardustColors[i * 3 + 1] = 0.3;
            stardustColors[i * 3 + 2] = 0.3;
        }
    }
    
    stardust.setAttribute('position', new THREE.BufferAttribute(stardustPositions, 3));
    stardust.setAttribute('color', new THREE.BufferAttribute(stardustColors, 3));
    
    const stardustMaterial = new THREE.PointsMaterial({
        size: 0.05,
        transparent: true,
        opacity: 0.6,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    
    const stardustPoints = new THREE.Points(stardust, stardustMaterial);
    scene.add(stardustPoints);

    // 高品質ライティング
    const ambientLight = new THREE.AmbientLight(0x404040, 0.2);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(10, 10, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 4096;
    keyLight.shadow.mapSize.height = 4096;
    keyLight.shadow.camera.near = 0.1;
    keyLight.shadow.camera.far = 100;
    keyLight.shadow.camera.left = -20;
    keyLight.shadow.camera.right = 20;
    keyLight.shadow.camera.top = 20;
    keyLight.shadow.camera.bottom = -20;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffd700, 0.8);
    fillLight.position.set(-5, -5, -5);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xffffff, 1, 30);
    rimLight.position.set(0, 0, 8);
    scene.add(rimLight);

    // シーンに追加
    scene.add(planetGroup);

    // カメラ設定
    camera.position.set(8, 4, 8);
    camera.lookAt(0, 0, 0);

    // マウスインタラクション
    let mouseX = 0;
    let mouseY = 0;
    const handleMouseMove = (event) => {
        const rect = container.getBoundingClientRect();
        mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    container.addEventListener('mousemove', handleMouseMove);

    // 時間の更新
    const updateClockHands = () => {
        const now = new Date();
        const hours = (now.getHours() % 12) + now.getMinutes() / 60;
        const minutes = now.getMinutes() + now.getSeconds() / 60;
        const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
        
        hourHand.rotation.z = -(hours / 12) * Math.PI * 2;
        minuteHand.rotation.z = -(minutes / 60) * Math.PI * 2;
        secondHand.rotation.z = -(seconds / 60) * Math.PI * 2;
    };

    // アニメーションループ
    const clock = new THREE.Clock();
    const animate = () => {
        requestAnimationFrame(animate);
        
        const elapsedTime = clock.getElapsedTime();
        
        // 時計の更新
        updateClockHands();
        
        // シェーダーuniformの更新
        planetMaterial.uniforms.time.value = elapsedTime;
        mainRing.material.uniforms.time.value = elapsedTime;
        innerRing.material.uniforms.time.value = elapsedTime;
        outerRing.material.uniforms.time.value = elapsedTime;
        
        hourHand.material.uniforms.time.value = elapsedTime;
        minuteHand.material.uniforms.time.value = elapsedTime;
        secondHand.material.uniforms.time.value = elapsedTime;
        
        // 惑星の回転
        planet.rotation.y += 0.002;
        
        // リングの回転
        mainRing.rotation.z += 0.005;
        innerRing.rotation.y += 0.003;
        outerRing.rotation.x += 0.001;
        
        // 全体の浮遊
        planetGroup.position.y = Math.sin(elapsedTime * 0.5) * 0.2;
        planetGroup.rotation.x = Math.sin(elapsedTime * 0.2) * 0.1;
        
        // 宇宙塵の回転
        stardustPoints.rotation.y += 0.0002;
        stardustPoints.rotation.x += 0.0001;
        
        // マウスインタラクション
        const targetX = mouseX * 3;
        const targetY = mouseY * 2 + 4;
        camera.position.x += (targetX - camera.position.x) * 0.05;
        camera.position.y += (targetY - camera.position.y) * 0.05;
        camera.lookAt(0, 0, 0);
        
        // 動的ライティング
        rimLight.position.x = Math.sin(elapsedTime * 0.7) * 6;
        rimLight.position.z = Math.cos(elapsedTime * 0.7) * 6;
        
        renderer.render(scene, camera);
    };

    // ウィンドウサイズ変更への対応
    const handleResize = () => {
        camera.aspect = container.offsetWidth / container.offsetHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.offsetWidth, container.offsetHeight);
    };
    window.addEventListener('resize', handleResize);

    // アニメーション開始
    animate();
});