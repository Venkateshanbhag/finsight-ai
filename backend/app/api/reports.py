"""Reports API: generate and download financial reports."""
import logging
import io
from datetime import datetime
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from app.services.data_processor import compute_kpis
from app.services.financial_calculator import (
    calculate_revenue_trends,
    calculate_category_breakdown,
    calculate_cashflow,
    calculate_growth_rates,
)
from app.services.anomaly_service import detect_anomalies
from app.services.ai_service import get_ai_service
from app.utils.session_store import session_store

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/preview/{session_id}")
async def get_report_preview(session_id: str):
    """Generate a full report preview as JSON."""
    session_data = session_store.get(session_id)
    if not session_data:
        raise HTTPException(status_code=404, detail="Session not found.")

    df = session_data["df"]
    mapping = session_data["mapping"]

    kpis = compute_kpis(df, mapping)
    trends = calculate_revenue_trends(df, mapping)
    categories = calculate_category_breakdown(df, mapping)
    cashflow = calculate_cashflow(df, mapping)
    growth = calculate_growth_rates(df, mapping)
    anomalies = detect_anomalies(df, mapping)

    # Generate AI executive summary
    service = get_ai_service()
    summary = service.generate_executive_summary(df, mapping)

    return {
        "success": True,
        "generated_at": datetime.utcnow().isoformat(),
        "filename": session_data.get("filename"),
        "executive_summary": summary,
        "kpis": kpis,
        "revenue_trends": trends,
        "expense_categories": categories,
        "cashflow": cashflow,
        "growth_rates": growth,
        "anomalies_count": len(anomalies),
        "anomalies_by_severity": {
            "critical": sum(1 for a in anomalies if a["severity"] == "critical"),
            "high": sum(1 for a in anomalies if a["severity"] == "high"),
            "medium": sum(1 for a in anomalies if a["severity"] == "medium"),
        },
    }


@router.get("/download/excel/{session_id}")
async def download_excel(session_id: str):
    """Generate and download an Excel report."""
    session_data = session_store.get(session_id)
    if not session_data:
        raise HTTPException(status_code=404, detail="Session not found.")

    df = session_data["df"]
    mapping = session_data["mapping"]

    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment
        from openpyxl.utils import get_column_letter

        wb = openpyxl.Workbook()

        # --- Sheet 1: Raw Data ---
        ws_data = wb.active
        ws_data.title = "Financial Data"

        header_fill = PatternFill(start_color="1E3A5F", end_color="1E3A5F", fill_type="solid")
        header_font = Font(color="FFFFFF", bold=True)

        for col_idx, col_name in enumerate(df.columns, 1):
            cell = ws_data.cell(row=1, column=col_idx, value=col_name)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="center")

        for row_idx, row in df.iterrows():
            for col_idx, value in enumerate(row, 1):
                ws_data.cell(row=row_idx + 2, column=col_idx, value=str(value) if value is not None else "")

        # Auto-width columns
        for col in ws_data.columns:
            max_len = max(len(str(cell.value or "")) for cell in col)
            ws_data.column_dimensions[get_column_letter(col[0].column)].width = min(max_len + 2, 40)

        # --- Sheet 2: KPIs ---
        ws_kpis = wb.create_sheet("KPI Summary")
        kpis = compute_kpis(df, mapping)
        kpi_items = [
            ("Total Revenue", kpis.get("total_revenue")),
            ("Total Expenses", kpis.get("total_expenses")),
            ("Net Profit", kpis.get("net_profit")),
            ("Profit Margin (%)", kpis.get("profit_margin")),
            ("Operating Expense Ratio (%)", kpis.get("operating_expense_ratio")),
            ("Total Records", kpis.get("record_count")),
        ]
        ws_kpis["A1"] = "KPI"
        ws_kpis["B1"] = "Value"
        ws_kpis["A1"].font = header_font
        ws_kpis["B1"].font = header_font
        ws_kpis["A1"].fill = header_fill
        ws_kpis["B1"].fill = header_fill

        for row_idx, (key, val) in enumerate(kpi_items, 2):
            ws_kpis.cell(row=row_idx, column=1, value=key)
            ws_kpis.cell(row=row_idx, column=2, value=round(val, 2) if isinstance(val, float) else val)

        # --- Sheet 3: Monthly Trends ---
        ws_trends = wb.create_sheet("Monthly Trends")
        trends = calculate_revenue_trends(df, mapping)
        if trends:
            headers = list(trends[0].keys())
            for col_idx, h in enumerate(headers, 1):
                cell = ws_trends.cell(row=1, column=col_idx, value=h.title())
                cell.fill = header_fill
                cell.font = header_font

            for row_idx, entry in enumerate(trends, 2):
                for col_idx, h in enumerate(headers, 1):
                    ws_trends.cell(row=row_idx, column=col_idx, value=entry.get(h))

        # Save to bytes
        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)

        filename = f"finsight_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.xlsx"
        return StreamingResponse(
            buffer,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename={filename}"},
        )

    except ImportError:
        raise HTTPException(status_code=500, detail="openpyxl not installed.")
    except Exception as e:
        logger.error(f"Excel report generation failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Report generation failed: {str(e)}")


