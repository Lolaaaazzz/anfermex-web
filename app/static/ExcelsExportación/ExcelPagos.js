// ====== SCRIPT REUTILIZABLE PARA EXPORTAR TABLAS A EXCEL ======
// Autor: ANFERMEX
// Versión: 1.0
// Descripción: Exporta tablas HTML a archivos Excel reutilizable para múltiples dashboards

class ExcelExporter {
    constructor() {
        this.API_BASE = ''; // Se puede configurar según sea necesario
    }

    /**
     * Exporta una tabla HTML a Excel
     * @param {string} tableId - ID de la tabla a exportar
     * @param {string} fileName - Nombre del archivo Excel
     * @param {Object} options - Opciones adicionales
     */
        async exportPagosPorEmpresas() {
            try {
                const table = document.getElementById('tablaPagos');
                if (!table) {
                    throw new Error("No se encontró la tabla 'tablaPagos'");
                }

                // PASO 1: Extraer todos los datos de la tabla
                const todosLosDatos = this.extraerTodosLosDatos(table);
                
                if (todosLosDatos.length === 0) {
                    this.showMessage('No hay datos para exportar', 'warning');
                    return false;
                }

                // PASO 2: Ordenar por empresa
                const datosOrdenados = this.ordenarPorEmpresa(todosLosDatos);

                // PASO 3: Preparar datos para Excel con subtotales
                const tableData = this.prepararDatosConSubtotalesPorEmpresa(datosOrdenados);
                
                // PASO 4: Generar y descargar Excel
                await this.generateExcelFile(
                    tableData, 
                    `Pagos_Por_Empresas_${this.getCurrentDate()}.xlsx`,
                    { 
                        title: 'Pagos Agrupados por Empresas',
                        filters: this.getCurrentFilters()
                    }
                );
                
                return true;
            } catch (error) {
                console.error('Error exportando por empresas:', error);
                this.showMessage(`Error al exportar: ${error.message}`, 'danger');
                return false;
            }
        }
        ordenarPorEmpresa(datos) {
            return datos.sort((a, b) => {
                const empresaA = a.empresa || '';
                const empresaB = b.empresa || '';
                return empresaA.localeCompare(empresaB);
            });
        }
        prepararDatosConSaltosDeLinea(datosOrdenados) {
            const data = {
                headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Estado"],
                rows: [],
                totals: []
            };

            let empresaActual = null;
            let contadorFila = 1;

            datosOrdenados.forEach(fila => {
                // Si cambió la empresa, agregar línea separadora
                if (empresaActual !== fila.empresa) {
                    if (empresaActual !== null) {
                        // Agregar línea en blanco entre empresas
                        data.rows.push(['', '', '', '', '', '', '', '', '', '']);
                    }
                    empresaActual = fila.empresa;
                }

                // Agregar la fila de datos
                data.rows.push([
                    contadorFila++,
                    fila.folio,
                    fila.operador,
                    fila.empresa,
                    fila.origen,
                    fila.destino,
                    fila.m3,
                    fila.fechaCarga,
                    fila.monto,
                    fila.estado
                ]);
            });

            return data;
        }
extraerTodosLosDatos(table) {
    const dataRows = table.querySelectorAll('tbody tr:not(.filter-row)');
    const todosLosDatos = [];
    
    let isFirstRow = true;
    
    dataRows.forEach(row => {
        // Saltar la primera fila si son encabezados
        if (isFirstRow) {
            isFirstRow = false;
            return;
        }
        
        const cells = row.querySelectorAll('td');
        if (cells.length >= 13) { // Verificar que tenga suficientes celdas
            const filaData = {
                numero: this.extractCellContent(cells[0]),     // #
                folio: this.extractCellContent(cells[2]),      // Folio (✅ mantiene ceros)
                operador: this.extractCellContent(cells[3]),   // Operador
                empresa: this.extractCellContent(cells[4]),    // Empresa
                origen: this.extractCellContent(cells[5]),     // Origen
                destino: this.extractCellContent(cells[6]),    // Destino
                m3: this.parseNumber(this.extractCellContent(cells[7])), // m3
                fechaCarga: this.extractCellContent(cells[9]), // Fecha carga
                monto: this.parseNumber(this.extractCellContent(cells[11])), // Monto
                estado: this.extractCellContent(cells[12])     // Estado
            };
            
            todosLosDatos.push(filaData);
        }
    });
    
    return todosLosDatos;
}

