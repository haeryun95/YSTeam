const HomeService = {
    limit: 5,
    storageKey: "ysteam.home.active.v1",

    getLists(tagId = "") {
        const routines = RoutineService.getRoutines();
        const byId = new Map(routines.map((item) => [item.id, item]));
        let saved;
        try {
            saved = JSON.parse(localStorage.getItem(this.storageKey));
        } catch {
            saved = null;
        }
        const ids = Array.isArray(saved) ? [...new Set(saved)] : ["routine-1", "routine-2", "routine-3", "routine-4"];
        const active = ids.map((id) => byId.get(id)).filter(Boolean).slice(0, this.limit);
        const inactive = routines.filter((item) => !active.includes(item) && (!tagId || item.tagIds.includes(tagId)));
        return { active, inactive };
    },

    updateList(id, action, index) {
        const { active, inactive } = this.getLists();
        const ids = active.map((item) => item.id);
        const from = ids.indexOf(id);
        if (action === "activate") {
            if (!inactive.some((item) => item.id === id)) return;
            if (ids.length >= this.limit) throw new Error("최대 5개까지 활성화할 수 있어요.");
            ids.push(id);
        } else if (from !== -1) {
            ids.splice(from, 1);
            if (action === "move") ids.splice(Math.max(0, index), 0, id);
        }
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(ids));
        } catch {
            throw new Error("목록을 저장할 수 없어요. 브라우저 저장 설정을 확인해 주세요.");
        }
    },

    getProgress(previousCount, goal, completed) {
        const count = Math.min(goal, previousCount + Number(completed));
        return { count, goal, completed };
    },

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
