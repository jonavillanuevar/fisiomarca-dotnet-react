using FisioMarca.Domain;

namespace FisioMarca.Tests.Unit;

public class BookingRulesTests
{
    [Fact]
    public void CandidateStartTimes_AreEvery30Minutes_WithoutLunchOrTooLateSlots()
    {
        var times = BookingRules.GetCandidateStartTimes();

        Assert.Equal(18, times.Count);
        Assert.Equal(new TimeOnly(7, 0), times[0]);
        Assert.Equal(new TimeOnly(11, 0), times[8]);
        Assert.Equal(new TimeOnly(14, 0), times[9]);
        Assert.Equal(new TimeOnly(18, 0), times[^1]);

        Assert.DoesNotContain(new TimeOnly(11, 30), times);
        Assert.DoesNotContain(new TimeOnly(12, 0), times);
        Assert.DoesNotContain(new TimeOnly(13, 30), times);
        Assert.DoesNotContain(new TimeOnly(18, 30), times);
    }

    [Theory]
    [InlineData(7, 0, 1, true)]
    [InlineData(11, 0, 1, true)]   // 11:00 + 45 min = 11:45
    [InlineData(11, 0, 2, false)]  // 11:00 + 90 min cruza el receso
    [InlineData(18, 0, 1, true)]   // 18:00 + 45 min = 18:45
    [InlineData(17, 30, 2, true)]  // 17:30 + 90 min = 19:00
    [InlineData(17, 30, 3, false)]
    [InlineData(7, 0, 6, true)]    // 07:00 + 270 min = 11:30
    [InlineData(7, 0, 7, false)]
    [InlineData(14, 0, 6, true)]   // 14:00 + 270 min = 18:30
    [InlineData(12, 30, 1, false)]
    [InlineData(13, 30, 1, false)]
    public void FitsInBlock_RespectsMorningAndAfternoonBlocks(int hour, int minute, int count, bool expected)
    {
        Assert.Equal(expected, BookingRules.FitsInBlock(new TimeOnly(hour, minute), count));
    }

    [Fact]
    public void FitsInBlock_WithNoAppointments_IsFalse()
    {
        Assert.False(BookingRules.FitsInBlock(new TimeOnly(9, 0), 0));
    }

    [Theory]
    [InlineData("2027-01-11", true)]  // lunes
    [InlineData("2027-01-15", true)]  // viernes
    [InlineData("2027-01-16", false)] // sábado
    [InlineData("2027-01-17", false)] // domingo
    public void IsWeekday_OnlyAllowsMondayToFriday(string date, bool expected)
    {
        Assert.Equal(expected, BookingRules.IsWeekday(DateOnly.Parse(date)));
    }

    [Fact]
    public void MeetsClientNotice_RequiresAtLeast24Hours()
    {
        var start = new DateTime(2027, 1, 11, 12, 0, 0, DateTimeKind.Utc);

        Assert.True(BookingRules.MeetsClientNotice(start, start.AddHours(-24)));
        Assert.False(BookingRules.MeetsClientNotice(start, start.AddHours(-24).AddSeconds(1)));
        Assert.False(BookingRules.MeetsClientNotice(start, start.AddHours(-23)));
    }

    [Fact]
    public void TotalDuration_Is45MinutesPerAppointment_AndBookingAllowsThreeServices()
    {
        Assert.Equal(3, BookingRules.MaxServicesPerBooking);
        Assert.Equal(45, BookingRules.TotalDurationMinutes(1));
        Assert.Equal(135, BookingRules.TotalDurationMinutes(BookingRules.MaxServicesPerBooking));
    }
}