    extraerFilaData(cells) {
        return {
            // Datos para mostrar en la tabla
            displayData: [
                this.extractCellContent(cells[0]),  // #
                this.extractCellContent(cells[2]),  // Folio
                this.extractCellContent(cells[3]),  // Operador
                this.extractCellContent(cells[4]),  // Empresa
                this.extractCellContent(cells[5]),  // Origen
                this.extractCellContent(cells[6]),  // Destino
                this.extractCellContent(cells[7]),  // m3
                this.extractCellContent(cells[9]),  // Fecha carga
                this.extractCellContent(cells[11]), // Monto
                this.extractCellContent(cells[12])  // Estado
            ],
            // Datos numéricos para cálculos
            m3: this.parseNumber(this.extractCellContent(cells[7])),
            monto: this.parseNumber(this.extractCellContent(cells[11]))
        };
    }
    prepararDatosConSubtotalesPorEmpresa(datosOrdenados) {
        const data = {
            headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Estado"],
            rows: [],
            totals: [],
            // ✅ NUEVO: Metadatos para agrupación en tablas
            tableGroups: []
        };

        let empresaActual = null;
        let contadorFila = 1;
        let subtotalEmpresaActual = 0;
        let totalGeneralM3 = 0;
        let totalGeneralMonto = 0;
        let subtotalEmpresaM3 = 0;
        let grupoInicio = 0;

        datosOrdenados.forEach((fila, index) => {
            // Si cambió la empresa
            if (empresaActual !== fila.empresa) {
                // Si no es la primera empresa, agregar subtotal de la empresa anterior
                if (empresaActual !== null) {
                    // Agregar fila de subtotal de la empresa anterior
                    data.rows.push(this.crearFilaSubtotalEmpresa(subtotalEmpresaActual, contadorFila++, subtotalEmpresaM3));
                    
                    // ✅ Registrar grupo para formato de tabla
                    data.tableGroups.push({
                        empresa: empresaActual,
                        startRow: grupoInicio,
                        endRow: data.rows.length - 2, // -2 porque agregamos subtotal
                        subtotal: subtotalEmpresaActual,
                        totalM3: subtotalEmpresaM3
                    });
                    
                    // Agregar línea en blanco entre empresas
                    data.rows.push(['', '', '', '', '', '', '', '', '', '']);
                    
                    // Reiniciar subtotal para la nueva empresa
                    subtotalEmpresaActual = 0;
                    subtotalEmpresaM3 = 0;
                }
                
                empresaActual = fila.empresa;
                grupoInicio = data.rows.length; // ✅ Marcar inicio del nuevo grupo
            }

            // Agregar la fila de datos
            data.rows.push([
                contadorFila++,
                fila.folio,   
                fila.operador,
                fila.empresa,
                fila.origen,
                fila.destino,
                fila.m3,
                fila.fechaCarga,
                fila.monto,
                fila.estado
            ]);

            // Acumular subtotal de la empresa actual
            subtotalEmpresaActual += fila.monto;
            subtotalEmpresaM3 += fila.m3;
            totalGeneralMonto += fila.monto;
            totalGeneralM3 += fila.m3;

            // Si es la última fila, agregar subtotal de la última empresa
            if (index === datosOrdenados.length - 1) {
                data.rows.push(this.crearFilaSubtotalEmpresa(subtotalEmpresaActual, contadorFila++, subtotalEmpresaM3));
                
                // ✅ Registrar el último grupo
                data.tableGroups.push({
                    empresa: empresaActual,
                    startRow: grupoInicio,
                    endRow: data.rows.length - 2,
                    subtotal: subtotalEmpresaActual,
                    totalM3: subtotalEmpresaM3
                });
            }
        });

        // Agregar total general al final
        data.totals = this.crearFilaTotalGeneral(totalGeneralMonto, totalGeneralM3);

        return data;
    }

