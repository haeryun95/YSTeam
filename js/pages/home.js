(() => {
    const todayLabel = document.querySelector(".today-label");
    let dateTimer;

    function updateToday() {
        clearTimeout(dateTimer);
        const { label, untilMidnight } = HomeService.getToday();
        todayLabel.textContent = label;
        dateTimer = setTimeout(updateToday, untilMidnight);
    }

    updateToday();
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) updateToday();
    });

    const settings = document.querySelector(".home-routines__settings");
    const manager = document.getElementById("routine-manager");
    const filter = manager.querySelector("select");
    const inactiveItems = manager.querySelectorAll("[data-period]");

    settings.addEventListener("click", () => {
        manager.showModal();
        manager.scrollTop = 0;
    });

    filter.addEventListener("change", () => {
        inactiveItems.forEach((item) => {
            item.hidden = Boolean(filter.value) && item.dataset.period !== filter.value;
        });
    });
})();
