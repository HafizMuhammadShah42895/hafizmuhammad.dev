# Hafiz Muhammad, portfolio website

**Live:** https://hafizmuhammadshah42895.github.io/hafizmuhammad.dev/

[![The first screen of the website](assets/share/home.jpg)](https://hafizmuhammadshah42895.github.io/hafizmuhammad.dev/)

One home page and ten project pages. Plain HTML, CSS and a little JavaScript.
No framework, no outside files and no tracking, so it opens fast on a slow phone.

## Change the text

1. Open `source/words.py`. Every word of the website is there.
2. Change it, then run:

```bash
pip install jinja2
python3 source/build.py
```

3. Commit and push. The live website changes after about a minute.

To see it on your own computer first, run `python3 -m http.server` in this folder and open http://localhost:8000.

## What is where

| Place | What it is |
|---|---|
| `index.html` and the other `.html` files | The finished pages. The build writes them, so do not edit them by hand |
| `assets/` | Fonts, photo, tab icon, the script, and the pictures for shared links (`assets/share/`) |
| `source/words.py` | All the text |
| `source/page-home.html`, `page-project.html`, `parts.html`, `pictures.html` | The page templates |
| `source/shapes.py` | The tiles, the city map and the arch, drawn with code |
| `source/site.css`, `site.js` | The look and the small animations |
| `source/share.py` | Draws the pictures for shared links |
| `Hafiz Muhammad Resume AI & Backend Engineer.pdf` | The CV behind the "Download CV" button |

The old website is saved in the `old-site` branch.

## Licences

Fonts: small versions of Hubot Sans and Mona Sans by GitHub (SIL Open Font License).
Icons: Phosphor Icons (MIT). The full texts are in `assets/licences.txt`.

## Contact

hafiz.muhammad.dev1@gmail.com | [LinkedIn](https://www.linkedin.com/in/hafiz-muhammad-779399247) | [WhatsApp](https://wa.me/923166501415)
