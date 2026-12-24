import fs from "fs";
import { resolve, join, normalize } from "path";
import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import { HtmlBasePlugin } from "@11ty/eleventy";
import nunjucks from "nunjucks";
import markdownit from "./src/_includes/util/markdown-it.js";

export default async function (eleventyConfig) {
  // Configure Eleventy
  eleventyConfig.addPassthroughCopy({ "src/_includes/css": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/_includes/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/_includes/scripts": "assets" });
  eleventyConfig.addPassthroughCopy({
    "node_modules/govuk-frontend/dist/govuk/assets": "assets",
  });

  eleventyConfig.addPlugin(syntaxHighlight);

  //Pull in path prefix if building for GH Pages
  let path = process.env.BASE_PATH || "/";

  console.log("basepath set to " + path);
  //TODO remove when moved to org url
  eleventyConfig.addPlugin(HtmlBasePlugin, {
    baseHref: path,
  });

  //switch to GDS markdown by default
  eleventyConfig.setLibrary("md", markdownit());

  //filter for cases not covered by above
  eleventyConfig.addFilter("markdownit", function (value) {
    return markdownit().render(value || "");
  });

  eleventyConfig.addFilter("listExampleFiles", function (partialPath) {
    let slash = partialPath.lastIndexOf("/");

    const fullPath = "./src/" + partialPath.substring(0, slash) + "/examples";
    if (!fs.existsSync(fullPath)) {
      return [];
    }

    return fs.readdirSync(fullPath).filter((x) => x.endsWith(".json"));
  });

  const loadFile = (filePath) => {
    const normalised = normalize(filePath);
    if (normalised.startsWith("..") || normalised.startsWith("/")) {
      throw new Error("Invalid file path");
    }

    const fullPath = join("src", normalised);
    return fs.readFileSync(fullPath, "utf-8");
  };

  eleventyConfig.addFilter(
    "loadExampleFile",
    function (value, filename = "example.json") {
      let slash = value.lastIndexOf("/");
      const filePath = join(value.substring(1, slash), "examples", filename);
      return loadFile(filePath);
    },
  );

  eleventyConfig.addFilter("loadSchemaFile", function (value) {
    let slash = value.lastIndexOf("/");
    const filePath = join(value.substring(1, slash), "schema.json");
    return loadFile(filePath);
  });

  eleventyConfig.addFilter("owners", function (arr = [], match = "") {
    return arr?.filter((item) => item.data.owners.includes(match));
  });

  eleventyConfig.addFilter("producers", function (arr = [], match = "") {
    return arr?.filter((item) => item.data.producers.includes(match));
  });

  eleventyConfig.addFilter("consumers", function (arr = [], match = "") {
    return arr?.filter((item) => item.data.consumers.includes(match));
  });

  eleventyConfig.addFilter("domain", function (arr = [], match = "") {
    return arr?.filter((item) => item.data.domain.includes(match));
  });

  eleventyConfig.addFilter("sortForVisualiser", function (arr = []) {
    return arr?.sort(function (a, b) {
      const comparisons = [
        [a.data.producers[0] || null, b.data.producers[0] || null],
        [a.data.consumers[0] || null, b.data.consumers[0] || null],
        [a.data.name, b.data.name],
      ];

      return comparisons.reduce((acc, [aVal, bVal]) => {
        if (acc !== 0) return acc;
        if (aVal === null || bVal === null) return 0;
        if (aVal === bVal) return 0;
        return aVal.localeCompare(bVal);
      }, 0);
    });
  });

  eleventyConfig.amendLibrary("njk", (env) => {
    const tempEnv = nunjucks.configure([
      "src/_includes",
      "node_modules/govuk-frontend/dist",
      "node_modules/@ministryofjustice/frontend",
    ]);
    env.loaders = tempEnv.loaders;
    return env;
  });

  return {
    dataTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
    passthroughFileCopy: true,
    dir: {
      // The folder where all your content will live:
      input: "src",
      output: "_site",
      data: "_data",
    },
  };
}
