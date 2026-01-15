        // ====== SCRIPT REUTILIZABLE PARA EXPORTAR TABLAS A EXCEL ======
        // Autor: ANFERMEX
        // Versión: 2.1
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
             * Exporta pagos agrupados por empresas CON ENCABEZADOS EN CADA GRUPO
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
                    const tableData = this.prepararDatosConSubtotalesYEncabezadosPorEmpresa(datosOrdenados);
                    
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
             * Exporta pagos generales SIN SALTOS INNECESARIOS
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

                    const tableData = this.prepararDatosContinuos(todosLosDatos);
                    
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
             * Exporta pagos seleccionados SIN SALTOS INNECESARIOS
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
                    if (typeof XLSX === 'undefined') {
                        throw new Error('SheetJS no está disponible. Generando CSV como alternativa.');
                    }

                    const wb = XLSX.utils.book_new();
                    const excelData = this.prepararDatosParaExcel(tableData, options);
                    const ws = XLSX.utils.aoa_to_sheet(excelData);
                    
                    // ✅ Agregar imagen usando la nueva librería
                    await this.agregarImagenAlExcel(ws, wb);
                    
                    this.aplicarFormatoTabla(ws, tableData, excelData);
                    XLSX.utils.book_append_sheet(wb, ws, "Pagos");
                    XLSX.writeFile(wb, fileName);
                    
                    this.showMessage('✅ Archivo Excel generado correctamente', 'success');
                    
                } catch (error) {
                    console.error('Error generando Excel:', error);
                    this.generateCSV(tableData, fileName);
                }
            }

            /**
             * Prepara datos para Excel
             */
            prepararDatosParaExcel(tableData, options) {
                const excelData = [];
                    for (let i = 0; i < 6; i++) {
                        excelData.push([]);
                    }
                // Título (si existe)
                if (options.title) {
                    excelData.push([options.title]);
                    excelData.push([]); // Línea en blanco después del título
                }
                
                // SOLO ENCABEZADOS PRINCIPALES (no por cada grupo)
                excelData.push(tableData.headers);
                
                // Datos (ya vienen con sus encabezados de grupo si es necesario)
                tableData.rows.forEach(row => {
                    excelData.push(row);
                });
                
                // Totales
                if (tableData.totals && tableData.totals.length > 0) {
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
                
                // Encontrar fila donde empiezan los encabezados principales
                let headerRow = 6;
                for (let r = range.s.r; r <= range.e.r; r++) {
                    const cell = XLSX.utils.encode_cell({r: r, c: 0});
                    if (ws[cell] && ws[cell].v === tableData.headers[0]) {
                        headerRow = r;
                        break;
                    }
                }
                
                // Aplicar estilo a encabezados principales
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
                
                // Aplicar estilo a encabezados de grupo (filas que contienen nombres de empresa)
                for (let r = range.s.r; r <= range.e.r; r++) {
                    const cell = XLSX.utils.encode_cell({r: r, c: 3}); // Columna Empresa (índice 3)
                    if (ws[cell] && ws[cell].v && typeof ws[cell].v === 'string' && 
                        ws[cell].v.includes('EMPRESA:')) {
                        
                        // Aplicar estilo diferente a encabezados de grupo
                        for (let C = range.s.c; C <= range.e.c; ++C) {
                            const groupHeaderCell = XLSX.utils.encode_cell({r: r, c: C});
                            if (!ws[groupHeaderCell]) continue;
                            
                            if (!ws[groupHeaderCell].s) ws[groupHeaderCell].s = {};
                            ws[groupHeaderCell].s = {
                                font: { 
                                    bold: true,
                                    color: { rgb: "FFFFFF" },
                                    sz: 12
                                },
                                fill: { 
                                    fgColor: { rgb: "70AD47" }, // Verde diferente
                                    patternType: "solid"
                                }
                            };
                        }
                    }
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
             * NUEVO: Prepara datos con encabezados en cada grupo de empresa
             */
        prepararDatosConSubtotalesYEncabezadosPorEmpresa(datosOrdenados) {
                const data = {
                    headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Proveedor", "Estado"],
                    rows: [],
                    totals: []
                };

                let empresaActual = null;
                let contadorFilaEmpresa = 1; 

                // Subtotales por Empresa (Se reinician por cada empresa)
                let subtotalEmpresaActual = 0;
                let subtotalEmpresaM3 = 0;
                let subtotalEmpresaPagado = 0;   // NUEVO: Total Pagado por empresa
                let subtotalEmpresaPendiente = 0; // NUEVO: Total Pendiente por empresa

                // Totales Generales (Acumulativos)
                let totalGeneralM3 = 0;
                let totalGeneralMonto = 0;
                let totalElementos = 0;
                let totalPagado = 0;
                let totalPendiente = 0;

                datosOrdenados.forEach((fila, index) => {
                    // Si cambió la empresa, agregar los subtotales de la empresa anterior
                    if (empresaActual !== fila.empresa) {
                        // Si no es la primera empresa, agregar los subtotales
                        if (empresaActual !== null) {
                            // ✅ Agregar las 3 filas de subtotales
                            data.rows.push(...this.crearFilasSubtotalesPorEmpresa(
                                subtotalEmpresaActual, 
                                subtotalEmpresaM3, 
                                subtotalEmpresaPagado, 
                                subtotalEmpresaPendiente
                            ));
                            data.rows.push([]); // Línea en blanco después de los subtotales
                        }
                        
                        empresaActual = fila.empresa;
                        
                        // ✅ REINICIA CONTADORES Y TOTALES POR EMPRESA
                        contadorFilaEmpresa = 1;
                        subtotalEmpresaActual = 0;
                        subtotalEmpresaM3 = 0;
                        subtotalEmpresaPagado = 0;
                        subtotalEmpresaPendiente = 0;
                        
                        // AGREGAR ENCABEZADOS DE COLUMNAS
                        data.rows.push(data.headers);
                    }

                    // Agregar la fila de datos
                    data.rows.push([
                        contadorFilaEmpresa++, 
                        fila.folio,
                        fila.operador,
                        fila.empresa,
                        fila.origen,
                        fila.destino,
                        fila.m3,
                        fila.fechaCarga,
                        fila.monto,
                        fila.proveedor || '',
                        fila.estado
                    ]);

                    // Acumular subtotales de la empresa y totales generales
                    const monto = fila.monto;
                    subtotalEmpresaActual += monto;
                    subtotalEmpresaM3 += fila.m3;
                    totalGeneralMonto += monto;
                    totalGeneralM3 += fila.m3;
                    totalElementos++;

                    // ✅ Acumular por estado (Subtotales y Generales)
                    if (fila.estado && typeof fila.estado === 'string') {
                        const estadoLimpio = fila.estado.toLowerCase().trim();
                        if (estadoLimpio === 'pagado') {
                            subtotalEmpresaPagado += monto;
                            totalPagado += monto;
                        } else if (estadoLimpio === 'pendiente') {
                            subtotalEmpresaPendiente += monto;
                            totalPendiente += monto;
                        }
                    }

                    // Si es la última fila, agregar subtotales de la última empresa
                    if (index === datosOrdenados.length - 1) {
                        data.rows.push(...this.crearFilasSubtotalesPorEmpresa(
                            subtotalEmpresaActual, 
                            subtotalEmpresaM3, 
                            subtotalEmpresaPagado, 
                            subtotalEmpresaPendiente
                        ));
                    }
                });

                // Agregar línea en blanco antes del total general
                data.rows.push([]);
                
                // Agregar total general
                data.totals = this.crearFilaTotalGeneral(totalGeneralMonto, totalGeneralM3, totalElementos, totalPagado, totalPendiente);

                return data;
            }
            prepararDatosContinuos(datos) {
                const data = {
                    headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Proveedor", "Estado"],
                    rows: [],
                    totals: []
                };

                let contadorFila = 1;
                let totalGeneralMonto = 0;
                let totalGeneralM3 = 0;

                // Agregar todas las filas de forma continua
                datos.forEach(fila => {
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
                        fila.proveedor || '',
                        fila.estado
                    ]);

                    totalGeneralMonto += fila.monto;
                    totalGeneralM3 += fila.m3;
                });

                // Agregar total general
                data.totals = this.crearFilaTotalGeneral(totalGeneralMonto, totalGeneralM3);

                return data;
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
                    tableData.totals.forEach(totalRow => {
                        csvContent += totalRow.map(cell => this.formatCSVValue(cell)).join(',') + '\n';
                    });
                }

                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                this.downloadBlob(blob, fileName.replace('.xlsx', '.csv'));
                
                this.showMessage('📊 CSV generado como alternativa', 'info');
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
                            proveedor: this.extractCellContent(cells[12]),
                            estado: this.extractCellContent(cells[13])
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

            crearFilasSubtotalesPorEmpresa(subtotalGeneral, subtotalM3, subtotalPagado, subtotalPendiente) {
                
                const rowGeneral = [
                    'STOTAL-G', '', '', '', '',
                    'SUBTOTAL m3:', 
                    this.formatearNumero(subtotalM3), 
                    'SUBTOTAL EMPRESA:', 
                    this.formatearNumero(subtotalGeneral), 
                    ''
                ];
                
                const rowPagado = [
                    'STOTAL-P', '', '', '', '', '', '',
                    'SUBTOTAL PAGADO:', 
                    this.formatearNumero(subtotalPagado), 
                    '' 
                ];
                

                const rowPendiente = [
                    'STOTAL-A', '', '', '', '', '', '', 
                    'SUBTOTAL A PAGAR:',
                    this.formatearNumero(subtotalPendiente), 
                    '' 
                ];
                
                return [rowGeneral, rowPagado, rowPendiente];
            }

            crearFilaTotalGeneral(totalGeneral, totalGeneralM3, totalElementos, totalPagado, totalPendiente) {
                const row1 = [
                    '', '', '', '', '',
                    'TOTAL m3:',
                    this.formatearNumero(totalGeneralM3),
                    'TOTAL GENERAL:',
                    this.formatearNumero(totalGeneral), 
                    `Total Registros: ${totalElementos}`
                ];
                

                const row2 = [
                    '', '', '', '', '', '', 
                    'TOTAL PAGADO:',
                    this.formatearNumero(totalPagado),
                    '' // Columna 9
                ];
                

                const row3 = [
                    '', '', '', '', '', '', 
                    'TOTAL A PAGAR:', 
                    this.formatearNumero(totalPendiente), 
                    ''
                ];
                
                return [row1, row2, row3];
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
                    headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Proveedor", "Estado"],
                    rows: [],
                    totals: []
                };

                let contadorFila = 1;
                let totalGeneralMonto = 0;
                let totalGeneralM3 = 0;

                rows.forEach((row) => {
                    const cells = row.querySelectorAll('td');
                    const rowData = [];
                    
                    if (cells[0]) rowData.push(this.extractCellContent(cells[0]));
                    if (cells[2]) rowData.push(this.extractCellContent(cells[2]));
                    if (cells[3]) rowData.push(this.extractCellContent(cells[3]));
                    if (cells[4]) rowData.push(this.extractCellContent(cells[4]));
                    if (cells[5]) rowData.push(this.extractCellContent(cells[5]));
                    if (cells[6]) rowData.push(this.extractCellContent(cells[6]));
                    if (cells[7]) {
                        const m3Value = this.parseNumber(this.extractCellContent(cells[7]));
                        rowData.push(m3Value);
                        totalGeneralM3 += m3Value;
                    }
                    if (cells[9]) rowData.push(this.extractCellContent(cells[9]));
                    if (cells[11]) {
                        const montoValue = this.parseNumber(this.extractCellContent(cells[11]));
                        rowData.push(montoValue);
                        totalGeneralMonto += montoValue;
                    }
                    if (cells[12]) rowData.push(this.extractCellContent(cells[12]));

                    // Insertar número de fila
                    rowData[0] = contadorFila++;

                    if (rowData.length > 0 && !this.isEmptyRow(rowData)) {
                        data.rows.push(rowData);
                    }
                });

                // Agregar total general para seleccionados también
                data.totals = this.crearFilaTotalGeneral(totalGeneralMonto, totalGeneralM3);

                return data;
            }

            extractTableData(table, options) {
                const data = {
                    headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Proveedor", "Estado"],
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
                    if (cells[13]) rowData.push(this.extractCellContent(cells[13]));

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
            async agregarImagenAlExcel(worksheet, workbook) {
                try {
                    const imgUrl = 'assets/anfermex_mineria.jpg';
                    const response = await fetch(imgUrl);
                    
                    if (!response.ok) {
                        throw new Error(`Error cargando imagen: ${response.status}`);
                    }
                    
                    const blob = await response.blob();
                    
                    return new Promise((resolve) => {
                        const reader = new FileReader();
                        reader.onload = function(e) {
                            try {
                                // Usar xlsx-spreadsheet para agregar imagen
                                if (workbook.addImage) {
                                    workbook.addImage({
                                        type: 'jpeg',
                                        data: e.target.result,
                                        position: {
                                            type: 'absolute',
                                            from: { col: 0, row: 0 },
                                            to: { col: 9, row: 5 } // 10 columnas de ancho
                                        }
                                    });
                                }
                                resolve();
                            } catch (error) {
                                console.warn('No se pudo agregar imagen:', error);
                                resolve();
                            }
                        };
                        reader.readAsDataURL(blob);
                    });
                } catch (error) {
                    console.warn('No se pudo cargar la imagen:', error);
                }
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
