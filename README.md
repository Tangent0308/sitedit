# SITEdit Project Page

Static project website for **SITEdit: Towards Interactive Fine-grained Multi-target Editing via Space Tokens**.

🌐 **Live Site**: https://tangent0308.github.io/sitedit/

## Authors

Yue Tan<sup>1</sup>, Haobo Yuan<sup>2</sup>, Qingyu Shi<sup>1</sup>, Tian Ye<sup>3</sup>, Yuyang Zhang<sup>1</sup>, Jiacong Wang<sup>4</sup>, Kangqiao Xu<sup>5</sup>, Kai Wang<sup>6</sup>, Liangcai Gao<sup>1</sup>, Xiangtai Li<sup>7</sup>

<sup>1</sup>Peking University · <sup>2</sup>University of California, Merced · <sup>3</sup>NVIDIA · <sup>4</sup>University of the Chinese Academy of Sciences · <sup>5</sup>Johns Hopkins University · <sup>6</sup>National University of Singapore · <sup>7</sup>ByteDance Inc.

## Structure

All runtime assets, fonts, and scripts are self-contained locally with no build step or external CDN dependencies:

- `index.html`: paper header, interactive teaser, overview, method, IF-Bench, SITEdit-462K dataset, and experiment tables.
- `style.css`: main layout and typography.
- `app.js`: interactive qualitative comparisons, navigation, and full-screen image viewer.
- `hero-animation.js` / `hero-animation.css`: interactive teaser playback and post-edit annotation cleanup.
- `selection-motion.js` / `selection-motion.css`: spatial selection drawing animations and compact U1–U4 labels.
- `radar.js` / `radar.css`: interactive IF-Bench JointPass leaderboard radar and score card.
- `benchmark.js` / `experiments.js`: IF-Bench and public benchmark tables (MIRA-Bench, MagicBrush, CompBench).
- `motion.js` / `motion.css`: UI transition helpers.
- `assets/`: local SVG figures, qualitative comparison crops, and Inter variable font.
- `vendor/`: Anime.js v3.2.2 with its license and notice.
- `.nojekyll`: disables Jekyll processing on GitHub Pages.

Keep asset filenames and relative `assets/...` paths stable so the site continues to work under the `/sitedit/` subpath.

## Local Preview

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in a modern browser.

## Resources

- **Code**: https://github.com/Tangent0308/SitEdit_Code
- **Model**: https://huggingface.co/TTangenty/SITEdit
- **IF-Bench**: https://huggingface.co/datasets/TTangenty/IF-Bench
- **SITEdit-462K**: https://huggingface.co/datasets/TTangenty/SITEdit-462K

## Updating Resource Links

The **Download PDF** and **Paper** buttons in `.hero-actions` inside `index.html` remain disabled pending official release links. Once published, replace each `<button ... disabled>` with `<a class="button resource-button" href="...">` while preserving the existing SVG icons and labels.

## Rights and Attribution

Template-derived website code retains the **CC BY-SA 4.0** license declaration. See `LICENSE` and [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). Anime.js and Inter retain their own licenses.

Paper figures, photographs, dataset examples, logos, model outputs, paper text, and scientific software remain subject to their separate rights and are not automatically relicensed under the website template license.
