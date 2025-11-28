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
    async exportTableToExcel(tableId, fileName, options = {}) {
        try {
            const table = document.getElementById(tableId);
            if (!table) {
                throw new Error(`No se encontró la tabla con ID: ${tableId}`);
            }

            // Obtener datos de la tabla
            const tableData = this.extractTableData(table, options);
            
            // Generar y descargar Excel
            await this.generateExcelFile(tableData, fileName, options);
            
            return true;
        } catch (error) {
            console.error('Error exportando a Excel:', error);
            this.showMessage(`Error al exportar: ${error.message}`, 'danger');
            return false;
        }
    }

    async exportPagosPorEmpresas() {
        const table = document.getElementById('tablaPagos');
        if (!table) {
            console.error("No se encontró la tabla con ID 'pagos-table'");
            return;
        }

        // 1. Extraer encabezados
        const headers = Array.from(table.querySelectorAll("thead th"))
            .map(th => this.cleanText(th.textContent));

        // 2. Agrupar empresas
        const empresas = this.agruparPorEmpresas(table);

        const excelRows = [];
        let totalRegistros = 0;
        let totalGeneralM3 = 0;
        let totalGeneralMonto = 0;
        let totalPagado = 0;
        let totalPendiente = 0;

        // Recorrer las empresas
        for (const empresa in empresas) {
            const grupo = empresas[empresa];

            // Título de empresa
            excelRows.push([empresa]);

            grupo.filas.forEach(fila => {
                totalRegistros++;
                totalGeneralM3 += fila.m3;
                totalGeneralMonto += fila.monto;

                if (estado && estado.toUpperCase().includes('PAGADO')) {
                    totalPagado += fila.monto;
                } else if (estado && estado.toUpperCase().includes('PENDIENTE')) {
                    totalPendiente += fila.monto;
                }

                excelRows.push([
                    fila.folio,
                    fila.fecha,
                    fila.origen,
                    fila.destino,
                    fila.empresa,
                    fila.economico,
                    fila.chofer,
                    fila.m3,
                    fila.tipo,
                    fila.tarifa,
                    fila.estado,
                    fila.monto
                ]);
            });

            // Fila total por empresa
            excelRows.push([
                "", "", "", "", "TOTAL EMPRESA:", "",
                "",
                grupo.totalM3,
                "",
                "",
                "",
                grupo.totalMonto
            ]);

            excelRows.push([]); // línea separadora
        }

        // 3️⃣ Totales finales (con colores)
        excelRows.push([
            "TOTAL DE REGISTROS:",
            totalRegistros,
            "",
            "",
            "",
            "",
            "",
            totalGeneralM3,
            "",
            "",
            "",
            totalGeneralMonto,
            { fill: { bgColor: { rgb: "CDB491" } } } // café
        ]);

        excelRows.push([
            "TOTAL M3 GENERAL:",
            "",
            "",
            "",
            "",
            "",
            "",
            totalGeneralM3,
            "",
            "",
            "",
            "",
            { fill: { bgColor: { rgb: "C6EFCE" } } } // verde
        ]);

        excelRows.push([
            "TOTAL GENERAL ($):",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            totalGeneralMonto,
            { fill: { bgColor: { rgb: "FFF2CC" } } } // amarillo
        ]);

        excelRows.push([
            "TOTAL PAGADO:",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            totalPagado,
            { fill: { bgColor: { rgb: "FFF2CC" } } } // amarillo
        ]);

        excelRows.push([
            "TOTAL PENDIENTE:",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            totalPendiente,
            { fill: { bgColor: { rgb: "FFF2CC" } } } // amarillo
        ]);

        // 4. Enviar al backend o CSV
        await this.enviarExcelBackend({ headers, rows: excelRows });
    }
    agruparPorEmpresas(table) {
        const dataRows = table.querySelectorAll('tbody tr:not(.filter-row)');
        const empresas = {};
        
        let isFirstRow = true;
        
        dataRows.forEach(row => {
            // Saltar la primera fila si son encabezados
            if (isFirstRow) {
                isFirstRow = false;
                return;
            }
            
            const cells = row.querySelectorAll('td');
            if (cells[4]) { // Columna Empresa (índice 4)
                const empresa = this.cleanText(cells[4].textContent);
                const empresaKey = empresa || 'SIN EMPRESA';
                
                if (!empresas[empresaKey]) {
                    empresas[empresaKey] = {
                        nombre: empresaKey,
                        filas: [],
                        totalM3: 0,
                        totalMonto: 0
                    };
                }
                
                // Extraer datos de la fila
                const filaData = this.extraerFilaData(cells);
                empresas[empresaKey].filas.push(filaData);
                
                // Acumular totales
                empresas[empresaKey].totalM3 += filaData.m3;
                empresas[empresaKey].totalMonto += filaData.monto;
            }
        });
        
        return empresas;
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
    prepararDatosConSubtotales(empresasData) {
      const data = {
          headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Estado"],
          rows: [],
          totals: []
      };

      let contadorFila = 1;
      let totalGeneralM3 = 0;
      let totalGeneralMonto = 0;

      // Ordenar empresas alfabéticamente
      const empresasOrdenadas = Object.keys(empresasData).sort();
      
      empresasOrdenadas.forEach(empresaKey => {
          const empresa = empresasData[empresaKey];
          
          // Agregar fila de encabezado de empresa
          data.rows.push([
              contadorFila++,
              '', '', // Folio y Operador vacíos
              `EMPRESA: ${empresa.nombre}`,
              '', '', '', '', '', '' // Columnas restantes vacías
          ]);
          
          // Agregar todas las filas de la empresa
          empresa.filas.forEach(fila => {
              data.rows.push([
                  contadorFila++,
                  ...fila.displayData.slice(1) // Saltar el # que ya tenemos
              ]);
          });
          
          // Agregar subtotales de la empresa
          data.rows.push(this.crearFilaSubtotal(empresa, contadorFila++));
          
          // Línea separadora
          data.rows.push(['', '', '', '', '', '', '', '', '', '']);
          
          // Acumular totales generales
          totalGeneralM3 += empresa.totalM3;
          totalGeneralMonto += empresa.totalMonto;
      });
      
      // Agregar totales generales al final
      data.totals = this.crearFilasTotalesGenerales(totalGeneralM3, totalGeneralMonto);
      
      return data;
    }
    crearFilaSubtotal(empresa, numeroFila) {
        return [
            numeroFila,
            '', '', '', // Folio, Operador, Empresa vacíos
            '', // Origen vacío
            'Total de M3:', // Columna 6 (Destino)
            this.formatearNumero(empresa.totalM3), // Columna 7 (m3)
            '', // Fecha carga vacía
            'TOTAL GENERAL:', // Columna 9 (Monto)
            this.formatearNumero(empresa.totalMonto) // Columna 10 (Estado - pero usamos para el monto)
        ];
    }
    crearFilasTotalesGenerales(totalM3, totalMonto) {
        return [
            [
                '', '', '', '', '', // Columnas 1-5 vacías
                'TOTAL GENERAL M3:', // Columna 6
                this.formatearNumero(totalM3), // Columna 7
                '', // Columna 8 vacía
                'TOTAL GENERAL:', // Columna 9
                this.formatearNumero(totalMonto) // Columna 10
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
    filterByEmpresas(table, empresasSeleccionadas) {
        const dataRows = table.querySelectorAll('tbody tr:not(.filter-row)');
        const filteredRows = [];
        
        let isFirstRow = true;
        
        dataRows.forEach(row => {
            // Saltar la primera fila si son encabezados
            if (isFirstRow) {
                isFirstRow = false;
                return;
            }
            
            const cells = row.querySelectorAll('td');
            // Columna 5: Empresa (índice 4)
            if (cells[4]) {
                const empresa = this.cleanText(cells[4].textContent);
                if (empresasSeleccionadas.includes(empresa)) {
                    filteredRows.push(row);
                }
            }
        });
        
        return filteredRows;
    }

    getEmpresasSeleccionadas() {
        const empresasSeleccionadas = [];
        
        // Buscar checkboxes de empresas seleccionadas
        const checkboxes = document.querySelectorAll('.empresa-checkbox:checked');
        checkboxes.forEach(checkbox => {
            const nombre = checkbox.getAttribute('data-nombre');
            if (nombre) {
                empresasSeleccionadas.push(nombre);
            }
        });
        
        return empresasSeleccionadas;
    }
    extractCellContent(cell) {
        // Para columna "#" (índice 0) - Número de fila
        if (cell.cellIndex === 0) {
            return this.cleanText(cell.textContent);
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


    /**
     * Limpia y normaliza texto
     */
    cleanText(text) {
        if (!text) return '';
        return text.replace(/\s+/g, ' ').trim();
    }

    /**
     * Parsea números del formato mexicano
     */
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

    /**
     * Verifica si una fila está vacía
     */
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
    async generateExcelFile(tableData, fileName, options) {
        const token = localStorage.getItem('token');
        
        const excelData = {
            filename: fileName || 'reporte.xlsx',
            data: {
                headers: tableData.headers,
                rows: tableData.rows,
                totals: tableData.totals,
                title: options.title || 'Reporte de Pagos',
                filters: options.filters || {}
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
            
            this.showMessage('Archivo Excel generado correctamente', 'success');
            
        } catch (error) {
            // Fallback: generar Excel en el cliente si el servidor falla
            console.warn('Usando fallback para Excel:', error);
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
            csvContent += row.map(cell => this.escapeCsvValue(cell)).join(',') + '\n';
        });
        
        // Totales
        if (tableData.totals.length > 0) {
            csvContent += '\n';
            tableData.totals.forEach(totalRow => {
                csvContent += totalRow.map(cell => this.escapeCsvValue(cell)).join(',') + '\n';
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
    escapeCsvValue(value) {
        if (value === null || value === undefined) return '';
        const stringValue = String(value);
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return '"' + stringValue.replace(/"/g, '""') + '"';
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

