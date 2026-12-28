using ClosedXML.Excel;
using FisioMarca.Application.Admin;
using FisioMarca.Application.DTOs;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace FisioMarca.Infrastructure.Reports;

/// <summary>
/// Genera los reportes de reservas del panel: PDF con QuestPDF y Excel con ClosedXML.
/// Ambos comparten los mismos datos (resumen del rango/filtros + filas de citas).
/// </summary>
public sealed class AdminReportExporter : IAdminReportExporter
{
    private const string Navy = "#061A4A";
    private const string Electric = "#1F5BFF";
    private const string Mist = "#F2F4F8";
    private const string Ink = "#0A1428";
    private const string Muted = "#5B6B88";

    static AdminReportExporter()
    {
        QuestPDF.Settings.License = LicenseType.Community;
    }

    // QuestPDF 2026 incluye Lato como fuente registrada por defecto en cualquier entorno.
    private const string ReportFontFamily = "Lato";

    public byte[] BuildPdf(AdminAppointmentsExport data)
    {
        return Document.Create(document =>
        {
            document.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(28);
                page.PageColor(Colors.White);
                page.DefaultTextStyle(style => style.FontFamily(ReportFontFamily).FontSize(8.5f).FontColor(Ink));

                page.Header().Column(column =>
                {
                    column.Item().Row(row =>
                    {
                        row.RelativeItem().Column(brand =>
                        {
                            brand.Item().Text("FisioMarca").FontSize(18).Bold().FontColor(Navy);
                            brand.Item().Text("Centro de fisioterapia integral · Los Olivos, Lima")
                                .FontSize(8).FontColor(Muted);
                        });
                        row.ConstantItem(160).AlignRight().Column(meta =>
                        {
                            meta.Item().Text("Reporte de reservas").FontSize(12).Bold().FontColor(Electric);
                            meta.Item().Text($"Generado: {data.GeneratedAt} (Lima)").FontSize(7.5f).FontColor(Muted);
                        });
                    });
                    column.Item().PaddingTop(8).LineHorizontal(1).LineColor("#E3E8F2");
                });

                page.Content().PaddingTop(12).Column(column =>
                {
                    column.Spacing(10);

                    column.Item().Text($"Del {data.From} al {data.To}").FontSize(13).Bold().FontColor(Ink);
                    column.Item().Text(data.FiltersSummary).FontSize(8).FontColor(Muted);

                    column.Item().Row(row =>
                    {
                        row.Spacing(6);
                        SummaryBox(row.RelativeItem(), "Ingresos (S/)", data.Revenue, highlight: true);
                        SummaryBox(row.RelativeItem(), "Cobrado (S/)", data.Collected, highlight: true);
                        SummaryBox(row.RelativeItem(), "Citas totales", data.Total.ToString());
                        SummaryBox(row.RelativeItem(), "Atendidas", data.Attended.ToString());
                    });
                    column.Item().Row(row =>
                    {
                        row.Spacing(6);
                        SummaryBox(row.RelativeItem(), "Programadas", data.Scheduled.ToString());
                        SummaryBox(row.RelativeItem(), "Canceladas", data.Cancelled.ToString());
                        SummaryBox(row.RelativeItem(), "Tasa cancelación", data.CancellationRate);
                    });

                    if (data.Rows.Count == 0)
                    {
                        column.Item().PaddingTop(18).AlignCenter().Text("No hay citas para los filtros seleccionados.")
                            .FontSize(10).FontColor(Muted);
                        return;
                    }

                    column.Item().PaddingTop(4).Table(table =>
                    {
                        table.ColumnsDefinition(columns =>
                        {
                            columns.ConstantColumn(52);
                            columns.ConstantColumn(58);
                            columns.RelativeColumn(1.5f);
                            columns.RelativeColumn(1.5f);
                            columns.ConstantColumn(62);
                            columns.ConstantColumn(44);
                        });

                        table.Header(header =>
                        {
                            HeaderCell(header.Cell(), "Fecha");
                            HeaderCell(header.Cell(), "Hora");
                            HeaderCell(header.Cell(), "Cliente");
                            HeaderCell(header.Cell(), "Servicio");
                            HeaderCell(header.Cell(), "Estado");
                            HeaderCell(header.Cell(), "Precio");
                        });

                        var index = 0;
                        foreach (var row in data.Rows)
                        {
                            var background = index % 2 == 0 ? "#FFFFFF" : "#F7F9FC";
                            BodyCell(table.Cell(), background, row.Date);
                            BodyCell(table.Cell(), background, row.TimeRange);
                            BodyCell(table.Cell(), background, row.ClientName, row.ClientEmail);
                            BodyCell(table.Cell(), background, row.ServiceName);
                            BodyCell(table.Cell(), background, row.Status);
                            BodyCell(table.Cell(), background, row.Price);
                            index++;
                        }
                    });
                });

                page.Footer().PaddingTop(10).Row(row =>
                {
                    row.RelativeItem().Text("FisioMarca · Reporte generado desde el panel de administración")
                        .FontSize(7).FontColor(Muted);
                    row.ConstantItem(80).AlignRight().Text(text =>
                    {
                        text.DefaultTextStyle(style => style.FontSize(7).FontColor(Muted));
                        text.Span("Página ");
                        text.CurrentPageNumber();
                        text.Span(" de ");
                        text.TotalPages();
                    });
                });
            });
        }).GeneratePdf();
    }

    public byte[] BuildExcel(AdminAppointmentsExport data)
    {
        using var workbook = new XLWorkbook();
        var sheet = workbook.Worksheets.Add("Reservas");

        sheet.Cell(1, 1).Value = "FisioMarca";
        sheet.Cell(1, 1).Style.Font.Bold = true;
        sheet.Cell(1, 1).Style.Font.FontSize = 18;
        sheet.Cell(1, 1).Style.Font.FontColor = XLColor.FromHtml(Navy);

        sheet.Cell(2, 1).Value = "Reporte de reservas";
        sheet.Cell(2, 1).Style.Font.Bold = true;
        sheet.Cell(2, 1).Style.Font.FontColor = XLColor.FromHtml(Electric);

        sheet.Cell(3, 1).Value = $"Del {data.From} al {data.To} (hora de Lima) · Generado: {data.GeneratedAt}";
        sheet.Cell(4, 1).Value = data.FiltersSummary;

        var summaryHeaders = new[] { "Ingresos (S/)", "Cobrado (S/)", "Citas totales", "Atendidas", "Programadas", "Canceladas", "Tasa cancelación" };
        var summaryValues = new XLCellValue[]
        {
            data.Revenue,
            data.Collected,
            data.Total,
            data.Attended,
            data.Scheduled,
            data.Cancelled,
            data.CancellationRate
        };

        for (var i = 0; i < summaryHeaders.Length; i++)
        {
            var header = sheet.Cell(6, i + 1);
            header.Value = summaryHeaders[i];
            header.Style.Font.Bold = true;
            header.Style.Font.FontColor = XLColor.White;
            header.Style.Fill.BackgroundColor = XLColor.FromHtml(Navy);
            header.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

            var value = sheet.Cell(7, i + 1);
            value.Value = summaryValues[i];
            value.Style.Font.Bold = true;
            value.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            value.Style.Fill.BackgroundColor = XLColor.FromHtml(Mist);
        }

        var headers = new[] { "Fecha", "Hora", "Cliente", "Correo", "Teléfono", "Servicio", "Estado", "Precio", "Notas" };
        const int tableStartRow = 9;
        for (var i = 0; i < headers.Length; i++)
        {
            var cell = sheet.Cell(tableStartRow, i + 1);
            cell.Value = headers[i];
            cell.Style.Font.Bold = true;
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml(Navy);
        }

        var rowNumber = tableStartRow + 1;
        foreach (var row in data.Rows)
        {
            sheet.Cell(rowNumber, 1).Value = row.Date;
            sheet.Cell(rowNumber, 2).Value = row.TimeRange;
            sheet.Cell(rowNumber, 3).Value = row.ClientName;
            sheet.Cell(rowNumber, 4).Value = row.ClientEmail;
            sheet.Cell(rowNumber, 5).Value = row.ClientPhone;
            sheet.Cell(rowNumber, 6).Value = row.ServiceName;
            sheet.Cell(rowNumber, 7).Value = row.Status;
            sheet.Cell(rowNumber, 8).Value = row.Price;
            sheet.Cell(rowNumber, 9).Value = row.Notes;
            if (rowNumber % 2 == 0)
            {
                sheet.Range(rowNumber, 1, rowNumber, headers.Length).Style.Fill.BackgroundColor = XLColor.FromHtml("#F7F9FC");
            }

            rowNumber++;
        }

        if (data.Rows.Count == 0)
        {
            sheet.Cell(tableStartRow + 1, 1).Value = "No hay citas para los filtros seleccionados.";
            sheet.Range(tableStartRow + 1, 1, tableStartRow + 1, headers.Length).Merge();
        }

        sheet.Range(tableStartRow, 1, Math.Max(tableStartRow, rowNumber - 1), headers.Length).Style.Border.OutsideBorder =
            XLBorderStyleValues.Thin;
        sheet.Range(tableStartRow, 1, Math.Max(tableStartRow, rowNumber - 1), headers.Length).Style.Border.InsideBorder =
            XLBorderStyleValues.Thin;
        sheet.Range(tableStartRow, 1, Math.Max(tableStartRow, rowNumber - 1), headers.Length).Style.Border.InsideBorderColor =
            XLColor.FromHtml("#D9E1EE");
        sheet.Range(tableStartRow, 1, Math.Max(tableStartRow, rowNumber - 1), headers.Length).Style.Border.OutsideBorderColor =
            XLColor.FromHtml("#D9E1EE");
        sheet.SheetView.FreezeRows(tableStartRow);
        sheet.Columns().AdjustToContents(12, 48);
        sheet.Column(9).Width = Math.Min(Math.Max(sheet.Column(9).Width, 18), 48);

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }

    private static void SummaryBox(IContainer container, string label, string value, bool highlight = false)
    {
        container
            .Background(highlight ? Navy : Mist)
            .PaddingVertical(8)
            .PaddingHorizontal(6)
            .Column(column =>
            {
                column.Item().Text(label).FontSize(6.5f).FontColor(highlight ? "#B9CCFF" : Muted);
                column.Item().PaddingTop(2).Text(value).FontSize(11).Bold().FontColor(highlight ? Colors.White : Ink);
            });
    }

    private static void HeaderCell(IContainer container, string text)
    {
        container
            .Background(Navy)
            .PaddingVertical(5)
            .PaddingHorizontal(4)
            .Text(text)
            .FontColor(Colors.White)
            .Bold()
            .FontSize(7.5f);
    }

    private static void BodyCell(IContainer container, string background, string main, string? secondary = null)
    {
        var cell = container
            .Background(background)
            .BorderBottom(0.5f)
            .BorderColor("#E3E8F2")
            .PaddingVertical(4)
            .PaddingHorizontal(4);

        if (string.IsNullOrWhiteSpace(secondary))
        {
            cell.Text(main).FontSize(7.5f).FontColor(Ink);
            return;
        }

        cell.Column(column =>
        {
            column.Item().Text(main).FontSize(7.5f).FontColor(Ink);
            column.Item().Text(secondary).FontSize(6.5f).FontColor(Muted);
        });
    }
}
