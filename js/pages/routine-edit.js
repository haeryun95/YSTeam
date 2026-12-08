document.addEventListener("DOMContentLoaded", initializeRoutineEdit);

function initializeRoutineEdit() {
    const form = document.getElementById("routine-edit-form");
    if (!form) return;

    const nameInput = form.elements.namedItem("routineName");
    const nameCount = document.getElementById("routine-name-count");
    const repeatType = form.elements.namedItem("repeatType");
    const weeklyDays = form.querySelector("[data-weekday-options]");
    const monthlyMethod = form.elements.namedItem("monthlyMethod");
    const monthlyDateButton = getFormButton("open-monthly-dates");
    const monthlyWeekFields = form.elements.namedItem("monthWeek").closest("fieldset");

    let openDropdown = null;
    let leavingPage = false;

    const weeklyInterval = createDropdown({
        action: "toggle-week-interval",
        labelId: "week-interval-value",
        inputName: "weekInterval",
    });
    const monthlyInterval = createDropdown({
        action: "toggle-month-interval",
        labelId: "month-interval-value",
        inputName: "monthInterval",
    });
    const dropdowns = [
        weeklyInterval,
        monthlyInterval,
        createDropdown({
            action: "toggle-month-week",
            labelId: "month-week-value",
            inputName: "monthWeek",
        }),
        createDropdown({
            action: "toggle-month-weekday",
            labelId: "month-weekday-value",
            inputName: "monthWeekday",
        }),
    ];

    nameInput.addEventListener("input", handleNameInput);
    form.addEventListener("change", handleFormChange);
    form.addEventListener("submit", handleSubmit);
    document.addEventListener("click", handleOutsideDropdownClick);
    document.querySelector('[data-action="go-back"]').addEventListener("click", handleLeavePage);
    document.querySelector('[data-action="cancel-routine-edit"]').addEventListener("click", handleLeavePage);
    getFormButton("manage-tags").addEventListener("click", handleTagManageClick, { capture: true });
    window.addEventListener("pageshow", handlePageShow);

    refreshForm();

    function getFormButton(action) {
        return form.querySelector(`[data-action="${action}"]`);
    }

    function updateNameCount() {
        nameCount.value = `${nameInput.value.length}/${nameInput.maxLength}`;
    }

    function updateRepeatFields() {
        const isWeekly = repeatType.value === "weekly";
        const isMonthly = repeatType.value === "monthly";

        weeklyDays.disabled = !isWeekly;
        weeklyInterval.input.disabled = !isWeekly;
        weeklyInterval.button.disabled = !isWeekly;
        monthlyInterval.input.disabled = !isMonthly;
        monthlyInterval.button.disabled = !isMonthly;

        for (const radio of monthlyMethod) {
            radio.disabled = !isMonthly;
        }

        monthlyDateButton.disabled = !isMonthly || monthlyMethod.value !== "dates";
        monthlyWeekFields.disabled = !isMonthly || monthlyMethod.value !== "ordinal-weekday";
    }

    function refreshForm() {
        updateNameCount();
        updateRepeatFields();
        for (const dropdown of dropdowns) {
            renderDropdownValue(dropdown);
        }
    }

    function handleNameInput() {
        updateNameCount();
    }

    function handleFormChange(event) {
        // 기존 값을 한꺼번에 채운 뒤에는 폼에 change 이벤트를 보내 화면을 갱신한다.
        if (event.target !== form && !["repeatType", "monthlyMethod"].includes(event.target.name)) return;

        closeDropdown();
        refreshForm();
    }

    function handleSubmit(event) {
        // 실제 저장을 연결할 때까지 기본 폼 전송으로 화면이 새로 열리는 것을 막는다.
        event.preventDefault();
    }

    function handleLeavePage(event) {
        if (event.defaultPrevented || leavingPage) return;

        event.preventDefault();
        leavingPage = true;
        clearFormDraft();
        window.history.back();
    }

    function createDropdown({ action, labelId, inputName }) {
        const button = getFormButton(action);
        const list = document.getElementById(button.getAttribute("aria-controls"));
        const label = document.getElementById(labelId);
        const input = form.elements.namedItem(inputName);
        const options = Array.from(list.querySelectorAll('[role="option"]'));
        const dropdown = { button, list, label, input, options, activeIndex: 0 };

        button.addEventListener("click", function handleDropdownButtonClick() {
            if (openDropdown === dropdown) closeDropdown({ restoreFocus: true });
            else showDropdown(dropdown);
        });
        button.addEventListener("keydown", function handleDropdownButtonKeyDown(event) {
            if (event.key === "Escape" && openDropdown === dropdown) {
                event.preventDefault();
                closeDropdown({ restoreFocus: true });
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                showDropdown(dropdown);
            }
        });
        button.addEventListener("focusout", handleDropdownFocusOut);
        list.addEventListener("focusout", handleDropdownFocusOut);
        list.addEventListener("keydown", handleDropdownKeyDown);
        list.addEventListener("click", function handleDropdownOptionClick(event) {
            const option = event.target.closest('[role="option"]');
            if (options.includes(option)) selectDropdownOption({ dropdown, option });
        });

        return dropdown;
    }

    function renderDropdownValue(dropdown) {
        const selectedOption = dropdown.options.find((option) => option.dataset.value === dropdown.input.value);
        if (selectedOption) dropdown.label.textContent = selectedOption.textContent.trim();

        for (const option of dropdown.options) {
            option.setAttribute("aria-selected", String(option === selectedOption));
        }
    }

    function showDropdown(dropdown) {
        if (dropdown.button.matches(":disabled")) return;

        closeDropdown();
        openDropdown = dropdown;
        dropdown.list.hidden = false;
        dropdown.button.setAttribute("aria-expanded", "true");
        const selectedIndex = dropdown.options.findIndex((option) => option.dataset.value === dropdown.input.value);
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

    function handleDropdownFocusOut(event) {
        const dropdown = openDropdown;
        if (dropdown && !dropdown.button.contains(event.relatedTarget) &&
            !dropdown.list.contains(event.relatedTarget)) {
            closeDropdown();
        }
    }

    function handleOutsideDropdownClick(event) {
        const dropdown = openDropdown;
        if (dropdown && !dropdown.button.contains(event.target) &&
            !dropdown.list.contains(event.target)) {
            closeDropdown();
        }
    }

    function getDraftInputs() {
        return Array.from(form.querySelectorAll("input[name]"));
    }

    function handleTagManageClick() {
        const inputs = getDraftInputs().map(({ name, value, checked }) => ({ name, value, checked }));
        // 태그 관리에서 돌아올 때만 같은 방문 기록에서 수정 중인 입력을 복원한다.
        window.history.replaceState({
            ...window.history.state,
            routineEditDraft: { inputs },
        }, "");
    }

    function clearFormDraft() {
        if (!window.history.state?.routineEditDraft) return;

        const { routineEditDraft, ...remainingState } = window.history.state;
        window.history.replaceState(remainingState, "");
    }

    function handlePageShow() {
        leavingPage = false;
        const draft = window.history.state?.routineEditDraft;

        if (draft) {
            restoreFormDraft(draft);
            clearFormDraft();
        }

        closeDropdown();
        refreshForm();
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
