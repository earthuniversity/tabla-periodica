document.addEventListener('DOMContentLoaded', async () => {
    const contenedorTabla = document.getElementById('tabla-periodica');
    const panelDetalles = document.getElementById('panel-detalles-elemento');
    const contenedorLeyenda = document.getElementById('leyenda-categoria');
    const botonTema = document.getElementById('boton-tema');
    const iconoTema = document.getElementById('icono-tema');

    // Gestión del Tema
    const iconLuz = `
        <circle cx="12" cy="12" r="5"></circle>
        <line x1="12" y1="1" x2="12" y2="3"></line>
        <line x1="12" y1="21" x2="12" y2="23"></line>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line x1="1" y1="12" x2="3" y2="12"></line>
        <line x1="21" y1="12" x2="23" y2="12"></line>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>`;

    const iconOscuro = `
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;

    // Inicializar Tema desde localStorage
    if (localStorage.getItem('tema') === 'claro') {
        document.body.classList.add('tema-claro');
        iconoTema.innerHTML = iconOscuro;
    }

    botonTema.addEventListener('click', () => {
        botonTema.classList.add('girar');
        setTimeout(() => botonTema.classList.remove('girar'), 500);

        if (document.body.classList.contains('tema-claro')) {
            document.body.classList.remove('tema-claro');
            localStorage.setItem('tema', 'oscuro');
            iconoTema.innerHTML = iconLuz;
        } else {
            document.body.classList.add('tema-claro');
            localStorage.setItem('tema', 'claro');
            iconoTema.innerHTML = iconOscuro;
        }
    });

    // Campos del panel de detalles
    const dNumero = document.getElementById('detalle-numero');
    const dMasa = document.getElementById('detalle-masa');
    const dSimbolo = document.getElementById('detalle-simbolo');
    const dNombre = document.getElementById('detalle-nombre');
    const dCategoria = document.getElementById('detalle-categoria');
    const dConfiguracion = document.getElementById('detalle-configuracion');
    const dResumen = document.getElementById('detalle-resumen');

    const dFusion = document.getElementById('detalle-fusion');
    const dEbullicion = document.getElementById('detalle-ebullicion');
    const dDescubridor = document.getElementById('detalle-descubridor');
    
    // Configuración TTS (Audio)
    const botonAudio = document.getElementById('boton-leer-audio');
    const iconoVoz = botonAudio.querySelector('.icono-voz');
    const iconoSilencio = botonAudio.querySelector('.icono-silencio');
    let synth = window.speechSynthesis;
    let utterance = null;

    let datosElementos = [];

    // Normalizar la categoría para usarla como clase CSS
    const normalizarCategoria = (categoria) => {
        if (!categoria) return 'desconocido';
        if (categoria.toLowerCase().startsWith('desconocido')) return 'desconocido';
        return categoria.replace(/ /g, '-').replace(/,/g, '').toLowerCase();
    };

    try {
        // En vez de usar fetch, leemos la variable global periodicData declarada en elements_data.js
        if (typeof periodicData !== 'undefined' && periodicData.elements) {
            datosElementos = periodicData.elements;
            construirTabla(datosElementos);
            construirLeyenda(datosElementos);
        } else {
            throw new Error("La variable periodicData no está definida.");
        }
    } catch (error) {
        console.error('Error al cargar los datos de la tabla periódica:', error);
        contenedorTabla.innerHTML = '<p style="color:red">Error cargando datos. Asegúrese de que el script elements_data.js esté cargado correctamente.</p>';
    }

    function construirTabla(elementos) {
        // Remover elementos existentes pero mantener el panel de detalles
        const elementosAntiguos = contenedorTabla.querySelectorAll('.elemento');
        elementosAntiguos.forEach(el => el.remove());

        elementos.forEach(elemento => {
            const elDiv = document.createElement('div');
            elDiv.classList.add('elemento');

            const categoriaEsp = elemento.category_es || elemento.category || 'Desconocido';
            const claseCategoria = normalizarCategoria(categoriaEsp);

            elDiv.classList.add(claseCategoria);

            // Posicionamiento en el CSS Grid original numérico
            elDiv.style.gridColumn = elemento.xpos;
            elDiv.style.gridRow = elemento.ypos;

            elDiv.innerHTML = `
                <span class="elem-numero">${elemento.number}</span>
                <span class="elem-simbolo">${elemento.symbol}</span>
                <span class="elem-nombre">${elemento.name}</span>
            `;

            // Atributos de accesibilidad
            elDiv.setAttribute('role', 'button');
            elDiv.setAttribute('tabindex', '0');
            elDiv.setAttribute('aria-label', `${elemento.name}, número atómico ${elemento.number}`);

            // Interactividad
            const toggleElemento = () => actualizarDetalles(elemento, claseCategoria, categoriaEsp, true);

            elDiv.addEventListener('mouseenter', () => actualizarDetalles(elemento, claseCategoria, categoriaEsp, false));
            elDiv.addEventListener('click', toggleElemento);
            elDiv.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleElemento();
                }
            });

            contenedorTabla.appendChild(elDiv);
        });
    }

    function actualizarDetalles(elemento, claseCategoria, categoriaEsp, esClick = false) {
        // Cortar audio actual y resetear botón sin importar qué elemento o evento sea
        if (synth.speaking) {
            synth.cancel();
            resetAudioButton();
        }

        // Lógica de alternancia (toggle): Si es clic, el panel está visible, y es el mismo elemento, lo cerramos.
        const estaVisible = !panelDetalles.classList.contains('oculto');
        const esMismoElemento = (dNumero.textContent == elemento.number);

        if (esClick && estaVisible && esMismoElemento) {
            panelDetalles.classList.add('oculto');
            // Opcionalmente podemos resetear el número para que un hover inmediato vuelva a abrirlo si es necesario
            dNumero.textContent = '';
            return;
        }

        panelDetalles.classList.remove('oculto');

        dNumero.textContent = elemento.number;
        dMasa.textContent = elemento.atomic_mass ? elemento.atomic_mass.toFixed(3) : 'N/A';
        dSimbolo.textContent = elemento.symbol;
        dNombre.textContent = elemento.name;
        dCategoria.textContent = categoriaEsp;
        dConfiguracion.textContent = elemento.electron_configuration || '';
        dResumen.textContent = elemento.summary || '';

        dFusion.textContent = elemento.melt ? elemento.melt : 'N/A';
        dEbullicion.textContent = elemento.boil ? elemento.boil : 'N/A';
        dDescubridor.textContent = elemento.discovered_by || 'Desconocido';

        // Actualizar el color principal de los datos para coincidir con la categoría
        const coloresBorde = {
            'metal-alcalino': 'var(--color-metal-alcalino)',
            'metal-alcalinotérreo': 'var(--color-metal-alcalinotérreo)',
            'metal-de-transición': 'var(--color-metal-de-transición)',
            'metal-post-transición': 'var(--color-metal-post-transición)',
            'metaloide': 'var(--color-metaloide)',
            'no-metal-poliatómico': 'var(--color-no-metal-poliatómico)',
            'no-metal-diatómico': 'var(--color-no-metal-diatómico)',
            'gas-noble': 'var(--color-gas-noble)',
            'lantánido': 'var(--color-lantánido)',
            'actínido': 'var(--color-actínido)',
            'desconocido': 'var(--color-desconocido)'
        };

        let color = coloresBorde[claseCategoria] || 'var(--color-desconocido)';
        panelDetalles.style.borderTop = `4px solid ${color}`;
        panelDetalles.style.setProperty('--shadow-color', `${color}30`);
    }

    function construirLeyenda(elementos) {
        const categorias = new Set();
        elementos.forEach(el => {
            const catEs = el.category_es || el.category;
            if (catEs && !catEs.toLowerCase().startsWith('desconocido')) {
                categorias.add(catEs);
            }
        });

        // Agregar "Desconocido" al final
        categorias.add('Desconocido');

        contenedorLeyenda.innerHTML = '';
        categorias.forEach(cat => {
            const claseCategoria = normalizarCategoria(cat);
            const li = document.createElement('li');
            li.classList.add('item-leyenda');

            const etiqueta = cat.charAt(0).toUpperCase() + cat.slice(1);

            li.innerHTML = `
                <div class="color-leyenda" style="background: var(--color-${claseCategoria});"></div>
                <span>${etiqueta}</span>
            `;

            // Efecto Hover de familia
            li.addEventListener('mouseenter', () => destacarCategoria(claseCategoria));
            li.addEventListener('mouseleave', limpiarDestacado);

            contenedorLeyenda.appendChild(li);
        });
    }

    function destacarCategoria(claseCategoria) {
        const todosElementos = document.querySelectorAll('.elemento');
        todosElementos.forEach(el => {
            if (!el.classList.contains(claseCategoria)) {
                el.style.opacity = '0.1';
            } else {
                el.style.opacity = '1';
                el.style.transform = 'scale(1.05)';
                el.style.zIndex = '5';
            }
        });
    }

    function limpiarDestacado() {
        const todosElementos = document.querySelectorAll('.elemento');
        todosElementos.forEach(el => {
            el.style.opacity = '';
            el.style.transform = '';
            el.style.zIndex = '';
        });
    }
    
    // --- Lógica del Reproductor de Voz (TTS) ---
    function resetAudioButton() {
        botonAudio.classList.remove('leyendo');
        iconoVoz.style.display = 'block';
        iconoSilencio.style.display = 'none';
    }

    botonAudio.addEventListener('click', () => {
        if (synth.speaking) {
            // Si ya está hablando, lo silenciamos abortando
            synth.cancel();
            resetAudioButton();
        } else {
            // Reproducir un nuevo audio
            const textoALeer = `${dNombre.textContent}. ${dResumen.textContent}`;
            utterance = new SpeechSynthesisUtterance(textoALeer);
            
            // Preferir español local sino genérico
            utterance.lang = 'es-ES'; 
            
            utterance.onend = () => resetAudioButton();
            utterance.onerror = () => resetAudioButton();

            synth.speak(utterance);
            
            // Visuales de "Reproduciendo"
            botonAudio.classList.add('leyendo');
            iconoVoz.style.display = 'none';
            iconoSilencio.style.display = 'block';
        }
    });

});
