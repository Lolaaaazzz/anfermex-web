# app/routers/pagos.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy import text

from ..db import get_db
from ..auth import get_current_user

router = APIRouter(prefix="/api/pagos", tags=["pagos"])

# ====== Modelos ======
class PagoOut(BaseModel):
    id: int
    folio: str
    operador: str
    empresa: str
    fecha_creacion: str
    fecha_carga: str 
    fecha_pago: Optional[str] = None
    monto: float
    estado: str
    esta_pagado: bool 
    m3_descargados: float
    destino: str 
    origen: str
    numero_fila: int  
    
class PagosList(BaseModel):
    items: List[PagoOut]
    total: int
class ExcelExportRequest(BaseModel):
    filename: str
    data: dict

class ColumnFormat(BaseModel):
    column_index: int
    format_type: str

class TableConfig(BaseModel):
    enableTableFormat: bool = True
    tableStyle: str = "TableStyleMedium9"
    tableName: str = "TablaPagos"
    autoFilter: bool = True
    columnFormats: Optional[dict] = None
    
class PagoUpdate(BaseModel):
    fecha_pago: str
    
class ActualizarM3Request(BaseModel):
    m3_descargados: float
    m3_descargados_g1: Optional[float] = None
    m3_descargados_g2: Optional[float] = None

class PagosMultiplesCreate(BaseModel):
    pago_ids: List[int]
    fecha_pago: str
    referencia: Optional[str] = None
    
class PagosList(BaseModel):
    items: List[PagoOut]
    total: int
    total_general: float
    total_pagado: float
    total_pendiente: float
