var builder = WebApplication.CreateBuilder(args);

// Controladores de la API (los endpoints viven en Controllers/).
builder.Services.AddControllers();

// OpenAPI: genera la especificación de la API.
builder.Services.AddOpenApi();

var app = builder.Build();

// La documentación OpenAPI solo se expone en desarrollo.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapControllers();

app.Run();

// Permite que los tests de integración arranquen la API con WebApplicationFactory<Program>.
public partial class Program { }
