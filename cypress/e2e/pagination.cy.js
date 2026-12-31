const step = () => cy.wait(600);

describe("Movie Nights pagination", () => {
  beforeEach(() => {
    cy.intercept("GET", "**/movies.json", {
      statusCode: 200,
      body: [
        { title: "Movie 1", date: "2026-10-01" },
        { title: "Movie 2", date: "2026-10-02" },
        { title: "Movie 3", date: "2026-10-03" },
        { title: "Movie 4", date: "2026-10-04" }
      ],
    });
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

  it("shows at most 3 movies at a time and pages through the rest", () => {
    cy.viewport(1200, 800);
    step();

    cy.get("#movie-list .movie-item").should("have.length", 3);
    cy.get("#movie-list .movie-title").then(($titles) => {
      expect([...$titles].map((el) => el.textContent)).to.deep.equal([
        "Movie 4",
        "Movie 3",
        "Movie 2",
      ]);
    });
    step();
    cy.get("#page-status").should("have.text", "Page 1 of 2");
    cy.get("#page-prev").should("be.disabled");
    cy.get("#page-next").should("not.be.disabled");
    step();

    cy.get("#page-next").click();
    step();
    cy.get("#movie-list .movie-item").should("have.length", 1);
    cy.get("#movie-list .movie-title").then(($titles) => {
      expect([...$titles].map((el) => el.textContent)).to.deep.equal(["Movie 1"]);
    });
    cy.get("#page-status").should("have.text", "Page 2 of 2");
    cy.get("#page-next").should("be.disabled");
    cy.get("#page-prev").should("not.be.disabled");
    step();

    cy.get("#page-prev").click();
    step();
    cy.get("#movie-list .movie-item").should("have.length", 3);
    cy.get("#page-status").should("have.text", "Page 1 of 2");
    step();
  });
});
