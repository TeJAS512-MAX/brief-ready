import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import Home from "../app/page";

test("the home page renders the BriefReady heading", () => {
  const markup = renderToStaticMarkup(createElement(Home));
  expect(markup).toMatch(/<h1[^>]*>.*?BriefReady<\/h1>/);
});
