using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence.Seed;

/// <summary>
/// Datos semilla iniciales: las cinco categorías y los catorce servicios de la clínica
/// (nombres, descripciones e imágenes tomados del monolito original; precios de ejemplo coherentes).
/// Es idempotente: si ya hay categorías o servicios, no hace nada.
/// </summary>
public static class DbSeeder
{
    public static async Task SeedAsync(FisioMarcaDbContext dbContext, CancellationToken cancellationToken = default)
    {
        if (await dbContext.Categories.AnyAsync(cancellationToken) ||
            await dbContext.Services.AnyAsync(cancellationToken))
        {
            return;
        }

        var categories = new List<Category>
        {
            new()
            {
                Name = "Neurología Funcional",
                Description = "Tratamientos especializados para rehabilitación neurológica",
                ImageUrl = "/images/services/paralisis-facial.webp"
            },
            new()
            {
                Name = "Recuperación Muscular y Articular",
                Description = "Tratamiento integral para lesiones musculares y articulares",
                ImageUrl = "/images/services/desgarros.webp"
            },
            new()
            {
                Name = "Recuperación Postquirúrgica",
                Description = "Rehabilitación postoperatoria para recuperación funcional",
                ImageUrl = "/images/services/post-operatorio.webp"
            },
            new()
            {
                Name = "Masajes y Técnicas Manuales",
                Description = "Terapias manuales y técnicas complementarias",
                ImageUrl = "/images/services/descontracturante.webp"
            },
            new()
            {
                Name = "Prevención y Bienestar Integral",
                Description = "Terapias enfocadas en prevención y salud integral",
                ImageUrl = "/images/services/ventosas.webp"
            }
        };

        dbContext.Categories.AddRange(categories);
        await dbContext.SaveChangesAsync(cancellationToken);

        var categoryIdByName = categories.ToDictionary(category => category.Name, category => category.Id);

        var services = new List<Service>
        {
            // Neurología Funcional
            new()
            {
                Name = "Rehabilitación de ACV",
                Description = "Terapia física orientada a recuperar movilidad, equilibrio y autonomía después de un accidente cerebrovascular.",
                Price = 100m,
                ImageUrl = "/images/services/acv.webp",
                CategoryId = categoryIdByName["Neurología Funcional"]
            },
            new()
            {
                Name = "Parálisis facial",
                Description = "Tratamiento especializado para mejorar la movilidad y el tono muscular del rostro.",
                Price = 75m,
                ImageUrl = "/images/services/paralisis-facial.webp",
                CategoryId = categoryIdByName["Neurología Funcional"]
            },

            // Recuperación Muscular y Articular
            new()
            {
                Name = "Cervicalgia",
                Description = "Alivio del dolor de cuello y recuperación de la movilidad cervical con terapia manual y ejercicios.",
                Price = 65m,
                ImageUrl = "/images/services/cervicalgia.webp",
                CategoryId = categoryIdByName["Recuperación Muscular y Articular"]
            },
            new()
            {
                Name = "Lumbalgia",
                Description = "Tratamiento del dolor lumbar para reducir molestias y fortalecer la zona de forma segura.",
                Price = 70m,
                ImageUrl = "/images/services/lumbalgia.webp",
                CategoryId = categoryIdByName["Recuperación Muscular y Articular"]
            },
            new()
            {
                Name = "Desgarros musculares",
                Description = "Rehabilitación progresiva de desgarros para recuperar fuerza y evitar recaídas.",
                Price = 85m,
                ImageUrl = "/images/services/desgarros.webp",
                CategoryId = categoryIdByName["Recuperación Muscular y Articular"]
            },
            new()
            {
                Name = "Lesiones de ligamentos",
                Description = "Recuperación funcional de esguinces y lesiones ligamentarias adaptada a cada etapa.",
                Price = 90m,
                ImageUrl = "/images/services/ligamentos.webp",
                CategoryId = categoryIdByName["Recuperación Muscular y Articular"]
            },

            // Recuperación Postquirúrgica
            new()
            {
                Name = "Rehabilitación postoperatoria",
                Description = "Acompañamiento terapéutico después de una cirugía para recuperar fuerza, movilidad y confianza.",
                Price = 85m,
                ImageUrl = "/images/services/post-operatorio.webp",
                CategoryId = categoryIdByName["Recuperación Postquirúrgica"]
            },
            new()
            {
                Name = "Vendaje neuromuscular",
                Description = "Aplicación de vendaje funcional para favorecer la recuperación muscular y articular.",
                Price = 50m,
                ImageUrl = "/images/services/vendaje-neuromuscular.webp",
                CategoryId = categoryIdByName["Recuperación Postquirúrgica"]
            },

            // Masajes y Técnicas Manuales
            new()
            {
                Name = "Masaje descontracturante",
                Description = "Terapia manual para relajar contracturas y reducir la tensión muscular acumulada.",
                Price = 80m,
                ImageUrl = "/images/services/descontracturante.webp",
                CategoryId = categoryIdByName["Masajes y Técnicas Manuales"]
            },
            new()
            {
                Name = "Descarga muscular",
                Description = "Masaje profundo para aliviar la sobrecarga muscular y mejorar el descanso.",
                Price = 60m,
                ImageUrl = "/images/services/descarga-muscular.webp",
                CategoryId = categoryIdByName["Masajes y Técnicas Manuales"]
            },
            new()
            {
                Name = "Masaje reductor",
                Description = "Técnica manual para mejorar el drenaje, la circulación y el contorno corporal.",
                Price = 90m,
                ImageUrl = "/images/services/masaje-reductor.webp",
                CategoryId = categoryIdByName["Masajes y Técnicas Manuales"]
            },
            new()
            {
                Name = "Masaje relajante",
                Description = "Sesión de masaje suave para reducir el estrés y recuperar la sensación de bienestar.",
                Price = 70m,
                ImageUrl = "/images/services/relajante.webp",
                CategoryId = categoryIdByName["Masajes y Técnicas Manuales"]
            },
            new()
            {
                Name = "Piedras calientes",
                Description = "Terapia con piedras volcánicas que combina calor y masaje para relajar profundamente.",
                Price = 95m,
                ImageUrl = "/images/services/piedras-calientes.webp",
                CategoryId = categoryIdByName["Masajes y Técnicas Manuales"]
            },

            // Prevención y Bienestar Integral
            new()
            {
                Name = "Ventosas terapéuticas",
                Description = "Técnica de succión que ayuda a mejorar la circulación y aliviar tensiones musculares.",
                Price = 55m,
                ImageUrl = "/images/services/ventosas.webp",
                CategoryId = categoryIdByName["Prevención y Bienestar Integral"]
            }
        };

        dbContext.Services.AddRange(services);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// Feriados nacionales del Perú (2026 y 2027) en los que la clínica no atiende.
    /// Fuente: gob.pe/feriados (consultado el 25/12/2026). Es idempotente: agrega solo los
    /// feriados que falten y no pisa fechas existentes, para poder actualizar la lista por ley.
    /// </summary>
    public static async Task SeedHolidaysAsync(FisioMarcaDbContext dbContext, CancellationToken cancellationToken = default)
    {
        var holidays = new List<Holiday>
        {
            // 2026
            new() { Date = new DateOnly(2026, 1, 1), Name = "Año Nuevo" },
            new() { Date = new DateOnly(2026, 4, 2), Name = "Jueves Santo" },
            new() { Date = new DateOnly(2026, 4, 3), Name = "Viernes Santo" },
            new() { Date = new DateOnly(2026, 5, 1), Name = "Día del Trabajo" },
            new() { Date = new DateOnly(2026, 6, 7), Name = "Batalla de Arica y Día de la Bandera" },
            new() { Date = new DateOnly(2026, 6, 29), Name = "Día de San Pedro y San Pablo" },
            new() { Date = new DateOnly(2026, 7, 23), Name = "Día de la Fuerza Aérea del Perú" },
            new() { Date = new DateOnly(2026, 7, 28), Name = "Fiestas Patrias" },
            new() { Date = new DateOnly(2026, 7, 29), Name = "Fiestas Patrias" },
            new() { Date = new DateOnly(2026, 8, 6), Name = "Batalla de Junín" },
            new() { Date = new DateOnly(2026, 8, 30), Name = "Santa Rosa de Lima" },
            new() { Date = new DateOnly(2026, 10, 8), Name = "Combate de Angamos" },
            new() { Date = new DateOnly(2026, 11, 1), Name = "Día de Todos los Santos" },
            new() { Date = new DateOnly(2026, 12, 8), Name = "Inmaculada Concepción" },
            new() { Date = new DateOnly(2026, 12, 9), Name = "Batalla de Ayacucho" },
            new() { Date = new DateOnly(2026, 12, 25), Name = "Navidad" },

            // 2027
            new() { Date = new DateOnly(2027, 1, 1), Name = "Año Nuevo" },
            new() { Date = new DateOnly(2027, 3, 25), Name = "Jueves Santo" },
            new() { Date = new DateOnly(2027, 3, 26), Name = "Viernes Santo" },
            new() { Date = new DateOnly(2027, 5, 1), Name = "Día del Trabajo" },
            new() { Date = new DateOnly(2027, 6, 7), Name = "Batalla de Arica y Día de la Bandera" },
            new() { Date = new DateOnly(2027, 6, 29), Name = "Día de San Pedro y San Pablo" },
            new() { Date = new DateOnly(2027, 7, 23), Name = "Día de la Fuerza Aérea del Perú" },
            new() { Date = new DateOnly(2027, 7, 28), Name = "Fiestas Patrias" },
            new() { Date = new DateOnly(2027, 7, 29), Name = "Fiestas Patrias" },
            new() { Date = new DateOnly(2027, 8, 6), Name = "Batalla de Junín" },
            new() { Date = new DateOnly(2027, 8, 30), Name = "Santa Rosa de Lima" },
            new() { Date = new DateOnly(2027, 10, 8), Name = "Combate de Angamos" },
            new() { Date = new DateOnly(2027, 11, 1), Name = "Día de Todos los Santos" },
            new() { Date = new DateOnly(2027, 12, 8), Name = "Inmaculada Concepción" },
            new() { Date = new DateOnly(2027, 12, 9), Name = "Batalla de Ayacucho" },
            new() { Date = new DateOnly(2027, 12, 25), Name = "Navidad" }
        };

        var existingDates = await dbContext.Holidays
            .AsNoTracking()
            .Select(holiday => holiday.Date)
            .ToListAsync(cancellationToken);

        var existing = existingDates.ToHashSet();
        var missing = holidays.Where(holiday => !existing.Contains(holiday.Date)).ToList();

        if (missing.Count == 0)
        {
            return;
        }

        dbContext.Holidays.AddRange(missing);
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
