using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FisioMarca.Infrastructure.Persistence.Configurations;

public sealed class PaymentRefundConfiguration : IEntityTypeConfiguration<PaymentRefund>
{
    public void Configure(EntityTypeBuilder<PaymentRefund> builder)
    {
        builder.ToTable("PaymentRefunds");
        builder.HasKey(refund => refund.Id);

        builder.Property(refund => refund.Amount)
            .HasPrecision(10, 2);

        builder.Property(refund => refund.Reason)
            .HasMaxLength(40)
            .IsRequired();

        builder.Property(refund => refund.IdempotencyKey)
            .HasMaxLength(128)
            .IsRequired();

        builder.Property(refund => refund.ProviderRefundId)
            .HasMaxLength(100);

        builder.HasOne(refund => refund.PaymentOrder)
            .WithMany(order => order.Refunds)
            .HasForeignKey(refund => refund.PaymentOrderId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Appointment>()
            .WithMany()
            .HasForeignKey(refund => refund.AppointmentId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(refund => refund.PaymentOrderId);
    }
}
