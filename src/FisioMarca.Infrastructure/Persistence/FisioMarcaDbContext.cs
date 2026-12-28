using FisioMarca.Domain.Entities;
using FisioMarca.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace FisioMarca.Infrastructure.Persistence;

public class FisioMarcaDbContext : IdentityDbContext<AppUser>
{
    public FisioMarcaDbContext(DbContextOptions<FisioMarcaDbContext> options) : base(options)
    {
    }

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<Service> Services => Set<Service>();

    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    public DbSet<Appointment> Appointments => Set<Appointment>();

    public DbSet<Holiday> Holidays => Set<Holiday>();

    public DbSet<PaymentOrder> PaymentOrders => Set<PaymentOrder>();

    public DbSet<PaymentRefund> PaymentRefunds => Set<PaymentRefund>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Aplica todas las clases que implementan IEntityTypeConfiguration en este proyecto.
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(FisioMarcaDbContext).Assembly);
    }
}
