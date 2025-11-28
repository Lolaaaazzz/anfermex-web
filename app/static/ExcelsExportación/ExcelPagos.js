// ====== SCRIPT REUTILIZABLE PARA EXPORTAR TABLAS A EXCEL ======
// Autor: ANFERMEX
// Versión: 2.0
// Descripción: Exporta tablas HTML a archivos Excel usando solo frontend

class ExcelExporter {
    constructor() {
        // No necesita configuración de API
    }

    /**
     * Exporta una tabla HTML a Excel
     */
    async exportTableToExcel(tableId, fileName, options = {}) {
        try {
            const table = document.getElementById(tableId);
            if (!table) {
                throw new Error(`No se encontró la tabla '${tableId}'`);
            }

            const tableData = this.extractTableData(table, options);
            
            if (tableData.rows.length === 0) {
                this.showMessage('No hay datos para exportar', 'warning');
                return false;
            }

            await this.generateExcelFile(tableData, fileName, options);
            return true;
        } catch (error) {
            console.error('Error exportando tabla:', error);
            this.showMessage(`Error al exportar: ${error.message}`, 'danger');
            return false;
        }
    }

    /**
     * Exporta pagos agrupados por empresas
     */
    async exportPagosPorEmpresas() {
        try {
            const table = document.getElementById('tablaPagos');
            if (!table) {
                throw new Error("No se encontró la tabla 'tablaPagos'");
            }

            const todosLosDatos = this.extraerTodosLosDatos(table);
            
            if (todosLosDatos.length === 0) {
                this.showMessage('No hay datos para exportar', 'warning');
                return false;
            }

            const datosOrdenados = this.ordenarPorEmpresa(todosLosDatos);
            const tableData = this.prepararDatosConSubtotalesPorEmpresa(datosOrdenados);
            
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

    /**
     * Exporta pagos generales
     */
    async exportPagosGeneral() {
        try {
            const table = document.getElementById('tablaPagos');
            if (!table) {
                throw new Error("No se encontró la tabla 'tablaPagos'");
            }

            const todosLosDatos = this.extraerTodosLosDatos(table);
            
            if (todosLosDatos.length === 0) {
                this.showMessage('No hay datos para exportar', 'warning');
                return false;
            }

            const tableData = this.prepararDatosConSaltosDeLinea(todosLosDatos);
            
            await this.generateExcelFile(
                tableData, 
                `Pagos_General_${this.getCurrentDate()}.xlsx`,
                { 
                    title: 'Reporte General de Pagos',
                    filters: this.getCurrentFilters()
                }
            );
            
            return true;
        } catch (error) {
            console.error('Error exportando general:', error);
            this.showMessage(`Error al exportar: ${error.message}`, 'danger');
            return false;
        }
    }

    /**
     * Exporta pagos seleccionados
     */
    async exportPagosSeleccionados() {
        const selectedIds = this.getSelectedPagosIds();
        
        if (selectedIds.length === 0) {
            this.showMessage('No hay pagos seleccionados para exportar', 'warning');
            return false;
        }

        try {
            const table = document.getElementById('tablaPagos');
            const filteredRows = this.filterSelectedRows(table, selectedIds);
            const tableData = this.extractDataFromRows(filteredRows);
            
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

    /**
     * Genera archivo Excel usando SheetJS
     */
    async generateExcelFile(tableData, fileName, options = {}) {
        try {
            // Verificar si SheetJS está disponible
            if (typeof XLSX === 'undefined') {
                throw new Error('SheetJS no está disponible. Generando CSV como alternativa.');
            }

            const wb = XLSX.utils.book_new();
            
            // Preparar datos para la hoja
            const excelData = this.prepararDatosParaExcel(tableData, options);
            const ws = XLSX.utils.aoa_to_sheet(excelData);
            
            // Aplicar formato de tabla
            this.aplicarFormatoTabla(ws, tableData, excelData);
            
            // Agregar hoja al libro
            XLSX.utils.book_append_sheet(wb, ws, "Pagos");
            
            // Generar y descargar archivo
            XLSX.writeFile(wb, fileName);
            
            this.showMessage('✅ Archivo Excel generado correctamente', 'success');
            
        } catch (error) {
            console.error('Error generando Excel:', error);
            // Fallback a CSV
            this.generateCSV(tableData, fileName);
        }
    }

    /**
     * Prepara datos para Excel
     */
    prepararDatosParaExcel(tableData, options) {
        const excelData = [];
        
        // Título (si existe)
        if (options.title) {
            excelData.push([options.title]);
            excelData.push([]); // Línea en blanco
        }
        
        // Encabezados
        excelData.push(tableData.headers);
        
        // Datos
        tableData.rows.forEach(row => {
            excelData.push(row);
        });
        
        // Totales
        if (tableData.totals && tableData.totals.length > 0) {
            excelData.push([]); // Línea en blanco
            tableData.totals.forEach(total => {
                excelData.push(total);
            });
        }
        
        // Filtros (si existen)
        if (options.filters && Object.keys(options.filters).length > 0) {
            excelData.push([]);
            excelData.push(['Filtros aplicados:']);
            Object.entries(options.filters).forEach(([key, value]) => {
                excelData.push([`${key}: ${value}`]);
            });
        }
        
        return excelData;
    }

    /**
     * Aplica formato a la tabla Excel
     */
    aplicarFormatoTabla(ws, tableData, excelData) {
        if (!ws['!ref']) return;
        
        const range = XLSX.utils.decode_range(ws['!ref']);
        
        // Encontrar fila donde empiezan los encabezados
        let headerRow = 0;
        for (let r = range.s.r; r <= range.e.r; r++) {
            const cell = XLSX.utils.encode_cell({r: r, c: 0});
            if (ws[cell] && ws[cell].v === tableData.headers[0]) {
                headerRow = r;
                break;
            }
        }
        
        // Aplicar estilo a encabezados
        for (let C = range.s.c; C <= range.e.c; ++C) {
            const address = XLSX.utils.encode_cell({r: headerRow, c: C});
            if (!ws[address]) continue;
            
            if (!ws[address].s) ws[address].s = {};
            ws[address].s = {
                font: { 
                    bold: true, 
                    color: { rgb: "FFFFFF" },
                    name: "Arial",
                    sz: 11
                },
                fill: { 
                    fgColor: { rgb: "4472C4" },
                    patternType: "solid"
                },
                alignment: {
                    horizontal: "center",
                    vertical: "center"
                },
                border: {
                    top: { style: "thin", color: { rgb: "000000" } },
                    left: { style: "thin", color: { rgb: "000000" } },
                    bottom: { style: "thin", color: { rgb: "000000" } },
                    right: { style: "thin", color: { rgb: "000000" } }
                }
            };
        }
        
        // Aplicar estilo a totales
        if (tableData.totals && tableData.totals.length > 0) {
            const startTotalRow = excelData.length - tableData.totals.length - (options.filters ? Object.keys(options.filters).length + 2 : 0);
            
            for (let r = startTotalRow; r < startTotalRow + tableData.totals.length; r++) {
                for (let C = range.s.c; C <= range.e.c; ++C) {
                    const address = XLSX.utils.encode_cell({r: r, c: C});
                    if (!ws[address]) continue;
                    
                    if (!ws[address].s) ws[address].s = {};
                    ws[address].s = {
                        font: { 
                            bold: true,
                            color: { rgb: "000000" }
                        },
                        fill: { 
                            fgColor: { rgb: "F2F2F2" },
                            patternType: "solid"
                        },
                        border: {
                            top: { style: "thin", color: { rgb: "000000" } }
                        }
                    };
                }
            }
        }
    }

    /**
     * Genera CSV como fallback
     */
    generateCSV(tableData, fileName) {
        let csvContent = '';
        
        // Encabezados
        csvContent += tableData.headers.map(header => this.formatCSVValue(header)).join(',') + '\n';
        
        // Datos
        tableData.rows.forEach(row => {
            csvContent += row.map(cell => this.formatCSVValue(cell)).join(',') + '\n';
        });
        
        // Totales
        if (tableData.totals && tableData.totals.length > 0) {
            csvContent += '\n';
            tableData.totals.forEach(totalRow => {
                csvContent += totalRow.map(cell => this.formatCSVValue(cell)).join(',') + '\n';
            });
        }

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        this.downloadBlob(blob, fileName.replace('.xlsx', '.csv'));
        
        this.showMessage('📊 CSV generado como alternativa', 'info');
    }

    /**
     * Descarga un blob como archivo
     */
    downloadBlob(blob, fileName) {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }

    // ====== MÉTODOS DE EXTRACCIÓN DE DATOS (se mantienen igual) ======
    
    extraerTodosLosDatos(table) {
        const dataRows = table.querySelectorAll('tbody tr:not(.filter-row)');
        const todosLosDatos = [];
        
        let isFirstRow = true;
        
        dataRows.forEach(row => {
            if (isFirstRow) {
                isFirstRow = false;
                return;
            }
            
            const cells = row.querySelectorAll('td');
            if (cells.length >= 13) {
                const filaData = {
                    numero: this.extractCellContent(cells[0]),
                    folio: this.extractCellContent(cells[2]),
                    operador: this.extractCellContent(cells[3]),
                    empresa: this.extractCellContent(cells[4]),
                    origen: this.extractCellContent(cells[5]),
                    destino: this.extractCellContent(cells[6]),
                    m3: this.parseNumber(this.extractCellContent(cells[7])),
                    fechaCarga: this.extractCellContent(cells[9]),
                    monto: this.parseNumber(this.extractCellContent(cells[11])),
                    estado: this.extractCellContent(cells[12])
                };
                
                todosLosDatos.push(filaData);
            }
        });
        
        return todosLosDatos;
    }

    extractCellContent(cell) {
        if (cell.cellIndex === 0) {
            return this.cleanText(cell.textContent);
        }
        
        if (cell.cellIndex === 2) {
            const folioText = this.cleanText(cell.textContent);
            if (!folioText) return '';
            if (/^0\d+$/.test(folioText)) {
                return `="${folioText}"`;
            }
            return folioText;
        }
        
        if (cell.cellIndex === 7) {
            const m3Element = cell.querySelector('.fw-bold');
            if (m3Element) {
                const m3Text = m3Element.textContent.replace(' m³', '').trim();
                return this.parseNumber(m3Text);
            }
            return this.parseNumber(cell.textContent);
        }
        
        if (cell.cellIndex === 11) {
            const montoElement = cell.querySelector('.fw-bold');
            if (montoElement) {
                return this.parseNumber(montoElement.textContent);
            }
            return this.parseNumber(cell.textContent);
        }
        
        if (cell.cellIndex === 12) {
            const badge = cell.querySelector('.badge-estado');
            if (badge) {
                return this.cleanText(badge.textContent);
            }
            return this.cleanText(cell.textContent);
        }
        
        return this.cleanText(cell.textContent);
    }

    ordenarPorEmpresa(datos) {
        return datos.sort((a, b) => {
            const empresaA = a.empresa || '';
            const empresaB = b.empresa || '';
            return empresaA.localeCompare(empresaB);
        });
    }

    prepararDatosConSubtotalesPorEmpresa(datosOrdenados) {
        const data = {
            headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Estado"],
            rows: [],
            totals: [],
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
            if (empresaActual !== fila.empresa) {
                if (empresaActual !== null) {
                    data.rows.push(this.crearFilaSubtotalEmpresa(subtotalEmpresaActual, contadorFila++, subtotalEmpresaM3));
                    
                    data.tableGroups.push({
                        empresa: empresaActual,
                        startRow: grupoInicio,
                        endRow: data.rows.length - 2,
                        subtotal: subtotalEmpresaActual,
                        totalM3: subtotalEmpresaM3
                    });
                    
                    data.rows.push(['', '', '', '', '', '', '', '', '', '']);
                    
                    subtotalEmpresaActual = 0;
                    subtotalEmpresaM3 = 0;
                }
                
                empresaActual = fila.empresa;
                grupoInicio = data.rows.length;
            }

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

            subtotalEmpresaActual += fila.monto;
            subtotalEmpresaM3 += fila.m3;
            totalGeneralMonto += fila.monto;
            totalGeneralM3 += fila.m3;

            if (index === datosOrdenados.length - 1) {
                data.rows.push(this.crearFilaSubtotalEmpresa(subtotalEmpresaActual, contadorFila++, subtotalEmpresaM3));
                
                data.tableGroups.push({
                    empresa: empresaActual,
                    startRow: grupoInicio,
                    endRow: data.rows.length - 2,
                    subtotal: subtotalEmpresaActual,
                    totalM3: subtotalEmpresaM3
                });
            }
        });

        data.totals = this.crearFilaTotalGeneral(totalGeneralMonto, totalGeneralM3);
        return data;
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
            if (empresaActual !== fila.empresa) {
                if (empresaActual !== null) {
                    data.rows.push(['', '', '', '', '', '', '', '', '', '']);
                }
                empresaActual = fila.empresa;
            }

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
            if (isFirstRow) {
                isFirstRow = false;
                return;
            }
            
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
            
            if (cells[0]) rowData.push(this.extractCellContent(cells[0]));
            if (cells[2]) rowData.push(this.extractCellContent(cells[2]));
            if (cells[3]) rowData.push(this.extractCellContent(cells[3]));
            if (cells[4]) rowData.push(this.extractCellContent(cells[4]));
            if (cells[5]) rowData.push(this.extractCellContent(cells[5]));
            if (cells[6]) rowData.push(this.extractCellContent(cells[6]));
            if (cells[7]) rowData.push(this.extractCellContent(cells[7]));
            if (cells[9]) rowData.push(this.extractCellContent(cells[9]));
            if (cells[11]) rowData.push(this.extractCellContent(cells[11]));
            if (cells[12]) rowData.push(this.extractCellContent(cells[12]));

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
            if (isFirstRow) {
                isFirstRow = false;
                return;
            }
            
            const cells = row.querySelectorAll('td');
            const rowData = [];
            
            if (cells[0]) rowData.push(this.extractCellContent(cells[0]));
            if (cells[2]) rowData.push(this.extractCellContent(cells[2]));
            if (cells[3]) rowData.push(this.extractCellContent(cells[3]));
            if (cells[4]) rowData.push(this.extractCellContent(cells[4]));
            if (cells[5]) rowData.push(this.extractCellContent(cells[5]));
            if (cells[6]) rowData.push(this.extractCellContent(cells[6]));
            if (cells[7]) rowData.push(this.extractCellContent(cells[7]));
            if (cells[9]) rowData.push(this.extractCellContent(cells[9]));
            if (cells[11]) rowData.push(this.extractCellContent(cells[11]));
            if (cells[12]) rowData.push(this.extractCellContent(cells[12]));

            if (rowData.length > 0 && !this.isEmptyRow(rowData)) {
                data.rows.push(rowData);
            }
        });

        return data;
    }

    // ====== MÉTODOS UTILITARIOS ======

    cleanText(text) {
        if (!text) return '';
        return text.replace(/\s+/g, ' ').trim();
    }

    parseNumber(text) {
        if (text === null || text === undefined) return 0;
        if (typeof text === "number") return text;
        if (typeof text !== "string") text = String(text);
        
        text = text.replace(/[^0-9.]+/g, "").trim();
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

    formatCSVValue(value) {
        if (value === null || value === undefined) return '';

        const stringValue = String(value);

        if (stringValue.startsWith("'")) {
            return '"' + stringValue + '"';
        }

        if (/^0\d+/.test(stringValue)) {
            return '="' + stringValue + '"';
        }

        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return '"' + stringValue.replace(/"/g, '""') + '"';
        }

        if (/^=\".*\"$/.test(stringValue)) {
            return stringValue;
        }

        return stringValue;
    }

    formatearNumero(numero) {
        return new Intl.NumberFormat('es-MX', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(numero);
    }

    getSelectedPagosIds() {
        const checkboxes = document.querySelectorAll('.seleccion-pago:checked');
        return Array.from(checkboxes).map(cb => parseInt(cb.value));
    }

    getCurrentFilters() {
        return {
            fecha: new Date().toISOString().split('T')[0],
            usuario: 'Sistema'
        };
    }

    getCurrentDate() {
        return new Date().toISOString().split('T')[0].replace(/-/g, '');
    }

    showMessage(message, type) {
        if (typeof mostrarMensaje === 'function') {
            mostrarMensaje(message, type);
        } else {
            alert(`${type.toUpperCase()}: ${message}`);
        }
    }
}

// ====== INICIALIZACIÓN ======

const excelExporter = new ExcelExporter();

// Funciones globales
function generarExcelGeneral() {
    return excelExporter.exportPagosGeneral();
}

function generarExcelSeleccionados() {
    return excelExporter.exportPagosSeleccionados();
}

function generarExcelPorEmpresas() {
    return excelExporter.exportPagosPorEmpresas();
}

function exportarTablaAExcel(tableId, fileName, options = {}) {
    return excelExporter.exportTableToExcel(tableId, fileName, options);
}

// Hacer disponible globalmente
window.ExcelExporter = ExcelExporter;
window.excelExporter = excelExporter;
window.generarExcelGeneral = generarExcelGeneral;
window.generarExcelSeleccionados = generarExcelSeleccionados;
window.generarExcelPorEmpresas = generarExcelPorEmpresas;
window.exportarTablaAExcel = exportarTablaAExcel;
