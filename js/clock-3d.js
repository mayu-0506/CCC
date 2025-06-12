// 時計モチーフの惑星 - 3Dビジュアライゼーション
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
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // カスタムシェーダー - 惑星の表面
    const planetVertexShader = `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            vPosition = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `;

    const planetFragmentShader = `
        uniform sampler2D clockTexture;
        uniform float time;
        uniform vec3 lightPosition;
        
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
            // 基本的な惑星の色
            vec3 baseColor = vec3(0.1, 0.15, 0.25);
            vec3 clockColor = vec3(0.83, 0.69, 0.22); // 金色
            
            // 時計の文字盤パターン
            vec2 center = vec2(0.5, 0.5);
            float dist = distance(vUv, center);
            float clockFace = smoothstep(0.45, 0.4, dist);
            
            // 時計の目盛り（12時間）
            float angle = atan(vUv.y - 0.5, vUv.x - 0.5);
            float hourMarks = 0.0;
            for (int i = 0; i < 12; i++) {
                float targetAngle = float(i) * 3.14159 * 2.0 / 12.0;
                float angleDiff = abs(angle - targetAngle);
                angleDiff = min(angleDiff, abs(angleDiff - 6.28318));
                if (angleDiff < 0.15) {
                    hourMarks = max(hourMarks, smoothstep(0.1, 0.05, angleDiff));
                }
            }
            hourMarks *= clockFace;
            
            // 分の目盛り（60分）
            float minuteMarks = 0.0;
            for (int i = 0; i < 60; i++) {
                float targetAngle = float(i) * 3.14159 * 2.0 / 60.0;
                float angleDiff = abs(angle - targetAngle);
                angleDiff = min(angleDiff, abs(angleDiff - 6.28318));
                if (angleDiff < 0.03 && mod(float(i), 5.0) != 0.0) {
                    minuteMarks = max(minuteMarks, smoothstep(0.02, 0.01, angleDiff) * 0.5);
                }
            }
            minuteMarks *= clockFace;
            
            // 同心円（時計の輪郭）
            float circles = 0.0;
            circles += smoothstep(0.35, 0.37, dist) - smoothstep(0.37, 0.39, dist);
            circles += smoothstep(0.42, 0.43, dist) - smoothstep(0.43, 0.44, dist);
            
            // 数字の位置（12, 3, 6, 9）
            float numbers = 0.0;
            vec2 twelve = vec2(0.5, 0.7);
            vec2 three = vec2(0.7, 0.5);
            vec2 six = vec2(0.5, 0.3);
            vec2 nine = vec2(0.3, 0.5);
            
            numbers += smoothstep(0.08, 0.05, distance(vUv, twelve));
            numbers += smoothstep(0.08, 0.05, distance(vUv, three));
            numbers += smoothstep(0.08, 0.05, distance(vUv, six));
            numbers += smoothstep(0.08, 0.05, distance(vUv, nine));
            
            // エネルギーの流れ
            float energy = sin(time * 2.0 + dist * 10.0) * 0.5 + 0.5;
            vec3 energyColor = mix(baseColor, clockColor, energy * 0.3);
            
            // ライティング
            vec3 lightDir = normalize(lightPosition - vPosition);
            float diffuse = max(dot(vNormal, lightDir), 0.0);
            
            // リムライト
            vec3 viewDir = normalize(cameraPosition - vPosition);
            float rim = 1.0 - max(dot(viewDir, vNormal), 0.0);
            rim = pow(rim, 3.0);
            
            // 最終的な色
            vec3 finalColor = mix(energyColor, clockColor, clockFace * 0.5);
            finalColor += hourMarks * vec3(1.0, 0.85, 0.0) * 1.5;
            finalColor += minuteMarks * vec3(1.0, 0.9, 0.3);
            finalColor += circles * vec3(1.0, 0.8, 0.0);
            finalColor += numbers * vec3(1.0, 1.0, 0.5) * 2.0;
            finalColor *= diffuse + 0.3;
            finalColor += rim * clockColor * 0.5;
            
            gl_FragColor = vec4(finalColor, 1.0);
        }
    `;

    // 大気圏シェーダー
    const atmosphereVertexShader = `
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
            vNormal = normalize(normalMatrix * normal);
            vPosition = (modelMatrix * vec4(position, 1.0)).xyz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `;

    const atmosphereFragmentShader = `
        uniform vec3 lightPosition;
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
            vec3 atmosphereColor = vec3(0.83, 0.69, 0.22);
            
            vec3 viewDir = normalize(cameraPosition - vPosition);
            float rim = 1.0 - max(dot(viewDir, vNormal), 0.0);
            rim = pow(rim, 2.0);
            
            vec3 lightDir = normalize(lightPosition - vPosition);
            float sun = max(dot(vNormal, lightDir), 0.0);
            
            vec3 color = atmosphereColor * rim * (sun * 0.5 + 0.5);
            float alpha = rim * 0.8;
            
            gl_FragColor = vec4(color, alpha);
        }
    `;

    // 惑星グループ
    const planetGroup = new THREE.Group();

    // 惑星の作成
    const planetGeometry = new THREE.SphereGeometry(2, 128, 128);
    const planetMaterial = new THREE.ShaderMaterial({
        vertexShader: planetVertexShader,
        fragmentShader: planetFragmentShader,
        uniforms: {
            time: { value: 0 },
            lightPosition: { value: new THREE.Vector3(5, 5, 5) },
            clockTexture: { value: null }
        }
    });
    const planet = new THREE.Mesh(planetGeometry, planetMaterial);
    planet.castShadow = true;
    planet.receiveShadow = true;
    planetGroup.add(planet);

    // 大気圏
    const atmosphereGeometry = new THREE.SphereGeometry(2.3, 64, 64);
    const atmosphereMaterial = new THREE.ShaderMaterial({
        vertexShader: atmosphereVertexShader,
        fragmentShader: atmosphereFragmentShader,
        uniforms: {
            lightPosition: { value: new THREE.Vector3(5, 5, 5) }
        },
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false
    });
    const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    planetGroup.add(atmosphere);

    // 時間のリング
    const createTimeRing = (radius, color, speed) => {
        const ringGroup = new THREE.Group();
        
        // リングの軌道
        const ringGeometry = new THREE.TorusGeometry(radius, 0.02, 16, 100);
        const ringMaterial = new THREE.MeshStandardMaterial({
            color: color,
            metalness: 0.8,
            roughness: 0.2,
            emissive: color,
            emissiveIntensity: 0.3
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = Math.PI / 2;
        ringGroup.add(ring);
        
        // 時間インジケーター
        const indicatorGeometry = new THREE.SphereGeometry(0.1, 32, 16);
        const indicatorMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: color,
            emissiveIntensity: 0.5
        });
        const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
        indicator.position.x = radius;
        ringGroup.add(indicator);
        
        // 時計の歯車装飾
        for (let i = 0; i < 12; i++) {
            const gearAngle = (i / 12) * Math.PI * 2;
            const gearGeometry = new THREE.BoxGeometry(0.06, 0.03, 0.015);
            const gearMaterial = new THREE.MeshStandardMaterial({
                color: color,
                emissive: color,
                emissiveIntensity: 0.2,
                metalness: 0.9,
                roughness: 0.1
            });
            const gear = new THREE.Mesh(gearGeometry, gearMaterial);
            gear.position.x = Math.cos(gearAngle) * radius;
            gear.position.z = Math.sin(gearAngle) * radius;
            gear.rotation.y = gearAngle;
            ringGroup.add(gear);
        }
        
        ringGroup.userData = { radius, speed, indicator };
        return ringGroup;
    };

    // 時、分、秒のリング
    const hourRing = createTimeRing(3, 0x2c3e50, 1);
    const minuteRing = createTimeRing(3.5, 0x5a6c7d, 12);
    const secondRing = createTimeRing(4, 0xd4af37, 720);
    
    planetGroup.add(hourRing);
    planetGroup.add(minuteRing);
    planetGroup.add(secondRing);

    // パーティクルシステム - 時間の粒子
    const particleCount = 2000;
    const particleGeometry = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleVelocities = new Float32Array(particleCount * 3);
    const particleSizes = new Float32Array(particleCount);
    
    for (let i = 0; i < particleCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const radius = 5 + Math.random() * 10;
        
        particlePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        particlePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        particlePositions[i * 3 + 2] = radius * Math.cos(phi);
        
        particleVelocities[i * 3] = (Math.random() - 0.5) * 0.01;
        particleVelocities[i * 3 + 1] = (Math.random() - 0.5) * 0.01;
        particleVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.01;
        
        particleSizes[i] = Math.random() * 0.05 + 0.01;
    }
    
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    particleGeometry.setAttribute('size', new THREE.BufferAttribute(particleSizes, 1));
    
    const particleMaterial = new THREE.PointsMaterial({
        color: 0xd4af37,
        size: 0.05,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // ライティング
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 1.5);
    sunLight.position.set(5, 5, 5);
    sunLight.castShadow = true;
    sunLight.shadow.camera.near = 0.1;
    sunLight.shadow.camera.far = 50;
    sunLight.shadow.camera.left = -10;
    sunLight.shadow.camera.right = 10;
    sunLight.shadow.camera.top = 10;
    sunLight.shadow.camera.bottom = -10;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    scene.add(sunLight);

    const rimLight = new THREE.PointLight(0xd4af37, 0.5, 20);
    rimLight.position.set(-5, -5, -5);
    scene.add(rimLight);

    // 惑星の内部光
    const coreLight = new THREE.PointLight(0xd4af37, 0.3, 10);
    planetGroup.add(coreLight);

    // シーンに追加
    scene.add(planetGroup);

    // カメラの位置
    camera.position.z = 8;
    camera.position.y = 2;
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
    const updateTimeRings = () => {
        const now = new Date();
        const hours = now.getHours() % 12;
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();
        const milliseconds = now.getMilliseconds();
        
        const smoothSeconds = seconds + milliseconds / 1000;
        const smoothMinutes = minutes + smoothSeconds / 60;
        const smoothHours = hours + smoothMinutes / 60;
        
        hourRing.rotation.z = (smoothHours / 12) * Math.PI * 2;
        minuteRing.rotation.z = (smoothMinutes / 60) * Math.PI * 2;
        secondRing.rotation.z = (smoothSeconds / 60) * Math.PI * 2;
    };

    // アニメーションループ
    const clock = new THREE.Clock();
    const animate = () => {
        requestAnimationFrame(animate);
        
        const elapsedTime = clock.getElapsedTime();
        
        // 時間の更新
        updateTimeRings();
        
        // シェーダーのuniform更新
        planetMaterial.uniforms.time.value = elapsedTime;
        
        // 惑星の回転
        planet.rotation.y += 0.001;
        
        // リングの浮遊アニメーション
        hourRing.position.y = Math.sin(elapsedTime * 0.5) * 0.1;
        minuteRing.position.y = Math.sin(elapsedTime * 0.5 + 1) * 0.1;
        secondRing.position.y = Math.sin(elapsedTime * 0.5 + 2) * 0.1;
        
        // パーティクルの動き
        const positions = particles.geometry.attributes.position.array;
        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] += particleVelocities[i * 3];
            positions[i * 3 + 1] += particleVelocities[i * 3 + 1];
            positions[i * 3 + 2] += particleVelocities[i * 3 + 2];
            
            // 境界チェック
            const dist = Math.sqrt(
                positions[i * 3] ** 2 + 
                positions[i * 3 + 1] ** 2 + 
                positions[i * 3 + 2] ** 2
            );
            if (dist > 15 || dist < 5) {
                particleVelocities[i * 3] *= -1;
                particleVelocities[i * 3 + 1] *= -1;
                particleVelocities[i * 3 + 2] *= -1;
            }
        }
        particles.geometry.attributes.position.needsUpdate = true;
        particles.rotation.y += 0.0002;
        
        // マウスに応じたカメラの動き
        const targetX = mouseX * 2;
        const targetY = mouseY * 2 + 2;
        camera.position.x += (targetX - camera.position.x) * 0.05;
        camera.position.y += (targetY - camera.position.y) * 0.05;
        camera.lookAt(0, 0, 0);
        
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