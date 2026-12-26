using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FisioMarca.Infrastructure.Persistence.Configurations;

public sealed class HolidayConfiguration : IEntityTypeConfiguration<Holiday>
{
    public void Configure(EntityTypeBuilder<Holiday> builder)
    {
        builder.ToTable("Holidays");
        builder.HasKey(holiday => holiday.Id);

        builder.Property(holiday => holiday.Date)
            .HasColumnType("date")
            .IsRequired();

        builder.Property(holiday => holiday.Name)
            .HasMaxLength(120)
            .IsRequired();

        builder.HasIndex(holiday => holiday.Date).IsUnique();
    }
}
