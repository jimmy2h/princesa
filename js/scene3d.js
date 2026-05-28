// scene3d.js - Configuración del entorno 3D

let scene, camera, renderer, modelGroup;

// Inicialización de la escena 3D
function init3D() {
    // 1. Escena
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f5f7); // Fondo de estudio claro

    // 2. Cámara
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 1.5, 5);

    // 3. Renderizador
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true; // Soporte para sombras
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    // 4. Luces de estudio
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 7);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 1024;
    directionalLight.shadow.mapSize.height = 1024;
    scene.add(directionalLight);

    // Grupo para contener al personaje (o el fallback)
    modelGroup = new THREE.Group();
    scene.add(modelGroup);

    // Bucle de renderizado
    animate();

    // Responsive
    window.addEventListener('resize', onWindowResize, false);
}

// Función asíncrona para cargar el modelo GLTF con GLTFLoader
async function loadCharacterModel() {
    const loader = new THREE.GLTFLoader();
    
    // Encapsulando la carga en una Promesa
    const loadGLTF = (url) => {
        return new Promise((resolve, reject) => {
            loader.load(url, resolve, undefined, reject);
        });
    };

    try {
        // Obligatorio uso de async/await
        const gltf = await loadGLTF('assets/princesa_hecha.gltf');
        const character = gltf.scene;
        
        // Recorrido de los nodos para activar sombras
        character.traverse((node) => {
            if (node.isMesh) {
                node.castShadow = true;
                node.receiveShadow = true;
            }
        });
        
        character.position.set(0, 0, 0);
        modelGroup.add(character);
        console.log("Modelo de la princesa cargado con éxito.");
        
    } catch (error) {
        console.warn("No se pudo cargar 'assets/princesa_hecha.gltf'. Generando geometría de emergencia...", error);
        
        // Geometría de emergencia si falla la carga
        const geometry = new THREE.BoxGeometry(1, 2, 1);
        const material = new THREE.MeshStandardMaterial({ color: 0xff69b4 }); // Rosa princesa
        const fallbackMesh = new THREE.Mesh(geometry, material);
        
        fallbackMesh.castShadow = true;
        fallbackMesh.receiveShadow = true;
        fallbackMesh.name = "CuerpoBase"; // Nombre del nodo requerido
        
        // Posicionar para que descanse en el suelo (y=0)
        fallbackMesh.position.y = 1; 
        
        modelGroup.add(fallbackMesh);
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}

// Inicializar la escena cuando el documento esté listo
document.addEventListener("DOMContentLoaded", () => {
    init3D();
    loadCharacterModel();
});
