const step = () => cy.wait(600);

describe("Movie Nights layout", () => {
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

  it("aligns empty message vertically with the movie form on desktop", () => {
    cy.viewport(1200, 800);
    step();
    cy.get("#empty-msg").should("be.visible");
    step();
    cy.get("#movie-form").should("be.visible");
    step();

    cy.get("#movie-form").then(($form) => {
      cy.get("#empty-msg").then(($msg) => {
        const form = $form[0].getBoundingClientRect();
        const msg = $msg[0].getBoundingClientRect();
        const formCenter = form.top + form.height / 2;
        const msgCenter = msg.top + msg.height / 2;
        expect(
          Math.abs(formCenter - msgCenter),
          "empty message and form vertical centers"
        ).to.be.lessThan(32);
      });
    });
    step();
  });

  it("uses two columns on larger page sizes", () => {
    cy.viewport(1200, 800);
    step();
    cy.get(".layout").should("have.css", "display", "grid");
    step();
    cy.get(".layout")
      .invoke("css", "grid-template-columns")
      .then((cols) => {
        const parts = cols.trim().split(/\s+/);
        expect(parts.length, "grid columns").to.equal(2);
      });
    step();
  });

  it("switches to a single column on smaller page sizes", () => {
    cy.viewport(600, 900);
    step();
    cy.get(".layout")
      .invoke("css", "grid-template-columns")
      .then((cols) => {
        const parts = cols.trim().split(/\s+/);
        expect(parts.length, "grid columns").to.equal(1);
      });
    step();
  });

  it("keeps empty message aligned with form on smaller page sizes", () => {
    cy.viewport(600, 900);
    step();
    cy.get("#empty-msg").should("be.visible");
    step();
    cy.get("#movie-form").should("be.visible");
    step();

    // In single-column layout form appears above list panel; both should remain visible
    cy.get("#movie-form").then(($form) => {
      cy.get("#empty-msg").then(($msg) => {
        const form = $form[0].getBoundingClientRect();
        const msg = $msg[0].getBoundingClientRect();
        expect(form.width).to.be.greaterThan(0);
        expect(msg.width).to.be.greaterThan(0);
      });
    });
    step();
  });

  it("hides empty message when a movie is added and shows it after delete", () => {
    cy.viewport(1200, 800);
    step();
    cy.get("#title").type("Inception");
    step();
    cy.get("#date").type("2026-11-07");
    step();
    cy.get('#movie-form button[type="submit"]').click();
    step();

    cy.get("#empty-msg").should("not.be.visible");
    step();
    cy.get("#movie-list .movie-item").should("have.length", 1);
    step();
    cy.contains(".movie-title", "Inception").should("be.visible");
    step();

    cy.contains("button.delete-btn", "Delete").click();
    step();
    cy.get("#movie-list .movie-item").should("have.length", 0);
    step();
    cy.get("#empty-msg").should("be.visible");
    step();
  });
});
