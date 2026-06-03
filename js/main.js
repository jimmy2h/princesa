// main.js - Lógica de interacciones y Raycaster

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Base de datos de opciones de personalización
const customizationData = {
    "CuerpoBase": [
        { label: "Piel Clara", action: "skin_light" },
        { label: "Piel Oscura", action: "skin_dark" }
    ],
    "Cabeza": [
        { label: "Cabello Rubio", action: "hair_blonde" },
        { label: "Cabello Moreno", action: "hair_brunette" },
        { label: "Corona de Oro", action: "crown_gold" }
    ],
    "Vestido": [
        { label: "Vestido Azul", action: "dress_blue" },
        { label: "Vestido Rosa", action: "dress_pink" }
    ]
};

// Variable de estado para el panel flotante
let isPanelVisible = false;
let currentNodeHovered = null;

$(document).ready(function() {
    
    // Detector de eventos del ratón
    window.addEventListener('mousemove', onMouseMove, false);
    
    // Escuchador de scroll para sincronizar animación y entorno 3D
    $(window).on('scroll', function() {
        // Calcular porcentaje del scroll (0.0 a 1.0)
        let scrollTop = $(this).scrollTop();
        let docHeight = $(document).height();
        let winHeight = $(window).height();
        
        let scrollableHeight = docHeight - winHeight;
        let porcentajeScroll = scrollableHeight > 0 ? (scrollTop / scrollableHeight) : 0;
        
        // Asegurarse de que el valor está entre 0 y 1
        porcentajeScroll = Math.max(0, Math.min(1, porcentajeScroll));
        
        // Enviar fluidamente a las funciones de Three.js si existen
        if (typeof actualizarTransformacionPorScroll === 'function') {
            actualizarTransformacionPorScroll(porcentajeScroll);
        }
        
        if (typeof activarModoNocturno === 'function') {
            activarModoNocturno(porcentajeScroll > 0.5);
        }
    });

    // Panel container interactions (para mantenerlo abierto al pasar el ratón)
    $('#customization-panel').on('mouseenter', function() {
        isPanelVisible = true;
    });
    
    $('#customization-panel').on('mouseleave', function() {
        isPanelVisible = false;
        checkAndHidePanel();
    });

    // Observer para animar las tarjetas de texto al hacer scroll
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.querySelector('.glass-card').classList.add('visible');
            } else {
                entry.target.querySelector('.glass-card').classList.remove('visible');
            }
        });
    }, { threshold: 0.4 }); // Dispara cuando el 40% de la escena es visible

    document.querySelectorAll('.story-scene').forEach(scene => {
        observer.observe(scene);
    });

    // Lógica del reproductor de música
    const bgMusic = document.getElementById('bg-music');
    const musicToggle = document.getElementById('music-toggle');
    let isMusicPlaying = false;

    if (musicToggle && bgMusic) {
        musicToggle.addEventListener('click', function() {
            if (isMusicPlaying) {
                bgMusic.pause();
                musicToggle.classList.remove('playing');
                // Cambiar el icono visualmente (opcional)
                musicToggle.textContent = '🎵'; 
                isMusicPlaying = false;
            } else {
                bgMusic.play();
                musicToggle.classList.add('playing');
                musicToggle.textContent = '⏸️';
                isMusicPlaying = true;
            }
        });
    }
});

function onMouseMove(event) {
    // Coordenadas normalizadas (-1 a +1) para el raycaster
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    // Solo operar si la escena y la cámara están inicializadas
    if (typeof scene !== 'undefined' && typeof camera !== 'undefined' && typeof modelGroup !== 'undefined' && modelGroup) {
        raycaster.setFromCamera(mouse, camera);
        
        // Intersectar con el grupo del modelo
        const intersects = raycaster.intersectObjects(modelGroup.children, true);
        
        if (intersects.length > 0) {
            // Coger el primer objeto intersectado (el más cercano)
            const object = intersects[0].object;
            const nodeName = object.name;
            
            // Verificar si el nodo tiene opciones de personalización
            if (customizationData[nodeName] && currentNodeHovered !== nodeName) {
                currentNodeHovered = nodeName;
                showCustomizationOptions(nodeName);
            }
        } else {
            // Si el ratón sale del personaje
            currentNodeHovered = null;
            checkAndHidePanel();
        }
    }
}

// Inyectar dinámicamente las opciones y mostrar el panel
function showCustomizationOptions(nodeName) {
    const options = customizationData[nodeName];
    const $optionsContainer = $('#customization-options');
    
    // Limpiar opciones anteriores
    $optionsContainer.empty();
    
    // Añadir el nombre de la parte como título pequeño
    $optionsContainer.append(`<h4>Modificando: ${nodeName}</h4><hr style="margin:5px 0 10px; border-color: rgba(0,0,0,0.1);">`);
    
    // Inyectar nuevos botones
    options.forEach(opt => {
        const btn = $(`<button class="custom-btn" data-action="${opt.action}">${opt.label}</button>`);
        btn.on('click', function() {
            console.log("Acción ejecutada:", $(this).data('action'));
            // Aquí iría la lógica para cambiar texturas o colores en el modelo
        });
        $optionsContainer.append(btn);
    });
    
    // Mostrar panel suavemente
    isPanelVisible = true;
    $('#customization-panel').fadeIn('fast');
}

// Comprobar y ocultar el panel si no está interactuando
function checkAndHidePanel() {
    // Añadimos un pequeño retraso para permitir mover el ratón desde el 3D al panel UI sin que parpadee
    setTimeout(() => {
        if (!isPanelVisible && currentNodeHovered === null) {
            $('#customization-panel').fadeOut('fast');
        }
    }, 100);
}
