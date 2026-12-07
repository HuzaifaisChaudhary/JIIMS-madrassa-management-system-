import { PrismaClient } from '@prisma/client';

const HIJRI_MONTHS = [
  'Muharram', 'Safar', 'Rabi ul Awal', 'Rabi us Sani',
  'Jumada ul Ula', 'Jumada us Sania', 'Rajab', 'Shaban',
  'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah',
];

export class CalendarService {
  constructor(private prisma: PrismaClient) {}

  /** Get current Hijri date, auto-advancing if Gregorian day changed */
  async getCurrentDate() {
    // Auto-advance: check if Gregorian day has changed since last update
    await this.autoAdvanceDay();

    const monthSetting = await this.prisma.settings.findUnique({ where: { key: 'currentHijriMonth' } });
    const yearSetting = await this.prisma.settings.findUnique({ where: { key: 'currentHijriYear' } });
    const daySetting = await this.prisma.settings.findUnique({ where: { key: 'currentHijriDay' } });
    const daysSetting = await this.prisma.settings.findUnique({ where: { key: 'currentHijriMonthDays' } });

    const monthNum = parseInt(monthSetting?.value || '1', 10);
    const year = parseInt(yearSetting?.value || '1446', 10);
    const days = parseInt(daysSetting?.value || '30', 10);
    const day = parseInt(daySetting?.value || '1', 10);

    return {
      day: Math.min(day, days),
      month: monthNum,
      monthName: HIJRI_MONTHS[monthNum - 1] || 'Unknown',
      year,
      totalDays: days,
      gregDate: new Date().toISOString(),
      allMonths: HIJRI_MONTHS,
    };
  }

  /** Compare stored Gregorian date to today; advance Hijri day for each elapsed day */
  private async autoAdvanceDay() {
    const lastGregSetting = await this.prisma.settings.findUnique({ where: { key: 'lastHijriGregDate' } });
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0]; // YYYY-MM-DD

    if (!lastGregSetting) {
      // First time — store today's date, don't advance
      await this.upsertSetting('lastHijriGregDate', todayStr);
      return;
    }

    const lastDateStr = lastGregSetting.value;
    if (lastDateStr === todayStr) return; // Same day, no advance needed

    // Calculate how many days have passed
    const lastDate = new Date(lastDateStr + 'T00:00:00');
    const todayClean = new Date(todayStr + 'T00:00:00');
    const diffMs = todayClean.getTime() - lastDate.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) return;

    // Advance Hijri date by diffDays
    let day = parseInt((await this.prisma.settings.findUnique({ where: { key: 'currentHijriDay' } }))?.value || '1', 10);
    let month = parseInt((await this.prisma.settings.findUnique({ where: { key: 'currentHijriMonth' } }))?.value || '1', 10);
    let year = parseInt((await this.prisma.settings.findUnique({ where: { key: 'currentHijriYear' } }))?.value || '1446', 10);
    let monthDays = parseInt((await this.prisma.settings.findUnique({ where: { key: 'currentHijriMonthDays' } }))?.value || '30', 10);

    for (let i = 0; i < Math.min(diffDays, 60); i++) { // Cap at 60 to prevent runaway
      day++;
      if (day > monthDays) {
        day = 1;
        month++;
        if (month > 12) {
          month = 1;
          year++;
        }
        // Look up new month's days
        const newMonthData = await this.prisma.hijriMonth.findUnique({
          where: { monthNumber_year: { monthNumber: month, year } },
        });
        monthDays = newMonthData?.days || 30;
      }
    }

    // Save updated values
    await this.upsertSetting('currentHijriDay', day.toString());
    await this.upsertSetting('currentHijriMonth', month.toString());
    await this.upsertSetting('currentHijriYear', year.toString());
    await this.upsertSetting('currentHijriMonthDays', monthDays.toString());
    await this.upsertSetting('lastHijriGregDate', todayStr);
  }

  private async upsertSetting(key: string, value: string) {
    await this.prisma.settings.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  async setMonthDays(monthNumber: number, year: number, days: number) {
    if (days !== 29 && days !== 30) throw new Error('Hijri month can only have 29 or 30 days');

    await this.prisma.hijriMonth.upsert({
      where: { monthNumber_year: { monthNumber, year } },
      update: { days },
      create: { monthName: HIJRI_MONTHS[monthNumber - 1], monthNumber, year, days },
    });

    const currentMonth = parseInt((await this.prisma.settings.findUnique({ where: { key: 'currentHijriMonth' } }))?.value || '0', 10);
    const currentYear = parseInt((await this.prisma.settings.findUnique({ where: { key: 'currentHijriYear' } }))?.value || '0', 10);

    if (currentMonth === monthNumber && currentYear === year) {
      await this.upsertSetting('currentHijriMonthDays', days.toString());
    }

    return { success: true };
  }

  async getMonths(year: number) {
    const months = await this.prisma.hijriMonth.findMany({ where: { year }, orderBy: { monthNumber: 'asc' } });
    return HIJRI_MONTHS.map((name, idx) => {
      const existing = months.find((m) => m.monthNumber === idx + 1);
      return { monthNumber: idx + 1, monthName: name, year, days: existing?.days || 30 };
    });
  }

  async setCurrentDate(day: number, month: number, year: number) {
    if (month < 1 || month > 12) throw new Error('Month must be 1-12');
    if (year < 1400 || year > 1500) throw new Error('Year must be between 1400-1500');
    if (day < 1 || day > 30) throw new Error('Day must be 1-30');

    await this.upsertSetting('currentHijriDay', day.toString());
    await this.upsertSetting('currentHijriMonth', month.toString());
    await this.upsertSetting('currentHijriYear', year.toString());
    await this.upsertSetting('lastHijriGregDate', new Date().toISOString().split('T')[0]);

    const monthData = await this.prisma.hijriMonth.findUnique({
      where: { monthNumber_year: { monthNumber: month, year } },
    });
    await this.upsertSetting('currentHijriMonthDays', (monthData?.days || 30).toString());

    await this.prisma.activityLog.create({
      data: { action: 'HIJRI_DATE_SET', module: 'SYSTEM', details: `Hijri date set to ${day} ${HIJRI_MONTHS[month - 1]} ${year}` },
    });

    return { day, month, monthName: HIJRI_MONTHS[month - 1], year };
  }

  async advanceMonth() {
    let month = parseInt((await this.prisma.settings.findUnique({ where: { key: 'currentHijriMonth' } }))?.value || '1', 10);
    let year = parseInt((await this.prisma.settings.findUnique({ where: { key: 'currentHijriYear' } }))?.value || '1446', 10);

    if (month >= 12) { month = 1; year++; } else { month++; }

    await this.upsertSetting('currentHijriMonth', month.toString());
    await this.upsertSetting('currentHijriYear', year.toString());
    await this.upsertSetting('currentHijriDay', '1');

    const monthData = await this.prisma.hijriMonth.findUnique({ where: { monthNumber_year: { monthNumber: month, year } } });
    await this.upsertSetting('currentHijriMonthDays', (monthData?.days || 30).toString());

    await this.prisma.activityLog.create({
      data: { action: 'HIJRI_MONTH_ADVANCED', module: 'SYSTEM', details: `Advanced to ${HIJRI_MONTHS[month - 1]} ${year}` },
    });

    return { month, monthName: HIJRI_MONTHS[month - 1], year };
  }
}
