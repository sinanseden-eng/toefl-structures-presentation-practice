# TOEFL Structure Studio

A static review site for the 20 questions in the assigned **Prep IS English Week 10 TOEFL Structure and Written Expression** worksheet.

Choose a question number to open its three-slide presentation and two new practice questions. The presentation works through an everyday situation, a plain-English explanation, and the original worksheet item. Students receive feedback when they check a choice. Completion is stored locally in the current browser.

## Netlify

The site has no dependencies or build step. Import this repository into Netlify, set the production branch to `main`, leave **Build command** blank, and set **Publish directory** to `.`. For a manual drag-and-drop deploy, upload the folder containing `index.html`, `styles.css`, `app.js`, `data.js`, and `assets/`.

## Preview locally

From the repository root, run `python3 -m http.server 8000` and open `http://localhost:8000`.

Examples and practice sentences are in `data.js`. The original 20 prompts and choices are from the teacher's Week 10 worksheet, and the keyed choices were checked against its answer key.
