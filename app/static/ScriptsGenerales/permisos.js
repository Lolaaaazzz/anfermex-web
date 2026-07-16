let usuarioActual = null;
let permisosUsuario = {};

// Definición de qué roles pueden ver cada página
const RUTAS_PERMITIDAS = {
    // Dashboard principal
    '/app/static/dashboardCargas.html': {
        roles: ['admin', 'supervisor', 'operador', 'consulta'],
        permisos: ['ver_cargas']
    },
    '/app/static/descargas.html': {
        roles: ['admin', 'supervisor', 'operador', 'consulta'],
        permisos: ['ver_descargas']
    },
    '/app/static/pagos.html': {
        roles: ['admin', 'supervisor'],
        permisos: ['ver_reportes']
    },
    '/app/static/operadores.html': {
        roles: ['admin', 'supervisor'],
        permisos: ['ver_usuarios']
    },
    '/app/static/empresas.html': {
        roles: ['admin', 'supervisor'],
        permisos: ['ver_configuracion']
    },
    '/app/static/Tarifas.html': {
        roles: ['admin', 'supervisor'],
        permisos: ['ver_configuracion']
    },
    '/app/static/Concilios.html': {
        roles: ['admin', 'supervisor', 'operador'],
        permisos: ['ver_concilios']
    },
    '/app/static/Contratos.html': {
        roles: ['admin', 'supervisor', 'operador', 'consulta'],
        permisos: ['ver_contratos']
    },
    '/app/static/usuarios.html': {
        roles: ['admin'],
        permisos: ['ver_usuarios']
    },
    '/app/static/configuracion.html': {
        roles: ['admin'],
        permisos: ['ver_configuracion']
    }
};

// ============================================================
// FUNCIONES PRINCIPALES
// ============================================================

async function cargarPermisos() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token, usuario no autenticado');
            return false;
        }
        
        const response = await fetch('/api/auth/me', {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            usuarioActual = {
                id: data.id_usuario,
                username: data.nombre_usuario,
                role: data.rol
            };
            permisosUsuario = data.permisos || {};
            
            console.log('✅ Usuario cargado:', usuarioActual);
            console.log('✅ Permisos:', permisosUsuario);
            return true;
        } else if (response.status === 401) {
            // Token expirado o inválido
            localStorage.removeItem('token');
            localStorage.removeItem('role');
            window.location.href = '/app/static/index.html';
            return false;
        }
        return false;
    } catch (error) {
        console.error('Error cargando permisos:', error);
        return false;
    }
}

function tienePermiso(permiso) {
    if (!permisosUsuario) return false;
    return permisosUsuario[permiso] === true;
}

function tieneRol(rol) {
    if (!usuarioActual) return false;
    return usuarioActual.role === rol;
}

function tieneAlgunRol(roles) {
    if (!usuarioActual) return false;
    return roles.includes(usuarioActual.role);
}

function puedeVerRuta(ruta) {
    // Si no hay usuario, solo puede ver login
    if (!usuarioActual) {
        return ruta === '/app/static/index.html';
    }
    
    // Si es admin, puede ver todo
    if (usuarioActual.role === 'admin') {
        return true;
    }
    
    const config = RUTAS_PERMITIDAS[ruta];
    if (!config) {
        // Si la ruta no está configurada, solo admin puede verla
        return false;
    }
    
    // Verificar por rol
    if (config.roles && !config.roles.includes(usuarioActual.role)) {
        return false;
    }
    
    // Verificar por permisos
    if (config.permisos) {
        for (const permiso of config.permisos) {
            if (!tienePermiso(permiso)) {
                return false;
            }
        }
    }
    
    return true;
}

function verificarAccesoPagina() {
    const rutaActual = window.location.pathname;
    
    // Si está en login, permitir acceso
    if (rutaActual === '/app/static/index.html') {
        return true;
    }
    
    // Verificar si puede ver la página
    if (!puedeVerRuta(rutaActual)) {
        console.warn('🚫 Acceso denegado a:', rutaActual);
        // Redirigir a dashboard o login
        const token = localStorage.getItem('token');
        if (token) {
            // Si tiene token pero no permisos, ir a dashboard principal
            window.location.href = '/app/static/dashboardCargas.html';
        } else {
            // Si no tiene token, ir a login
            window.location.href = '/app/static/index.html';
        }
        return false;
    }
    
    return true;
}

