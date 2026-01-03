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
        """Export calibration session to Excel"""
        filename = Config.EXPORTS_DIR / f"calibration_report_{session.session_id}.xlsx"
        
        wb = Workbook()
        ws = wb.active
        ws.title = "Calibration Report"
        
        # Styles
        header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
        header_font = Font(bold=True, color="FFFFFF", size=12)
        title_font = Font(bold=True, size=14)
        border = Border(
            left=Side(style='thin'),
            right=Side(style='thin'),
            top=Side(style='thin'),
            bottom=Side(style='thin')
        )
        
        # Title
        ws['A1'] = 'CALIBRATION REPORT'
        ws['A1'].font = title_font
        ws.merge_cells('A1:G1')
        ws['A1'].alignment = Alignment(horizontal='center')
        
        # Session Information
        row = 3
        ws[f'A{row}'] = 'Session ID:'
        ws[f'B{row}'] = session.session_id
        ws[f'A{row}'].font = Font(bold=True)
        
        row += 1
        ws[f'A{row}'] = 'Date:'
        ws[f'B{row}'] = session.date
        ws[f'A{row}'].font = Font(bold=True)
        
        row += 1
        ws[f'A{row}'] = 'Technician:'
        ws[f'B{row}'] = session.metadata.technician
        ws[f'A{row}'].font = Font(bold=True)
        
        row += 1
        ws[f'A{row}'] = 'Temperature:'
        ws[f'B{row}'] = session.metadata.temperature
        ws[f'A{row}'].font = Font(bold=True)
        
        row += 1
        ws[f'A{row}'] = 'Humidity:'
        ws[f'B{row}'] = session.metadata.humidity
        ws[f'A{row}'].font = Font(bold=True)
        
        row += 1
        ws[f'A{row}'] = 'Fluke Serial:'
        ws[f'B{row}'] = session.metadata.fluke_serial
        ws[f'A{row}'].font = Font(bold=True)
        
        row += 1
        ws[f'A{row}'] = 'HP Serial:'
        ws[f'B{row}'] = session.metadata.hp_serial
        ws[f'A{row}'].font = Font(bold=True)
        
        # Test Points Header
        row += 3
        headers = ['Function', 'Applied Value', 'Frequency', 'Readings', 'Average', 'Std Dev', 'Uncertainty']
        for col, header in enumerate(headers, start=1):
            cell = ws.cell(row=row, column=col, value=header)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = Alignment(horizontal='center')
            cell.border = border
        
        # Test Points Data
        for point in session.test_points:
            row += 1
            ws.cell(row=row, column=1, value=point.function)
            ws.cell(row=row, column=2, value=point.applied_value)
            ws.cell(row=row, column=3, value=point.frequency if point.frequency else "N/A")
            ws.cell(row=row, column=4, value=", ".join([str(r) for r in point.readings]))
            ws.cell(row=row, column=5, value=point.average)
            ws.cell(row=row, column=6, value=point.std_dev)
            ws.cell(row=row, column=7, value=point.uncertainty)
            
            # Apply borders
            for col in range(1, 8):
                ws.cell(row=row, column=col).border = border
        
        # Adjust column widths
        ws.column_dimensions['A'].width = 15
        ws.column_dimensions['B'].width = 15
        ws.column_dimensions['C'].width = 12
        ws.column_dimensions['D'].width = 40
        ws.column_dimensions['E'].width = 15
        ws.column_dimensions['F'].width = 15
        ws.column_dimensions['G'].width = 15
        
        wb.save(filename)
        
        return {
            "status": "exported",
            "format": "excel",
            "filename": str(filename)
        }
    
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
        
        # Test Points Header
        calibration_title = Paragraph("<b>Calibration Results</b>", styles['Heading2'])
        elements.append(calibration_title)
        elements.append(Spacer(1, 10))
        
        # Test Points Table
        test_data = [['Function', 'Applied Value', 'Frequency', 'Average', 'Std Dev', 'Uncertainty']]
        
        for point in session.test_points:
            test_data.append([
                point.function,
                f"{point.applied_value}V",
                f"{point.frequency}Hz" if point.frequency else "N/A",
                f"{point.average:.6f}",
                f"{point.std_dev:.6f}",
                f"{point.uncertainty:.6f}"
            ])
        
        test_table = Table(test_data, colWidths=[70, 90, 80, 90, 80, 90])
        test_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4472C4')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F0F0F0')])
        ]))
        elements.append(test_table)
        
        doc.build(elements)
        
        return {
            "status": "exported",
            "format": "pdf",
            "filename": str(filename)
        }