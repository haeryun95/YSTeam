const HomeService = {
    getToday(now = new Date()) {
        const midnight = new Date(now);
        midnight.setHours(24, 0, 0, 0);

        return {
            label: now.toLocaleDateString("ko-KR", {
                month: "long",
                day: "numeric",
                weekday: "long"
            }),
            untilMidnight: midnight - now
        };
    }
};
