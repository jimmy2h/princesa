// scene3d.js - Configuración del entorno 3D

let scene, camera, renderer, modelGroup, landscapeGroup;
let ambientLight, directionalLight, princessLight;
let sunMesh, meadowMesh, mountains = [];
let castleParts = [], roofParts = [];
let snowParts = [], treeParts = [];
let cloudsGroup, stars;
let character = null;

// Colores del día y noche para interpolación
const dayColors = {
    sky: new THREE.Color(0x87CEEB), // Azul cielo claro
    sun: new THREE.Color(0xFFD700), // Amarillo sol
    meadow: new THREE.Color(0x55aa55), // Verde pradera
    mountain: new THREE.Color(0x4a6b5d), // Verde oscuro monte
    castle: new THREE.Color(0xdcdcdc), // Piedra gris claro
    castleRoof: new THREE.Color(0x3a5a80), // Techos azules
    snow: new THREE.Color(0xffffff),
    treeTrunk: new THREE.Color(0x8B5A2B),
    treeLeaf: new THREE.Color(0x3CB371),
    ambient: 0.6,
    directional: 0.8
};

const nightColors = {
    sky: new THREE.Color(0x050510), // Noche profunda
    sun: new THREE.Color(0xddddff), // Blanco azulado (Luna)
    meadow: new THREE.Color(0x1a2f24), // Verde noche
    mountain: new THREE.Color(0x152220), // Sombra de monte
    castle: new THREE.Color(0x1d222b), // Piedra en la penumbra
    castleRoof: new THREE.Color(0x101826), // Techos casi negros
    snow: new THREE.Color(0x556688),
    treeTrunk: new THREE.Color(0x1a0f06),
    treeLeaf: new THREE.Color(0x113311),
    ambient: 0.15,
    directional: 0.3
};

// Inicialización de la escena 3D
function init3D() {
    scene = new THREE.Scene();
    scene.background = dayColors.sky.clone();
    
    // Añadir niebla para suavizar el horizonte y fusionarlo con el cielo
    scene.fog = new THREE.Fog(scene.background, 10, 30);

    // Cámara
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.5, 6);
    camera.lookAt(0, 0, 0);

    // Renderizador
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    // Luces
    ambientLight = new THREE.AmbientLight(0xffffff, dayColors.ambient);
    scene.add(ambientLight);

    directionalLight = new THREE.DirectionalLight(0xffffff, dayColors.directional);
    directionalLight.position.set(5, 10, 7);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 1024;
    directionalLight.shadow.mapSize.height = 1024;
    scene.add(directionalLight);

    // Grupos
    modelGroup = new THREE.Group();
    scene.add(modelGroup);

    // Luz dedicada para la princesa (comienza apagada de día)
    princessLight = new THREE.PointLight(0xfff0dd, 0, 8);
    princessLight.position.set(0, 2, 3);
    modelGroup.add(princessLight);

    // Generar nuestro paisaje
    crearPaisaje();

    // Loop
    animate();
    window.addEventListener('resize', onWindowResize, false);
}

