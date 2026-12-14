const step = () => cy.wait(600);

describe("Movie Nights title filter", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/movies.json", {
      statusCode: 200,
      body: [
        { title: "The Matrix", date: "2026-10-10" },
        { title: "Inception", date: "2026-11-07" },
        { title: "Interstellar", date: "2026-09-05" }
      ],
    });
    cy.intercept("GET", "https://www.omdbapi.com/**", {
      statusCode: 200,
      body: { Response: "False", Error: "Movie not found!" },
    });
    cy.visit("/index.html", {
      onBeforeLoad(win) {
        win.localStorage.clear();
      },
    });
    step();
  });

  it("filters visible movies by title case-insensitively and restores the full list when cleared", () => {
    cy.viewport(1200, 800);
    step();

    cy.get("#movie-list .movie-title").then(($titles) => {
      expect([...$titles].map(el => el.textContent)).to.deep.equal([
        "Inception",
        "The Matrix",
        "Interstellar",
      ]);
    });
    step();

    cy.get("#filter-input").type("in");
    step();
    cy.get("#movie-list .movie-title").then(($titles) => {
      expect([...$titles].map(el => el.textContent)).to.deep.equal([
        "Inception",
        "Interstellar",
      ]);
    });
    step();

    cy.get("#filter-input").clear();
    step();
    cy.get("#movie-list .movie-title").then(($titles) => {
      expect([...$titles].map(el => el.textContent)).to.deep.equal([
        "Inception",
        "The Matrix",
        "Interstellar",
      ]);
    });
    step();

    cy.get("#filter-input").type("zzz");
    step();
    cy.get("#movie-list .movie-title").should("have.length", 0);
    step();
    cy.get("#empty-msg").should("be.visible").and("have.text", "No movies match your filter.");
    step();

    cy.get("#filter-input").clear();
    step();
    cy.get("#movie-list .movie-title").then(($titles) => {
      expect([...$titles].map(el => el.textContent)).to.deep.equal([
        "Inception",
        "The Matrix",
        "Interstellar",
      ]);
    });
    step();
  });
});