    crearFilaSubtotalEmpresa(subtotal, numeroFila, subtotalEmpresaM3) {
        return [
            numeroFila,
            '', '', '',
            '', 
            'SUBTOTAL m3:', 
            this.formatearNumero(subtotalEmpresaM3),
            '',
            'SUBTOTAL EMPRESA:',
            this.formatearNumero(subtotal)
        ];
    }
    crearFilaTotalGeneral(totalGeneral, totalGeneralM3) {
        return [
            [
                '', '', '', '', '', 
                'TOTAL GENERAL m3:',
                this.formatearNumero(totalGeneralM3), 
                'TOTAL GENERAL:', 
                this.formatearNumero(totalGeneral) 
            ]
        ];
    }
    filterSelectedRows(table, selectedIds) {
        const dataRows = table.querySelectorAll('tbody tr:not(.filter-row)');
        const filteredRows = [];
        
        let isFirstRow = true;
        
        dataRows.forEach(row => {
            // Saltar la primera fila si son encabezados
            if (isFirstRow) {
                isFirstRow = false;
                return;
            }
            
            // Verificar si esta fila está seleccionada
            const checkbox = row.querySelector('.seleccion-pago');
            if (checkbox && checkbox.checked) {
                filteredRows.push(row);
            }
        });
        
        return filteredRows;
    }
    extractDataFromRows(rows) {
        const data = {
            headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Estado"],
            rows: [],
            totals: []
        };

        rows.forEach((row, index) => {
            const cells = row.querySelectorAll('td');
            const rowData = [];
            
            // Obtener solo las columnas que necesitas
            if (cells[0]) rowData.push(this.extractCellContent(cells[0])); // #
            if (cells[2]) rowData.push(this.extractCellContent(cells[2])); // Folio
            if (cells[3]) rowData.push(this.extractCellContent(cells[3])); // Operador
            if (cells[4]) rowData.push(this.extractCellContent(cells[4])); // Empresa
            if (cells[5]) rowData.push(this.extractCellContent(cells[5])); // Origen
            if (cells[6]) rowData.push(this.extractCellContent(cells[6])); // Destino
            if (cells[7]) rowData.push(this.extractCellContent(cells[7])); // m3
            if (cells[9]) rowData.push(this.extractCellContent(cells[9])); // Fecha carga
            if (cells[11]) rowData.push(this.extractCellContent(cells[11])); // Monto
            if (cells[12]) rowData.push(this.extractCellContent(cells[12])); // Estado

            if (rowData.length > 0 && !this.isEmptyRow(rowData)) {
                data.rows.push(rowData);
            }
        });

        return data;
    }
    extractTableData(table, options) {
        const data = {
            headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Estado"],
            rows: [],
            totals: []
        };

        const dataRows = table.querySelectorAll('tbody tr:not(.filter-row)');
        
        let isFirstRow = true;
        
        dataRows.forEach(row => {
            // Saltar la primera fila si son encabezados
            if (isFirstRow) {
                isFirstRow = false;
                return;
            }
            
            const cells = row.querySelectorAll('td');
            const rowData = [];
            
            // Obtener solo las columnas que necesitas
            if (cells[0]) rowData.push(this.extractCellContent(cells[0])); // #
            if (cells[2]) rowData.push(this.extractCellContent(cells[2])); // Folio
            if (cells[3]) rowData.push(this.extractCellContent(cells[3])); // Operador
            if (cells[4]) rowData.push(this.extractCellContent(cells[4])); // Empresa
            if (cells[5]) rowData.push(this.extractCellContent(cells[5])); // Origen
            if (cells[6]) rowData.push(this.extractCellContent(cells[6])); // Destino
            if (cells[7]) rowData.push(this.extractCellContent(cells[7])); // m3
            if (cells[9]) rowData.push(this.extractCellContent(cells[9])); // Fecha carga
            if (cells[11]) rowData.push(this.extractCellContent(cells[11])); // Monto
            if (cells[12]) rowData.push(this.extractCellContent(cells[12])); // Estado

            if (rowData.length > 0 && !this.isEmptyRow(rowData)) {
                data.rows.push(rowData);
            }
        });

        return data;
    }
    extractCellContent(cell) {
        // Para columna "#" (índice 0) - Número de fila
        if (cell.cellIndex === 0) {
            return this.cleanText(cell.textContent);
        }
        
        if (cell.cellIndex === 2) {
            const folioText = this.cleanText(cell.textContent);
            if (!folioText) return '';

            if (/^0\d+$/.test(folioText)) {
                return `="${folioText}"`;  // ← ESTA ES
            }
            return folioText;
        }
        
        // Para columna "m3" (índice 7) - Extraer solo el número
        if (cell.cellIndex === 7) {
            const m3Element = cell.querySelector('.fw-bold');
            if (m3Element) {
                const m3Text = m3Element.textContent.replace(' m³', '').trim();
                return this.parseNumber(m3Text);
            }
            return this.parseNumber(cell.textContent);
        }
        
        // Para columna "Monto" (índice 11) - Extraer solo el número
        if (cell.cellIndex === 11) {
            const montoElement = cell.querySelector('.fw-bold');
            if (montoElement) {
                return this.parseNumber(montoElement.textContent);
            }
            return this.parseNumber(cell.textContent);
        }
        
        // Para columna "Estado" (índice 12) - Extraer texto del badge
        if (cell.cellIndex === 12) {
            const badge = cell.querySelector('.badge-estado');
            if (badge) {
                return this.cleanText(badge.textContent);
            }
            return this.cleanText(cell.textContent);
        }
        
        // Para las demás columnas - Texto normal
        return this.cleanText(cell.textContent);
    }


