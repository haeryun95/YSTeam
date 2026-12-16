// summary
function initializePlanetArchive(planets) {
    const 
        nameElement = document.querySelector("[data-current-planet-name]"),
        discoveredElement = document.querySelector("[data-discovered-count]"),
        totalElement = document.querySelector("[data-total-count]"),
        currentPlanet = planets.find((planet) => planet.status === "growing"),
        discoveredCount = planets.filter((planet) => planet.discovery === "discovered").length;

    nameElement.textContent = currentPlanet ? currentPlanet.name : "—";
    discoveredElement.textContent = String(discoveredCount).padStart(2, "0");
    totalElement.textContent = String(planets.length).padStart(2, "0");

    renderPlanetCards(planets);
};

// Planet-List
const planets = [
    {
        name: "연꽃잎 행성",
        image: "assets/images/planet-ex.png",
        status: "complete",
        discovery: "discovered"
    },
    {
        name: "진주 산호 행성",
        image: "assets/images/planet-ex.png",
        status: "growing",
        discovery: "discovered"
    },
    // {
    //     name: "???",
    //     image: "assets/images/planet-undiscovered.png",
    //     status: "undiscovered",
    //     discovery: "undiscovered"
    // },
    // {
    //     name: "???",
    //     image: "assets/images/planet-undiscovered.png",
    //     status: "undiscovered",
    //     discovery: "undiscovered"
    // },
    // {
    //     name: "???",
    //     image: "assets/images/planet-undiscovered.png",
    //     status: "undiscovered",
    //     discovery: "undiscovered"
    // },
    // {
    //     name: "???",
    //     image: "assets/images/planet-undiscovered.png",
    //     status: "undiscovered",
    //     discovery: "undiscovered"
    // },
];

// number
planets.forEach((planet, index) => {
    planet.number = String(index + 1).padStart(2, "0");
});

function renderPlanetCards(planets) {
    const
        list = document.querySelector("#planet-list"),
        template = document.querySelector("#planet-card-template"),
        cards = document.createDocumentFragment();

    planets.forEach((planet) => {
        const
            card = template.content.firstElementChild.cloneNode(true),
            imageElement = card.querySelector(".planet-image");

        card.dataset.status = planet.status;
        card.dataset.discovery = planet.discovery;

        card.querySelector(".planet-number").textContent = planet.number;
        if (planet.image) {
            imageElement.style.backgroundImage = `url("${planet.image}")`;
        }
        card.querySelector(".planet-name").textContent = planet.name;
        card.querySelector(".planet-status").textContent = planet.status.toUpperCase();

        cards.append(card);
    });

    list.replaceChildren(cards);
};

initializePlanetArchive(planets);

// filter-btns
const
    filterLinks = document.querySelectorAll("#main .filter .filter-btns a[data-filter]"),
    emptyMessage = document.querySelector("#main .planet-list-empty");

filterLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
        e.preventDefault();

        filterLinks.forEach((filterLink) => {
            filterLink.classList.toggle("focus", filterLink === link);
        });

        const 
            selectedFilter = link.dataset.filter,
            visiblePlanets = selectedFilter === "all"
            ? planets
            : planets.filter((planet) => planet.discovery === selectedFilter);
        
        const showEmptyMessage = selectedFilter === "undiscovered" && visiblePlanets.length === 0;
        
        emptyMessage.hidden = !showEmptyMessage;

        renderPlanetCards(visiblePlanets);
    });
});