using FisioMarca.Application.DTOs;

namespace FisioMarca.Application.Admin;

/// <summary>Genera los reportes de reservas en PDF y Excel a partir de datos ya preparados.</summary>
public interface IAdminReportExporter
{
    byte[] BuildPdf(AdminAppointmentsExport data);

    byte[] BuildExcel(AdminAppointmentsExport data);
}