    cleanText(text) {
        if (!text) return '';
        return text.replace(/\s+/g, ' ').trim();
    }


    parseNumber(text) {
        // Si es null o undefined
        if (text === null || text === undefined) return 0;

        // Si ya es número, regresarlo
        if (typeof text === "number") return text;

        // Si es un objeto (DOM node, array, etc) → convertir a string seguro
        if (typeof text !== "string") {
            text = String(text);
        }

        // Limpiar formato numérico
        text = text.replace(/[^0-9.]+/g, "").trim();

        // Convertir a número
        const num = parseFloat(text);

        return isNaN(num) ? 0 : num;
    }

    isEmptyRow(rowData) {
        return rowData.every(cell => 
            cell === '' || 
            cell === null || 
            cell === undefined || 
            cell === 'N/A' ||
            cell === 'Cargando...'
        );
    }

    /**
     * Genera y descarga el archivo Excel
     */
    async generateExcelFile(tableData, fileName, options = {}) {
        const token = localStorage.getItem('token');
        
        const excelData = {
            filename: fileName || 'reporte.xlsx',
            data: {
                headers: tableData.headers,
                rows: tableData.rows,
                totals: tableData.totals,
                title: options.title || 'Reporte de Pagos',
                filters: options.filters || {},
                // ✅ NUEVO: Configuración para formato de tabla
                tableConfig: {
                    enableTableFormat: true,
                    tableStyle: 'TableStyleMedium9', // Estilo profesional
                    tableName: 'TablaPagos',
                    autoFilter: true, // Filtros automáticos
                    // ✅ Especificar formatos de columna
                    columnFormats: {
                        1: 'text',    // Columna B (Folio) como texto
                        6: 'number',  // Columna G (m3) como número
                        8: 'currency', // Columna I (Monto) como moneda
                        0: 'general', // Columna A (#) como general
                        2: 'general', // Columna C (Operador)
                        3: 'general', // Columna D (Empresa)
                        4: 'general', // Columna E (Origen)
                        5: 'general', // Columna F (Destino)
                        7: 'date',    // Columna H (Fecha carga)
                        9: 'general'  // Columna J (Estado)
                    }
                }
            }
        };

        try {
            const response = await fetch(`${this.API_BASE}/api/export/excel`, {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(excelData)
            });

            if (!response.ok) {
                throw new Error('Error del servidor al generar Excel');
            }

            const blob = await response.blob();
            this.downloadBlob(blob, excelData.filename);
            
            this.showMessage('Archivo Excel con formato de tabla generado correctamente', 'success');
            
        } catch (error) {
            // Fallback: CSV normal (no se pueden hacer tablas en CSV)
            console.warn('Usando fallback CSV:', error);
            this.generateExcelFallback(tableData, fileName, options);
        }
    }

    /**
     * Fallback para generar Excel en el cliente
     */
    generateExcelFallback(tableData, fileName, options) {
        // Crear contenido CSV como fallback
        let csvContent = '';
        
        // Encabezados
        csvContent += tableData.headers.join(',') + '\n';
        
        // Datos
        tableData.rows.forEach(row => {
            csvContent += row.map(cell => this.formatCSVValue(cell)).join(',') + '\n';
        });
        
        // Totales
        if (tableData.totals.length > 0) {
            csvContent += '\n';
            tableData.totals.forEach(totalRow => {
                csvContent += totalRow.map(cell => this.formatCSVValue(cell)).join(',') + '\n';
            });
        }

        // Descargar CSV
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        this.downloadBlob(blob, fileName.replace('.xlsx', '.csv'));
        
        this.showMessage('Archivo CSV generado como alternativa', 'info');
    }

