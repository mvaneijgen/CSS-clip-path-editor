# Clip / Path

[![Launch Clip / Path](https://img.shields.io/badge/Launch-Clip%20Path-ea463c?style=for-the-badge)](https://clip-path.mvaneijgen.nl/) · [Open the version on at-alloy.nl](https://at-alloy.nl/tools/clip-path-editor/)

A visual CSS `clip-path` editor for polygons, circles, and ellipses. Start with a preset, edit the shape on the canvas, then copy CSS for your site.

![Clip / Path editing a ten-point star with the shape presets and generated CSS visible](docs/clip-path.jpg)

## Make a shape

1. Choose a preset or paste a CSS shape into **Edit the path**.
2. Drag the handles or move them with the arrow keys. Hold **Shift** for larger moves.
3. Choose **Copy CSS**. To animate the shape, add morph steps, preview the transition, and export CSS keyframes.

## Run locally

Use Node.js 24 LTS. The minimum supported version is 22.12.

```sh
npm ci
npm run dev
```

Open [Clip / Path on localhost](http://localhost:5173/). Run `npm test` to check the editor’s shape and morph logic.

## Deploy

Run `npm run build:pages` to prerender the editor for `clip-path.mvaneijgen.nl`. The Pages workflow tests the project and publishes `dist/client/`. Set the repository’s Pages source to **GitHub Actions** and use `clip-path.mvaneijgen.nl` as the custom domain.

Run `npm run build:static` for the `/tools/clip-path-editor/` path on `at-alloy.nl`. Both builds write the static site to `dist/client/`.
