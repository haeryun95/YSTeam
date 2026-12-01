document.addEventListener("DOMContentLoaded", initializeRoutineAdd);

function initializeRoutineAdd() {
    const form = document.getElementById("routine-add-form");
    if (!form) return;

    const nameInput = form.elements.namedItem("routineName");
    const nameCount = document.getElementById("routine-name-count");
    const repeatType = form.elements.namedItem("repeatType");
    const weeklyDays = form.querySelector("[data-weekday-options]");
    const weeklyInterval = form.elements.namedItem("weekInterval");
    const monthlyInterval = form.elements.namedItem("monthInterval");
    const monthlyMethod = form.elements.namedItem("monthlyMethod");
    const monthlyWeek = form.elements.namedItem("monthWeek");
    const monthlyWeekFields = monthlyWeek.closest("fieldset");

    let openDropdown = null;
    let leavingPage = false;

    const weeklyIntervalDropdown = createDropdown("toggle-week-interval", "week-interval-value", weeklyInterval);
    const monthlyIntervalDropdown = createDropdown("toggle-month-interval", "month-interval-value", monthlyInterval);
    const dropdowns = [
        weeklyIntervalDropdown,
        monthlyIntervalDropdown,
        createDropdown("toggle-month-week", "month-week-value", monthlyWeek),
        createDropdown("toggle-month-weekday", "month-weekday-value", form.elements.namedItem("monthWeekday")),
    ];

    nameInput.addEventListener("input", updateNameCount);
    form.addEventListener("change", handleFormChange);
    document.addEventListener("click", handleOutsideDropdownClick);
    getActionButton("go-back").addEventListener("click", handleLeavePage);
    getActionButton("cancel-routine-add").addEventListener("click", handleLeavePage);
    getActionButton("manage-tags").addEventListener("click", rememberFormBeforeTagManage, { capture: true });
    window.addEventListener("pageshow", handlePageShow);

    updateNameCount();
    updateRepeatFields();

    function getActionButton(action) {
        return document.querySelector(`[data-action="${action}"]`);
    }

    function updateNameCount() {
        nameCount.value = `${nameInput.value.length}/${nameInput.maxLength}`;
    }

    function updateRepeatFields() {
        const isWeekly = repeatType.value === "weekly";
        const isMonthly = repeatType.value === "monthly";

        weeklyDays.disabled = !isWeekly;
        weeklyInterval.disabled = !isWeekly;
        weeklyIntervalDropdown.button.disabled = !isWeekly;
        monthlyInterval.disabled = !isMonthly;
        monthlyIntervalDropdown.button.disabled = !isMonthly;

        for (const radio of monthlyMethod) {
            radio.disabled = !isMonthly;
        }

        monthlyWeekFields.disabled = !isMonthly || monthlyMethod.value !== "ordinal-weekday";
    }

    function handleFormChange(event) {
        if (event.target.name === "repeatType" || event.target.name === "monthlyMethod") {
            closeDropdown();
            updateRepeatFields();
        }
    }

    function handleLeavePage(event) {
        if (event.defaultPrevented || leavingPage) return;
        event.preventDefault();
        leavingPage = true;
        window.history.back();
    }

    function createDropdown(action, labelId, input) {
        const button = getActionButton(action);
        const list = document.getElementById(button.getAttribute("aria-controls"));
        const label = document.getElementById(labelId);
        const options = Array.from(list.querySelectorAll('[role="option"]'));
        const dropdown = { button, list, label, input, options, activeIndex: 0 };

        button.addEventListener("click", () => {
            if (openDropdown === dropdown) closeDropdown(true);
            else showDropdown(dropdown);
        });
        button.addEventListener("keydown", (event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            showDropdown(dropdown);
        });
        list.addEventListener("keydown", (event) => handleDropdownKey(event, dropdown));
        list.addEventListener("click", (event) => {
            const option = event.target.closest('[role="option"]');
            if (options.includes(option)) selectDropdownOption(dropdown, option);
        });
        list.addEventListener("focusout", (event) => {
            if (openDropdown === dropdown && event.relatedTarget !== button &&
                !list.contains(event.relatedTarget)) {
                closeDropdown();
            }
        });

        renderDropdownValue(dropdown);
        return dropdown;
    }

    function renderDropdownValue(dropdown) {
        const option = dropdown.options.find((item) => item.dataset.value === dropdown.input.value);
        if (option) dropdown.label.textContent = option.textContent.trim();

        for (const item of dropdown.options) {
            item.setAttribute("aria-selected", String(item === option));
        }
    }

    function showDropdown(dropdown) {
        if (dropdown.button.matches(":disabled")) return;
        closeDropdown();
        openDropdown = dropdown;
        dropdown.list.hidden = false;
        dropdown.button.setAttribute("aria-expanded", "true");
        const selectedIndex = dropdown.options.findIndex((item) => item.dataset.value === dropdown.input.value);
        highlightDropdownOption(dropdown, Math.max(0, selectedIndex));
        dropdown.list.focus({ preventScroll: true });
    }

    function highlightDropdownOption(dropdown, index) {
        const lastIndex = dropdown.options.length - 1;
        dropdown.activeIndex = Math.max(0, Math.min(index, lastIndex));
        const activeOption = dropdown.options[dropdown.activeIndex];
        dropdown.list.setAttribute("aria-activedescendant", activeOption.id);
        for (const option of dropdown.options) {
            option.setAttribute("aria-selected", String(option === activeOption));
        }
        activeOption.scrollIntoView({ block: "nearest", inline: "nearest" });
    }

    function handleDropdownKey(event, dropdown) {
        switch (event.key) {
            case "ArrowDown":
                highlightDropdownOption(dropdown, dropdown.activeIndex + 1);
                break;
            case "ArrowUp":
                highlightDropdownOption(dropdown, dropdown.activeIndex - 1);
                break;
            case "Home":
                highlightDropdownOption(dropdown, 0);
                break;
            case "End":
                highlightDropdownOption(dropdown, dropdown.options.length - 1);
                break;
            case "Enter":
            case " ":
                selectDropdownOption(dropdown, dropdown.options[dropdown.activeIndex]);
                break;
            case "Escape":
                closeDropdown(true);
                break;
            default:
                return;
        }
        event.preventDefault();
    }

    function selectDropdownOption(dropdown, option) {
        dropdown.input.value = option.dataset.value;
        closeDropdown(true);
    }

    function closeDropdown(restoreFocus = false) {
        if (!openDropdown) return;
        const dropdown = openDropdown;
        openDropdown = null;
        dropdown.list.hidden = true;
        dropdown.list.removeAttribute("aria-activedescendant");
        dropdown.button.setAttribute("aria-expanded", "false");
        renderDropdownValue(dropdown);
        if (restoreFocus) dropdown.button.focus();
    }

    function handleOutsideDropdownClick(event) {
        if (openDropdown && !openDropdown.button.contains(event.target) &&
            !openDropdown.list.contains(event.target)) {
            closeDropdown();
        }
    }

    function getDraftInputs() {
        return Array.from(form.querySelectorAll("input[name]"));
    }

    function rememberFormBeforeTagManage() {
        const inputs = getDraftInputs().map(({ name, value, checked }) => ({ name, value, checked }));
        // 현재 방문 기록에 초안을 남겨 태그 관리에서 뒤로 돌아올 때 복원한다.
        window.history.replaceState({
            ...window.history.state,
            routineAddDraft: { inputs },
        }, "");
    }

    function handlePageShow() {
        leavingPage = false;
        const state = window.history.state;
        if (state?.routineAddDraft) {
            restoreFormDraft(state.routineAddDraft);
            const { routineAddDraft, ...remainingState } = state;
            window.history.replaceState(remainingState, "");
        }

        updateNameCount();
        updateRepeatFields();
        for (const dropdown of dropdowns) {
            renderDropdownValue(dropdown);
        }
    }

    function restoreFormDraft({ inputs: savedInputs }) {
        for (const input of getDraftInputs()) {
            const isChoice = input.type === "radio" || input.type === "checkbox";
            const saved = savedInputs.find((field) =>
                field.name === input.name && (!isChoice || field.value === input.value)
            );
            if (!saved) continue;
            if (isChoice) input.checked = saved.checked;
            else input.value = saved.value;
        }
    }
}
