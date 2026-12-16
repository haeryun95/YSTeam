function initializePlanetArchive() {
    const 
        nameElement = document.querySelector("[data-current-planet-name]"),
        discoveredElement = document.querySelector("[data-discovered-count]"),
        totalElement = document.querySelector("[data-total-count]");

    nameElement.textContent = "—";
    discoveredElement.textContent = "—";
    totalElement.textContent = "—";
}

initializePlanetArchive();

// Planet-List
const planets = [
    {
        name: "연꽃잎 행성",
        image: "../assets/images/planet-ex.png",
        status: "complete",
        discovery: "discovered"
    },
    {
        name: "진주 산호 행성",
        image: "../assets/images/planet-ex.png",
        status: "growing",
        discovery: "discovered"
    },
    {
        name: "???",
        image: "../assets/images/planet-undiscovered.png",
        status: "undiscovered",
        discovery: "undiscovered"
    },
    {
        name: "???",
        image: "../assets/images/planet-undiscovered.png",
        status: "undiscovered",
        discovery: "undiscovered"
    },
    {
        name: "???",
        image: "../assets/images/planet-undiscovered.png",
        status: "undiscovered",
        discovery: "undiscovered"
    },
    {
        name: "???",
        image: "../assets/images/planet-undiscovered.png",
        status: "undiscovered",
        discovery: "undiscovered"
    },
];

planets.forEach((planet, index) => {
    planet.number = String(index + 1).padStart(2, "0");
})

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
}

renderPlanetCards(planets);