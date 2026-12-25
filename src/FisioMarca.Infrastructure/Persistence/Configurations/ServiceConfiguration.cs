using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FisioMarca.Infrastructure.Persistence.Configurations;

public sealed class ServiceConfiguration : IEntityTypeConfiguration<Service>
{
    public void Configure(EntityTypeBuilder<Service> builder)
    {
        builder.ToTable("Services");
        builder.HasKey(service => service.Id);

        builder.Property(service => service.Name)
            .HasMaxLength(120)
            .IsRequired();

        builder.Property(service => service.Description)
            .HasMaxLength(500);

        // Dinero: 10 dígitos en total y 2 decimales (por ejemplo, 80.00).
        builder.Property(service => service.Price)
            .HasPrecision(10, 2);

        builder.Property(service => service.ImageUrl)
            .HasMaxLength(300);

        builder.Property(service => service.IsActive)
            .HasDefaultValue(true);

        // Un servicio pertenece como mucho a una categoría. Si la categoría se borra,
        // el servicio queda sin categoría (no se borra el servicio).
        builder.HasOne(service => service.Category)
            .WithMany(category => category.Services)
            .HasForeignKey(service => service.CategoryId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
