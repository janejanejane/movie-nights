const step = () => cy.wait(600);

describe("Movie Nights clear all", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/movies.json", {
      statusCode: 200,
      body: [
        { title: "Inception", date: "2026-11-07" },
        { title: "The Matrix", date: "2026-10-10" }
      ],
    });
    cy.intercept("GET", "https://www.omdbapi.com/**", {
      statusCode: 200,
      body: { Response: "False", Error: "Movie not found!" },
    });
  });

  it("removes all movies only after confirmation and keeps them on cancel", () => {
    cy.visit("/index.html", {
      onBeforeLoad(win) {
        win.localStorage.clear();
        cy.stub(win, "confirm").as("confirm").returns(false);
      },
    });
    step();
    cy.viewport(1200, 800);
    step();

    cy.get("#movie-list .movie-item").should("have.length", 2);
    step();
    cy.get("#clear-btn").click();
    step();
    cy.get("@confirm").should("have.been.calledOnce");
    step();
    cy.get("#movie-list .movie-item").should("have.length", 2);
    step();
    cy.get("#empty-msg").should("not.be.visible");
    step();

    cy.get("@confirm").invoke("returns", true);
    step();
    cy.get("#clear-btn").click();
    step();
    cy.get("@confirm").should("have.been.calledTwice");
    step();
    cy.get("#movie-list .movie-item").should("have.length", 0);
    step();
    cy.get("#empty-msg").should("be.visible");
    step();
  });
});