// Función para construir el paisaje 3D
function crearPaisaje() {
    landscapeGroup = new THREE.Group();
    scene.add(landscapeGroup);

    // 1. Pradera (Suelo)
    const meadowGeo = new THREE.PlaneGeometry(60, 60, 32, 32);
    // Añadir algunas ondulaciones suaves al suelo para que no sea plano
    const pos = meadowGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        // Desplazamiento en Z (que será Y tras rotar el plano)
        const z = Math.sin(x * 0.2) * Math.cos(y * 0.2) * 0.8;
        pos.setZ(i, z);
    }
    meadowGeo.computeVertexNormals(); // Recalcular luces

    const meadowMat = new THREE.MeshStandardMaterial({ 
        color: dayColors.meadow, 
        roughness: 0.9, 
        metalness: 0.05 
    });
    meadowMesh = new THREE.Mesh(meadowGeo, meadowMat);
    meadowMesh.rotation.x = -Math.PI / 2; // Ponerlo en el suelo
    meadowMesh.position.y = -1; // Justo debajo del personaje
    meadowMesh.receiveShadow = true;
    landscapeGroup.add(meadowMesh);

    // 2. Montañas (Conos estilo Low-Poly)
    const mountainMat = new THREE.MeshStandardMaterial({ 
        color: dayColors.mountain, 
        roughness: 1.0,
        flatShading: true // Estilo de arte low-poly
    });
    
    const snowMat = new THREE.MeshStandardMaterial({ 
        color: dayColors.snow, 
        roughness: 0.9,
        flatShading: true
    });

    const configMontanas = [
        { x: -10, z: -15, scale: 5, h: 6 },
        { x: 8, z: -18, scale: 7, h: 8 },
        { x: -2, z: -25, scale: 10, h: 12 },
        { x: 15, z: -15, scale: 4, h: 5 },
        { x: -18, z: -20, scale: 6, h: 7 }
    ];

    configMontanas.forEach(p => {
        const mGeo = new THREE.ConeGeometry(p.scale, p.h, 6);
        const mMesh = new THREE.Mesh(mGeo, mountainMat);
        mMesh.position.set(p.x, p.h/2 - 1, p.z);
        mMesh.receiveShadow = true;
        mMesh.castShadow = true;
        landscapeGroup.add(mMesh);
        mountains.push(mMesh);
        
        // Nieve en la cima
        const snowHeight = p.h * 0.35;
        const snowScale = p.scale * 0.35;
        const sGeo = new THREE.ConeGeometry(snowScale, snowHeight, 6);
        const sMesh = new THREE.Mesh(sGeo, snowMat);
        sMesh.position.set(p.x, (p.h - snowHeight/2) - 1 + 0.05, p.z);
        sMesh.receiveShadow = true;
        sMesh.castShadow = true;
        landscapeGroup.add(sMesh);
        snowParts.push(sMesh);
    });

    // 2.5 Castillo (Low Poly)
    const castleMat = new THREE.MeshStandardMaterial({ color: dayColors.castle, roughness: 1.0, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ color: dayColors.castleRoof, roughness: 1.0, flatShading: true });
    
    const castleGroup = new THREE.Group();
    // Lo traemos más adelante (z=-12) y a la derecha (x=5) para que no quede dentro de la montaña
    castleGroup.position.set(5.5, -0.8, -12); 
    // Escala ajustada para esta nueva distancia
    castleGroup.scale.set(0.4, 0.4, 0.4);
    castleGroup.rotation.y = -Math.PI / 5;

    // Muro principal
    const wallGeo = new THREE.BoxGeometry(5, 3.5, 5);
    const wallMesh = new THREE.Mesh(wallGeo, castleMat);
    wallMesh.position.y = 1.75; 
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    castleGroup.add(wallMesh);
    castleParts.push(wallMesh);

    // 4 Torres con techos
    const towerOffsets = [
        {x: -2.5, z: -2.5}, {x: 2.5, z: -2.5}, {x: -2.5, z: 2.5}, {x: 2.5, z: 2.5}
    ];
    
    const towerGeo = new THREE.CylinderGeometry(0.8, 0.8, 5, 8); // Octogonal low poly
    const roofGeo = new THREE.ConeGeometry(1.2, 2.5, 8);

    towerOffsets.forEach(offset => {
        // Torre
        const tMesh = new THREE.Mesh(towerGeo, castleMat);
        tMesh.position.set(offset.x, 2.5, offset.z);
        tMesh.castShadow = true;
        tMesh.receiveShadow = true;
        castleGroup.add(tMesh);
        castleParts.push(tMesh);

        // Techo cónico
        const rMesh = new THREE.Mesh(roofGeo, roofMat);
        rMesh.position.set(offset.x, 5 + 1.25, offset.z); // Altura torre + mitad techo
        rMesh.castShadow = true;
        rMesh.receiveShadow = true;
        castleGroup.add(rMesh);
        roofParts.push(rMesh);
    });

    landscapeGroup.add(castleGroup);

    // 2.8 Bosque Low-Poly
    const trunkMat = new THREE.MeshStandardMaterial({ color: dayColors.treeTrunk, roughness: 1.0, flatShading: true });
    const leafMat = new THREE.MeshStandardMaterial({ color: dayColors.treeLeaf, roughness: 0.8, flatShading: true });
    
    for(let i=0; i<40; i++) {
        let x = (Math.random() - 0.5) * 50;
        let z = -5 - Math.random() * 25;
        
        // Dejar espacio libre para el castillo y la princesa
        if (x > -8 && x < 12 && z > -18) continue;

        const trunkHeight = 1 + Math.random() * 1;
        const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, trunkHeight, 5);
        const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
        trunkMesh.position.set(x, trunkHeight/2 - 1, z);
        trunkMesh.castShadow = true;
        trunkMesh.receiveShadow = true;
        
        const leafHeight = 2 + Math.random() * 2;
        const leafGeo = new THREE.ConeGeometry(1 + Math.random()*0.5, leafHeight, 5);
        const leafMesh = new THREE.Mesh(leafGeo, leafMat);
        leafMesh.position.set(x, trunkHeight + leafHeight/2 - 1, z);
        leafMesh.castShadow = true;
        leafMesh.receiveShadow = true;
        
        // Guardar referencia del color original en userdata para la interpolación
        trunkMesh.userData.isTrunk = true;
        leafMesh.userData.isLeaf = true;
        
        landscapeGroup.add(trunkMesh);
        landscapeGroup.add(leafMesh);
        treeParts.push(trunkMesh, leafMesh);
    }

    // 3. Sol (Esfera luminosa en el cielo)
    const sunGeo = new THREE.SphereGeometry(1.5, 32, 32);
    const sunMat = new THREE.MeshBasicMaterial({ color: dayColors.sun });
    sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.position.set(8, 8, -20);
    landscapeGroup.add(sunMesh);

    // 4. Nubes flotantes (Esponjosas pero low-poly)
    cloudsGroup = new THREE.Group();
    // flatShading da el toque low-poly, pero usaremos esferas de baja resolución
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, fog: false });
    for(let i=0; i<8; i++) {
        const cloud = new THREE.Group();
        
        // Nube clásica: 3 o 4 bolas superpuestas horizontalmente
        const numBolas = 3 + Math.floor(Math.random() * 2);
        for(let j=0; j<numBolas; j++) {
            // Icosahedron con detalle 1 o 2 es una esfera low-poly muy bonita
            const size = 1 + Math.random() * 1.5;
            const bGeo = new THREE.IcosahedronGeometry(size, 1);
            const bMesh = new THREE.Mesh(bGeo, cloudMat);
            // Distribuimos las bolas horizontalmente con algo de variación vertical
            bMesh.position.set((j - numBolas/2) * 1.5, (Math.random()-0.5)*0.5, (Math.random()-0.5)*1);
            bMesh.scale.set(1, 0.8, 1); // Las aplastamos un pelín
            cloud.add(bMesh);
        }
        
        // Bajamos las nubes para que entren en la cámara
        cloud.position.set((Math.random()-0.5)*40, 4 + Math.random()*5, -25 - Math.random()*10);
        cloud.userData = { speed: 0.01 + Math.random() * 0.02 };
        cloudsGroup.add(cloud);
    }
    scene.add(cloudsGroup);

    // 5. Estrellas
    const starGeo = new THREE.BufferGeometry();
    const starCount = 110; // Reducido a la mitad a petición tuya
    const starPos = new Float32Array(starCount * 3);
    for(let i=0; i<starCount; i++) {
        // Al haber menos, las concentramos más en el centro de la pantalla (spread 50 en vez de 80)
        starPos[i*3] = (Math.random() - 0.5) * 50; 
        starPos[i*3+1] = Math.random() * 15;       
        starPos[i*3+2] = -35 - Math.random() * 15; 
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    
    // Crear textura con forma de estrella de 5 puntas
    const starCanvas = document.createElement('canvas');
    starCanvas.width = 64; starCanvas.height = 64;
    const ctx = starCanvas.getContext('2d');
    
    const cx = 32, cy = 32, spikes = 5, outerRadius = 30, innerRadius = 15;
    let rot = Math.PI / 2 * 3;
    let x = cx, y = cy;
    let step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let j = 0; j < spikes; j++) {
        x = cx + Math.cos(rot) * outerRadius;
        y = cy + Math.sin(rot) * outerRadius;
        ctx.lineTo(x, y);
        rot += step;

        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        ctx.lineTo(x, y);
        rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fillStyle = 'white';
    ctx.fill();
    
    const starTex = new THREE.CanvasTexture(starCanvas);

    const starMat = new THREE.PointsMaterial({ 
        color: 0xffffff, 
        size: 1.25, // Reducido un 50% a petición tuya (antes 2.5)
        transparent: true, 
        opacity: 0, 
        fog: false,
        map: starTex,
        alphaTest: 0.1
    });
    stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);
}

