using FisioMarca.Domain.Entities;
using FisioMarca.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FisioMarca.Infrastructure.Persistence.Configurations;

public sealed class AppointmentConfiguration : IEntityTypeConfiguration<Appointment>
{
    public void Configure(EntityTypeBuilder<Appointment> builder)
    {
        builder.ToTable("Appointments");
        builder.HasKey(appointment => appointment.Id);

        builder.Property(appointment => appointment.UserId)
            .HasMaxLength(450)
            .IsRequired();

        builder.Property(appointment => appointment.ServiceName)
            .HasMaxLength(150)
            .IsRequired();

        builder.Property(appointment => appointment.ServicePrice)
            .HasPrecision(10, 2);

        builder.Property(appointment => appointment.Status)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(appointment => appointment.Notes)
            .HasMaxLength(500);

        builder.HasOne<AppUser>()
            .WithMany()
            .HasForeignKey(appointment => appointment.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(appointment => appointment.Service)
            .WithMany()
            .HasForeignKey(appointment => appointment.ServiceId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(appointment => appointment.PaymentOrder)
            .WithMany(order => order.Appointments)
            .HasForeignKey(appointment => appointment.PaymentOrderId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(appointment => appointment.UserId);
        builder.HasIndex(appointment => appointment.PaymentOrderId);
        builder.HasIndex(appointment => appointment.ServiceId);
        builder.HasIndex(appointment => appointment.StartUtc);
        builder.HasIndex(appointment => new { appointment.StartUtc, appointment.EndUtc });
    }
}
