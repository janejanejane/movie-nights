const step = () => cy.wait(600);

describe("Movie Nights duplicate prevention", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/movies.json", { statusCode: 200, body: [] });
    cy.intercept("GET", "https://www.omdbapi.com/**", {
      statusCode: 200,
      body: { Response: "True", Title: "Inception", Poster: "N/A" },
    });
    cy.visit("/index.html", {
      onBeforeLoad(win) {
        win.localStorage.clear();
      },
    });
    step();
  });

  it("prevents adding the same movie title and date twice", () => {
    cy.viewport(1200, 800);
    step();

    cy.get("#title").type("Inception");
    step();
    cy.get("#date").type("2026-11-07");
    step();
    cy.get('#movie-form button[type="submit"]').click();
    step();

    cy.get("#movie-list .movie-item").should("have.length", 1);
    step();

    cy.get("#title").type("inception");
    step();
    cy.get("#date").type("2026-11-07");
    step();
    cy.get('#movie-form button[type="submit"]').click();
    step();

    cy.get("#movie-list .movie-item").should("have.length", 1);
    step();
    cy.get("#form-message").should("be.visible").and("have.text", "This movie is already in your list for that date.");
    step();
  });
});
