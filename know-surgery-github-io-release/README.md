# Know-Surgery website

This directory is the complete static website. The homepage and the recorded workbench need no build step, GPU or application server. Model updates run only in a separate Know-Surgery WebUI or CLI.

## Publish on GitHub Pages

1. In the `know-surgery` organization, create the public repository `know-surgery.github.io`.
2. Put the **contents** of this directory, including `.nojekyll`, at the root of the `main` branch. Keep `index.html` and `workbench.html` together. Do not upload the ZIP as the website.
3. In **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, select **main** and **/(root)**, then save.
4. After deployment, open [the homepage](https://know-surgery.github.io/) and follow **Launch Workbench**. Select a recipe, approve the recorded preview and open **Connect Live GUI**.

See GitHub’s [site naming rules](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) and [publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Preview locally

Run `python3 -m http.server 8080 --bind 127.0.0.1` from this directory, then open [the local site](http://127.0.0.1:8080/). The bundled fonts, images and recorded cases also work when opening `index.html` directly. The screencast requires a network connection. Local files link out to YouTube.

## Configure the live workbench

Edit `site-config.js`. Keep `liveWorkbenchUrl` empty for the included preview. Set it to the full HTTPS URL of your hosted WebUI or Space to make both **Launch Workbench** buttons open that site. The example links still open the recorded recipes.

`defaultLocalUrl` points to the visitor’s own WebUI, normally `http://127.0.0.1:17860`. **Connect Live GUI** opens the chosen address in another tab. Start the WebUI from a checkout of the [Know-Surgery project](https://github.com/MingxuanLiu147/know-surgery) using the instructions on that panel. An SSH tunnel may be needed for a private remote server. Never place secrets in this public configuration.

Set `siteUrl` to the canonical website root if its domain changes. Local links are relative.

## Data and assets

The shared data file contains the December 11 manuscript tables, eight recorded recipes and sixteen probe excerpts. Missing baselines remain unavailable. Some answers are excerpts or next-token predictions. A changed forget answer alone cannot establish that a model has forgotten a fact. Local reproduction requires matching model and dataset inputs and approval of the current preflight hash. The public preprint PDF link is pending.

The font licenses are included in `assets/fonts/`.