// Función asíncrona para cargar el modelo GLTF
async function cargarPersonajeReal() {
    const loader = new THREE.GLTFLoader();
    
    // Motor de descompresión para archivos pesados de Spline (Draco)
    const dracoLoader = new THREE.DRACOLoader();
    dracoLoader.setDecoderPath('https://unpkg.com/three@0.128.0/examples/js/libs/draco/');
    loader.setDRACOLoader(dracoLoader);
    
    const urlModelo = 'assets/elsa-3.glb';
    
    const loadGLTF = (url) => {
        return new Promise((resolve, reject) => {
            loader.load(url, resolve, undefined, reject);
        });
    };

    try {
        const gltf = await loadGLTF(urlModelo);
        character = gltf.scene;
        
        character.traverse((node) => {
            if (node.isMesh) {
                node.castShadow = true;
                node.receiveShadow = true;
            }
            // Apagamos luces intrusas de Spline
            if (node.isLight || node.isCamera) {
                node.visible = false; 
            }
        });
        
        // Fijamos tamaño manual, esquivando las cajas gigantes de Spline
        const scale = 0.5;
        character.scale.set(scale, scale, scale);
        character.position.set(0, 0, 0);
        const pivot = new THREE.Group();
        pivot.add(character);
        
        modelGroup.add(pivot);
        character = pivot; 
        console.log("Modelo de la princesa cargado con éxito.");
        
    } catch (error) {
        // ERROR LOG ON SCREEN
        const errDiv = document.createElement('div');
        errDiv.style.position = 'fixed';
        errDiv.style.top = '10px';
        errDiv.style.left = '10px';
        errDiv.style.background = 'red';
        errDiv.style.color = 'white';
        errDiv.style.padding = '20px';
        errDiv.style.zIndex = '9999';
        errDiv.innerHTML = "<b>Error al cargar el archivo 3D:</b><br>" + error.toString();
        document.body.appendChild(errDiv);

        console.warn("No se pudo cargar '" + urlModelo + "'. Generando geometría de emergencia...", error);
        const geometry = new THREE.BoxGeometry(1, 2, 1);
        const material = new THREE.MeshStandardMaterial({ color: 0xff69b4 }); 
        const fallbackMesh = new THREE.Mesh(geometry, material);
        
        fallbackMesh.castShadow = true;
        fallbackMesh.receiveShadow = true;
        fallbackMesh.name = "CuerpoBase"; 
        fallbackMesh.position.y = 1; 
        
        modelGroup.add(fallbackMesh);
        character = fallbackMesh;
    }
}