@router.get("/download/pdf/{session_id}")
async def download_pdf(session_id: str):
    """Generate and download a PDF report."""
    session_data = session_store.get(session_id)
    if not session_data:
        raise HTTPException(status_code=404, detail="Session not found.")

    df = session_data["df"]
    mapping = session_data["mapping"]

    try:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import inch
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        from reportlab.lib.enums import TA_CENTER, TA_LEFT

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=0.75*inch, leftMargin=0.75*inch,
                                topMargin=0.75*inch, bottomMargin=0.75*inch)

        styles = getSampleStyleSheet()
        navy = colors.HexColor("#1E3A5F")
        accent = colors.HexColor("#3B82F6")

        title_style = ParagraphStyle("title", parent=styles["Title"], fontSize=24, textColor=navy, spaceAfter=6)
        h2_style = ParagraphStyle("h2", parent=styles["Heading2"], fontSize=14, textColor=navy, spaceAfter=4, spaceBefore=12)
        body_style = ParagraphStyle("body", parent=styles["Normal"], fontSize=10, spaceAfter=4, leading=14)
        kpi_style = ParagraphStyle("kpi", parent=styles["Normal"], fontSize=11, textColor=navy)

        story = []

        # Header
        story.append(Paragraph("FinSight AI", title_style))
        story.append(Paragraph("Financial Analysis Report", ParagraphStyle("sub", parent=styles["Normal"], fontSize=14, textColor=colors.grey)))
        story.append(Paragraph(f"Generated: {datetime.utcnow().strftime('%B %d, %Y at %H:%M UTC')}", body_style))
        story.append(Paragraph(f"Dataset: {session_data.get('filename', 'Unknown')}", body_style))
        story.append(HRFlowable(width="100%", thickness=2, color=navy))
        story.append(Spacer(1, 0.2*inch))

        # Executive Summary
        service = get_ai_service()
        summary = service.generate_executive_summary(df, mapping)
        story.append(Paragraph("Executive Summary", h2_style))
        story.append(Paragraph(summary.replace("\n", "<br/>"), body_style))
        story.append(Spacer(1, 0.2*inch))

        # KPIs
        kpis = compute_kpis(df, mapping)
        story.append(Paragraph("Key Financial Metrics", h2_style))

        kpi_data = [["Metric", "Value"]]
        kpi_items = [
            ("Total Revenue", f"${kpis.get('total_revenue', 0):,.2f}" if kpis.get('total_revenue') else "N/A"),
            ("Total Expenses", f"${kpis.get('total_expenses', 0):,.2f}" if kpis.get('total_expenses') else "N/A"),
            ("Net Profit", f"${kpis.get('net_profit', 0):,.2f}" if kpis.get('net_profit') is not None else "N/A"),
            ("Profit Margin", f"{kpis.get('profit_margin', 0):.2f}%" if kpis.get('profit_margin') is not None else "N/A"),
            ("Operating Expense Ratio", f"{kpis.get('operating_expense_ratio', 0):.2f}%" if kpis.get('operating_expense_ratio') is not None else "N/A"),
            ("Total Records Analyzed", str(kpis.get("record_count", "N/A"))),
        ]
        kpi_data.extend(kpi_items)

        kpi_table = Table(kpi_data, colWidths=[3*inch, 3*inch])
        kpi_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), navy),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F0F4F8")]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("PADDING", (0, 0), (-1, -1), 8),
        ]))
        story.append(kpi_table)
        story.append(Spacer(1, 0.2*inch))

        # Anomalies
        anomalies = detect_anomalies(df, mapping)
        story.append(Paragraph("Anomaly Detection Summary", h2_style))
        story.append(Paragraph(
            f"Total anomalies detected: {len(anomalies)} | "
            f"Critical: {sum(1 for a in anomalies if a['severity']=='critical')} | "
            f"High: {sum(1 for a in anomalies if a['severity']=='high')} | "
            f"Medium: {sum(1 for a in anomalies if a['severity']=='medium')}",
            body_style,
        ))

        # Disclaimer
        story.append(Spacer(1, 0.3*inch))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.grey))
        story.append(Paragraph(
            "Disclaimer: This report is generated from your uploaded financial data using statistical analysis. "
            "All figures are calculated directly from your dataset. This report is for informational purposes only "
            "and should not be considered financial advice.",
            ParagraphStyle("disclaimer", parent=styles["Normal"], fontSize=8, textColor=colors.grey, italic=True),
        ))

        doc.build(story)
        buffer.seek(0)

        filename = f"finsight_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.pdf"
        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"},
        )

    except ImportError:
        raise HTTPException(status_code=500, detail="reportlab not installed.")
    except Exception as e:
        logger.error(f"PDF report generation failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(e)}")
