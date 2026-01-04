from pathlib import Path
from datetime import datetime
from typing import Dict
import json
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from models import CalibrationSession
from config import Config

class ExportService:
    """Service for exporting calibration data to Excel and PDF"""
    
    def __init__(self):
        Config.init_directories()
    
    def export_to_excel(self, session: CalibrationSession) -> Dict:
        """Export calibration session to Excel with 2 sheets"""
        filename = Config.EXPORTS_DIR / f"calibration_report_{session.session_id}.xlsx"
        
        wb = Workbook()
        
        # Remove default sheet
        if 'Sheet' in wb.sheetnames:
            wb.remove(wb['Sheet'])
        
        # Create Sheet 1: COC Error Only
        ws1 = wb.create_sheet("COC Error Only", 0)
        self._create_coc_error_sheet(ws1, session)
        
        # Create Sheet 2: Calibration Data Sheet
        ws2 = wb.create_sheet("Calibration Data Sheet", 1)
        self._create_calibration_data_sheet(ws2, session)
        
        wb.save(filename)
        
        return {
            "status": "exported",
            "format": "excel",
            "filename": str(filename)
        }
    
    def _create_coc_error_sheet(self, ws, session):
        """Create COC Error Only sheet with DC and AC sections"""
        # Styles
        header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
        header_font = Font(bold=True, color="FFFFFF", size=11)
        title_font = Font(bold=True, size=13)
        border = Border(
            left=Side(style='thin'),
            right=Side(style='thin'),
            top=Side(style='thin'),
            bottom=Side(style='thin')
        )
        center_align = Alignment(horizontal='center', vertical='center')
        
        # Separate DC and AC test points
        dc_points = [p for p in session.test_points if p.function == "DCV"]
        ac_points = [p for p in session.test_points if p.function == "ACV"]
        
        current_row = 1
        
        # DC Voltage Section
        if dc_points:
            ws[f'A{current_row}'] = 'DC Voltage Measurement Accuracy Test'
            ws[f'A{current_row}'].font = title_font
            ws.merge_cells(f'A{current_row}:E{current_row}')
            current_row += 2
            
            # Headers for DC
            headers = ['Instrument Range', 'Standard Nominal', 'UUT Measured Value', 'Error', 'Uncertainty']
            for col_idx, header in enumerate(headers, start=1):
                cell = ws.cell(row=current_row, column=col_idx, value=header)
                cell.font = header_font
                cell.fill = header_fill
                cell.alignment = center_align
                cell.border = border
            
            current_row += 1
            
            # DC Data rows
            for point in dc_points:
                # Instrument Range
                ws.cell(row=current_row, column=1, value=point.instrument_range or "N/A")
                
                # Standard Nominal (Applied Value)
                ws.cell(row=current_row, column=2, value=f"{point.applied_value} V")
                
                # UUT Measured Value (Average)
                ws.cell(row=current_row, column=3, value=f"{point.average} V")
                
                # Error (UUT - Standard)
                error = point.average - point.applied_value
                ws.cell(row=current_row, column=4, value=f"{error:.6f} V")
                
                # Uncertainty
                ws.cell(row=current_row, column=5, value=f"{point.uncertainty:.6f} V")
                
                # Apply borders
                for col in range(1, 6):
                    ws.cell(row=current_row, column=col).border = border
                    ws.cell(row=current_row, column=col).alignment = center_align
                
                current_row += 1
            
            current_row += 2  # Space before AC section
        
        # AC Voltage Section
        if ac_points:
            ws[f'A{current_row}'] = 'AC Voltage Measurement Accuracy Test'
            ws[f'A{current_row}'].font = title_font
            ws.merge_cells(f'A{current_row}:E{current_row}')
            current_row += 2
            
            # Headers for AC
            headers = ['Instrument Range', 'Standard Nominal', 'UUT Measured Value', 'Error', 'Uncertainty']
            for col_idx, header in enumerate(headers, start=1):
                cell = ws.cell(row=current_row, column=col_idx, value=header)
                cell.font = header_font
                cell.fill = header_fill
                cell.alignment = center_align
                cell.border = border
            
            current_row += 1
            
            # AC Data rows
            for point in ac_points:
                # Instrument Range
                ws.cell(row=current_row, column=1, value=point.instrument_range or "N/A")
                
                # Standard Nominal (Applied Value with frequency)
                freq_str = f" {int(point.frequency)} Hz" if point.frequency else ""
                ws.cell(row=current_row, column=2, value=f"{point.applied_value} V{freq_str}")
                
                # UUT Measured Value (Average)
                ws.cell(row=current_row, column=3, value=f"{point.average} V")
                
                # Error (UUT - Standard)
                error = point.average - point.applied_value
                ws.cell(row=current_row, column=4, value=f"{error:.6f} V")
                
                # Uncertainty
                ws.cell(row=current_row, column=5, value=f"{point.uncertainty:.6f} V")
                
                # Apply borders
                for col in range(1, 6):
                    ws.cell(row=current_row, column=col).border = border
                    ws.cell(row=current_row, column=col).alignment = center_align
                
                current_row += 1
        
        # Adjust column widths
        ws.column_dimensions['A'].width = 20
        ws.column_dimensions['B'].width = 20
        ws.column_dimensions['C'].width = 22
        ws.column_dimensions['D'].width = 15
        ws.column_dimensions['E'].width = 15
    
    def _create_calibration_data_sheet(self, ws, session):
        """Create Calibration Data Sheet with all readings"""
        # Styles
        header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
        header_font = Font(bold=True, color="FFFFFF", size=11)
        border = Border(
            left=Side(style='thin'),
            right=Side(style='thin'),
            top=Side(style='thin'),
            bottom=Side(style='thin')
        )
        center_align = Alignment(horizontal='center', vertical='center')
        
        # Headers
        headers = ['Standard Nominal', 'Function', 'Frequency', 'R1', 'R2', 'R3', 'R4', 'R5', 
                   'R6', 'R7', 'R8', 'R9', 'R10', 'Mean', 'Std Dev', 'Uncertainty']
        
        for col_idx, header in enumerate(headers, start=1):
            cell = ws.cell(row=1, column=col_idx, value=header)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = center_align
            cell.border = border
        
        # Data rows
        for row_idx, point in enumerate(session.test_points, start=2):
            col = 1
            
            # Standard Nominal
            ws.cell(row=row_idx, column=col, value=f"{point.applied_value} V")
            col += 1
            
            # Function
            ws.cell(row=row_idx, column=col, value=point.function)
            col += 1
            
            # Frequency
            freq_val = f"{int(point.frequency)} Hz" if point.frequency else "-"
            ws.cell(row=row_idx, column=col, value=freq_val)
            col += 1
            
            # Individual readings (R1-R10)
            for i in range(10):
                if i < len(point.readings):
                    ws.cell(row=row_idx, column=col, value=point.readings[i])
                else:
                    ws.cell(row=row_idx, column=col, value="")
                col += 1
            
            # Mean
            ws.cell(row=row_idx, column=col, value=point.average)
            col += 1
            
            # Std Dev
            ws.cell(row=row_idx, column=col, value=point.std_dev)
            col += 1
            
            # Uncertainty
            ws.cell(row=row_idx, column=col, value=point.uncertainty)
            
            # Apply borders to all cells in row
            for c in range(1, 17):
                ws.cell(row=row_idx, column=c).border = border
                ws.cell(row=row_idx, column=c).alignment = center_align
        
        # Adjust column widths
        ws.column_dimensions['A'].width = 18
        ws.column_dimensions['B'].width = 12
        ws.column_dimensions['C'].width = 12
        for col_letter in ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M']:
            ws.column_dimensions[col_letter].width = 12
        ws.column_dimensions['N'].width = 15
        ws.column_dimensions['O'].width = 15
        ws.column_dimensions['P'].width = 15
    
    def export_to_pdf(self, session: CalibrationSession) -> Dict:
        """Export calibration session to PDF"""
        filename = Config.EXPORTS_DIR / f"calibration_certificate_{session.session_id}.pdf"
        
        doc = SimpleDocTemplate(str(filename), pagesize=letter)
        elements = []
        styles = getSampleStyleSheet()
        
        # Title
        title = Paragraph("<b>CALIBRATION CERTIFICATE</b>", styles['Title'])
        elements.append(title)
        elements.append(Spacer(1, 20))
        
        # Session Information
        info_data = [
            ['Session ID:', session.session_id],
            ['Date:', session.date],
            ['Technician:', session.metadata.technician or 'N/A'],
            ['Temperature:', session.metadata.temperature or 'N/A'],
            ['Humidity:', session.metadata.humidity or 'N/A'],
            ['Fluke Serial:', session.metadata.fluke_serial or 'N/A'],
            ['HP Serial:', session.metadata.hp_serial or 'N/A']
        ]
        
        info_table = Table(info_data, colWidths=[150, 350])
        info_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ]))
        elements.append(info_table)
        elements.append(Spacer(1, 30))
        
        # Separate DC and AC sections
        dc_points = [p for p in session.test_points if p.function == "DCV"]
        ac_points = [p for p in session.test_points if p.function == "ACV"]
        
        # DC Section
        if dc_points:
            dc_title = Paragraph("<b>DC Voltage Measurement Accuracy Test</b>", styles['Heading2'])
            elements.append(dc_title)
            elements.append(Spacer(1, 10))
            
            dc_data = [['Instrument Range', 'Standard Nominal', 'UUT Measured Value', 'Error', 'Uncertainty']]
            
            for point in dc_points:
                error = point.average - point.applied_value
                dc_data.append([
                    point.instrument_range or "N/A",
                    f"{point.applied_value} V",
                    f"{point.average:.6f} V",
                    f"{error:.6f} V",
                    f"{point.uncertainty:.6f} V"
                ])
            
            dc_table = Table(dc_data, colWidths=[100, 100, 120, 90, 90])
            dc_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4472C4')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F0F0F0')])
            ]))
            elements.append(dc_table)
            elements.append(Spacer(1, 20))
        
        # AC Section
        if ac_points:
            ac_title = Paragraph("<b>AC Voltage Measurement Accuracy Test</b>", styles['Heading2'])
            elements.append(ac_title)
            elements.append(Spacer(1, 10))
            
            ac_data = [['Instrument Range', 'Standard Nominal', 'UUT Measured Value', 'Error', 'Uncertainty']]
            
            for point in ac_points:
                error = point.average - point.applied_value
                freq_str = f" {int(point.frequency)} Hz" if point.frequency else ""
                ac_data.append([
                    point.instrument_range or "N/A",
                    f"{point.applied_value} V{freq_str}",
                    f"{point.average:.6f} V",
                    f"{error:.6f} V",
                    f"{point.uncertainty:.6f} V"
                ])
            
            ac_table = Table(ac_data, colWidths=[100, 100, 120, 90, 90])
            ac_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4472C4')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F0F0F0')])
            ]))
            elements.append(ac_table)
        
        doc.build(elements)
        
        return {
            "status": "exported",
            "format": "pdf",
            "filename": str(filename)
        }