function actualizarTransformacionPorScroll(porcentajeScroll) {
    if (character) {
        // En lugar de hundirla, la dejamos flotando/girando en su sitio para que no atraviese el suelo
        character.rotation.y = porcentajeScroll * Math.PI * 2;
    }

    // Transición fluida del paisaje entero basada en el porcentaje del scroll
    if (scene && sunMesh && meadowMesh) {
        // Interpolación (Lerp) de colores: de 0 (Día) a 1 (Noche)
        const lerpFactor = porcentajeScroll; 

        // 1. Cielo y Niebla
        scene.background.copy(dayColors.sky).lerp(nightColors.sky, lerpFactor);
        scene.fog.color.copy(scene.background);

        // 2. Sol transformándose en Luna
        sunMesh.material.color.copy(dayColors.sun).lerp(nightColors.sun, lerpFactor);
        // Desplazamiento orbital: El sol sube, se va a la izquierda y baja un poco simulando un arco
        sunMesh.position.y = 8 + Math.sin(lerpFactor * Math.PI) * 4; 
        sunMesh.position.x = 8 - (16 * lerpFactor); 

        // 3. Suelo, Montañas y Castillo
        meadowMesh.material.color.copy(dayColors.meadow).lerp(nightColors.meadow, lerpFactor);
        mountains.forEach(m => m.material.color.copy(dayColors.mountain).lerp(nightColors.mountain, lerpFactor));
        castleParts.forEach(c => c.material.color.copy(dayColors.castle).lerp(nightColors.castle, lerpFactor));
        roofParts.forEach(r => r.material.color.copy(dayColors.castleRoof).lerp(nightColors.castleRoof, lerpFactor));

        // Nieve y árboles
        snowParts.forEach(s => s.material.color.copy(dayColors.snow).lerp(nightColors.snow, lerpFactor));
        treeParts.forEach(t => {
            if (t.userData.isTrunk) t.material.color.copy(dayColors.treeTrunk).lerp(nightColors.treeTrunk, lerpFactor);
            if (t.userData.isLeaf) t.material.color.copy(dayColors.treeLeaf).lerp(nightColors.treeLeaf, lerpFactor);
        });

        // Nubes (se oscurecen por la noche, pero menos para que no parezcan rocas)
        if (cloudsGroup) {
            cloudsGroup.children.forEach(c => {
                c.children.forEach(mesh => mesh.material.color.copy(new THREE.Color(0xffffff)).lerp(new THREE.Color(0x7788aa), lerpFactor));
            });
        }
        
        // Estrellas (aparecen a medida que se hace de noche)
        if (stars) {
            // Hacemos que aparezcan mucho antes (al 20% del scroll) y brillen al máximo rápidamente
            stars.material.opacity = Math.max(0, Math.min(1, (lerpFactor - 0.2) * 2.0));
        }

        // 4. Intensidad y Color de las luces
        ambientLight.intensity = dayColors.ambient + (nightColors.ambient - dayColors.ambient) * lerpFactor;
        directionalLight.intensity = dayColors.directional + (nightColors.directional - dayColors.directional) * lerpFactor;
        
        // Tinte azulado para la luz direccional por la noche
        const lightColor = new THREE.Color(0xffffff).lerp(new THREE.Color(0x5555aa), lerpFactor);
        directionalLight.color.copy(lightColor);

        // Encender la luz personal de la princesa gradualmente
        if (princessLight) {
            princessLight.intensity = lerpFactor * 1.5; // Brilla más cuanto más oscuro está
        }
    }
}

function activarModoNocturno(esNoche) {
    // La transición abrupta quedó obsoleta. Ahora todo fluye de forma continua
    // en actualizarTransformacionPorScroll gracias a la interpolación lineal (Lerp).
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    
    // Animar nubes
    if (cloudsGroup) {
        cloudsGroup.children.forEach(cloud => {
            cloud.position.x += cloud.userData.speed;
            // Si la nube se sale mucho por la derecha, vuelve por la izquierda
            if (cloud.position.x > 30) {
                cloud.position.x = -40;
            }
        });
    }
    
    // Si hay estrellas, podemos darles un sutil movimiento rotatorio
    if (stars) {
        stars.rotation.y += 0.0002;
    }

    renderer.render(scene, camera);
}

// Inicialización
document.addEventListener("DOMContentLoaded", () => {
    init3D();
    cargarPersonajeReal();
});