    /**
     * Escapa valores para CSV
     */
    formatCSVValue(value) {
        if (value === null || value === undefined) return '';

        const stringValue = String(value);

        // Mantener comilla simple que venga desde HTML
        if (stringValue.startsWith("'")) {
            return '"' + stringValue + '"';
        }

        // Si inicia con 0 → forzar como fórmula de texto
        if (/^0\d+/.test(stringValue)) {
            return '="' + stringValue + '"';
        }

        // Escapar campos que contienen coma, comillas o saltos
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return '"' + stringValue.replace(/"/g, '""') + '"';
        }

        // Si ya viene como fórmula de texto, respetarla
        if (/^=\".*\"$/.test(stringValue)) {
            return stringValue;
        }

        return stringValue;
    }

    /**
     * Descarga un blob como archivo
     */
    downloadBlob(blob, fileName) {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }

    /**
     * Muestra mensajes al usuario
     */
    showMessage(message, type) {
        // Usar el sistema de mensajes existente o crear uno básico
        if (typeof mostrarMensaje === 'function') {
            mostrarMensaje(message, type);
        } else {
            alert(`${type.toUpperCase()}: ${message}`);
        }
    }

    /**
     * Método específico para el dashboard de pagos
     */
    async exportPagosGeneral() {
        return await this.exportTableToExcel(
            'tablaPagos', 
            `Pagos_General_${this.getCurrentDate()}.xlsx`,
            { 
                title: 'Reporte General de Pagos',
                filters: this.getCurrentFilters()
            }
        );
    }

    formatearNumero(numero) {
        return new Intl.NumberFormat('es-MX', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(numero);
    }
    async exportPagosSeleccionados() {
        const selectedIds = this.getSelectedPagosIds();
        
        if (selectedIds.length === 0) {
            this.showMessage('No hay pagos seleccionados para exportar', 'warning');
            return false;
        }

        try {
            // Filtrar solo los pagos seleccionados
            const table = document.getElementById('tablaPagos');
            const filteredRows = this.filterSelectedRows(table, selectedIds);
            const tableData = this.extractDataFromRows(filteredRows);
            
            // Generar y descargar Excel
            await this.generateExcelFile(
                tableData, 
                `Pagos_Seleccionados_${this.getCurrentDate()}.xlsx`,
                { 
                    title: `Pagos Seleccionados (${selectedIds.length} registros)`,
                    filters: this.getCurrentFilters()
                }
            );
            
            return true;
        } catch (error) {
            console.error('Error exportando seleccionados:', error);
            this.showMessage(`Error al exportar: ${error.message}`, 'danger');
            return false;
        }
    }



    getSelectedPagosIds() {
        const checkboxes = document.querySelectorAll('.seleccion-pago:checked');
        return Array.from(checkboxes).map(cb => parseInt(cb.value));
    }
    /**
     * Resalta filas seleccionadas para exportación
     */
    highlightSelectedRows() {
        const rows = document.querySelectorAll('#pagos-body tr');
        rows.forEach(row => {
            const checkbox = row.querySelector('.seleccion-pago');
            if (checkbox && !checkbox.checked) {
                row.style.display = 'none';
            }
        });
    }

    /**
     * Restaura la vista original de la tabla
     */
    restoreTableView() {
        const rows = document.querySelectorAll('#pagos-body tr');
        rows.forEach(row => {
            row.style.display = '';
        });
    }

    /**
     * Obtiene filtros actuales aplicados
     */
    getCurrentFilters() {
        // Implementar según los filtros de tu aplicación
        return {
            fecha: new Date().toISOString().split('T')[0],
            usuario: 'Sistema'
        };
    }

    /**
     * Obtiene fecha actual formateada
     */
    getCurrentDate() {
        return new Date().toISOString().split('T')[0].replace(/-/g, '');
    }
}

// ====== INICIALIZACIÓN Y FUNCIONES GLOBALES ======

// Instancia global del exportador
const excelExporter = new ExcelExporter();

// Funciones globales para usar en el HTML
function generarExcelGeneral() {
    return excelExporter.exportPagosGeneral();
}

function generarExcelSeleccionados() {
    return excelExporter.exportPagosSeleccionados();
}

function generarExcelPorEmpresas() {
    return excelExporter.exportPagosPorEmpresas();
}

// Función genérica para otros dashboards
function exportarTablaAExcel(tableId, fileName, options = {}) {
    return excelExporter.exportTableToExcel(tableId, fileName, options);
}

// Hacer disponible globalmente para otros dashboards
window.ExcelExporter = ExcelExporter;
window.excelExporter = excelExporter;
window.generarExcelGeneral = generarExcelGeneral;
window.generarExcelSeleccionados = generarExcelSeleccionados;
window.generarExcelPorEmpresas = generarExcelPorEmpresas;
window.exportarTablaAExcel = exportarTablaAExcel;

