using FisioMarca.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace FisioMarca.Infrastructure.Persistence.Configurations;

public sealed class PaymentOrderConfiguration : IEntityTypeConfiguration<PaymentOrder>
{
    public void Configure(EntityTypeBuilder<PaymentOrder> builder)
    {
        builder.ToTable("PaymentOrders");
        builder.HasKey(order => order.Id);

        builder.Property(order => order.Reference)
            .HasMaxLength(64)
            .IsRequired();

        builder.Property(order => order.UserId)
            .HasMaxLength(450)
            .IsRequired();

        builder.Property(order => order.Provider)
            .HasMaxLength(30)
            .IsRequired();

        builder.Property(order => order.Amount)
            .HasPrecision(10, 2);

        builder.Property(order => order.RefundedAmount)
            .HasPrecision(10, 2);

        builder.Property(order => order.Status)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(order => order.ProviderOrderId)
            .HasMaxLength(100);

        builder.Property(order => order.ProviderPaymentId)
            .HasMaxLength(100);

        builder.Property(order => order.CheckoutUrl)
            .HasMaxLength(2048);

        builder.Property(order => order.PayerEmail)
            .HasMaxLength(256);

        builder.Property(order => order.StatusDetail)
            .HasMaxLength(100);

        builder.Property(order => order.IdempotencyKey)
            .HasMaxLength(128)
            .IsRequired();

        builder.HasIndex(order => order.Reference).IsUnique();
        builder.HasIndex(order => order.ProviderOrderId);
        builder.HasIndex(order => order.UserId);
        builder.HasIndex(order => new { order.Status, order.ExpiresAtUtc });
    }
}
