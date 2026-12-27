# Hafiz Muhammad, portfolio website

**Live:** https://hafizmuhammadshah42895.github.io/hafizmuhammad.dev/

[![The first screen of the website](assets/share/home.jpg)](https://hafizmuhammadshah42895.github.io/hafizmuhammad.dev/)

One home page and ten project pages. Plain HTML, CSS and JavaScript, no framework.
The 3D robot, and the things it turns into, are drawn live with WebGL in `source/object.js`, without a library.
Devices without a graphics chip get ready pictures, so the site opens fast everywhere.

## Change the text

1. Open `source/words.py`. Every word of the website is there.
2. Change it, then run:

```bash
pip install jinja2 pillow
python3 source/build.py
```

3. Commit and push. The live website changes after about a minute.

To see it on your own computer first, run `python3 -m http.server` in this folder and open http://localhost:8000.

## What is where

| Place | What it is |
|---|---|
| `index.html` and the other `.html` files | The finished pages. The build writes them, so do not edit them by hand |
| `assets/` | Fonts, the line drawing of me (`hafiz.svg`), tab icon, scripts, the 3D pictures (`assets/shape/`) and the pictures for shared links (`assets/share/`) |
| `source/words.py` | All the text, the contact links and the number of the AI chat |
| `source/page-home.html`, `page-project.html`, `parts.html` | The page templates |
| `source/object.js` | The 3D things |
| `source/site.css`, `site.js` | The look and the movement |
| `source/share.py` | Draws the 3D pictures, the pictures for shared links and the tab icon |
| `Hafiz Muhammad Resume AI & Backend Engineer.pdf` | The CV behind the "Download CV" button |

The old website is saved in the `old-site` branch.

## The AI chat

The round icon in the corner is an EnrollAI chat. Its look and its answers are changed in the EnrollAI settings, not here.

## Licences

Fonts: small versions of Mona Sans by GitHub (SIL Open Font License).
Contact logos: Phosphor Icons (MIT). The full texts are in `assets/licences.txt`.

## Contact

hafiz.muhammad.dev1@gmail.com | [LinkedIn](https://www.linkedin.com/in/hafiz-muhammad-779399247) | [WhatsApp](https://wa.me/923166501415)