function getNavbarItems() {
    // Configuración de items del navbar con sus permisos
    return [
        {
            id: 'nav-cargas',
            texto: 'Cargas',
            icono: 'fa-truck-loading',
            ruta: '/app/static/dashboardCargas.html',
            permiso: 'ver_cargas'
        },
        {
            id: 'nav-descargas',
            texto: 'Descargas',
            icono: 'fa-truck-moving',
            ruta: '/app/static/descargas.html',
            permiso: 'ver_descargas'
        },
        {
            id: 'nav-pagos',
            texto: 'Pagos',
            icono: 'fa-hand-holding-usd',
            ruta: '/app/static/pagos.html',
            permiso: 'ver_reportes'
        },
        {
            id: 'nav-operadores',
            texto: 'Operadores',
            icono: 'fa-user-tie',
            ruta: '/app/static/operadores.html',
            permiso: 'ver_usuarios'
        },
        {
            id: 'nav-empresas',
            texto: 'Empresas',
            icono: 'fa-building',
            ruta: '/app/static/empresas.html',
            permiso: 'ver_configuracion'
        },
        {
            id: 'nav-tarifas',
            texto: 'Tarifas',
            icono: 'fa-file-invoice-dollar',
            ruta: '/app/static/Tarifas.html',
            permiso: 'ver_configuracion'
        },
        {
            id: 'nav-concilios',
            texto: 'Concilios',
            icono: 'fa-folder',
            ruta: '/app/static/Concilios.html',
            permiso: 'ver_concilios'
        },
        {
            id: 'nav-contratos',
            texto: 'Contratos',
            icono: 'fa-file-signature',
            ruta: '/app/static/Contratos.html',
            permiso: 'ver_contratos'
        },
        {
            id: 'nav-usuarios',
            texto: 'Usuarios',
            icono: 'fa-users-cog',
            ruta: '/app/static/usuarios.html',
            permiso: 'ver_usuarios',
            soloAdmin: true
        }
    ];
}

function ocultarItemsSinPermiso() {
    // Configuración de qué items del navbar requieren qué permiso
    const items = [
        { id: 'nav-cargas', permiso: 'ver_cargas' },
        { id: 'nav-descargas', permiso: 'ver_descargas' },
        { id: 'nav-pagos', permiso: 'ver_reportes' },
        { id: 'nav-operadores', permiso: 'ver_usuarios' },
        { id: 'nav-empresas', permiso: 'ver_configuracion' },
        { id: 'nav-tarifas', permiso: 'ver_configuracion' },
        { id: 'nav-concilios', permiso: 'ver_concilios' },
        { id: 'nav-contratos', permiso: 'ver_contratos' },
    ];
    
    items.forEach(item => {
        const elemento = document.getElementById(item.id);
        if (!elemento) return;
        
        // Admin siempre ve todo
        if (usuarioActual && usuarioActual.role === 'admin') {
            elemento.style.display = '';
            return;
        }
        
        // Items solo para admin
        if (item.soloAdmin) {
            elemento.style.display = 'none';
            return;
        }
        
        // Verificar permiso
        if (item.permiso && tienePermiso(item.permiso)) {
            elemento.style.display = '';
        } else {
            elemento.style.display = 'none';
        }
    });
}
async function inicializarPermisos() {
    const cargado = await cargarPermisos();
    
    if (cargado) {
        // Verificar acceso a la página actual
        verificarAccesoPagina();
        
        // Ocultar items sin permiso en el navbar
        ocultarItemsSinPermiso();
    }
    
    return cargado;
}

// Exportar funciones para usar en otros scripts
window.inicializarPermisos = inicializarPermisos;
window.tienePermiso = tienePermiso;
window.tieneRol = tieneRol;
window.tieneAlgunRol = tieneAlgunRol;
window.puedeVerRuta = puedeVerRuta;
window.verificarAccesoPagina = verificarAccesoPagina;
window.ocultarItemsSinPermiso = ocultarItemsSinPermiso;
window.usuarioActual = usuarioActual;
window.permisosUsuario = permisosUsuario;
