# أسئلة السياقة: the new design

Practice questions for the driving exam in Lebanon. Plain HTML, CSS and JavaScript: nothing to install or build.

## Put it online

1. Put everything in this folder at the top of the repository, on the branch `main`. `index.html` must be at the top, not inside another folder.
2. In Cloudflare, connect the repository. Build command: empty. Deploy command: `npx wrangler deploy`.
3. The project is called `asilat-siyaqa-new` in `wrangler.jsonc`. **Do not change it to `asilat-siyaqa`** while the school is still choosing: that is the current site, and it would be replaced.

## Change the questions

- Each section is one file in `data/`. `answer` is the place of the right option, and counting starts at 0.
- New section: add a file in `data/`, a picture in `images/categories/`, and a line in `index.html`.
- Do not change `title.en` of a section. The students' best results are kept under that name.

## Waiting for the school

- `data/small-bus.js`: question 22 of the PDF has two answers in bold, so it is switched off. Set the right one and remove the `//` in front.
- The 82 questions of the public law section (القانون العمومي) have not been sent yet.

## Fonts

Noto Kufi Arabic and IBM Plex Sans Arabic, both under the SIL Open Font License. The licenses are in `fonts/`.
