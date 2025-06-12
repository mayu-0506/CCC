// グランド・テンポラル・オーブ - 古典洗練版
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
    renderer.toneMapping = THREE.ReinhardToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // 高級大理石惑星シェーダー
    const classicMarbleVertexShader = `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vWorldPosition;
        uniform float time;
        
        // 高品質パーリンノイズ
        vec4 permute(vec4 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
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
            i = mod(i, 289.0);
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
            p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
            vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
            m = m * m;
            return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
        }
        
        void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            
            // 微細な大理石の変位
            float displacement = snoise(position * 4.0) * 0.02;
            displacement += snoise(position * 8.0) * 0.01;
            
            vec3 newPosition = position + normal * displacement;
            vPosition = newPosition;
            vWorldPosition = (modelMatrix * vec4(newPosition, 1.0)).xyz;
            
            gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
        }
    `;

    const classicMarbleFragmentShader = `
        uniform float time;
        uniform vec3 goldColor;
        uniform vec3 whiteColor;
        uniform vec3 blackColor;
        
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vWorldPosition;
        
        // パーリンノイズ
        vec4 permute(vec4 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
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
            i = mod(i, 289.0);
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
            p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
            vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
            m = m * m;
            return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
        }
        
        void main() {
            // カラーラ大理石の高級感
            float marble = 0.0;
            marble += snoise(vPosition * 2.0) * 0.6;
            marble += snoise(vPosition * 4.0) * 0.3;
            marble += snoise(vPosition * 8.0) * 0.1;
            
            // 静謐な大理石模様
            float marblePattern = sin(marble * 3.0 + vPosition.y * 2.0) * 0.5 + 0.5;
            marblePattern = smoothstep(0.3, 0.7, marblePattern);
            
            // 伝統的な時計面の装飾
            vec2 polarUv = vec2(atan(vUv.x - 0.5, vUv.y - 0.5), length(vUv - 0.5));
            float angle = polarUv.x;
            float radius = polarUv.y;
            
            // 12時のローマ数字位置マーカー
            float romanNumerals = 0.0;
            for (int i = 0; i < 12; i++) {
                float targetAngle = float(i) * 3.14159 * 2.0 / 12.0;
                float angleDiff = abs(angle - targetAngle);
                angleDiff = min(angleDiff, abs(angleDiff - 6.28318));
                
                if (radius > 0.35 && radius < 0.45 && angleDiff < 0.15) {
                    romanNumerals = smoothstep(0.1, 0.05, angleDiff);
                }
            }
            
            // 内側の精密なギユーシェ装飾
            float guilloche = 0.0;
            if (radius < 0.3) {
                guilloche = sin(radius * 50.0) * sin(angle * 24.0) * 0.1 + 0.9;
                guilloche = smoothstep(0.85, 0.95, guilloche) * 0.3;
            }
            
            // 外側の分マーカー
            float minuteMarkers = 0.0;
            for (int i = 0; i < 60; i++) {
                float targetAngle = float(i) * 3.14159 * 2.0 / 60.0;
                float angleDiff = abs(angle - targetAngle);
                angleDiff = min(angleDiff, abs(angleDiff - 6.28318));
                
                if (radius > 0.48 && radius < 0.52 && angleDiff < 0.02) {
                    minuteMarkers = smoothstep(0.015, 0.005, angleDiff) * 0.5;
                }
            }
            
            // 基本色の計算
            vec3 marbleBase = mix(whiteColor * 0.95, whiteColor * 0.85, marblePattern);
            vec3 grayVeins = mix(marbleBase, blackColor * 0.2, marble * 0.3);
            
            // 金の装飾を上品に追加
            float goldAccents = romanNumerals + guilloche + minuteMarkers;
            goldAccents = clamp(goldAccents, 0.0, 1.0);
            
            vec3 finalColor = mix(grayVeins, goldColor * 0.8, goldAccents);
            
            // 高級感のある照明計算
            vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
            float NdotL = max(dot(vNormal, lightDir), 0.0);
            
            vec3 viewDir = normalize(cameraPosition - vWorldPosition);
            vec3 halfVector = normalize(lightDir + viewDir);
            float NdotH = max(dot(vNormal, halfVector), 0.0);
            
            // 控えめなスペキュラー
            float specular = pow(NdotH, 64.0) * goldAccents * 0.5;
            
            // 上品なフレネル効果
            float fresnel = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 2.0);
            
            // 最終的な高級感
            finalColor *= (NdotL * 0.7 + 0.3);
            finalColor += specular * goldColor * 0.8;
            finalColor += fresnel * whiteColor * 0.1;
            
            gl_FragColor = vec4(finalColor, 1.0);
        }
    `;

    // 伝統的な時計針シェーダー
    const classicHandVertexShader = `
        varying vec3 vPosition;
        varying vec3 vNormal;
        
        void main() {
            vPosition = position;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `;

    const classicHandFragmentShader = `
        uniform vec3 goldColor;
        uniform vec3 blackColor;
        varying vec3 vPosition;
        varying vec3 vNormal;
        
        void main() {
            // 伝統的な時計針の装飾
            float decorative = smoothstep(-0.05, 0.05, sin(vPosition.x * 20.0)) * 0.3 + 0.7;
            
            vec3 handColor = mix(blackColor, goldColor, decorative);
            
            // 金属的な光沢
            vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
            float NdotL = max(dot(vNormal, lightDir), 0.0);
            
            vec3 viewDir = normalize(cameraPosition - vPosition);
            vec3 reflectDir = reflect(-lightDir, vNormal);
            float specular = pow(max(dot(viewDir, reflectDir), 0.0), 32.0);
            
            vec3 finalColor = handColor * (NdotL * 0.8 + 0.2) + specular * goldColor * 0.5;
            
            gl_FragColor = vec4(finalColor, 1.0);
        }
    `;

    // カラーパレット（洗練された白黒金）
    const colors = {
        white: new THREE.Color(0xf8f8f8),    // 温かみのある白
        black: new THREE.Color(0x1a1a1a),    // 深い黒
        gold: new THREE.Color(0xd4af37)      // 古典的な金
    };

    // メイン惑星グループ
    const planetGroup = new THREE.Group();

    // 古典的大理石惑星
    const planetGeometry = new THREE.SphereGeometry(2, 128, 128);
    const planetMaterial = new THREE.ShaderMaterial({
        vertexShader: classicMarbleVertexShader,
        fragmentShader: classicMarbleFragmentShader,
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

    // 伝統的な時計針の作成
    const createClassicHand = (length, width, height, color) => {
        const handGeometry = new THREE.BoxGeometry(length, height, width);
        const handMaterial = new THREE.ShaderMaterial({
            vertexShader: classicHandVertexShader,
            fragmentShader: classicHandFragmentShader,
            uniforms: {
                goldColor: { value: colors.gold },
                blackColor: { value: colors.black }
            }
        });
        
        const hand = new THREE.Mesh(handGeometry, handMaterial);
        hand.position.x = length / 2;
        hand.castShadow = true;
        return hand;
    };

    // 時計針グループ
    const clockGroup = new THREE.Group();
    
    // 時針（短く重厚）
    const hourHand = createClassicHand(1.2, 0.08, 0.04);
    clockGroup.add(hourHand);
    
    // 分針（長く繊細）
    const minuteHand = createClassicHand(1.6, 0.06, 0.03);
    clockGroup.add(minuteHand);
    
    // 秒針（最も長く細い）
    const secondHand = createClassicHand(1.8, 0.04, 0.02);
    clockGroup.add(secondHand);
    
    // 中央の軸
    const axisGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.1, 16);
    const axisMaterial = new THREE.MeshStandardMaterial({
        color: colors.gold,
        metalness: 0.8,
        roughness: 0.2
    });
    const axis = new THREE.Mesh(axisGeometry, axisMaterial);
    axis.rotation.x = Math.PI / 2;
    axis.castShadow = true;
    clockGroup.add(axis);
    
    planetGroup.add(clockGroup);

    // 外側の装飾リング（控えめ）
    const createDecorativeRing = (innerRadius, outerRadius, segments = 64) => {
        const ringGeometry = new THREE.RingGeometry(innerRadius, outerRadius, segments);
        const ringMaterial = new THREE.MeshStandardMaterial({
            color: colors.gold,
            metalness: 0.7,
            roughness: 0.3,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide
        });
        
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.castShadow = true;
        return ring;
    };

    // 単一の装飾リング
    const mainRing = createDecorativeRing(2.8, 3.0);
    mainRing.rotation.x = Math.PI / 2;
    planetGroup.add(mainRing);

    // 古典的なライティング
    const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
    scene.add(ambientLight);

    // メインライト（暖色系）
    const keyLight = new THREE.DirectionalLight(0xfff8e1, 1.2);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.1;
    keyLight.shadow.camera.far = 50;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    scene.add(keyLight);

    // フィルライト（涼色系）
    const fillLight = new THREE.DirectionalLight(0xe3f2fd, 0.6);
    fillLight.position.set(-3, -2, -4);
    scene.add(fillLight);

    // リムライト（金色）
    const rimLight = new THREE.PointLight(colors.gold, 0.8, 15);
    rimLight.position.set(0, 0, 6);
    scene.add(rimLight);

    // シーンに追加
    scene.add(planetGroup);

    // カメラの上品な配置
    camera.position.set(6, 3, 6);
    camera.lookAt(0, 0, 0);

    // 控えめなマウスインタラクション
    let mouseX = 0;
    let mouseY = 0;
    const handleMouseMove = (event) => {
        const rect = container.getBoundingClientRect();
        mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    container.addEventListener('mousemove', handleMouseMove);

    // 正確な時間更新
    const updateClassicClock = () => {
        const now = new Date();
        const hours = (now.getHours() % 12) + now.getMinutes() / 60;
        const minutes = now.getMinutes() + now.getSeconds() / 60;
        const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
        
        hourHand.rotation.z = -(hours / 12) * Math.PI * 2;
        minuteHand.rotation.z = -(minutes / 60) * Math.PI * 2;
        secondHand.rotation.z = -(seconds / 60) * Math.PI * 2;
    };

    // 上品なアニメーションループ
    const clock = new THREE.Clock();
    const animate = () => {
        requestAnimationFrame(animate);
        
        const elapsedTime = clock.getElapsedTime();
        
        // 時計の更新
        updateClassicClock();
        
        // シェーダーの時間更新
        planetMaterial.uniforms.time.value = elapsedTime;
        
        // 極めてゆっくりとした惑星の回転
        planet.rotation.y += 0.001;
        
        // 装飾リングの静謐な動き
        mainRing.rotation.z += 0.002;
        
        // 重厚な浮遊感
        planetGroup.position.y = Math.sin(elapsedTime * 0.3) * 0.1;
        planetGroup.rotation.x = Math.sin(elapsedTime * 0.15) * 0.05;
        
        // 控えめなマウス追従
        const targetX = mouseX * 1.5;
        const targetY = mouseY * 1 + 3;
        camera.position.x += (targetX - camera.position.x) * 0.03;
        camera.position.y += (targetY - camera.position.y) * 0.03;
        camera.lookAt(0, 0, 0);
        
        // 柔らかなライトの動き
        rimLight.position.x = Math.sin(elapsedTime * 0.5) * 4;
        rimLight.position.z = Math.cos(elapsedTime * 0.5) * 4;
        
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