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
    const activeList = manager.querySelector("[data-active-list]");
    const inactiveList = manager.querySelector("[data-inactive-list]");
    const status = manager.querySelector("[role=status]");
    const homeList = document.querySelector(".home-routines__list");
    const template = document.getElementById("home-routine-template");
    let completedIds = new Set();

    function showProgress(item, routine) {
        const completed = completedIds.has(routine.id);
        const { count, goal } = HomeService.getProgress(0, routine.goal, completed);
        item.classList.toggle("is-completed", completed);
        const check = item.querySelector("button");
        check.setAttribute("aria-pressed", String(completed));
        check.setAttribute("aria-label", routine.name + " 완료");
        item.querySelector(".home-routine__name").textContent = routine.name + " ";
        const label = document.createElement("span");
        label.className = "home-routine__count";
        label.textContent = `[${count}/${goal}]`;
        item.querySelector(".home-routine__name").append(label);
        const stars = item.querySelector(".home-routine__stars");
        stars.replaceChildren();
        for (let i = 0; i < goal; i++) {
            const star = new Image();
            star.className = "home-routine__star";
            star.classList.toggle("is-filled", i < count);
            star.alt = "";
            star.src = "assets/icons/routine-icon_flie.png";
            stars.append(star);
        }
    }

    function homeCard(routine) {
        const item = template.content.firstElementChild.cloneNode(true);
        item.dataset.routineId = routine.id;
        item.querySelector(".home-routine__schedule").textContent = routine.schedule;
        showProgress(item, routine);
        item.addEventListener("click", async () => {
            const options = { id: routine.id };
            const result = completedIds.has(routine.id)
                ? await RoutineProgressService.uncompleteRoutine(options)
                : await RoutineProgressService.completeRoutine(options);
            if (result.status !== "success") {
                window.alert(result.error.message);
                return;
            }
            completedIds = new Set(result.data.completedIds);
            showProgress(item, routine);
        });
        return item;
    }

    function managerCard(routine, active) {
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.routineId = routine.id;
        const name = document.createElement("span");
        name.textContent = routine.name;
        const schedule = document.createElement("small");
        schedule.textContent = routine.schedule;
        button.append(name, schedule);
        button.setAttribute("aria-label", [routine.name, routine.schedule, active ? "비활성화" : "활성화"].join(" "));
        if (active) button.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown");
        item.append(button);
        return item;
    }

    function renderLists() {
        const { active, inactive } = HomeService.getLists(filter.value);
        const count = manager.querySelector("[data-active-count]");
        count.textContent = `${active.length}/${HomeService.limit}(개)`;
        count.classList.toggle("is-full", active.length === HomeService.limit);
        activeList.replaceChildren(...active.map((routine) => managerCard(routine, true)));
        inactiveList.replaceChildren(...inactive.map((routine) => managerCard(routine, false)));
        homeList.replaceChildren(...active.map(homeCard));
    }

    function changeList(button, action, index) {
        status.textContent = "";
        try {
            HomeService.updateList(button.dataset.routineId, action, index);
            renderLists();
        } catch (error) {
            status.textContent = error.message;
        }
    }

    async function refresh() {
        const [progress, tags] = await Promise.all([
            RoutineProgressService.getProgress(), RoutineTagService.getTags()
        ]);
        if (progress.data) completedIds = new Set(progress.data.completedIds);
        const selected = filter.value;
        filter.replaceChildren(new Option("전체", ""));
        for (const tag of tags.data?.tags || []) filter.add(new Option(tag.name, tag.id));
        filter.value = selected;
        if (filter.selectedIndex < 0) filter.selectedIndex = 0;
        renderLists();
    }

    settings.addEventListener("click", () => {
        status.textContent = "";
        manager.showModal();
        manager.scrollTop = 0;
        refresh();
    });
    filter.addEventListener("change", renderLists);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", refresh);
    refresh();

    manager.addEventListener("click", (event) => {
        const button = event.target.closest("[data-routine-id]");
        if (!button || (event.detail && button.dataset.dragged)) return;
        changeList(button, activeList.contains(button) ? "deactivate" : "activate");
    });

    activeList.addEventListener("keydown", (event) => {
        if (!event.altKey || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const index = [...activeList.children].indexOf(event.target.parentElement);
        const next = index + (event.key === "ArrowUp" ? -1 : 1);
        if (!activeList.children[next]) return;
        changeList(event.target, "move", next);
        activeList.children[next]?.querySelector("button").focus();
    });

    let drag;

    function drawDrag() {
        const { button, start, y, scrollTop, rows, from } = drag;
        const bounds = manager.getBoundingClientRect();
        if (y < bounds.top + 44) manager.scrollTop -= 7;
        if (y > bounds.bottom - 44) manager.scrollTop += 7;
        const delta = y - start + manager.scrollTop - scrollTop;
        const step = rows[1].offsetTop - rows[0].offsetTop;
        const target = Math.max(0, Math.min(rows.length - 1, from + Math.round(delta / step)));
        drag.target = target;
        button.style.transform = `translateY(${delta}px) scale(1.02)`;
        rows.forEach((row, index) => {
            if (from === index) return;
            const shift = index > from && index <= target ? -step : index < from && index >= target ? step : 0;
            row.style.transform = `translateY(${shift}px)`;
        });
    }

    function animateDrag() {
        drawDrag();
        drag.frame = requestAnimationFrame(animateDrag);
    }

    function cancelDrag() {
        if (!drag) return;
        clearTimeout(drag.timer);
        cancelAnimationFrame(drag.frame);
        drag.rows.forEach((row) => row.style.removeProperty("transform"));
        drag.button.classList.remove("is-dragging");
        drag = null;
    }

    activeList.addEventListener("pointerdown", (event) => {
        const button = event.target.closest("button");
        if (!button || event.button !== 0 || drag) return;
        delete button.dataset.dragged;
        const rows = [...activeList.querySelectorAll("button")];
        const from = rows.indexOf(button);
        button.setPointerCapture(event.pointerId);
        drag = {
            button, rows, from, target: from, pointerId: event.pointerId,
            start: event.clientY, y: event.clientY, scrollTop: manager.scrollTop
        };
        drag.timer = setTimeout(() => {
            button.dataset.dragged = "true";
            if (rows.length < 2) return;
            drag.lifted = true;
            button.classList.add("is-dragging");
            animateDrag();
        }, 400);
    });

    activeList.addEventListener("pointermove", (event) => {
        if (drag?.pointerId !== event.pointerId) return;
        drag.y = event.clientY;
        if (!drag.lifted && Math.abs(drag.y - drag.start) > 8) {
            clearTimeout(drag.timer);
            drag.button.dataset.dragged = "true";
            manager.scrollTop = drag.scrollTop + drag.start - drag.y;
        }
    });

    activeList.addEventListener("pointerup", (event) => {
        if (drag?.pointerId !== event.pointerId) return;
        drag.y = event.clientY;
        if (drag.lifted) drawDrag();
        const { button, from, target } = drag;
        cancelDrag();
        if (from !== target) changeList(button, "move", target);
    });
    activeList.addEventListener("contextmenu", (event) => event.preventDefault());
    activeList.addEventListener("pointercancel", cancelDrag);
    activeList.addEventListener("lostpointercapture", cancelDrag);
    manager.addEventListener("close", cancelDrag);
    window.addEventListener("blur", cancelDrag);
})();
