using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence;

public class FisioMarcaDbContext : DbContext
{
    public FisioMarcaDbContext(DbContextOptions<FisioMarcaDbContext> options) : base(options)
    {
    }

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<Service> Services => Set<Service>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Aplica todas las clases que implementan IEntityTypeConfiguration en este proyecto.
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(FisioMarcaDbContext).Assembly);
    }
}
