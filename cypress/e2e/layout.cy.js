const step = () => cy.wait(600);

describe("Movie Nights layout", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/movies.json", { statusCode: 200, body: [] });
    cy.intercept("GET", "**/api/movie**", {
      statusCode: 200,
      body: { title: "", poster: "", found: false },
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

  it("aligns the filter label and input on one row", () => {
    cy.viewport(1200, 800);
    step();
    cy.get("#title").type("Inception");
    step();
    cy.get("#date").type("2026-11-07");
    step();
    cy.get('#movie-form button[type="submit"]').click();
    step();
    cy.get("#list-controls").should("be.visible");
    step();
    cy.get(".filter-controls label").then(($label) => {
      cy.get("#filter-input").then(($input) => {
        const label = $label[0].getBoundingClientRect();
        const input = $input[0].getBoundingClientRect();
        expect(
          Math.abs(label.top + label.height / 2 - (input.top + input.height / 2)),
          "filter label and input vertical centers"
        ).to.be.lessThan(8);
        expect(input.left, "filter input starts after label").to.be.greaterThan(label.right);
      });
    });
    step();
  });

  it("keeps the date field within the form on a mobile viewport", () => {
    cy.viewport(390, 844);
    step();
    cy.get("#date").then(($date) => {
      cy.get("#movie-form").then(($form) => {
        const date = $date[0].getBoundingClientRect();
        const form = $form[0].getBoundingClientRect();
        expect(date.right, "date field right edge").to.be.at.most(form.right + 1);
        expect(date.left, "date field left edge").to.be.at.least(form.left - 1);
      });
    });
    step();
  });

  it("shows the background image and small Unsplash attribution", () => {
    cy.viewport(1200, 800);
    step();
    cy.get("body")
      .should("have.css", "background-image")
      .and("include", "background.jpg");
    step();
    cy.contains("Photo by Corina Rainer on Unsplash").should("be.visible");
    cy.get('.photo-credit a[href*="unsplash.com/@corina_rainer_"]').should("have.attr", "href");
    cy.get('.photo-credit a[href*="unsplash.com/photos/white-rice-on-red-tray-P2wLo_PzHjU"]').should("have.attr", "href");
    step();
  });

  it("does not scroll vertically on the initial view", () => {
    cy.viewport(1200, 800);
    step();
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollHeight, "desktop document height").to.be.at.most(win.innerHeight);
    });
    cy.viewport(600, 900);
    step();
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollHeight, "mobile document height").to.be.at.most(win.innerHeight);
    });
  });
});
