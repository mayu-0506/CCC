// デジタル・ホログラム地球時計 - 創造力爆発バージョン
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

    // ホログラムシェーダー - 地球表面
    const hologramVertexShader = `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        uniform float time;
        
        void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            
            // ホログラム効果のための頂点変位
            vec3 displaced = position;
            displaced += normal * sin(time * 3.0 + position.x * 5.0) * 0.05;
            displaced += normal * sin(time * 2.0 + position.y * 3.0) * 0.03;
            
            vPosition = displaced;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
    `;

    const hologramFragmentShader = `
        uniform float time;
        uniform vec3 color1;
        uniform vec3 color2;
        uniform vec3 color3;
        
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vPosition;
        
        void main() {
            // 大陸パターン (デジタル風)
            vec2 gridUv = vUv * 20.0;
            float continents = step(0.4, sin(gridUv.x * 3.0) * sin(gridUv.y * 2.0));
            
            // 時間による色の変化
            float timeWave = sin(time * 2.0 + vUv.x * 10.0 + vUv.y * 8.0) * 0.5 + 0.5;
            
            // デジタルスキャンライン
            float scanlines = sin(vUv.y * 50.0 + time * 10.0) * 0.5 + 0.5;
            scanlines = step(0.7, scanlines) * 0.3;
            
            // 緯度線・経度線 (デジタル座標系)
            float latLines = step(0.98, sin(vUv.y * 3.14159 * 8.0));
            float lonLines = step(0.98, sin(vUv.x * 3.14159 * 16.0));
            float gridLines = max(latLines, lonLines);
            
            // データフロー効果
            float dataFlow = sin(time * 5.0 + vUv.x * 20.0) * sin(time * 3.0 + vUv.y * 15.0);
            dataFlow = smoothstep(0.6, 1.0, dataFlow);
            
            // ホログラム干渉パターン
            float interference = sin(length(vPosition) * 10.0 - time * 8.0) * 0.3 + 0.7;
            
            // 最終色の計算
            vec3 oceanColor = mix(color1, color2, timeWave);
            vec3 landColor = mix(color2, color3, sin(time + vUv.x) * 0.5 + 0.5);
            
            vec3 baseColor = mix(oceanColor, landColor, continents);
            baseColor += gridLines * color3 * 2.0;
            baseColor += scanlines * color1;
            baseColor += dataFlow * color3 * 0.5;
            baseColor *= interference;
            
            // リムライト効果
            vec3 viewDir = normalize(cameraPosition - vPosition);
            float rim = 1.0 - max(dot(viewDir, vNormal), 0.0);
            rim = pow(rim, 2.0);
            baseColor += rim * color3 * 0.8;
            
            // 透明度 (ホログラム効果)
            float alpha = 0.8 + rim * 0.2 + scanlines * 0.1;
            
            gl_FragColor = vec4(baseColor, alpha);
        }
    `;

    // デジタル時計文字シェーダー
    const digitalClockVertexShader = `
        varying vec2 vUv;
        varying vec3 vPosition;
        uniform float time;
        
        void main() {
            vUv = uv;
            vPosition = position;
            
            // 文字の浮遊効果
            vec3 displaced = position;
            displaced.z += sin(time * 2.0 + position.x * 10.0) * 0.1;
            
            gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
    `;

    const digitalClockFragmentShader = `
        uniform float time;
        uniform float hours;
        uniform float minutes;
        uniform float seconds;
        varying vec2 vUv;
        varying vec3 vPosition;
        
        // デジタル数字のパターン
        float digit(vec2 uv, int num) {
            uv = fract(uv);
            uv = abs(uv - 0.5);
            float d = max(uv.x, uv.y);
            
            // 簡易デジタル数字パターン
            if (num == 0) return step(d, 0.4) - step(d, 0.3);
            if (num == 1) return step(abs(uv.x - 0.3), 0.1);
            if (num == 2) return step(d, 0.4) - step(d, 0.3) + step(abs(uv.y - 0.2), 0.1);
            if (num == 3) return step(d, 0.4) - step(d, 0.3) + step(abs(uv.y), 0.1);
            if (num == 4) return step(abs(uv.x - 0.3), 0.1) + step(abs(uv.y), 0.1);
            if (num == 5) return step(d, 0.4) - step(d, 0.3) + step(abs(uv.y + 0.2), 0.1);
            if (num == 6) return step(d, 0.4) - step(d, 0.3);
            if (num == 7) return step(abs(uv.x - 0.3), 0.1) + step(abs(uv.y - 0.4), 0.05);
            if (num == 8) return step(d, 0.4) - step(d, 0.25);
            if (num == 9) return step(d, 0.4) - step(d, 0.3) + step(abs(uv.y - 0.4), 0.05);
            return 0.0;
        }
        
        void main() {
            vec2 gridUv = vUv * 6.0; // 6x6グリッド
            vec2 cellUv = fract(gridUv);
            vec2 cellId = floor(gridUv);
            
            float digitPattern = 0.0;
            
            // 時間表示エリア
            if (cellId.y > 2.0 && cellId.y < 4.0) {
                if (cellId.x == 1.0) digitPattern = digit(cellUv, int(hours / 10.0));
                if (cellId.x == 2.0) digitPattern = digit(cellUv, int(mod(hours, 10.0)));
                if (cellId.x == 3.0) digitPattern = step(0.4, sin(time * 5.0)); // コロン
                if (cellId.x == 4.0) digitPattern = digit(cellUv, int(minutes / 10.0));
                if (cellId.x == 5.0) digitPattern = digit(cellUv, int(mod(minutes, 10.0)));
            }
            
            // 秒表示
            if (cellId.y > 1.0 && cellId.y < 2.0) {
                if (cellId.x == 2.0) digitPattern = digit(cellUv, int(seconds / 10.0));
                if (cellId.x == 3.0) digitPattern = digit(cellUv, int(mod(seconds, 10.0)));
            }
            
            // デジタルグリッド効果
            float grid = step(0.95, sin(gridUv.x * 3.14159)) + step(0.95, sin(gridUv.y * 3.14159));
            grid *= 0.3;
            
            // 色とエフェクト
            vec3 digitColor = vec3(0.0, 1.0, 0.8); // サイバーグリーン
            vec3 glowColor = vec3(0.0, 0.5, 1.0);  // サイバーブルー
            
            float glow = digitPattern * (sin(time * 3.0) * 0.3 + 0.7);
            vec3 finalColor = digitColor * digitPattern + glowColor * glow + grid * vec3(0.2, 0.2, 0.5);
            
            float alpha = max(digitPattern, grid) * 0.9;
            
            gl_FragColor = vec4(finalColor, alpha);
        }
    `;

    // メインの地球グループ
    const earthGroup = new THREE.Group();

    // ホログラム地球の作成
    const earthGeometry = new THREE.SphereGeometry(2, 128, 128);
    const earthMaterial = new THREE.ShaderMaterial({
        vertexShader: hologramVertexShader,
        fragmentShader: hologramFragmentShader,
        uniforms: {
            time: { value: 0 },
            color1: { value: new THREE.Color(0x00ffff) }, // シアン
            color2: { value: new THREE.Color(0x0080ff) }, // ブルー
            color3: { value: new THREE.Color(0x00ff80) }, // グリーン
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });
    const earth = new THREE.Mesh(earthGeometry, earthMaterial);
    earthGroup.add(earth);

    // デジタル時計表示リング
    const clockRingGeometry = new THREE.RingGeometry(2.8, 3.2, 64);
    const clockRingMaterial = new THREE.ShaderMaterial({
        vertexShader: digitalClockVertexShader,
        fragmentShader: digitalClockFragmentShader,
        uniforms: {
            time: { value: 0 },
            hours: { value: 0 },
            minutes: { value: 0 },
            seconds: { value: 0 }
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });
    const clockRing = new THREE.Mesh(clockRingGeometry, clockRingMaterial);
    clockRing.rotation.x = Math.PI / 2;
    earthGroup.add(clockRing);

    // データストリーム（螺旋状のパーティクル）
    const createDataStream = (radius, height, particleCount, color) => {
        const streamGeometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const velocities = new Float32Array(particleCount * 3);
        
        for (let i = 0; i < particleCount; i++) {
            const t = i / particleCount;
            const angle = t * Math.PI * 8; // 4回転
            const y = (t - 0.5) * height;
            
            positions[i * 3] = Math.cos(angle) * radius;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = Math.sin(angle) * radius;
            
            velocities[i * 3] = Math.random() * 0.02 - 0.01;
            velocities[i * 3 + 1] = 0.05 + Math.random() * 0.03;
            velocities[i * 3 + 2] = Math.random() * 0.02 - 0.01;
        }
        
        streamGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const streamMaterial = new THREE.PointsMaterial({
            color: color,
            size: 0.1,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        
        const stream = new THREE.Points(streamGeometry, streamMaterial);
        stream.userData = { velocities, particleCount, height };
        return stream;
    };

    // 複数のデータストリーム
    const dataStream1 = createDataStream(4, 8, 200, 0x00ffff);
    const dataStream2 = createDataStream(4.5, 8, 200, 0x00ff80);
    const dataStream3 = createDataStream(5, 8, 200, 0x8000ff);
    
    earthGroup.add(dataStream1);
    earthGroup.add(dataStream2);
    earthGroup.add(dataStream3);

    // エネルギーコア（中心の光る球）
    const coreGeometry = new THREE.SphereGeometry(0.5, 32, 32);
    const coreMaterial = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9
    });
    const energyCore = new THREE.Mesh(coreGeometry, coreMaterial);
    earthGroup.add(energyCore);

    // 時間軸インジケーター
    const createTimeAxis = () => {
        const axisGroup = new THREE.Group();
        
        // 軸の線
        const axisGeometry = new THREE.CylinderGeometry(0.02, 0.02, 10, 8);
        const axisMaterial = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.5
        });
        const axis = new THREE.Mesh(axisGeometry, axisMaterial);
        axisGroup.add(axis);
        
        // 時間マーカー
        for (let i = 0; i < 12; i++) {
            const markerGeometry = new THREE.SphereGeometry(0.1, 16, 16);
            const markerMaterial = new THREE.MeshBasicMaterial({
                color: 0x00ffff,
                emissive: 0x004444
            });
            const marker = new THREE.Mesh(markerGeometry, markerMaterial);
            marker.position.y = (i - 5.5) * 0.8;
            axisGroup.add(marker);
        }
        
        return axisGroup;
    };
    
    const timeAxis = createTimeAxis();
    timeAxis.position.x = 6;
    earthGroup.add(timeAxis);

    // ライティング
    const ambientLight = new THREE.AmbientLight(0x444444, 0.3);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0x00ffff, 1, 20);
    pointLight1.position.set(5, 5, 5);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x00ff80, 0.8, 20);
    pointLight2.position.set(-5, -5, 5);
    scene.add(pointLight2);

    // シーンに追加
    scene.add(earthGroup);

    // カメラの位置
    camera.position.set(8, 3, 8);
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

    // 時間の更新関数
    const updateTime = () => {
        const now = new Date();
        const hours = now.getHours() % 12;
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();
        
        clockRingMaterial.uniforms.hours.value = hours;
        clockRingMaterial.uniforms.minutes.value = minutes;
        clockRingMaterial.uniforms.seconds.value = seconds;
    };

    // データストリームの更新
    const updateDataStreams = (stream) => {
        const positions = stream.geometry.attributes.position.array;
        const { velocities, particleCount, height } = stream.userData;
        
        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] += velocities[i * 3];
            positions[i * 3 + 1] += velocities[i * 3 + 1];
            positions[i * 3 + 2] += velocities[i * 3 + 2];
            
            // Y軸でリセット
            if (positions[i * 3 + 1] > height / 2) {
                positions[i * 3 + 1] = -height / 2;
            }
        }
        
        stream.geometry.attributes.position.needsUpdate = true;
    };

    // アニメーションループ
    const clock = new THREE.Clock();
    const animate = () => {
        requestAnimationFrame(animate);
        
        const elapsedTime = clock.getElapsedTime();
        
        // 時間の更新
        updateTime();
        
        // シェーダーのuniform更新
        earthMaterial.uniforms.time.value = elapsedTime;
        clockRingMaterial.uniforms.time.value = elapsedTime;
        
        // 地球の回転
        earth.rotation.y += 0.005;
        
        // クロックリングの回転
        clockRing.rotation.z += 0.001;
        
        // エネルギーコアの脈動
        const pulse = Math.sin(elapsedTime * 4) * 0.2 + 1;
        energyCore.scale.setScalar(pulse);
        energyCore.material.opacity = pulse * 0.8;
        
        // データストリームの更新
        updateDataStreams(dataStream1);
        updateDataStreams(dataStream2);
        updateDataStreams(dataStream3);
        
        // データストリームの回転
        dataStream1.rotation.y += 0.01;
        dataStream2.rotation.y -= 0.008;
        dataStream3.rotation.y += 0.006;
        
        // 時間軸の回転
        timeAxis.rotation.z += 0.002;
        
        // 全体の浮遊効果
        earthGroup.position.y = Math.sin(elapsedTime * 0.5) * 0.3;
        earthGroup.rotation.x = Math.sin(elapsedTime * 0.3) * 0.1;
        
        // マウスインタラクション
        const targetX = mouseX * 3;
        const targetY = mouseY * 2 + 3;
        camera.position.x += (targetX - camera.position.x) * 0.05;
        camera.position.y += (targetY - camera.position.y) * 0.05;
        camera.lookAt(0, 0, 0);
        
        // ライトの動き
        pointLight1.position.x = Math.sin(elapsedTime) * 8;
        pointLight1.position.z = Math.cos(elapsedTime) * 8;
        pointLight2.position.x = Math.cos(elapsedTime * 0.7) * 8;
        pointLight2.position.z = Math.sin(elapsedTime * 0.7) * 8;
        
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