# ====== Endpoints ======
@router.get("/", response_model=PagosList)
def listar_pagos(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    try:
        db.execute(text("SELECT NOW()")).fetchone()
        print("BASE ACTUAL:", db.execute(text("SELECT DATABASE()")).fetchone())
        print("🔍 DEBUG: Iniciando listar_pagos")
        
        # ✅ QUERY ACTUALIZADO - Incluir fecha_carga
        query = text("""
            SELECT 
                ph.id,
                COALESCE(c.folio, 'SIN-FOLIO') as folio,
                COALESCE(o.nombre_operador, 'N/A') as operador, 
                COALESCE(emp.nombre_empresa, 'N/A') as empresa,
                ph.fecha_creacion,
                c.fecha_carga,  -- ✅ NUEVO: Fecha de carga
                ph.fecha_pago,
                ph.monto,
                ph.estado,
                COALESCE(ph.esta_pagado, FALSE) as esta_pagado,
                COALESCE(d.m3_descargados, 0) as m3_descargados,
                COALESCE(ld.lugares_nombre, d.destino, 'N/A') as destino,
                COALESCE(lo.lugares_nombre, 'N/A') as origen
            FROM pagos_historial ph
            LEFT JOIN viajes v ON ph.viaje_id = v.viajes_id
            LEFT JOIN cargasdescargas c ON v.carga_id = c.id_carga
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            LEFT JOIN empresas emp ON o.id_empresa = emp.id_empresa
            LEFT JOIN descargas d ON v.descarga_id = d.id_descarga
            LEFT JOIN lugares lo ON d.origen_id = lo.lugares_id
            LEFT JOIN lugares ld ON d.destino_id = ld.lugares_id
            ORDER BY ph.fecha_creacion DESC
        """)
        
        pagos = db.execute(query).fetchall()
        print(f"🔍 DEBUG - Pagos encontrados: {len(pagos)}")
        
        items = []
        total_general = 0
        total_pagado = 0
        total_pendiente = 0
        
        for index, pago in enumerate(pagos, 1):
            monto = float(pago.monto) if pago.monto else 0.0
            esta_pagado = bool(pago.esta_pagado)
            
            total_general += monto
            if esta_pagado:
                total_pagado += monto
            else:
                total_pendiente += monto
            
            items.append({
                "id": pago.id,
                "folio": pago.folio,
                "operador": pago.operador,
                "empresa": pago.empresa,
                "fecha_creacion": str(pago.fecha_creacion) if pago.fecha_creacion else "",
                "fecha_carga": str(pago.fecha_carga) if pago.fecha_carga else "",  # ✅ NUEVO
                "fecha_pago": str(pago.fecha_pago) if pago.fecha_pago else "Pendiente",
                "monto": monto,
                "estado": pago.estado or "pendiente",
                "esta_pagado": esta_pagado,
                "m3_descargados": float(pago.m3_descargados) if pago.m3_descargados else 0.0,
                "destino": pago.destino or "N/A",
                "origen": pago.origen or "N/A",
                "numero_fila": index
            })
        
        print(f"🔍 DEBUG - Enviando {len(items)} items al frontend")
        return {
            "items": items, 
            "total": len(items),
            "total_general": total_general,
            "total_pagado": total_pagado,
            "total_pendiente": total_pendiente
        }
        
    except Exception as e:
        print(f"❌ ERROR en pagos: {e}")
        import traceback
        print(f"❌ TRACEBACK: {traceback.format_exc()}")
        return {
            "items": [], 
            "total": 0,
            "total_general": 0,
            "total_pagado": 0,
            "total_pendiente": 0
        }

@router.put("/{pago_id}/pagar")
def marcar_como_pagado(
    pago_id: int,
    payload: PagoUpdate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Marcar un pago como pagado
    """
    try:
        query = text("""
            UPDATE pagos_historial 
            SET estado = 'Pagado', 
                fecha_pago = :fecha_pago,
                esta_pagado = TRUE
            WHERE id = :pago_id
        """)
        
        result = db.execute(query, {
            "pago_id": pago_id,
            "fecha_pago": payload.fecha_pago
        })
        
        db.commit()
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Pago no encontrado")
            
        return {"ok": True, "message": "Pago marcado como pagado"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/empresas")
def listar_empresas_pagos(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de empresas con pagos pendientes"""
    try:
        query = text("""
            SELECT DISTINCT 
                emp.id_empresa,
                emp.nombre_empresa
            FROM pagos_historial ph
            LEFT JOIN viajes v ON ph.viaje_id = v.viajes_id
            LEFT JOIN cargasdescargas c ON v.carga_id = c.id_carga
            LEFT JOIN operadores o ON c.id_operador = o.numero_operador
            LEFT JOIN empresas emp ON o.id_empresa = emp.id_empresa
            WHERE ph.estado = 'Pendiente'
            ORDER BY emp.nombre_empresa
        """)
        
        empresas = db.execute(query).fetchall()
        
        return {
            "empresas": [
                {"id": emp.id_empresa, "nombre": emp.nombre_empresa}
                for emp in empresas
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/operadores")
def listar_operadores(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener lista de todos los operadores"""
    try:
        query = text("SELECT numero_operador, nombre_operador FROM operadores ORDER BY nombre_operador")
        operadores = db.execute(query).fetchall()
        
        return {
            "operadores": [
                {"id": op.numero_operador, "nombre": op.nombre_operador}
                for op in operadores
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

@router.get("/folios")
def listar_folios(
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """Obtener rango de folios disponibles"""
    try:
        query = text("""
            SELECT MIN(CAST(folio AS UNSIGNED)) as min_folio, 
                   MAX(CAST(folio AS UNSIGNED)) as max_folio 
            FROM cargasdescargas 
            WHERE folio REGEXP '^[0-9]+$'
        """)
        result = db.execute(query).fetchone()
        
        return {
            "min_folio": result.min_folio or 0,
            "max_folio": result.max_folio or 0
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
    
@router.put("/{pago_id}/revertir")
def revertir_pago(
    pago_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Revertir un pago a estado Pendiente
    """
    try:
        query = text("""
            UPDATE pagos_historial 
            SET estado = 'Pendiente', 
                fecha_pago = NULL,
                esta_pagado = FALSE
            WHERE id = :pago_id
        """)
        
        result = db.execute(query, {"pago_id": pago_id})
        db.commit()
        
        if result.rowcount == 0:
            raise HTTPException(status_code=404, detail="Pago no encontrado")
            
        return {"ok": True, "message": "Pago revertido a pendiente"}
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
class ActualizarM3Request(BaseModel):
    m3_descargados: float
    m3_descargados_g1: Optional[float] = None
    m3_descargados_g2: Optional[float] = None

@router.put("/{pago_id}/actualizar-m3")
def actualizar_m3_descargados(
    pago_id: int,
    payload: ActualizarM3Request,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Actualizar los m³ descargados y recalcular el monto del pago
    """
    try:
        # 1. Obtener información del pago, viaje y tarifa
        query_info = text("""
            SELECT 
                ph.viaje_id,
                ph.tarifa_id,
                d.id_descarga,
                d.m3_descargados as m3_actual,
                v.descarga_id,
                v.carga_id,
                t.distancia_km,
                t.multiplicador,
                c.origen_id,
                d.destino_id
            FROM pagos_historial ph
            LEFT JOIN viajes v ON ph.viaje_id = v.viajes_id
            LEFT JOIN descargas d ON v.descarga_id = d.id_descarga
            LEFT JOIN tarifas t ON ph.tarifa_id = t.tarifas_id
            LEFT JOIN cargasdescargas c ON v.carga_id = c.id_carga
            WHERE ph.id = :pago_id
        """)
        
        info_pago = db.execute(query_info, {"pago_id": pago_id}).fetchone()
        
        if not info_pago:
            raise HTTPException(status_code=404, detail="Pago no encontrado")
        
        # 2. Actualizar los m³ en la tabla descargas
        query_update_descargas = text("""
            UPDATE descargas 
            SET m3_descargados = :m3_descargados,
                m3_descargados_g1 = :m3_descargados_g1,
                m3_descargados_g2 = :m3_descargados_g2
            WHERE id_descarga = :id_descarga
        """)
        
        db.execute(query_update_descargas, {
            "m3_descargados": float(payload.m3_descargados),
            "m3_descargados_g1": float(payload.m3_descargados_g1 or payload.m3_descargados),
            "m3_descargados_g2": float(payload.m3_descargados_g2 or 0.0),
            "id_descarga": info_pago.id_descarga
        })
        
        # 3. Recalcular el monto basado en la tarifa y nuevos m³
        nuevo_monto = 0.0
        
        if info_pago.tarifa_id and info_pago.distancia_km is not None and info_pago.multiplicador is not None:
            # Convertir a float para evitar problemas de tipo
            distancia_km = float(info_pago.distancia_km)
            multiplicador = float(info_pago.multiplicador)
            nuevo_monto = distancia_km * multiplicador * float(payload.m3_descargados)
        else:
            # Si no hay tarifa, buscar la tarifa vigente actual
            query_tarifa = text("""
                SELECT 
                    t.distancia_km,
                    t.multiplicador
                FROM tarifas t
                WHERE t.origen_id = :origen_id
                  AND t.destino_id = :destino_id
                  AND CURDATE() >= t.fecha_inicio
                  AND (t.fecha_fin IS NULL OR CURDATE() <= t.fecha_fin)
                ORDER BY t.fecha_inicio DESC
                LIMIT 1
            """)
            
            tarifa_actual = db.execute(query_tarifa, {
                "origen_id": info_pago.origen_id,
                "destino_id": info_pago.destino_id
            }).fetchone()
            
            if tarifa_actual and tarifa_actual.distancia_km is not None and tarifa_actual.multiplicador is not None:
                distancia_km = float(tarifa_actual.distancia_km)
                multiplicador = float(tarifa_actual.multiplicador)
                nuevo_monto = distancia_km * multiplicador * float(payload.m3_descargados)
        
        # 4. Actualizar el monto en pagos_historial
        query_update_pago = text("""
            UPDATE pagos_historial 
            SET monto = :nuevo_monto
            WHERE id = :pago_id
        """)
        
        db.execute(query_update_pago, {
            "nuevo_monto": float(nuevo_monto),
            "pago_id": pago_id
        })
        
        db.commit()
        
        return {
            "ok": True, 
            "message": "m³ y monto actualizados correctamente",
            "nuevo_monto": nuevo_monto,
            "m3_anteriores": float(info_pago.m3_actual),
            "m3_nuevos": float(payload.m3_descargados)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        print(f"❌ ERROR en actualizar_m3_descargados: {str(e)}")
        import traceback
        print(f"❌ TRACEBACK: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Error al actualizar m³: {str(e)}")
    
@router.put("/pagos-multiples")
def pagar_multiple(
    payload: PagosMultiplesCreate,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Marcar múltiples pagos como pagados
    """
    try:
        if not payload.pago_ids:
            raise HTTPException(status_code=400, detail="No se seleccionaron pagos")
        
        # Convertir lista a tupla para SQL IN clause
        pago_ids_tuple = tuple(payload.pago_ids)
        
        query = text("""
            UPDATE pagos_historial 
            SET estado = 'Pagado', 
                fecha_pago = :fecha_pago,
                esta_pagado = TRUE
            WHERE id IN :pago_ids
        """)
        
        result = db.execute(query, {
            "pago_ids": pago_ids_tuple,
            "fecha_pago": payload.fecha_pago
        })
        
        db.commit()
        
        pagos_actualizados = result.rowcount
        return {
            "ok": True, 
            "message": f"{pagos_actualizados} pagos marcados como pagados",
            "pagos_actualizados": pagos_actualizados
        }
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")
@router.post("/export/excel")
async def exportar_pagos_excel(
    request: ExcelExportRequest,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Exportar pagos a Excel con múltiples tablas en una sola hoja
    """
    try:
        import pandas as pd
        from io import BytesIO
        import xlsxwriter
        
        data = request.data
        filename = request.filename
        
        print(f"🔍 Iniciando exportación Excel con múltiples tablas en una hoja: {filename}")
        
        # Crear archivo Excel en memoria
        output = BytesIO()
        
        with pd.ExcelWriter(output, engine='xlsxwriter') as writer:
            workbook = writer.book
            
            # ✅ CREAR UNA SOLA HOJA
            worksheet = workbook.add_worksheet("Pagos por Empresas")
            
            # ✅ CONFIGURAR FORMATOS
            title_format = workbook.add_format({
                'bold': True,
                'font_size': 16,
                'align': 'center',
                'valign': 'vcenter',
                'bottom': 2
            })
            
            empresa_title_format = workbook.add_format({
                'bold': True,
                'font_size': 12,
                'bg_color': '#D9E1F2',  # Azul claro
                'align': 'center',
                'valign': 'vcenter',
                'border': 1
            })
            
            # Formatos para celdas
            text_format = workbook.add_format({'num_format': '@', 'align': 'left', 'border': 1})
            number_format = workbook.add_format({'num_format': '#,##0.00', 'align': 'right', 'border': 1})
            currency_format = workbook.add_format({'num_format': '"$"#,##0.00', 'align': 'right', 'border': 1})
            general_format = workbook.add_format({'align': 'center', 'border': 1})
            
            # ✅ TÍTULO PRINCIPAL
            worksheet.merge_range('A1:J1', data.get("title", "PAGOS AGRUPADOS POR EMPRESAS"), title_format)
            
            # ✅ ENCABEZADOS DE COLUMNAS (se repetirán para cada tabla)
            headers = data["headers"]
            for col, header in enumerate(headers):
                header_format = workbook.add_format({
                    'bold': True,
                    'bg_color': '#4472C4',  # Azul corporativo
                    'font_color': 'white',
                    'border': 1,
                    'align': 'center'
                })
                worksheet.write(1, col, header, header_format)
            
            # ✅ PROCESAR DATOS Y CREAR TABLAS SEPARADAS
            current_row = 2  # Empezar después de los encabezados
            table_count = 0
            
            empresa_actual = None
            filas_empresa = []
            
            for row in data["rows"]:
                # Buscar filas que indican nueva empresa
                es_titulo_empresa = any("EMPRESA:" in str(cell) for cell in row if cell)
                
                if es_titulo_empresa:
                    # ✅ PROCESAR EMPRESA ANTERIOR SI EXISTE
                    if empresa_actual and filas_empresa:
                        # Crear tabla para la empresa anterior
                        start_row = current_row
                        
                        # Escribir título de empresa
                        worksheet.merge_range(
                            f'A{current_row}:J{current_row}', 
                            f"📊 {empresa_actual}", 
                            empresa_title_format
                        )
                        current_row += 1
                        
                        # Escribir encabezados para esta tabla
                        for col, header in enumerate(headers):
                            header_format = workbook.add_format({
                                'bold': True,
                                'bg_color': '#8FAADC',  # Azul más claro
                                'border': 1,
                                'align': 'center'
                            })
                            worksheet.write(current_row, col, header, header_format)
                        
                        current_row += 1
                        
                        # Escribir datos de la empresa
                        start_data_row = current_row
                        for fila in filas_empresa:
                            for col, valor in enumerate(fila):
                                # Aplicar formatos según tipo de columna
                                if col == 1:  # Folio - texto
                                    worksheet.write(current_row, col, valor, text_format)
                                elif col == 6:  # m3 - número
                                    worksheet.write_number(current_row, col, float(valor) if valor else 0, number_format)
                                elif col == 8:  # Monto - moneda
                                    worksheet.write_number(current_row, col, float(valor) if valor else 0, currency_format)
                                else:  # General
                                    worksheet.write(current_row, col, valor, general_format)
                            current_row += 1
                        
                        # ✅ CREAR TABLA EXCEL PARA ESTA EMPRESA
                        end_data_row = current_row - 1
                        if end_data_row >= start_data_row:
                            table_range = f'A{start_data_row}:J{end_data_row}'
                            
                            worksheet.add_table(table_range, {
                                'columns': [{'header': header} for header in headers],
                                'style': 'Table Style Medium 9',
                                'name': f'TablaEmpresa{table_count}',
                                'autofilter': True
                            })
                            
                            table_count += 1
                            print(f"✅ Tabla creada para: {empresa_actual} - {len(filas_empresa)} filas")
                        
                        # Espacio entre tablas
                        current_row += 2
                    
                    # ✅ PREPARAR NUEVA EMPRESA
                    empresa_cell = next((cell for cell in row if "EMPRESA:" in str(cell)), "")
                    empresa_actual = str(empresa_cell).replace("EMPRESA:", "").replace("📊", "").strip()
                    filas_empresa = []
                    
                elif any(cell for cell in row):  # Fila con datos reales
                    # Ignorar filas de subtotal u otras especiales
                    es_fila_especial = any(keyword in str(cell) for cell in row 
                                         for keyword in ['SUBTOTAL', 'TOTAL', '======'])
                    
                    if not es_fila_especial:
                        filas_empresa.append(row)
            
            # ✅ PROCESAR LA ÚLTIMA EMPRESA
            if empresa_actual and filas_empresa:
                # Crear tabla para la última empresa
                start_row = current_row
                
                # Escribir título de empresa
                worksheet.merge_range(
                    f'A{current_row}:J{current_row}', 
                    f"📊 {empresa_actual}", 
                    empresa_title_format
                )
                current_row += 1
                
                # Escribir encabezados
                for col, header in enumerate(headers):
                    header_format = workbook.add_format({
                        'bold': True,
                        'bg_color': '#8FAADC',
                        'border': 1,
                        'align': 'center'
                    })
                    worksheet.write(current_row, col, header, header_format)
                
                current_row += 1
                
                # Escribir datos
                start_data_row = current_row
                for fila in filas_empresa:
                    for col, valor in enumerate(fila):
                        if col == 1:  # Folio
                            worksheet.write(current_row, col, valor, text_format)
                        elif col == 6:  # m3
                            worksheet.write_number(current_row, col, float(valor) if valor else 0, number_format)
                        elif col == 8:  # Monto
                            worksheet.write_number(current_row, col, float(valor) if valor else 0, currency_format)
                        else:
                            worksheet.write(current_row, col, valor, general_format)
                    current_row += 1
                
                # Crear tabla
                end_data_row = current_row - 1
                if end_data_row >= start_data_row:
                    table_range = f'A{start_data_row}:J{end_data_row}'
                    
                    worksheet.add_table(table_range, {
                        'columns': [{'header': header} for header in headers],
                        'style': 'Table Style Medium 9',
                        'name': f'TablaEmpresa{table_count}',
                        'autofilter': True
                    })
                    
                    print(f"✅ Última tabla creada para: {empresa_actual} - {len(filas_empresa)} filas")
            
            # ✅ AGREGAR TOTALES GENERALES
            if data.get("totals"):
                current_row += 2  # Espacio
                
                total_title_format = workbook.add_format({
                    'bold': True,
                    'font_size': 12,
                    'bg_color': '#FFE699',  # Amarillo
                    'border': 1,
                    'align': 'center'
                })
                
                worksheet.merge_range(f'A{current_row}:J{current_row}', "📈 TOTALES GENERALES", total_title_format)
                current_row += 1
                
                for total_row in data["totals"]:
                    for col, cell_value in enumerate(total_row):
                        if cell_value:
                            if 'TOTAL' in str(cell_value).upper():
                                total_format = workbook.add_format({
                                    'bold': True,
                                    'font_color': '#FFFFFF',
                                    'bg_color': '#7030A0',  # Morado
                                    'border': 1,
                                    'align': 'right'
                                })
                                worksheet.write(current_row, col, cell_value, total_format)
                            else:
                                try:
                                    # Si es número
                                    float_val = float(cell_value)
                                    number_format = workbook.add_format({
                                        'bold': True,
                                        'num_format': '#,##0.00',
                                        'border': 1,
                                        'align': 'right'
                                    })
                                    worksheet.write_number(current_row, col, float_val, number_format)
                                except (ValueError, TypeError):
                                    # Si es texto
                                    general_format = workbook.add_format({
                                        'border': 1,
                                        'align': 'left'
                                    })
                                    worksheet.write(current_row, col, cell_value, general_format)
                    current_row += 1
            
            # ✅ AJUSTAR ANCHOS DE COLUMNA
            column_widths = {
                'A:A': 8,   # #
                'B:B': 12,  # Folio
                'C:C': 20,  # Operador
                'D:D': 25,  # Empresa
                'E:E': 15,  # Origen
                'F:F': 15,  # Destino
                'G:G': 10,  # m3
                'H:H': 12,  # Fecha carga
                'I:I': 15,  # Monto
                'J:J': 12   # Estado
            }
            
            for col, width in column_widths.items():
                worksheet.set_column(col, width)
            
            # ✅ CONGELAR PANELES (solo título y encabezados principales)
            worksheet.freeze_panes(2, 0)
            
        output.seek(0)
        
        print(f"✅ Excel creado exitosamente: {table_count} tablas en una hoja")
        
        from fastapi.responses import StreamingResponse
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition": f"attachment; filename={filename}",
                "Access-Control-Expose-Headers": "Content-Disposition"
            }
        )
        
    except Exception as e:
        print(f"❌ ERROR generando Excel: {str(e)}")
        import traceback
        print(f"❌ TRACEBACK: {traceback.format_exc()}")
        raise HTTPException(
            status_code=500, 
            detail=f"Error generando archivo Excel: {str(e)}"
        )
        
# Endpoint para verificar salud
@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1 FROM pagos_historial LIMIT 1"))
        return {"status": "ok", "message": "Conexión a pagos_historial exitosa"}
    except Exception as e:
        return {"status": "error", "message": f"Tabla pagos_historial no disponible: {str(e)}"}
