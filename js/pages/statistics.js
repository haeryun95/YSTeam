// 화면 전환과 이벤트는 페이지에서, 기간 계산은 Service에서 처리한다.
(() => {
    const tablist = document.querySelector(".statistics-tabs");
    const panel = document.querySelector("#statistics-panel");
    if (!tablist || !panel) return;
    const tabs = Array.from(tablist.querySelectorAll("[data-period]"));
    const status = document.querySelector("[data-statistics-status]");
    const startLabel = document.querySelector("[data-period-start]");
    const endLabel = document.querySelector("[data-period-end]");
    const summary = panel.querySelector(".statistics-summary");
    const weeklyList = panel.querySelector("[data-weekly-achievements]");
    const monthlyList = panel.querySelector("[data-monthly-achievements]");
    const routines = Array.from(weeklyList.querySelectorAll("[data-routine-id]")).map((card) => ({
        id: card.dataset.routineId,
        name: card.querySelector(".routine-achievement__name").textContent,
    }));
    // 주간에서 월간으로 전환했다 돌아와도 기준 날짜는 유지한다.
    const referenceDate = startLabel.dateTime;
    let requestId = 0;
    let transitionAnimation;

    function renderMonthlyAchievements(data) {
        const fragment = document.createDocumentFragment();
        data.routines.forEach((routine) => {
            const card = document.createElement("li");
            card.className = "routine-monthly__card";
            const heading = document.createElement("div");
            heading.className = "routine-monthly__heading";
            const name = document.createElement("h3");
            name.className = "routine-monthly__name";
            name.textContent = routine.name;
            const icon = document.createElement("img");
            icon.className = "routine-monthly__icon";
            icon.src = "assets/icons/routine-icon_flie.png";
            icon.alt = "";
            heading.append(icon, name);
            const calendar = document.createElement("div");
            calendar.className = "routine-monthly__days";
            calendar.setAttribute("role", "group");
            calendar.setAttribute("aria-label", `${routine.name} 월간 달성 기록, 월요일부터 일요일 순서`);
            for (let index = 0; index < data.leadingDays; index++) {
                const blank = document.createElement("span");
                blank.setAttribute("aria-hidden", "true");
                calendar.append(blank);
            }
            routine.days.forEach((day) => {
                const cell = document.createElement("span");
                cell.className = "routine-monthly__day";
                cell.classList.toggle("is-completed", day.status === "completed");
                cell.classList.toggle("is-missed", day.status === "missed");
                cell.textContent = day.status === "missed" ? "" : day.day;
                const label = day.status === "completed" ? "달성" : day.status === "missed" ? "미달성" : "기록 없음";
                cell.setAttribute("aria-label", `${day.date} ${label}`);
                calendar.append(cell);
            });
            card.append(heading, calendar);
            fragment.append(card);
        });
        monthlyList.replaceChildren(fragment);
    }

    function animatePeriodChange(previousPeriod, period) {
        transitionAnimation?.cancel();
        if (!previousPeriod || previousPeriod === period ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const direction = period === "monthly" ? 1 : -1;
        transitionAnimation = panel.animate([
            { opacity: 0, transform: `translateX(${direction * 12}px)` },
            { opacity: 1, transform: "translateX(0)" },
        ], { duration: 240, easing: "cubic-bezier(0.22, 0.61, 0.36, 1)" });
    }

    function renderPeriodLabel(element, date) {
        const [, month, day] = date.split("-");
        element.dateTime = date;
        element.textContent = `${Number(month)}월 ${day}일`;
    }

    async function selectPeriod(tab) {
        const request = ++requestId;
        panel.setAttribute("aria-busy", "true");
        status.textContent = "";
        try {
            const result = await StatisticsService.getPeriod({ period: tab.dataset.period, date: referenceDate });
            if (request !== requestId) return;
            if (result.status === "cancelled") return;
            if (result.status !== "success") throw new Error(result.error?.message || "통계 기간을 변경하지 못했어요.");
            let monthlyData;
            if (result.data.period === "monthly") {
                const monthlyResult = await StatisticsService.getMonthlyAchievements({ date: referenceDate, routines });
                if (request !== requestId) return;
                if (monthlyResult.status !== "success") throw new Error(monthlyResult.error?.message || "월간 통계를 불러오지 못했어요.");
                monthlyData = monthlyResult.data;
            }
            tabs.forEach((button) => {
                const selected = button === tab;
                button.classList.toggle("is-active", selected);
                button.setAttribute("aria-selected", String(selected));
                button.tabIndex = selected ? 0 : -1;
            });
            const data = result.data;
            const previousPeriod = panel.dataset.period;
            const monthly = data.period === "monthly";
            if (monthly) renderMonthlyAchievements(monthlyData);
            summary.hidden = monthly;
            weeklyList.hidden = monthly;
            monthlyList.hidden = !monthly;
            panel.dataset.period = data.period;
            panel.setAttribute("aria-labelledby", tab.id);
            panel.querySelector(".statistics-summary__title").textContent = `${data.label} 통계`;
            panel.querySelector(".routine-achievement__title").textContent = monthly ? "루틴별 월간 통계" : "루틴별 주간 달성도";
            panel.querySelector("[data-achievement-count]").textContent = routines.length;
            renderPeriodLabel(startLabel, data.startDate);
            renderPeriodLabel(endLabel, data.endDate);
            document.querySelector(".month-label").textContent = `${data.startDate.slice(0, 4)}년 ${data.startDate.slice(5, 7)}월`;
            animatePeriodChange(previousPeriod, data.period);
        } catch (error) {
            if (request === requestId) status.textContent = error.message || "다시 시도해 주세요.";
        } finally {
            if (request === requestId) panel.setAttribute("aria-busy", "false");
        }
    }

    function handleTabClick(event) {
        const tab = event.target.closest("[data-period]");
        if (tabs.includes(tab)) selectPeriod(tab);
    }

    function handleTabKeydown(event) {
        const current = tabs.indexOf(document.activeElement);
        if (current < 0 || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const index = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1
            : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        tabs[index].focus();
        selectPeriod(tabs[index]);
    }

    tablist.addEventListener("click", handleTabClick);
    tablist.addEventListener("keydown", handleTabKeydown);
    selectPeriod(tabs.find((tab) => tab.classList.contains("is-active")) || tabs[0]);
})();
