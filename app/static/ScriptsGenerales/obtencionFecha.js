function obtenerFechaReporteFormateada() {
    if (!fechaReportePersonalizada) {
        // Si no hay fecha personalizada, usar fecha actual
        const hoy = new Date();
        return formatearFechaEspañol(hoy)
    }
    
    const [año, mes, dia] = fechaReportePersonalizada.split('-').map(Number);
    const fecha = new Date(año, mes - 1, dia);
    return formatearFechaEspañol(fecha);
}
function formatearFechaEspañol(fecha) {
    if (!fecha || !(fecha instanceof Date)) {
        fecha = new Date();
    }
    
    const opciones = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'America/Mexico_City'
    };
    
    try {
        return fecha.toLocaleDateString('es-MX', opciones);
    } catch (error) {
        // Fallback simple si hay error
        const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
        const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 
                    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        
        const diaSemana = dias[fecha.getDay()];
        const diaNumero = fecha.getDate();
        const mes = meses[fecha.getMonth()];
        const año = fecha.getFullYear();
        
        return `${diaSemana} ${diaNumero} de ${mes} de ${año}`;
    }
}
function configurarFechaModal() {
    const fechaInput = document.getElementById('fecha-reporte');
    const usarFechaActualCheck = document.getElementById('usar-fecha-actual');
    
    // Obtener fecha actual LOCAL de México (sin problemas de zona horaria)
    const hoy = new Date();
    const año = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    const fechaHoy = `${año}-${mes}-${dia}`;
    
    fechaInput.value = fechaHoy;
    fechaReportePersonalizada = fechaHoy;
    
    // Configurar evento para el checkbox
    usarFechaActualCheck.addEventListener('change', function() {
        if (this.checked) {
            fechaInput.value = fechaHoy;
            fechaInput.disabled = false;
        }
    });
    
    // Configurar evento para el input de fecha
    fechaInput.addEventListener('change', function() {
        fechaReportePersonalizada = this.value;
    });
    
    // Configurar evento para cuando cambia la fecha manualmente
    fechaInput.addEventListener('input', function() {
        usarFechaActualCheck.checked = false;
        fechaReportePersonalizada = this.value;
    });
}