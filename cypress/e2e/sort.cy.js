const step = () => cy.wait(600);

describe("Movie Nights sort toggle", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/movies.json", {
      statusCode: 200,
      body: [
        { title: "Middle", date: "2026-10-10" },
        { title: "Newest", date: "2026-11-07" },
        { title: "Oldest", date: "2026-09-05" }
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

  it("toggles the visible list between newest-first and oldest-first order", () => {
    cy.viewport(1200, 800);
    step();

    cy.get("#sort-btn").should("have.text", "Oldest first");
    step();
    cy.get("#sort-status").should("have.text", "Showing: Newest first");
    step();
    cy.get("#movie-list .movie-date").then(($dates) => {
      expect([...$dates].map(el => el.textContent)).to.deep.equal([
        "2026-11-07",
        "2026-10-10",
        "2026-09-05",
      ]);
    });
    step();

    cy.get("#sort-btn").click();
    step();
    cy.get("#sort-btn").should("have.text", "Newest first");
    step();
    cy.get("#sort-status").should("have.text", "Showing: Oldest first");
    step();
    cy.get("#movie-list .movie-date").then(($dates) => {
      expect([...$dates].map(el => el.textContent)).to.deep.equal([
        "2026-09-05",
        "2026-10-10",
        "2026-11-07",
      ]);
    });
    step();

    cy.get("#sort-btn").click();
    step();
    cy.get("#sort-btn").should("have.text", "Oldest first");
    step();
    cy.get("#sort-status").should("have.text", "Showing: Newest first");
    step();
    cy.get("#movie-list .movie-date").then(($dates) => {
      expect([...$dates].map(el => el.textContent)).to.deep.equal([
        "2026-11-07",
        "2026-10-10",
        "2026-09-05",
      ]);
    });
    step();
  });
});
