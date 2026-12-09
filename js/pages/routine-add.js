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
    const monthlyDateButton = getActionButton("open-monthly-dates");

    let openDropdown = null;
    let leavingPage = false;

    const weeklyIntervalDropdown = createDropdown({
        action: "toggle-week-interval",
        labelId: "week-interval-value",
        input: weeklyInterval,
    });
    const monthlyIntervalDropdown = createDropdown({
        action: "toggle-month-interval",
        labelId: "month-interval-value",
        input: monthlyInterval,
    });
    const dropdowns = [
        weeklyIntervalDropdown,
        monthlyIntervalDropdown,
        createDropdown({
            action: "toggle-month-week",
            labelId: "month-week-value",
            input: monthlyWeek,
        }),
        createDropdown({
            action: "toggle-month-weekday",
            labelId: "month-weekday-value",
            input: form.elements.namedItem("monthWeekday"),
        }),
    ];

    nameInput.addEventListener("input", handleNameInput);
    form.addEventListener("change", handleFormChange);
    document.addEventListener("click", handleOutsideDropdownClick);
    getActionButton("go-back").addEventListener("click", handleLeavePage);
    getActionButton("cancel-routine-add").addEventListener("click", handleLeavePage);
    getActionButton("manage-tags").addEventListener("click", handleTagManageClick, { capture: true });
    window.addEventListener("pageshow", handlePageShow);

    updateNameCount();
    updateRepeatFields();

    function getActionButton(action) {
        return document.querySelector(`[data-action="${action}"]`);
    }

    function updateNameCount() {
        nameCount.value = `${nameInput.value.length}/${nameInput.maxLength}`;
    }

    function handleNameInput() {
        updateNameCount();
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

        monthlyDateButton.disabled = !isMonthly || monthlyMethod.value !== "dates";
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

    function createDropdown({ action, labelId, input }) {
        const button = getActionButton(action);
        const list = document.getElementById(button.getAttribute("aria-controls"));
        const label = document.getElementById(labelId);
        const options = Array.from(list.querySelectorAll('[role="option"]'));
        const dropdown = { button, list, label, input, options, activeIndex: 0 };

        button.addEventListener("click", function handleDropdownButtonClick() {
            if (openDropdown === dropdown) closeDropdown({ restoreFocus: true });
            else showDropdown(dropdown);
        });
        button.addEventListener("keydown", function handleDropdownButtonKeyDown(event) {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            showDropdown(dropdown);
        });
        list.addEventListener("keydown", handleDropdownKeyDown);
        list.addEventListener("click", function handleDropdownOptionClick(event) {
            const option = event.target.closest('[role="option"]');
            if (options.includes(option)) selectDropdownOption({ dropdown, option });
        });
        list.addEventListener("focusout", function handleDropdownFocusOut(event) {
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
        highlightDropdownOption({ dropdown, index: selectedIndex });
        dropdown.list.focus({ preventScroll: true });
    }

    function highlightDropdownOption({ dropdown, index }) {
        const lastIndex = dropdown.options.length - 1;
        dropdown.activeIndex = Math.max(0, Math.min(index, lastIndex));
        const activeOption = dropdown.options[dropdown.activeIndex];
        dropdown.list.setAttribute("aria-activedescendant", activeOption.id);
        for (const option of dropdown.options) {
            option.setAttribute("aria-selected", String(option === activeOption));
        }
        activeOption.scrollIntoView({ block: "nearest", inline: "nearest" });
    }

    function handleDropdownKeyDown(event) {
        const dropdown = openDropdown;
        if (!dropdown || event.currentTarget !== dropdown.list) return;

        switch (event.key) {
            case "ArrowDown":
                highlightDropdownOption({ dropdown, index: dropdown.activeIndex + 1 });
                break;
            case "ArrowUp":
                highlightDropdownOption({ dropdown, index: dropdown.activeIndex - 1 });
                break;
            case "Home":
                highlightDropdownOption({ dropdown, index: 0 });
                break;
            case "End":
                highlightDropdownOption({ dropdown, index: dropdown.options.length - 1 });
                break;
            case "Enter":
            case " ":
                selectDropdownOption({ dropdown, option: dropdown.options[dropdown.activeIndex] });
                break;
            case "Escape":
                closeDropdown({ restoreFocus: true });
                break;
            default:
                return;
        }
        event.preventDefault();
    }

    function selectDropdownOption({ dropdown, option }) {
        dropdown.input.value = option.dataset.value;
        closeDropdown({ restoreFocus: true });
    }

    function closeDropdown({ restoreFocus = false } = {}) {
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

    function handleTagManageClick() {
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
