const step = () => cy.wait(600);

describe("Movie Nights accessibility", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/movies.json", { statusCode: 200, body: [] });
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

  it("associates labels with inputs and keeps a visible tab focus order", () => {
    cy.viewport(1200, 800);
    step();

    cy.get('label[for="title"]').should("be.visible").and("contain", "Movie title");
    step();
    cy.get('label[for="date"]').should("be.visible").and("contain", "Date watched");
    step();

    cy.get("#title").focus();
    step();
    cy.focused().should("have.attr", "id", "title");
    step();
    cy.get("#title").should("have.css", "outline-style").and("not.eq", "none");
    step();

    cy.press(Cypress.Keyboard.Keys.TAB);
    step();
    cy.focused().should("have.attr", "id", "date");
    step();
    cy.get("#date").should("have.css", "outline-style").and("not.eq", "none");
    step();
  });
});
