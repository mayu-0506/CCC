// アストロラリウム・ゴティクム - 中世ヨーロッパ版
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
    renderer.toneMapping = THREE.CineonToneMapping;
    renderer.toneMappingExposure = 1.3;
    container.appendChild(renderer.domElement);

    // ゴシック石造惑星シェーダー
    const gothicStoneVertexShader = `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vWorldPosition;
        uniform float time;
        
        // 高品質ノイズ関数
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
            
            // 石工の凹凸感
            float displacement = 0.0;
            displacement += snoise(position * 3.0) * 0.03;
            displacement += snoise(position * 6.0) * 0.015;
            displacement += snoise(position * 12.0) * 0.008;
            
            vec3 newPosition = position + normal * displacement;
            vPosition = newPosition;
            vWorldPosition = (modelMatrix * vec4(newPosition, 1.0)).xyz;
            
            gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
        }
    `;

    const gothicStoneFragmentShader = `
        uniform float time;
        uniform vec3 goldColor;
        uniform vec3 stoneColor;
        uniform vec3 shadowColor;
        
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec3 vWorldPosition;
        
        // ノイズ関数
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
            // 石灰岩の質感
            float stone = 0.0;
            stone += snoise(vPosition * 4.0) * 0.5;
            stone += snoise(vPosition * 8.0) * 0.3;
            stone += snoise(vPosition * 16.0) * 0.2;
            
            float stonePattern = stone * 0.3 + 0.7;
            
            // アストロラーベの同心円
            vec2 center = vec2(0.5, 0.5);
            float dist = distance(vUv, center);
            vec2 polarUv = vec2(atan(vUv.x - 0.5, vUv.y - 0.5), dist);
            float angle = polarUv.x + 3.14159;
            
            // 天体の軌道環
            float orbits = 0.0;
            for (int i = 1; i <= 5; i++) {
                float targetRadius = float(i) * 0.08 + 0.15;
                float ring = smoothstep(targetRadius - 0.008, targetRadius - 0.005, dist) - 
                           smoothstep(targetRadius + 0.005, targetRadius + 0.008, dist);
                orbits += ring;
            }
            
            // ゴシック的な12分割（時間）
            float timeMarkers = 0.0;
            for (int i = 0; i < 12; i++) {
                float targetAngle = float(i) * 3.14159 * 2.0 / 12.0;
                float angleDiff = abs(angle - targetAngle);
                angleDiff = min(angleDiff, abs(angleDiff - 6.28318));
                
                if (dist > 0.4 && dist < 0.48 && angleDiff < 0.1) {
                    // ゴシック風のとがった形状
                    float gothic = 1.0 - smoothstep(0.05, 0.1, angleDiff);
                    gothic *= smoothstep(0.4, 0.42, dist) * smoothstep(0.48, 0.46, dist);
                    timeMarkers += gothic;
                }
            }
            
            // 錬金術シンボル（中央の神秘的な模様）
            float alchemySymbol = 0.0;
            if (dist < 0.15) {
                // 複雑な幾何学模様
                float symbol = sin(angle * 6.0) * sin(dist * 30.0 + time);
                symbol += cos(angle * 4.0 + time * 0.5) * cos(dist * 20.0);
                alchemySymbol = smoothstep(0.3, 0.7, symbol * 0.5 + 0.5) * 0.5;
            }
            
            // ローズウィンドウパターン（外側）
            float roseWindow = 0.0;
            if (dist > 0.5 && dist < 0.6) {
                float petals = sin(angle * 8.0) * 0.5 + 0.5;
                petals *= sin(dist * 40.0) * 0.5 + 0.5;
                roseWindow = smoothstep(0.6, 0.8, petals) * 0.3;
            }
            
            // 基本の石の色
            vec3 baseStone = mix(stoneColor * 0.7, stoneColor, stonePattern);
            
            // 金の装飾要素
            float goldElements = orbits + timeMarkers + alchemySymbol + roseWindow;
            goldElements = clamp(goldElements, 0.0, 1.0);
            
            vec3 finalColor = mix(baseStone, goldColor * 0.9, goldElements);
            
            // 石工の陰影効果
            vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
            float NdotL = max(dot(vNormal, lightDir), 0.0);
            
            // 深い影と明るいハイライト（ゴシック的コントラスト）
            float shadow = smoothstep(0.2, 0.6, NdotL);
            
            vec3 viewDir = normalize(cameraPosition - vWorldPosition);
            vec3 halfVector = normalize(lightDir + viewDir);
            float NdotH = max(dot(vNormal, halfVector), 0.0);
            
            // 金属部分のスペキュラー
            float specular = pow(NdotH, 32.0) * goldElements;
            
            // 古い石の重厚感
            finalColor *= (shadow * 0.6 + 0.4);
            finalColor += specular * goldColor;
            
            // 時代の重みを表現する暗さ
            finalColor *= 0.8;
            
            gl_FragColor = vec4(finalColor, 1.0);
        }
    `;

    // ゴシック時計針シェーダー
    const gothicHandVertexShader = `
        varying vec3 vPosition;
        varying vec3 vNormal;
        varying vec2 vUv;
        
        void main() {
            vPosition = position;
            vNormal = normalize(normalMatrix * normal);
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `;

    const gothicHandFragmentShader = `
        uniform vec3 goldColor;
        uniform vec3 ironColor;
        varying vec3 vPosition;
        varying vec3 vNormal;
        varying vec2 vUv;
        
        void main() {
            // ゴシック的な装飾パターン
            float pattern = 0.0;
            
            // 中央の稜線
            pattern += smoothstep(0.45, 0.5, vUv.y) - smoothstep(0.5, 0.55, vUv.y);
            
            // 装飾的な刻み
            pattern += step(0.9, sin(vUv.x * 20.0)) * 0.3;
            
            // 先端の装飾
            if (vUv.x > 0.8) {
                pattern += smoothstep(0.8, 1.0, vUv.x) * 0.5;
            }
            
            vec3 handColor = mix(ironColor, goldColor, pattern);
            
            // 鍛造鉄の質感
            vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
            float NdotL = max(dot(vNormal, lightDir), 0.0);
            
            vec3 viewDir = normalize(cameraPosition - vPosition);
            vec3 reflectDir = reflect(-lightDir, vNormal);
            float specular = pow(max(dot(viewDir, reflectDir), 0.0), 16.0) * pattern;
            
            vec3 finalColor = handColor * (NdotL * 0.7 + 0.3) + specular * goldColor * 0.7;
            
            gl_FragColor = vec4(finalColor, 1.0);
        }
    `;

    // 中世ヨーロッパカラーパレット
    const colors = {
        stone: new THREE.Color(0xe8e0d6),      // 石灰岩色
        shadow: new THREE.Color(0x2a2a2a),     // 深い影
        gold: new THREE.Color(0xd4af37),       // 古典的金色
        iron: new THREE.Color(0x3a3a3a)        // 鍛造鉄色
    };

    // メイン天体グループ
    const astrolabeGroup = new THREE.Group();

    // ゴシック石造天体
    const celestialGeometry = new THREE.SphereGeometry(2, 128, 128);
    const celestialMaterial = new THREE.ShaderMaterial({
        vertexShader: gothicStoneVertexShader,
        fragmentShader: gothicStoneFragmentShader,
        uniforms: {
            time: { value: 0 },
            goldColor: { value: colors.gold },
            stoneColor: { value: colors.stone },
            shadowColor: { value: colors.shadow }
        }
    });
    const celestialSphere = new THREE.Mesh(celestialGeometry, celestialMaterial);
    celestialSphere.castShadow = true;
    celestialSphere.receiveShadow = true;
    astrolabeGroup.add(celestialSphere);

    // ゴシック様式の時計針
    const createGothicHand = (length, width, height) => {
        // 先細りの針の形状
        const handShape = new THREE.Shape();
        handShape.moveTo(0, -width/2);
        handShape.lineTo(length * 0.8, -width/3);
        handShape.lineTo(length, 0);           // 尖った先端
        handShape.lineTo(length * 0.8, width/3);
        handShape.lineTo(0, width/2);
        handShape.lineTo(-0.1, 0);
        
        const extrudeSettings = {
            depth: height,
            bevelEnabled: true,
            bevelSegments: 2,
            steps: 2,
            bevelSize: 0.02,
            bevelThickness: 0.02
        };
        
        const handGeometry = new THREE.ExtrudeGeometry(handShape, extrudeSettings);
        const handMaterial = new THREE.ShaderMaterial({
            vertexShader: gothicHandVertexShader,
            fragmentShader: gothicHandFragmentShader,
            uniforms: {
                goldColor: { value: colors.gold },
                ironColor: { value: colors.iron }
            }
        });
        
        const hand = new THREE.Mesh(handGeometry, handMaterial);
        hand.castShadow = true;
        return hand;
    };

    // 時計針グループ
    const clockGroup = new THREE.Group();
    
    // 時針（短く重厚）
    const hourHand = createGothicHand(1.0, 0.12, 0.05);
    clockGroup.add(hourHand);
    
    // 分針（長く鋭利）
    const minuteHand = createGothicHand(1.4, 0.08, 0.04);
    clockGroup.add(minuteHand);
    
    // 秒針（最長で細い）
    const secondHand = createGothicHand(1.7, 0.05, 0.02);
    clockGroup.add(secondHand);
    
    astrolabeGroup.add(clockGroup);

    // 外側のゴシックアーチリング
    const createGothicRing = (radius, height) => {
        const points = [];
        const segments = 24;
        
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            // ゴシックアーチの形状
            const archHeight = Math.abs(Math.sin(angle * 6)) * 0.2 + height;
            points.push(new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
        }
        
        const ringGeometry = new THREE.LatheGeometry(points, 32);
        const ringMaterial = new THREE.MeshStandardMaterial({
            color: colors.gold,
            metalness: 0.8,
            roughness: 0.3
        });
        
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.castShadow = true;
        return ring;
    };

    // 装飾リング
    const outerRing = createGothicRing(3.2, 0.1);
    outerRing.rotation.x = Math.PI / 2;
    astrolabeGroup.add(outerRing);

    // 天体の軌道リング（アストロラーベ風）
    for (let i = 0; i < 3; i++) {
        const orbitRadius = 2.6 + i * 0.3;
        const orbitGeometry = new THREE.TorusGeometry(orbitRadius, 0.02, 8, 64);
        const orbitMaterial = new THREE.MeshStandardMaterial({
            color: colors.gold,
            metalness: 0.9,
            roughness: 0.1,
            transparent: true,
            opacity: 0.7
        });
        const orbit = new THREE.Mesh(orbitGeometry, orbitMaterial);
        orbit.rotation.x = Math.PI / 2;
        orbit.rotation.z = (i * Math.PI) / 6;
        astrolabeGroup.add(orbit);
    }

    // 中世的ライティング
    const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
    scene.add(ambientLight);

    // メインライト（ステンドグラスからの光）
    const cathedralLight = new THREE.DirectionalLight(0xfff5e6, 1.5);
    cathedralLight.position.set(8, 12, 6);
    cathedralLight.castShadow = true;
    cathedralLight.shadow.mapSize.width = 2048;
    cathedralLight.shadow.mapSize.height = 2048;
    cathedralLight.shadow.camera.near = 0.1;
    cathedralLight.shadow.camera.far = 50;
    cathedralLight.shadow.camera.left = -15;
    cathedralLight.shadow.camera.right = 15;
    cathedralLight.shadow.camera.top = 15;
    cathedralLight.shadow.camera.bottom = -15;
    scene.add(cathedralLight);

    // サブライト（蝋燭の光）
    const candleLight = new THREE.PointLight(0xffaa44, 0.8, 20);
    candleLight.position.set(-5, -3, 8);
    scene.add(candleLight);

    // ゴールドのリムライト
    const goldRim = new THREE.PointLight(colors.gold, 0.6, 15);
    goldRim.position.set(0, 0, 8);
    scene.add(goldRim);

    // シーンに追加
    scene.add(astrolabeGroup);

    // カメラ配置
    camera.position.set(7, 4, 7);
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

    // 時計の更新
    const updateGothicClock = () => {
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
        updateGothicClock();
        
        // シェーダーの時間更新
        celestialMaterial.uniforms.time.value = elapsedTime;
        
        // 厳かな回転
        celestialSphere.rotation.y += 0.003;
        
        // 外輪の荘厳な動き
        outerRing.rotation.z += 0.004;
        
        // 天体軌道の動き
        astrolabeGroup.children.forEach((child, index) => {
            if (child.geometry && child.geometry.type === 'TorusGeometry') {
                child.rotation.y += (index + 1) * 0.001;
            }
        });
        
        // 大聖堂の重厚な浮遊
        astrolabeGroup.position.y = Math.sin(elapsedTime * 0.4) * 0.15;
        astrolabeGroup.rotation.x = Math.sin(elapsedTime * 0.2) * 0.08;
        
        // マウス追従（控えめ）
        const targetX = mouseX * 2;
        const targetY = mouseY * 1.5 + 4;
        camera.position.x += (targetX - camera.position.x) * 0.04;
        camera.position.y += (targetY - camera.position.y) * 0.04;
        camera.lookAt(0, 0, 0);
        
        // 蝋燭の光の揺らぎ
        candleLight.intensity = 0.8 + Math.sin(elapsedTime * 3) * 0.2;
        candleLight.position.x = -5 + Math.sin(elapsedTime * 2) * 0.5;
        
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