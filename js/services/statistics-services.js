const StatisticsService = {
    /** 화면 개발용 Mock 월간 기록. 실제 집계 연결 시 이 내부를 교체한다. */
    async getMonthlyAchievements({ date, routines } = {}) {
        const period = await this.getPeriod({ period: "monthly", date });
        if (period.status !== "success") return period;
        if (!Array.isArray(routines) || routines.some((routine) => !routine ||
            typeof routine.id !== "string" || typeof routine.name !== "string")) {
            return { status: "error", data: null, error: { message: "루틴 정보를 확인해 주세요." } };
        }
        const firstDate = new Date(`${period.data.startDate}T12:00:00Z`);
        const leadingDays = (firstDate.getUTCDay() + 6) % 7;
        const dayCount = Number(period.data.endDate.slice(8, 10));
        const records = routines.map((routine, index) => ({
            ...routine,
            days: Array.from({ length: dayCount }, (_, dayIndex) => {
                const day = dayIndex + 1;
                const missed = (index === 1 || index === 5) && [9, 17].includes(day);
                return {
                    day,
                    date: `${period.data.startDate.slice(0, 8)}${String(day).padStart(2, "0")}`,
                    status: missed ? "missed" : day <= 20 ? "completed" : "empty",
                };
            }),
        }));
        return { status: "success", data: { leadingDays, routines: records }, error: null };
    },
    /** 기간 계산만 담당한다. 통계 수치는 실제 API 연결 시 별도로 조회한다. */
    async getPeriod({ period, date } = {}) {
        const start = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
            ? new Date(`${date}T12:00:00Z`) : new Date(NaN);
        if (!["weekly", "monthly"].includes(period) || Number.isNaN(start.getTime()) ||
            start.toISOString().slice(0, 10) !== date) {
            return { status: "error", data: null, error: { message: "통계 기간을 확인해 주세요." } };
        }
        const end = new Date(start);
        if (period === "monthly") {
            start.setUTCDate(1);
            end.setUTCMonth(end.getUTCMonth() + 1, 0);
        } else {
            end.setUTCDate(end.getUTCDate() + 6);
        }
        return {
            status: "success",
            data: {
                period,
                label: period === "weekly" ? "주간" : "월간",
                startDate: start.toISOString().slice(0, 10),
                endDate: end.toISOString().slice(0, 10),
            },
            error: null,
        };
    },
};
